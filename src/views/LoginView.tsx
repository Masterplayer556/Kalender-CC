import { useState, type CSSProperties, type FormEvent } from 'react'
import { useAuth } from '../data/AuthProvider'
import { Icon } from '../components/Icon'
import { friendlyError } from '../lib/supabase'

export function LoginView() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password)
      } else {
        const { needsConfirmation } = await signUp(email.trim(), password)
        if (needsConfirmation) {
          setMessage({ kind: 'info', text: 'Fast geschafft! Bitte öffne den Bestätigungslink in deiner E-Mail und melde dich dann an.' })
          setMode('login')
        }
      }
    } catch (err) {
      setMessage({ kind: 'error', text: friendlyError(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-root items-center justify-center overflow-y-auto p-4">
      <form onSubmit={handleSubmit} className="tile w-full max-w-sm overflow-hidden">
        {/* Kopf: kleine Abendsonne mit Strahlen (gleiche Gestaltung wie die grosse Kachel in "Heute") */}
        <div
          className="tile-hero hero-sun m-1.5 min-h-[168px] rounded-[calc(var(--r-tile)-6px)]! p-5"
          style={{ '--sun-x': 'calc(100% - 62px)', '--sun-y': '58px', '--sun-r': '34px', '--sun-opacity': 0.92 } as CSSProperties}
        >
          <Icon name="calendar" className="h-7 w-7 opacity-90" strokeWidth={2.2} />
          <h1 className="display mt-6 text-[40px]">Kalender</h1>
          <p className="serif mt-1 text-xl leading-tight opacity-95">Tests, Aufgaben und Lernzeiten im Blick.</p>
        </div>
        <div className="space-y-4 p-6 pt-4">
        <p className="eyebrow">{mode === 'login' ? 'Bitte anmelden' : 'Neues Konto erstellen'}</p>
        <div>
          <label className="label" htmlFor="email">E-Mail</label>
          <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">Passwort</label>
          <input
            id="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={6}
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {message && (
          <p
            role={message.kind === 'error' ? 'alert' : 'status'}
            className={`rounded-xl p-3 text-sm ${
              message.kind === 'error'
                ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                : 'bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
            }`}
          >
            {message.text}
          </p>
        )}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? 'Bitte warten …' : mode === 'login' ? 'Anmelden' : 'Konto erstellen'}
        </button>
        <button
          type="button"
          className="btn w-full text-sm text-blue-700 dark:text-blue-300"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login')
            setMessage(null)
          }}
        >
          {mode === 'login' ? 'Noch kein Konto? Konto erstellen' : 'Schon ein Konto? Anmelden'}
        </button>
        </div>
      </form>
    </div>
  )
}
