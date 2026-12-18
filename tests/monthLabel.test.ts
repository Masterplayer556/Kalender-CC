import { expect, it, vi } from 'vitest'

vi.mock('../src/data/DataProvider', () => ({ useData: () => ({}) }))
const { dayLabel } = await import('../src/views/MonthView')

it('liest Tage im Monat verständlich vor (VoiceOver)', () => {
  expect(dayLabel('2026-12-15', 2, 1, true)).toBe('Dienstag, 15.12.2026, heute: 2 Einträge, 1 Lernzeit')
  expect(dayLabel('2026-12-16', 0, 0, false)).toBe('Mittwoch, 16.12.2026: keine Einträge')
  expect(dayLabel('2026-12-17', 1, 3, false)).toBe('Donnerstag, 17.12.2026: 1 Eintrag, 3 Lernzeiten')
})
