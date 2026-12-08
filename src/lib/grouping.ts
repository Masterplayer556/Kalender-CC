// Gruppierung der Liste "Als Nächstes".

import { addDays, daysBetween, startOfWeek, type DateKey } from './dates'
import type { Entry } from '../types'

export type UpcomingGroup = 'Heute' | 'Morgen' | 'Diese Woche' | 'Später'

export const GROUP_ORDER: UpcomingGroup[] = ['Heute', 'Morgen', 'Diese Woche', 'Später']

/**
 * In welche Gruppe gehört ein Eintrag mit Datum `date`, wenn heute `today` ist?
 * Wird nur für heutige und zukünftige Daten aufgerufen (date >= today).
 */
export function groupFor(today: DateKey, date: DateKey): UpcomingGroup {
  const diff = daysBetween(today, date)
  if (diff === 0) return 'Heute'
  if (diff === 1) return 'Morgen'
  if (date <= addDays(startOfWeek(today), 6)) return 'Diese Woche'
  return 'Später'
}

/** Letzter Tag eines Eintrags (bei eintägigen = sein Datum) */
export function entryEnd(entry: Pick<Entry, 'date' | 'end_date'>): DateKey {
  return entry.end_date ?? entry.date
}

/** Findet der Eintrag an diesem Tag statt? (mehrtägige an jedem ihrer Tage) */
export function entryCovers(entry: Pick<Entry, 'date' | 'end_date'>, day: DateKey): boolean {
  return entry.date <= day && day <= entryEnd(entry)
}

/** Sortiert Einträge chronologisch: nach Datum, dann Uhrzeit (ganztägige zuerst), dann Titel. */
export function compareEntries(a: Entry, b: Entry): number {
  return (
    a.date.localeCompare(b.date) ||
    (a.start_time ?? '').localeCompare(b.start_time ?? '') ||
    a.title.localeCompare(b.title, 'de')
  )
}

/**
 * Alle offenen Tests am nächsten Testtag (ab "from", inklusive), chronologisch.
 * Stehen drei Tests am gleichen Tag an, kommen alle drei – nicht nur der erste.
 */
export function nextTestDay(entries: Entry[], from: DateKey): Entry[] {
  const open = entries.filter((e) => e.category === 'test' && e.date >= from && !e.done).sort(compareEntries)
  return open.filter((e) => e.date === open[0]?.date)
}

/**
 * Kommende Einträge (ab heute), chronologisch sortiert und gruppiert.
 * Mehrtägige, die schon begonnen haben und noch laufen, stehen unter "Heute".
 * Leere Gruppen werden weggelassen.
 */
export function groupUpcoming(
  entries: Entry[],
  today: DateKey,
  showDone: boolean,
): { group: UpcomingGroup; entries: Entry[] }[] {
  const upcoming = entries
    .filter((e) => entryEnd(e) >= today && (showDone || !e.done))
    .sort(compareEntries)

  const byGroup = new Map<UpcomingGroup, Entry[]>()
  for (const entry of upcoming) {
    const g = groupFor(today, entry.date < today ? today : entry.date)
    byGroup.set(g, [...(byGroup.get(g) ?? []), entry])
  }
  return GROUP_ORDER.filter((g) => byGroup.has(g)).map((g) => ({ group: g, entries: byGroup.get(g)! }))
}
