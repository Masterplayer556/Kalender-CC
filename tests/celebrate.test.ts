import { describe, expect, it } from 'vitest'
import { justCompleted, studyState } from '../src/lib/celebrate'
import type { Entry, StudyBlock } from '../src/types'

const entry = (id: string, over: Partial<Entry> = {}): Entry => ({
  id,
  user_id: 'u',
  title: id,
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
  ...over,
})
const block = (id: string, entryId: string, done: boolean): StudyBlock => ({
  id,
  user_id: 'u',
  entry_id: entryId,
  starts_at: '2026-12-05T16:00:00Z',
  ends_at: '2026-12-05T17:00:00Z',
  done,
})

describe('studyState', () => {
  it('nur kommende Tests mit Lernzeiten', () => {
    const entries = [entry('t1'), entry('alt', { date: '2026-11-01' }), entry('ohne'), entry('a', { category: 'aufgabe' })]
    const blocks = new Map([
      ['t1', [block('b1', 't1', true), block('b2', 't1', false)]],
      ['alt', [block('b3', 'alt', true)]],
      ['a', [block('b4', 'a', true)]],
    ])
    expect(studyState(entries, blocks, '2026-12-04')).toEqual(new Map([['t1', false]]))
  })
  it('alle erledigt → true', () => {
    const blocks = new Map([['t1', [block('b1', 't1', true), block('b2', 't1', true)]]])
    expect(studyState([entry('t1')], blocks, '2026-12-04').get('t1')).toBe(true)
  })
})

describe('justCompleted', () => {
  it('meldet den Wechsel von offen zu fertig', () => {
    expect(justCompleted(new Map([['t1', false]]), new Map([['t1', true]]))).toEqual(['t1'])
  })
  it('nichts, wenn er schon vorher fertig war oder neu dazukommt', () => {
    expect(justCompleted(new Map([['t1', true]]), new Map([['t1', true]]))).toEqual([])
    expect(justCompleted(new Map(), new Map([['t2', true]]))).toEqual([])
  })
  it('nichts, wenn eine Lernzeit wieder geöffnet wird', () => {
    expect(justCompleted(new Map([['t1', true]]), new Map([['t1', false]]))).toEqual([])
  })
})
