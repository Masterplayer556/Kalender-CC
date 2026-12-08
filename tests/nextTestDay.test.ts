import { describe, expect, it } from 'vitest'
import { nextTestDay } from '../src/lib/grouping'
import type { Entry } from '../src/types'

const entry = (title: string, partial: Partial<Entry>): Entry => ({
  id: title,
  user_id: 'u',
  title,
  category: 'test',
  subject_id: null,
  date: '2026-12-11',
  end_date: null,
  start_time: null,
  end_time: null,
  notes: null,
  done: false,
  created_at: '',
  updated_at: '',
  ...partial,
})

describe('nextTestDay', () => {
  it('alle offenen Tests am nächsten Testtag, nach Uhrzeit', () => {
    const entries = [
      entry('Mathe', { start_time: '10:15:00' }),
      entry('Franz', { start_time: '07:35:00' }),
      entry('ERG', { start_time: '13:30:00' }),
      entry('Später', { date: '2026-12-15' }),
      entry('Erledigt', { date: '2026-12-09', done: true }),
      entry('Aufgabe', { date: '2026-12-09', category: 'aufgabe' }),
    ]
    expect(nextTestDay(entries, '2026-12-08').map((e) => e.title)).toEqual(['Franz', 'Mathe', 'ERG'])
  })

  it('ab "from" inklusive, leer ohne Test', () => {
    expect(nextTestDay([entry('Heute', { date: '2026-12-08' })], '2026-12-08').map((e) => e.title)).toEqual(['Heute'])
    expect(nextTestDay([entry('Heute', { date: '2026-12-08' })], '2026-12-09')).toEqual([])
  })
})
