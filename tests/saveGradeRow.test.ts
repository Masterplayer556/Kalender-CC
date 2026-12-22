// Neue Note mit id vom Gerät: zweiter Versuch (id gibt es schon) oder Test hat schon eine andere Note?
import { beforeEach, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ insertError: null as object | null, updates: 0 }))
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    from: () => ({
      insert: async () => ({ error: db.insertError }),
      update: () => ({ eq: () => ({ select: async () => ({ data: ++db.updates ? [{ id: 'g1' }] : [], error: null }) }) }),
    }),
  },
}))
const { saveGradeRow } = await import('../src/data/api/grades')
const note = { subject_id: 's1', title: 'Test', date: '2026-12-10', grade: 5, weight: 1, entry_id: 'e1' }

beforeEach(() => {
  db.updates = 0
})

it('zweiter Versuch: aktualisiert statt doppelt anzulegen', async () => {
  db.insertError = { code: '23505', message: 'duplicate key value violates unique constraint "grades_pkey"' }
  expect(await saveGradeRow('g1', true, note)).toBe('saved')
  expect(db.updates).toBe(1)
})

it('Test hat schon eine Note: Fehler weitergeben, nicht als «gibt es nicht mehr» melden (KA-B4)', async () => {
  db.insertError = { code: '23505', message: 'grades_entry_unique: Dieser Test hat schon eine Note' }
  await expect(saveGradeRow('g1', true, note)).rejects.toMatchObject({ message: expect.stringMatching(/grades_entry_unique/) })
  expect(db.updates).toBe(0)
})
