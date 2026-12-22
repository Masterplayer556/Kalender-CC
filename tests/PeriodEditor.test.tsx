// @vitest-environment jsdom
// Ferien-Formular mit nachgebildeten Daten (useData).
import './dom'
import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const savePeriod = vi.fn().mockResolvedValue(undefined)
const setPref = vi.fn()
vi.mock('../src/data/DataProvider', () => ({
  useData: () => ({
    periods: [{ id: 'p1', name: 'Sportferien', kind: 'ferien', start_date: '2027-02-06', end_date: '2027-02-21' }],
    online: true,
    prefs: { holidayCountdown: { periodId: null, times: { p1: '2027-02-05T15:10' } } },
    savePeriod,
    setPref,
  }),
}))
const { PeriodEditor } = await import('../src/components/PeriodEditor')
const { ToastProvider } = await import('../src/components/Toast')

it('verschobene Ferien: der Countdown-Moment wandert mit (KA-B10)', async () => {
  render(
    <ToastProvider>
      <PeriodEditor request={{ periodId: 'p1' }} onClose={() => {}} />
    </ToastProvider>,
  )
  fireEvent.change(screen.getByLabelText('Von'), { target: { value: '2027-02-13' } })
  await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
  expect(savePeriod.mock.calls[0][1]).toMatchObject({ start_date: '2027-02-13', end_date: '2027-02-28' })
  expect(setPref).toHaveBeenCalledWith('holidayCountdown', { periodId: null, times: { p1: '2027-02-12T15:10' } })
})
