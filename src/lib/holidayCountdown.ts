// Countdown der Ferien-Kachel auf die Sekunde: Welche Ferien (die nächsten oder selbst gewählte) und ab
// welchem Moment sie zählen (z. B. Freitag 15:10 nach der letzten Lektion statt Mitternacht des ersten Tags).
// Die Wahl ist eine Einstellung, die auf allen Geräten gleich ist (syncedPrefs "holidayCountdown").

import { comparePeriods } from './periods'
import { addDays, parseDateKey, type DateKey } from './dates'
import type { Period } from '../types'

export interface HolidayCountdownPref {
  /** gewählte Ferien; null = automatisch die nächsten */
  periodId: string | null
  /** pro Ferien der Moment, ab dem sie zählen: "JJJJ-MM-TTTHH:MM" (Ortszeit) */
  times: Record<string, string>
}

export const EMPTY_COUNTDOWN: HolidayCountdownPref = { periodId: null, times: {} }

/** Einstellung aus dem Speicher – fehlende oder kaputte Teile fallen auf "automatisch" zurück. */
export function asCountdownPref(value: unknown): HolidayCountdownPref {
  if (!value || typeof value !== 'object') return EMPTY_COUNTDOWN
  const v = value as Partial<HolidayCountdownPref>
  const times: Record<string, string> = {}
  if (v.times && typeof v.times === 'object') {
    for (const [id, at] of Object.entries(v.times)) if (typeof at === 'string' && isLocalDateTime(at)) times[id] = at
  }
  return { periodId: typeof v.periodId === 'string' ? v.periodId : null, times }
}

const isLocalDateTime = (s: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)

/** Ferien, die noch nicht begonnen haben, nach Beginn sortiert (Auswahl im Dialog). */
export function upcomingFerien(periods: Period[], today: DateKey): Period[] {
  return periods.filter((p) => p.kind === 'ferien' && p.start_date > today).sort(comparePeriods)
}

/** Die gewählten Ferien, solange sie noch bevorstehen – sonst null (dann gelten die nächsten). */
export function chosenFerien(periods: Period[], today: DateKey, pref: HolidayCountdownPref): Period | null {
  if (!pref.periodId) return null
  return upcomingFerien(periods, today).find((p) => p.id === pref.periodId) ?? null
}

/** "JJJJ-MM-TTTHH:MM" (Ortszeit) → ms seit 1970 */
export function localDateTimeMs(at: string): number {
  const [d, t] = at.split('T')
  const [y, m, day] = d.split('-').map(Number)
  const [h, min] = t.split(':').map(Number)
  return new Date(y, m - 1, day, h, min).getTime()
}

/** Ab wann die Ferien zählen: eingestellter Moment oder Mitternacht des ersten Ferientags. */
export function countdownTarget(period: Period, pref: HolidayCountdownPref): { at: string; custom: boolean } {
  const custom = pref.times[period.id]
  return custom ? { at: custom, custom: true } : { at: `${period.start_date}T00:00`, custom: false }
}

export interface Remaining {
  days: number
  hours: number
  minutes: number
  seconds: number
}

/** Restzeit in Tage/Stunden/Minuten/Sekunden (nie negativ). */
export function splitRemaining(ms: number): Remaining {
  const s = Math.max(0, Math.floor(ms / 1000))
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  }
}

/** Vorschlag für den Beginn: letzter Wochentag (Mo–Fr) vor dem ersten Ferientag – meist der letzte Schultag. */
export function lastWeekdayBefore(start: DateKey): DateKey {
  let day = addDays(start, -1)
  while ([0, 6].includes(parseDateKey(day).getDay())) day = addDays(day, -1)
  return day
}
