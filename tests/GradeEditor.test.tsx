// @vitest-environment jsdom
// Noten-Formular mit nachgebildeten Daten (useData): Auswahl des verknüpften Tests.
import './dom'
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const test = { id: 'e1', title: 'Vokabeltest', category: 'test', subject_id: 's1', date: '2026-01-10', multi_grade: false }
const grades = ['g1', 'g2'].map((id) => ({ id, title: id, date: '2026-01-10', grade: 5, weight: 1, subject_id: 's1', entry_id: 'e1' }))
vi.mock('../src/data/DataProvider', () => ({
  useData: () => ({
    grades,
    subjects: [{ id: 's1', name: 'Französisch', color: '#000' }],
    entries: [test],
    entryById: new Map([['e1', test]]),
    gradesByEntry: new Map([['e1', grades]]),
    online: true,
  }),
}))
const { GradeEditor } = await import('../src/components/GradeEditor')
const { ToastProvider } = await import('../src/components/Toast')

it('zeigt den verknüpften Test auch, wenn er ohne «für mehrere Noten» noch eine andere Note hat (KA-B5)', () => {
  render(
    <ToastProvider>
      <GradeEditor request={{ gradeId: 'g1' }} onClose={() => {}} />
    </ToastProvider>,
  )
  const select = screen.getByLabelText(/Test verknüpfen/) as HTMLSelectElement
  expect(select.value).toBe('e1')
  expect(select.selectedOptions[0].textContent).toMatch(/Vokabeltest/)
})
