// Offline-Haken nachsenden: Kam ein früherer Versuch schon an (Antwort verloren), ist das kein Konflikt.
import { expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ updated: [] as { id: string }[], serverDone: true as boolean | null }))
vi.mock('../src/lib/supabase', () => {
  const chain = (result: () => unknown) => {
    const q: Record<string, unknown> = {}
    for (const m of ['update', 'eq', 'lte', 'select']) q[m] = () => q
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve(result()).then(ok)
    q.maybeSingle = async () => ({ data: db.serverDone === null ? null : { done: db.serverDone }, error: null })
    return q
  }
  return { supabase: { from: () => chain(() => ({ data: db.updated, error: null })) } }
})
const { setDoneIfUnchanged } = await import('../src/data/api/entries')

it('übernommen, wenn der Haken auf dem Server schon so steht', async () => {
  db.updated = []
  db.serverDone = true
  expect(await setDoneIfUnchanged('entries', 'e1', true, '2026-12-17T10:00:00Z')).toBe(true)
})

it('entfallen, wenn der Server einen anderen Stand hat oder die Zeile fehlt', async () => {
  db.updated = []
  db.serverDone = false
  expect(await setDoneIfUnchanged('entries', 'e1', true, '2026-12-17T10:00:00Z')).toBe(false)
  db.serverDone = null
  expect(await setDoneIfUnchanged('entries', 'e1', true, '2026-12-17T10:00:00Z')).toBe(false)
})
