// Übernimmt Hell/Dunkel aus den geräteübergreifenden Einstellungen (z. B. auf dem iPad auf "Dunkel"
// gestellt → das Handy wechselt beim nächsten Laden auch). Zeigt selbst nichts an.

import { useEffect } from 'react'
import { useData } from '../data/DataProvider'
import { MODE_NAMES, type ThemeMode } from '../lib/theme'
import { useTheme } from './ThemeProvider'

export function ThemeSync() {
  const { prefs } = useData()
  const { mode, setMode } = useTheme()

  // Nur reagieren, wenn sich die Einstellung ändert (nicht bei jeder lokalen Umstellung)
  useEffect(() => {
    const m = prefs.themeMode as ThemeMode | undefined
    if (m && MODE_NAMES.includes(m) && m !== mode) setMode(m)
  }, [prefs.themeMode])

  return null
}
