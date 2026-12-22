// Datei-Anhang: Scheitert das Anlegen der Zeile, bleibt die hochgeladene Datei liegen (die Aufräum-Liste prüft später).
import { expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({ upload: vi.fn(async () => ({ error: null })), remove: vi.fn(async () => ({ error: null })) }))
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u' } } } }) },
    storage: { from: () => storage },
    from: () => ({ upsert: async () => ({ error: { message: 'TypeError: Failed to fetch' } }) }),
  },
}))
const { addAttachment } = await import('../src/data/api/attachments')

it('löscht die Datei nicht, wenn nur die Antwort auf die Zeile verloren ging (K1)', async () => {
  const file = new File(['x'], 'blatt.pdf', { type: 'application/pdf' })
  await expect(addAttachment('e1', { id: 'a1', kind: 'file', file, name: 'blatt.pdf' })).rejects.toMatchObject({ message: expect.stringMatching(/Failed to fetch/) })
  expect(storage.upload).toHaveBeenCalledTimes(1)
  expect(storage.remove).not.toHaveBeenCalled()
})
