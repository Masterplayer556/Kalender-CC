// @vitest-environment jsdom
// Abmelden: nur dieses Gerät, und wartende Offline-Änderungen gehen nur beim bewussten Abmelden verloren.
import './dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { useEffect } from 'react'

const h = vi.hoisted(() => ({
  listener: null as null | ((e: string, s: unknown) => void),
  signOut: vi.fn(async (_opts?: unknown) => ({ error: null })),
}))
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'u' } } } }),
      onAuthStateChange: (cb: (e: string, s: unknown) => void) => {
        h.listener = cb
        return { data: { subscription: { unsubscribe() {} } } }
      },
      signOut: h.signOut,
    },
  },
}))
const { AuthProvider, useAuth } = await import('../src/data/AuthProvider')

const OUTBOX = 'kalender-pref:outbox:u'
const SNAPSHOT = 'kalender-cache:u'

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(OUTBOX, JSON.stringify([{ kind: 'entryDone', key: 'k', id: 'e1', done: true, at: 1 }]))
  localStorage.setItem(SNAPSHOT, '{}')
  h.signOut.mockClear()
})

it('behält wartende Offline-Änderungen, wenn die Anmeldung von selbst abläuft', async () => {
  render(<AuthProvider><div /></AuthProvider>)
  await act(async () => {})
  await act(async () => h.listener!('SIGNED_OUT', null))
  expect(localStorage.getItem(SNAPSHOT)).toBeNull()
  expect(localStorage.getItem(OUTBOX)).not.toBeNull()
})

it('meldet beim bewussten Abmelden nur dieses Gerät ab und löscht die Warteschlange', async () => {
  let signOut: () => Promise<void> = async () => {}
  function Grab() {
    const auth = useAuth()
    useEffect(() => {
      signOut = auth.signOut
    })
    return null
  }
  render(<AuthProvider><Grab /></AuthProvider>)
  await act(async () => {})
  await act(async () => h.listener!('SIGNED_IN', { user: { id: 'u' } }))
  await act(async () => signOut())
  expect(h.signOut).toHaveBeenCalledWith({ scope: 'local' })
  expect(localStorage.getItem(OUTBOX)).toBeNull()
})
