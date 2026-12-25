// @vitest-environment jsdom
// Eintrag-Formular und Lernzeit-Menü mit nachgebildeten Daten (useData).
import './dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Entry, StudyBlock } from '../src/types'

const fake = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))
vi.mock('../src/data/DataProvider', () => ({ useData: () => fake.value }))

const { EntryEditor } = await import('../src/components/EntryEditor')
const { StudyBlockMenu } = await import('../src/components/StudyBlockMenu')
const { ToastProvider } = await import('../src/components/Toast')

const entry: Entry = {
  id: 'e1',
  user_id: 'u',
  title: 'Vokabeltest',
  category: 'test',
  subject_id: null,
  date: '2026-12-10',
  end_date: null,
  start_time: null,
  end_time: null,
  notes: null,
  done: false,
  created_at: '',
  updated_at: '',
}
const block: StudyBlock = { id: 'b1', user_id: 'u', entry_id: 'e1', starts_at: '2026-12-08T16:00:00Z', ends_at: '2026-12-08T17:00:00Z', done: false }

let online = true
const saveEntry = vi.fn()
const setBlockDone = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  online = true
  saveEntry.mockResolvedValue(undefined)
  setBlockDone.mockResolvedValue(undefined)
  fake.value = {
    get online() {
      return online
    },
    entryById: new Map([[entry.id, entry]]),
    blocks: [block],
    blocksByEntry: new Map([[entry.id, [block]]]),
    attachmentsByEntry: new Map(),
    gradesByEntry: new Map(),
    subjects: [],
    periods: [],
    prefs: {},
    saveEntry,
    deleteEntry: vi.fn(),
    restoreEntry: vi.fn(),
    purgeAttachmentFiles: vi.fn(),
    attachmentUrls: vi.fn().mockResolvedValue(new Map()),
    setBlockDone,
  }
})

const renderEditor = (onClose = vi.fn()) =>
  render(
    <ToastProvider>
      <EntryEditor request={{ entryId: 'e1' }} onClose={onClose} onOpenGrade={() => {}} />
    </ToastProvider>,
  )

