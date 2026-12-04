// Erscheinungsbild: Das Design heisst "Sunset" (warm, farbige Kacheln, grosse Zahlen, Sonne) und gibt es
// hell und dunkel. Gespeichert wird der Modus auf diesem Gerät (localStorage) und geräteübergreifend
// (Einstellung "themeMode", siehe ThemeSync).
//
// Umgesetzt über zwei Angaben auf <html>:
//   class="dark"                               → Dunkelmodus (Tailwind-Variante "dark:")
//   data-sky="morning|day|evening|night"       → Himmel im Hintergrund folgt der Tageszeit (styles/sky.css)

import type { IconName } from '../components/Icon'
import { loadPref, removePref, savePref } from './cache'

export type ThemeMode = 'auto' | 'light' | 'dark'

export const MODES: Record<ThemeMode, { label: string; description: string }> = {
  auto: { label: 'Automatisch', description: 'wie das Gerät' },
  light: { label: 'Hell', description: 'Abendsonne' },
  dark: { label: 'Dunkel', description: 'Sternenhimmel' },
}
export const MODE_NAMES = Object.keys(MODES) as ThemeMode[]

/** Tageszeit für den Himmel im Hintergrund */
export type Sky = 'morning' | 'day' | 'evening' | 'night'

/** Morgen 5–10 Uhr, Tag 10–17, Abend 17–21, Nacht 21–5 */
export function skyOf(hour: number): Sky {
  if (hour >= 5 && hour < 10) return 'morning'
  if (hour >= 10 && hour < 17) return 'day'
  if (hour >= 17 && hour < 21) return 'evening'
  return 'night'
}

/** Symbol je Tageszeit: Sonnenaufgang, Sonne, Sonnenuntergang, Mond (Begrüssung, Uhr in der Seitenleiste) */
export const SKY_ICON: Record<Sky, IconName> = { morning: 'sunrise', day: 'sun', evening: 'sunset', night: 'moon' }

/** Hintergrundfarbe hell und dunkel – für die Statusleiste von iOS (meta theme-color). */
const STATUS_BAR = { light: '#fff4ea', dark: '#130910' }

export function loadMode(): ThemeMode {
  removePref('theme') // früher: Wahl zwischen Sunset und Neon – gibt es nicht mehr
  const m = loadPref<string>('themeMode', 'auto')
  return MODE_NAMES.includes(m as ThemeMode) ? (m as ThemeMode) : 'auto'
}
export function saveMode(mode: ThemeMode) {
  savePref('themeMode', mode)
}

export const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches

/** Ergibt der Modus gerade "dunkel"? */
export function isDark(mode: ThemeMode, systemDark: boolean): boolean {
  return mode === 'dark' || (mode === 'auto' && systemDark)
}

/** Hell/Dunkel und Himmel auf <html> anwenden (auch vor dem ersten Zeichnen, damit nichts aufblitzt). */
export function applyTheme(dark: boolean, sky: Sky) {
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.dataset.sky = sky
  root.style.colorScheme = dark ? 'dark' : 'light'
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
  }
  meta.content = STATUS_BAR[dark ? 'dark' : 'light']
}
