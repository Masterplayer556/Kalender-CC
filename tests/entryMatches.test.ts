// Offline gespeicherter Eintrag, Server meldet «neuer»: Kam ein früherer Versuch an (samt Lernzeiten), oder ging
// die Offline-Änderung verloren?
import { beforeEach, expect, it, vi } from 'vitest'
import type { EntryInput } from '../src/types'

const db = vi.hoisted(() => ({ entry: null as object | null, blocks: [] as object[] }))
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    from: (table: string) => ({
      select: () => ({
        eq: () =>
          table === 'entries'
            ? { maybeSingle: async () => ({ data: db.entry, error: null }) }
            : Promise.resolve({ data: db.blocks, error: null }),
      }),
    }),
  },
}))
const { entryMatches } = await import('../src/data/api/entries')

const input: EntryInput = { title: 'Test', category: 'test', subject_id: null, date: '2026-12-20', end_date: null,
  start_time: '08:00', end_time: null, notes: null, done: false, multi_grade: false }
const block = { id: 'b1', starts_at: '2026-12-18T16:00:00.000Z', ends_at: '2026-12-18T17:00:00.000Z', done: false }

beforeEach(() => {
  db.entry = { ...input, start_time: '08:00:00' }
  db.blocks = [{ ...block, starts_at: '2026-12-18T16:00:00+00:00', ends_at: '2026-12-18T17:00:00+00:00' }]
})

it('angekommen: Eintrag und Lernzeiten stehen so auf dem Server', async () => {
  expect(await entryMatches('e1', input, [], [])).toBe(true)
  expect(await entryMatches('e1', input, [block], ['b-weg'])).toBe(true)
})

it('nicht angekommen: Eintrag gleich, aber die Lernzeiten nicht (KA-B2)', async () => {
  expect(await entryMatches('e1', input, [block, { ...block, id: 'b2' }], [])).toBe(false) // hinzugefügt
  expect(await entryMatches('e1', input, [{ ...block, starts_at: '2026-12-18T15:00:00.000Z' }], [])).toBe(false) // verschoben
  expect(await entryMatches('e1', input, [], ['b1'])).toBe(false) // entfernt
  expect(await entryMatches('e1', input, [{ ...block, done: true, done_changed: true }], [])).toBe(false) // abgehakt
})

it('ein nicht geänderter Haken zählt nicht als Unterschied', async () => {
  expect(await entryMatches('e1', input, [{ ...block, done: true }], [])).toBe(true)
})
