// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

const data = vi.hoisted(() => ({ prefs: {} as Record<string, unknown>, setPref: vi.fn(), periods: [] }))
vi.mock('../src/data/DataProvider', () => ({ useData: () => data }))

import { FixedLessonsSection } from '../src/components/FixedLessonsSection'
import { StudyBlocksEditor } from '../src/components/StudyBlocksEditor'

afterEach(() => {
  cleanup()
  data.prefs = {}
  data.setPref.mockClear()
})

it('neue Lektion erfassen und speichern', async () => {
  const user = userEvent.setup()
  render(<FixedLessonsSection />)
  await user.click(screen.getByRole('button', { name: /Lektion hinzufügen/ }))
  expect((screen.getByRole('button', { name: 'Speichern' }) as HTMLButtonElement).disabled).toBe(true) // Name fehlt
  await user.type(screen.getByLabelText('Name der Lektion'), 'Lernen (Mi)')
  await user.selectOptions(screen.getByLabelText('Wochentag'), 'Mittwoch')
  await user.click(screen.getByRole('button', { name: 'Speichern' }))
  expect(data.setPref).toHaveBeenCalledWith('fixedLessons', [{ label: 'Lernen (Mi)', weekday: 3, start: '08:00', end: '08:45' }])
})

it('Schnellwahl zeigt die eigenen Lektionen und trägt sie ein', async () => {
  const user = userEvent.setup()
  data.prefs = { fixedLessons: [{ label: 'Lernen (Mi)', weekday: 3, start: '08:00', end: '08:45' }] }
  const onChange = vi.fn()
  render(<StudyBlocksEditor blocks={[]} onChange={onChange} entryDate="2099-01-01" category="test" disabled={false} />)
  await user.click(screen.getByRole('button', { name: /Lernen \(Mi\)/ }))
  expect(onChange).toHaveBeenCalledWith([expect.objectContaining({ start: '08:00', end: '08:45', done: false })])
})
