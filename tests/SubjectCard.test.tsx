// @vitest-environment jsdom
// Fach-Karte im Noten-Tab: Ziel und Rechner nur fürs laufende Halbjahr (bei "Alle Noten" mit dessen Noten).
import './dom'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Grade, Subject } from '../src/types'

// jsdom kennt ResizeObserver nicht (Graph misst seine Breite)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver
vi.mock('../src/data/DataProvider', () => ({ useData: () => ({ online: true }) }))
const { SubjectCard } = await import('../src/components/grades/SubjectCard')
const { ThemeProvider } = await import('../src/components/ThemeProvider')

const subject: Subject = { id: 'm', user_id: 'u', name: 'Mathe', color: '#3b82f6', created_at: '' } as Subject
const grade = (id: string, date: string, value: number): Grade => ({
  id, user_id: 'u', subject_id: 'm', title: `Test ${id}`, date, grade: value, weight: 1, entry_id: null, created_at: '',
})
// Früheres Halbjahr eine 6, aktuelles eine 4
const old = grade('a', '2026-03-10', 6)
const now = grade('b', '2026-11-10', 4)

const renderCard = (planGrades: Grade[] | null, planScope?: string) =>
  render(
    <ThemeProvider>
      <SubjectCard
        subject={subject}
        grades={[old, now]}
        planned={[]}
        planGrades={planGrades}
        planScope={planScope}
        range={undefined}
        index={0}
        target={5}
        onTarget={() => {}}
        onOpenGrade={() => {}}
      />
    </ThemeProvider>,
  )

describe('Fach-Karte', () => {
  it('zeigt bei einem abgeschlossenen Halbjahr weder Ziel-Stand noch Rechner', () => {
    renderCard(null)
    expect(screen.queryByRole('button', { name: /Rechner/ })).toBeNull()
    expect(screen.queryByText(/Ziel erreicht|nicht erreichbar|≥/)).toBeNull()
  })

  it('rechnet bei «Alle Noten» nur mit den Noten des aktuellen Halbjahrs', async () => {
    renderCard([now], '1. Halbjahr 2026/27')
    // Mit 6 und 4 wäre die 5 schon erreicht; mit nur der 4 braucht es (4 + x) / 2 = 4.75 → 5.5
    expect(screen.queryByText('Ziel erreicht')).toBeNull()
    expect(screen.getByText('≥ 5.5')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: /Rechner/ }))
    expect(screen.getByText(/Rechnet mit den Noten von 1\. Halbjahr 2026\/27/)).toBeTruthy()
  })
})
