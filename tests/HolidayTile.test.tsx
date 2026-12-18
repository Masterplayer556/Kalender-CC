// @vitest-environment jsdom
// Ferien-Kachel: Ist der eingestellte Moment vorbei (Freitag nach der letzten Lektion), zählt sie nicht weiter
// «3 Tage bis … noch 1 Schultag», während der Countdown daneben schon «Ferien!» zeigt.
import './dom'
import { afterEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('../src/data/DataProvider', () => ({ useData: () => ({}) }))
const { UpcomingDays } = await import('../src/components/home/HolidayTile')

afterEach(() => vi.useRealTimers())

it('zählt vor Schulschluss die Tage und Schultage', () => {
  vi.useFakeTimers({ now: new Date('2026-12-18T13:00:00+01:00') })
  render(<UpcomingDays daysUntil={3} schoolDays={1} name="Weihnachtsferien" at="2026-12-18T15:10" />)
  expect(screen.getByText(/noch 1 Schultag/)).toBeTruthy()
  expect(screen.queryByText('Ferien!')).toBeNull()
})

it('zeigt nach Schulschluss «Ferien!» statt «3 Tage bis»', () => {
  vi.useFakeTimers({ now: new Date('2026-12-18T15:30:00+01:00') })
  render(<UpcomingDays daysUntil={3} schoolDays={1} name="Weihnachtsferien" at="2026-12-18T15:10" />)
  expect(screen.getByText('Ferien!')).toBeTruthy()
  expect(screen.queryByText(/Schultag/)).toBeNull()
  expect(screen.queryByText(/Tage bis/)).toBeNull()
})
