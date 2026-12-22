// @vitest-environment jsdom
// Verlauf der Noten mit nachgebildeten Daten (useData): Auswahl des Schuljahrs.
import './dom'
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
vi.mock('../src/data/DataProvider', () => ({
  useData: () => ({ grades: [], subjectById: new Map(), prefs: { gradeSemester: '2024-2' }, setPref: vi.fn() }),
}))
const { GradeTimelineView } = await import('../src/views/GradeTimelineView')

it('zeigt das gewählte Schuljahr auch ohne Noten darin (KA-B11)', () => {
  render(<GradeTimelineView onOpenGrade={() => {}} onBack={() => {}} />)
  const select = screen.getByRole('combobox', { name: 'Schuljahr' }) as HTMLSelectElement
  expect(select.value).toBe('2024-2')
  expect(select.selectedOptions[0].textContent).toBe('2024/25 · 2. Schuljahr')
})
