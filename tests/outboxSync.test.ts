// Senden der Offline-Warteschlange: ein inzwischen gelöschtes Fach verwirft den Eintrag nicht.
import { beforeEach, expect, it, vi } from 'vitest'
import type { OutboxOp, SaveEntryOp } from '../src/lib/outbox'

const api = vi.hoisted(() => ({ saveEntryRows: vi.fn(), setDoneIfUnchanged: vi.fn(), entryMatches: vi.fn(), saveGradeRow: vi.fn() }))
vi.mock('../src/data/api', () => api)
const { outboxNotice, sendOutboxOp } = await import('../src/data/outboxSync')

const op: SaveEntryOp = {
  kind: 'saveEntry',
  key: 'k',
  at: Date.parse('2026-12-17T10:00:00Z'),
  id: 'e1',
  create: true,
  entry: { title: 'Mathe-Test', category: 'test', subject_id: 's-weg', date: '2026-12-20' } as SaveEntryOp['entry'],
  blocks: [],
  removedBlockIds: [],
}

beforeEach(() => {
  api.saveEntryRows.mockReset()
  api.entryMatches.mockReset()
  api.saveGradeRow.mockReset()
})

it('speichert ohne Fach, wenn das Fach inzwischen gelöscht wurde', async () => {
  api.saveEntryRows
    .mockRejectedValueOnce(Object.assign(new Error('insert or update on table "entries" violates foreign key constraint'), { code: '23503' }))
    .mockResolvedValueOnce('saved')
  expect(await sendOutboxOp(op)).toBe(true)
  expect(api.saveEntryRows).toHaveBeenCalledTimes(2)
  expect(api.saveEntryRows.mock.calls[1]![1]).toMatchObject({ title: 'Mathe-Test', subject_id: null })
})

it('gibt andere Fehler weiter', async () => {
  api.saveEntryRows.mockRejectedValueOnce(Object.assign(new Error('kaputt'), { code: '23514' }))
  await expect(sendOutboxOp(op)).rejects.toThrow('kaputt')
  expect(api.saveEntryRows).toHaveBeenCalledTimes(1)
})

it('meldet keinen Konflikt, wenn ein früherer Versuch schon ankam (Antwort verloren)', async () => {
  const edit = { ...op, create: false }
  api.saveEntryRows.mockResolvedValueOnce('stale')
  api.entryMatches.mockResolvedValueOnce(true)
  expect(await sendOutboxOp(edit)).toBe(true)
  api.saveEntryRows.mockResolvedValueOnce('stale')
  api.entryMatches.mockResolvedValueOnce(false)
  expect(await sendOutboxOp(edit)).toBe(false) // wirklich anderswo geändert
})

const gradeOp: OutboxOp = {
  kind: 'saveGrade', key: 'g', at: 0, id: 'g1', create: true,
  grade: { subject_id: 's1', title: 'Mathe-Test', date: '2026-12-20', grade: 5, weight: 1, entry_id: 'e1' },
}

it.each([
  ['gelöscht', { code: '23503', message: 'insert or update on table "grades" violates foreign key constraint "grades_entry_fk"' }],
  ['schon benotet', { code: '23505', message: 'grades_entry_unique: Dieser Test hat schon eine Note' }],
])('speichert eine Note ohne Test, wenn dieser inzwischen %s ist (KA-B4)', async (_, error) => {
  api.saveGradeRow.mockRejectedValueOnce(error).mockResolvedValueOnce('saved')
  expect(await sendOutboxOp(gradeOp)).toBe('unlinked')
  expect(api.saveGradeRow).toHaveBeenLastCalledWith('g1', true, { ...gradeOp.grade, entry_id: null })
  expect(outboxNotice(0, [], 1)).toMatch(/ohne Test gespeichert/)
})

it('ein fehlendes Fach verwirft die Test-Verknüpfung nicht', async () => {
  api.saveGradeRow.mockRejectedValueOnce({ code: '23503', message: 'violates foreign key constraint "grades_subject_fk"' })
  await expect(sendOutboxOp(gradeOp)).rejects.toMatchObject({ code: '23503' })
  expect(api.saveGradeRow).toHaveBeenCalledTimes(1)
})
