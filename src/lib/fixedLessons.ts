// Feste Lernlektionen in der Schule, die man mit einem Tipp als Lernzeit eintragen kann.
// Jeder erfasst seine eigenen unter "Mehr" (syncedPrefs "fixedLessons") – im Code stehen keine Zeiten.

import { addDays, parseDateKey, timeToMinutes, type DateKey } from './dates'
import { periodCovers } from './periods'
import type { Period, StudyBlockInput } from '../types'

export interface FixedLesson {
  label: string // Name auf dem Knopf
  weekday: number // 0 = Sonntag … 6 = Samstag (wie Date.getDay())
  start: string // "HH:MM"
  end: string // "HH:MM"
}

const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

/** Vollständig und Ende nach Start? */
export const isValidLesson = (l: FixedLesson) => l.label.trim() !== '' && timeToMinutes(l.end) > timeToMinutes(l.start)

/** Einstellung aus dem Speicher – fehlende oder kaputte Einträge fallen weg. */
export function asFixedLessons(value: unknown): FixedLesson[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((v: Partial<FixedLesson> | null) => {
    if (!v || typeof v.label !== 'string' || !isTime(v.start) || !isTime(v.end)) return []
    if (!Number.isInteger(v.weekday) || v.weekday! < 0 || v.weekday! > 6) return []
    const lesson = { label: v.label, weekday: v.weekday!, start: v.start, end: v.end }
    return isValidLesson(lesson) ? [lesson] : []
  })
}

/**
 * Nächste feste Lektion, die noch nicht als Lernzeit eingetragen ist. Mehrmals tippen trägt so die Lektion
 * in den folgenden Wochen ein. Übersprungen werden: die heutige Lektion, wenn sie schon begonnen hat
 * (nowMinutes = Minuten seit Mitternacht), und Tage in Ferien, an schulfreien Tagen und im Lager.
 */
export function nextLessonBlock(
  lesson: FixedLesson,
  blocks: StudyBlockInput[],
  today: DateKey,
  nowMinutes = 0,
  periods: Pick<Period, 'start_date' | 'end_date'>[] = [],
): StudyBlockInput {
  let date = addDays(today, (lesson.weekday - parseDateKey(today).getDay() + 7) % 7)
  const skip = (d: DateKey) =>
    (d === today && nowMinutes >= timeToMinutes(lesson.start)) ||
    periods.some((p) => periodCovers(p, d)) ||
    blocks.some((b) => b.date === d && b.start === lesson.start)
  // Höchstens ein Jahr weit suchen (z. B. falls ein Zeitraum versehentlich Jahre dauert)
  for (let i = 0; i < 52 && skip(date); i++) date = addDays(date, 7)
  return { date, start: lesson.start, end: lesson.end, done: false }
}
