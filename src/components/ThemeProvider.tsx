import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { applyTheme, isDark, loadMode, saveMode, skyOf, systemPrefersDark, type Sky, type ThemeMode } from '../lib/theme'
import { useClock } from './useClock'

interface ThemeState {
  mode: ThemeMode
  dark: boolean // tatsächlich dunkel (Modus + Systemeinstellung)
  sky: Sky // Tageszeit des Himmels im Hintergrund
  setMode: (m: ThemeMode) => void
}

const ThemeContext = createContext<ThemeState | null>(null)

const skyNow = (ms: number) => skyOf(new Date(ms).getHours())

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(loadMode)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)
  const sky = useClock(skyNow) // wechselt auch bei offener App (Morgen → Tag → Abend → Nacht)

  // Systemeinstellung (hell/dunkel) live verfolgen – wichtig für "Automatisch"
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const dark = isDark(mode, systemDark)
  useEffect(() => {
    applyTheme(dark, sky)
    saveMode(mode)
  }, [mode, dark, sky])

  return <ThemeContext.Provider value={{ mode, dark, sky, setMode: setModeState }}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme ausserhalb von ThemeProvider')
  return ctx
}