describe('Eintrag-Formular', () => {
  it('legt einen anderswo gelöschten Eintrag beim Speichern nicht neu an', async () => {
    const { rerender } = renderEditor()
    // Ein anderes Gerät löscht den Eintrag, während das Formular offen ist
    fake.value = { ...fake.value, entryById: new Map(), blocksByEntry: new Map() }
    rerender(
      <ToastProvider>
        <EntryEditor request={{ entryId: 'e1' }} onClose={() => {}} onOpenGrade={() => {}} />
      </ToastProvider>,
    )
    expect(screen.getByRole('alert').textContent).toMatch(/inzwischen gelöscht/)
    expect(screen.getByRole('heading', { name: 'Eintrag bearbeiten' })).toBeTruthy()
    const save = screen.getByRole('button', { name: 'Speichern' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    fireEvent.submit(document.getElementById('entry-form')!)
    expect(saveEntry).not.toHaveBeenCalled()
  })

  it('speichert mit Titel, Lernzeit und ohne gelöschte Lernzeiten', async () => {
    const onClose = vi.fn()
    renderEditor(onClose)
    const title = screen.getByLabelText('Titel')
    await userEvent.clear(title)
    await userEvent.type(title, '  Vokabeltest Unité 4 ')
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(saveEntry).toHaveBeenCalledTimes(1)
    const [target, input, blocks, removed] = saveEntry.mock.calls[0]
    expect(target).toEqual({ id: 'e1', create: false })
    expect(input.title).toBe('Vokabeltest Unité 4')
    expect(blocks.map((b: { id: string }) => b.id)).toEqual(['b1'])
    expect(removed).toEqual([])
    expect(onClose).toHaveBeenCalled()
  })

  it('Datum verschoben → offene Lernzeiten lassen sich mitverschieben', async () => {
    renderEditor()
    // Datumsfeld: in jsdom direkt setzen (wie die Auswahl im Kalender des Geräts)
    fireEvent.change(screen.getByLabelText('Datum'), { target: { value: '2026-12-12' } })
    await userEvent.click(screen.getByRole('button', { name: /mitverschieben/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    const [, input, blocks] = saveEntry.mock.calls[0]
    expect(input.date).toBe('2026-12-12')
    expect(blocks[0].date).toBe('2026-12-10') // 08.12. + 2 Tage
  })

  it('markiert nur einen im Formular geänderten Lernzeit-Haken (KA-B1)', async () => {
    const zweite = { ...block, id: 'b2', starts_at: '2026-12-09T16:00:00Z', ends_at: '2026-12-09T17:00:00Z' }
    fake.value = { ...fake.value, blocksByEntry: new Map([[entry.id, [block, zweite]]]) }
    saveEntry.mockRejectedValueOnce(new Error('Anhang fehlgeschlagen')) // Lernzeiten können schon gespeichert sein
    renderEditor()
    const haken = screen.getAllByRole('checkbox', { name: 'erledigt' })
    const ersteLernzeit = haken.find((c) => !c.classList.contains('switch'))! // Schalter = Eintrag selbst
    await userEvent.click(ersteLernzeit)
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    const sent = (call: number) => saveEntry.mock.calls[call][2].map((b: { id: string; done: boolean; doneChanged: boolean }) => [b.id, b.done, b.doneChanged])
    expect(sent(0)).toEqual([['b1', true, true], ['b2', false, false]])
    // Zurückgenommen nach dem gescheiterten Versuch: muss trotzdem mit
    await userEvent.click(ersteLernzeit)
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(sent(1)).toEqual([['b1', false, true], ['b2', false, false]])
  })

  it('«für mehrere Noten» lässt sich mit mehreren Noten nicht ausschalten, aber einschalten (KA-B5)', () => {
    const noten = ['g1', 'g2'].map((id) => ({ id, title: id, grade: 5, weight: 1, entry_id: 'e1' }))
    const schalter = () => screen.getByRole('checkbox', { name: /für mehrere Noten/ }) as HTMLInputElement
    fake.value = { ...fake.value, gradesByEntry: new Map([['e1', noten]]), entryById: new Map([['e1', { ...entry, multi_grade: true }]]) }
    const { unmount } = renderEditor()
    expect([schalter().checked, schalter().disabled]).toEqual([true, true])
    unmount()
    fake.value = { ...fake.value, entryById: new Map([['e1', { ...entry, multi_grade: false }]]) }
    renderEditor()
    expect([schalter().checked, schalter().disabled]).toEqual([false, false])
  })

  it('leerer Titel → Hinweis statt Speichern', async () => {
    renderEditor()
    await userEvent.clear(screen.getByLabelText('Titel'))
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(saveEntry).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toMatch(/Titel/)
  })

  it('offline: Speichern geht, Löschen und Anhänge nicht', () => {
    online = false
    renderEditor()
    expect(screen.getByText(/sobald du wieder online bist/)).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Speichern' }) as HTMLButtonElement).disabled).toBe(false)
    expect((screen.getByRole('button', { name: 'Löschen' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Duplizieren' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('Lernzeit-Menü', () => {
  it('abhaken auch offline', async () => {
    online = false
    const onClose = vi.fn()
    render(<StudyBlockMenu blockId="b1" onClose={onClose} onOpenEntry={() => {}} />)
    expect(screen.getByText(/sobald du wieder online bist/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: /Als erledigt markieren/ }))
    expect(setBlockDone).toHaveBeenCalledWith('b1', true)
    expect(onClose).toHaveBeenCalled()
  })

  it('Fehler wird angezeigt, Menü bleibt offen', async () => {
    setBlockDone.mockRejectedValueOnce(new Error('Keine Verbindung zum Server.'))
    const onClose = vi.fn()
    render(<StudyBlockMenu blockId="b1" onClose={onClose} onOpenEntry={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: /Als erledigt markieren/ }))
    expect(screen.getByRole('alert').textContent).toMatch(/Keine Verbindung/)
    expect(onClose).not.toHaveBeenCalled()
  })
})
