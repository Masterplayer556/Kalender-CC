// Senden der Offline-Warteschlange: ein inzwischen gelöschtes Fach verwirft den Eintrag nicht.
import { beforeEach, expect, it, vi } from 'vitest'
import type { SaveEntryOp } from '../src/lib/outbox'

const api = vi.hoisted(() => ({ saveEntryRows: vi.fn(), setDoneIfUnchanged: vi.fn(), entryMatches: vi.fn() }))
vi.mock('../src/data/api', () => api)
const { sendOutboxOp } = await import('../src/data/outboxSync')

const op: SaveEntryOp = {
  kind: 'saveEntry',
  key: 'k',
  at: Date.parse('2026-12-17T10:00:00Z'),
  id: 'e1',
  create: true,
  entry: { title: 'Mathe-Test', category: 'test', subject_id: 's-weg', date: '2026-12-20' } as SaveEntryOp['entry'],
  blocks: [],
  removedBlockIds: [],
}

beforeEach(() => {
  api.saveEntryRows.mockReset()
  api.entryMatches.mockReset()
})

it('speichert ohne Fach, wenn das Fach inzwischen gelöscht wurde', async () => {
  api.saveEntryRows
    .mockRejectedValueOnce(Object.assign(new Error('insert or update on table "entries" violates foreign key constraint'), { code: '23503' }))
    .mockResolvedValueOnce('saved')
  expect(await sendOutboxOp(op)).toBe(true)
  expect(api.saveEntryRows).toHaveBeenCalledTimes(2)
  expect(api.saveEntryRows.mock.calls[1]![1]).toMatchObject({ title: 'Mathe-Test', subject_id: null })
})

it('gibt andere Fehler weiter', async () => {
  api.saveEntryRows.mockRejectedValueOnce(Object.assign(new Error('kaputt'), { code: '23514' }))
  await expect(sendOutboxOp(op)).rejects.toThrow('kaputt')
  expect(api.saveEntryRows).toHaveBeenCalledTimes(1)
})

it('meldet keinen Konflikt, wenn ein früherer Versuch schon ankam (Antwort verloren)', async () => {
  const edit = { ...op, create: false }
  api.saveEntryRows.mockResolvedValueOnce('stale')
  api.entryMatches.mockResolvedValueOnce(true)
  expect(await sendOutboxOp(edit)).toBe(true)
  api.saveEntryRows.mockResolvedValueOnce('stale')
  api.entryMatches.mockResolvedValueOnce(false)
  expect(await sendOutboxOp(edit)).toBe(false) // wirklich anderswo geändert
})
