// «Rückgängig» nach dem Löschen: ein einziger Aufruf (restore_entry, Migration 017) statt mehrerer Anfragen.
import { beforeEach, expect, it, vi } from 'vitest'
import type { Entry, StudyBlock } from '../src/types'

const db = vi.hoisted(() => ({ rpc: vi.fn(), inserts: [] as string[] }))
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    rpc: db.rpc,
    from: (table: string) => ({
      insert: async () => {
        db.inserts.push(table)
        return { error: null }
      },
    }),
  },
}))
const { restoreEntry } = await import('../src/data/api/entries')

const entry = { id: 'e1', user_id: 'u', title: 'Test', category: 'test', subject_id: 's1', date: '2026-12-20', end_date: null,
  start_time: null, end_time: null, notes: null, done: false, created_at: '2026-12-01T10:00:00Z', updated_at: '' } as Entry
const block = { id: 'b1', user_id: 'u', entry_id: 'e1', starts_at: '2026-12-18T16:00:00Z', ends_at: '2026-12-18T17:00:00Z', done: true } as StudyBlock

beforeEach(() => {
  db.rpc.mockReset()
  db.inserts = []
})

it('stellt Eintrag, Lernzeiten und Noten-Verknüpfung in einem Aufruf wieder her', async () => {
  db.rpc.mockResolvedValue({ data: null, error: null })
  await restoreEntry(entry, [block], [], ['g1'])
  expect(db.rpc).toHaveBeenCalledTimes(1)
  const [name, args] = db.rpc.mock.calls[0]!
  expect(name).toBe('restore_entry')
  expect(args.p_entry).toMatchObject({ id: 'e1', subject_id: 's1', multi_grade: false })
  expect(args.p_blocks).toEqual([{ id: 'b1', starts_at: block.starts_at, ends_at: block.ends_at, done: true }])
  expect(args.p_grade_ids).toEqual(['g1'])
  expect(db.inserts).toEqual([])
})

it('schaltet «für mehrere Noten» ein, wenn mehrere Noten zurückkommen (KA-B5)', async () => {
  db.rpc.mockResolvedValue({ data: null, error: null })
  await restoreEntry({ ...entry, multi_grade: false }, [], [], ['g1', 'g2'])
  expect(db.rpc.mock.calls[0]![1].p_entry.multi_grade).toBe(true)
})

it('fällt ohne Migration 017 auf die einzelnen Schritte zurück', async () => {
  db.rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'unknown function' } })
  await restoreEntry(entry, [block])
  expect(db.inserts).toEqual(['entries', 'study_blocks'])
})
