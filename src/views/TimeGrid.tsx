// Zeitraster 0–24 Uhr für die Wochen- und die Tagesansicht.
//
// Aufbau (ein einziger Scroll-Bereich, damit Kopfzeile und Raster beim Wischen zusammenbleiben):
//   ┌──────┬────────┬────────┬───
//   │      │ Mo 19  │ Di 20  │      ← Kopfzeile (bleibt oben kleben)
//   │ ganz │ 🏖️ …   │ 📝 …   │      ← Ferien/freie Tage und ganztägige Einträge
//   ├──────┼────────┼────────┼───
//   │ 07:00│ ▓▓▓▓   │ ////   │      ← Einträge (gefüllt) und Lernblöcke (gestreift)
//   │ 08:00│        │ ─────● │      ← rote Linie = jetzt

import { useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react'
import { useClock } from '../components/useClock'
import { useData } from '../data/DataProvider'
import { CATEGORIES, blockTerms, entryColor } from '../lib/categories'
import { formatWeekday, minutesToTime, timeToMinutes, todayKey, type DateKey } from '../lib/dates'
import { entryCovers } from '../lib/grouping'
import { MINUTES_PER_DAY, clipToDay, layoutDay, tappedSlot } from '../lib/layout'
import { PERIOD_KINDS, periodsByDay } from '../lib/periods'
import type { Entry, StudyBlock } from '../types'
import { InlineIcon } from '../components/Icon'

const HOUR_HEIGHT = 48 // Pixel pro Stunde
const PX_PER_MIN = HOUR_HEIGHT / 60
const SLOT_MINUTES = 30 // Antippen einer freien Stelle rundet auf halbe Stunden ab

interface GridItem {
  key: string
  kind: 'entry' | 'study'
  entry: Entry
  block?: StudyBlock
  start: number
  end: number
}

/** Aktuelle Uhrzeit in Minuten seit Mitternacht (für die rote Linie) */
const minutesOfDay = (ms: number) => {
  const d = new Date(ms)
  return d.getHours() * 60 + d.getMinutes()
}

/** iPhone-Woche: so viele ganztägige Zeilen pro Tag, dann «+N» */
const ALL_DAY_SHOWN = 2

export function TimeGrid({
  days,
  entries,
  blocks,
  onOpenEntry,
  onOpenBlock,
  onCreateAt,
  onOpenDay,
  onOpenPeriod,
  compact = false,
}: {
  compact?: boolean // iPhone: alle Tage passen auf die Breite (kein waagrechtes Scrollen, das das Wischen blockiert)
  days: DateKey[]
  entries: Entry[] // bereits gefiltert
  blocks: StudyBlock[] // bereits gefiltert
  onOpenEntry: (entryId: string) => void
  onOpenBlock: (blockId: string) => void // Lernblock angetippt → Menü zum Abhaken
  onCreateAt: (date: DateKey, time: string) => void
  onOpenDay?: (date: DateKey) => void
  onOpenPeriod: (periodId: string) => void
}) {
  const { subjectById, entryById, periods } = useData()
  const today = todayKey()
  const now = useClock(minutesOfDay)
  const scrollRef = useRef<HTMLDivElement>(null)

  const colorOf = (e: Entry) => entryColor(e, subjectById)

  // Pro Tag: ganztägige Einträge und platzierte Blöcke berechnen
  const columns = useMemo(
    () =>
      days.map((day) => {
        const allDay = entries.filter((e) => entryCovers(e, day) && !e.start_time)
        const items: GridItem[] = []
        for (const e of entries) {
          if (e.date !== day || !e.start_time) continue
          const start = timeToMinutes(e.start_time)
          const end = e.end_time ? timeToMinutes(e.end_time) : Math.min(start + 60, MINUTES_PER_DAY)
          items.push({ key: e.id, kind: 'entry', entry: e, start, end })
        }
        for (const b of blocks) {
          const entry = entryById.get(b.entry_id)
          const span = entry && clipToDay(new Date(b.starts_at), new Date(b.ends_at), day)
          if (span) items.push({ key: `${b.id}-${day}`, kind: 'study', entry, block: b, ...span })
        }
        return { day, allDay, items: layoutDay(items) }
      }),
    [days, entries, blocks, entryById],
  )
  const periodsOn = useMemo(() => periodsByDay(periods, days), [periods, days])

  // Beim Öffnen zur aktuellen Uhrzeit (wenn heute sichtbar) bzw. zu 7 Uhr scrollen.
  // Absichtlich nur beim Wechsel des Zeitraums – nicht jede Minute, wenn sich "now" ändert.
  const firstDay = days[0]
  useLayoutEffect(() => {
    const target = days.includes(today) ? Math.max(0, now - 60) : 7 * 60
    // etwas Luft, damit die Stundenzahl oben nicht unter der Kopfzeile verschwindet
    scrollRef.current?.scrollTo({ top: Math.max(0, target - 15) * PX_PER_MIN })
  }, [firstDay, days.length])

  function handleColumnClick(day: DateKey, e: MouseEvent<HTMLDivElement>) {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top
    onCreateAt(day, minutesToTime(tappedSlot(y / PX_PER_MIN, SLOT_MINUTES)))
  }

  // narrow = mehrere Tage auf dem iPhone: schmale Spalten, kleinere Schrift
  const narrow = compact && days.length > 1
  const gridCols = { gridTemplateColumns: `${narrow ? '2rem' : '3.5rem'} repeat(${days.length}, minmax(0, 1fr))` }
  // Mindestbreite der Woche: schmal genug, dass sie auch im iPad-Hochformat (neben der Leiste links, ab
  // ca. 618 px) ohne waagrechtes Scrollen hineinpasst – sonst gehört jede Wischgeste dem Scrollen.
  const minWidth = days.length > 1 && !compact ? 'min-w-[36rem]' : ''

  return (
    <div ref={scrollRef} className={`h-full overscroll-contain ${compact ? 'overflow-x-hidden overflow-y-auto' : 'overflow-auto'}`}>
      {/* iPhone: unten Platz, damit die letzten Stunden nicht unter der schwebenden Leiste liegen */}
      <div className={`${minWidth} pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0`}>
        {/* Kopfzeile mit Tagen und ganztägigen Einträgen */}
        <div
          className="sticky top-0 z-20 grid border-b border-slate-200 bg-(--surface) dark:border-slate-800"
          style={gridCols}
        >
          {/* Tagesansicht auf dem iPhone: Datum steht schon im Titel → Zeile weglassen */}
          {!(compact && days.length === 1) && <div className="sticky left-0 z-10 bg-(--surface)" />}
          {!(compact && days.length === 1) && columns.map(({ day }) => {
            const isToday = day === today
            return (
              <button
                key={day}
                className={`flex min-h-11 min-w-0 items-center justify-center border-l border-slate-200 py-1 text-sm dark:border-slate-800 ${
                  narrow ? 'flex-col gap-0' : 'gap-1.5'
                }`}
                disabled={!onOpenDay}
                onClick={() => onOpenDay?.(day)}
              >
                <span className={`text-slate-500 ${narrow ? 'text-[11px] leading-tight' : ''}`}>{formatWeekday(day)}</span>
                <span
                  className={`flex items-center justify-center rounded-full font-semibold ${narrow ? 'h-7 w-7' : 'h-8 min-w-8'} ${
                    isToday ? 'today-dot' : ''
                  }`}
                >
                  {Number(day.slice(8))}
                </span>
              </button>
            )
          })}
          <div
            className="sticky left-0 z-10 flex items-start justify-end bg-(--surface) py-1 pr-1 text-right text-[10px] leading-tight text-slate-500"
            title="ganztägig"
          >
            {narrow ? '' : <span className="hyphens-auto" lang="de">ganz&shy;tägig</span>}
          </div>
          {columns.map(({ day, allDay }) => {
            // iPhone-Woche: höchstens ALL_DAY_SHOWN Zeilen, der Rest als «+N» (öffnet den Tag). Sonst wächst
            // die Kopfzeile, die oben stehen bleibt, und verdeckt die Einträge mit Uhrzeit darunter.
            const periodsHere = periodsOn.get(day) ?? []
            const total = periodsHere.length + allDay.length
            const room = narrow && total > ALL_DAY_SHOWN ? ALL_DAY_SHOWN - 1 : Infinity
            const shownPeriods = periodsHere.slice(0, room)
            const shownAllDay = allDay.slice(0, Math.max(0, room - shownPeriods.length))
            const hidden = total - shownPeriods.length - shownAllDay.length
            return (
            <div key={day} className={`min-h-9 min-w-0 border-l border-slate-200 dark:border-slate-800 ${narrow ? 'space-y-0.5 p-0.5' : 'space-y-1 p-1'}`}>
              {shownPeriods.map((p) => (
                <button
                  key={p.id}
                  className={`block w-full truncate rounded-full text-left font-semibold ${narrow ? 'px-1 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'}`}
                  style={{ background: `color-mix(in srgb, ${PERIOD_KINDS[p.kind].color} 28%, transparent)` }}
                  title={`${PERIOD_KINDS[p.kind].label}: ${p.name}`}
                  onClick={() => onOpenPeriod(p.id)}
                >
                  <InlineIcon name={PERIOD_KINDS[p.kind].icon} />
                  {!narrow && p.name}
                </button>
              ))}
              {shownAllDay.map((e) => (
                <button
                  key={e.id}
                  className={`w-full rounded-md text-left font-medium ${
                    // line-clamp braucht seine eigene Anzeigeart: zusammen mit «block» wuchs der Titel unbegrenzt
                    narrow ? 'line-clamp-2 px-0.5 py-0.5 text-[10px] leading-tight break-words hyphens-auto' : 'block truncate px-1.5 py-1 text-xs'
                  } ${
                    e.done ? 'line-through opacity-50' : ''
                  }`}
                  style={{
                    background: `color-mix(in srgb, ${colorOf(e)} 22%, transparent)`,
                    borderLeft: `3px solid ${colorOf(e)}`,
                  }}
                  lang="de"
                  onClick={() => onOpenEntry(e.id)}
                >
                  {!narrow && <InlineIcon name={CATEGORIES[e.category].icon} />}
                  {e.title}
                </button>
              ))}
              {hidden > 0 && (
                <button
                  className="block w-full rounded-md px-0.5 py-0.5 text-left text-[10px] font-semibold text-slate-500"
                  aria-label={`${hidden} weitere ganztägige Einträge, Tag öffnen`}
                  disabled={!onOpenDay}
                  onClick={() => onOpenDay?.(day)}
                >
                  +{hidden}
                </button>
              )}
            </div>
            )
          })}
        </div>

        {/* Raster 0–24 Uhr */}
        <div className="grid" style={{ ...gridCols, height: MINUTES_PER_DAY * PX_PER_MIN }}>
          <div className="sticky left-0 z-10 bg-(--surface)">
            {Array.from({ length: 24 }, (_, h) => (
              <div
                key={h}
                className={`relative text-right text-slate-500 ${narrow ? 'pr-0.5 text-[10px]' : 'pr-1 text-[11px]'}`}
                style={{ height: HOUR_HEIGHT }}
              >
                {h > 0 && <span className="relative -top-2">{String(h).padStart(2, '0')}{narrow ? '' : ':00'}</span>}
              </div>
            ))}
          </div>

          {columns.map(({ day, items }) => (
            <div
              key={day}
              // Heute: Spalte leicht in der Akzentfarbe getönt
              className={`hour-lines relative border-l border-slate-200 dark:border-slate-800 ${day === today ? 'bg-(--accent)/6' : ''}`}
              style={{ ['--hour-height' as string]: `${HOUR_HEIGHT}px` }}
              onClick={(e) => handleColumnClick(day, e)}
            >
              {items.map((it) => {
                const color = colorOf(it.entry)
                const done = it.kind === 'study' ? it.block!.done : it.entry.done
                const height = Math.max(it.end - it.start, 20) * PX_PER_MIN
                return (
                  <button
                    key={it.key}
                    className={`absolute flex flex-col items-stretch justify-start overflow-hidden text-left leading-tight ${
                      narrow ? 'rounded px-0.5 py-0.5 text-[10px] break-words hyphens-auto' : 'rounded-md px-1.5 py-0.5 text-xs'
                    } ${
                      it.kind === 'study' ? 'study-stripes border border-dashed' : ''
                    } ${done ? 'opacity-50' : ''}`}
                    style={{
                      top: it.start * PX_PER_MIN + 1,
                      height: height - 2,
                      left: `calc(${(it.column / it.columns) * 100}% + ${narrow ? 1 : 2}px)`,
                      width: `calc(${100 / it.columns}% - ${narrow ? 2 : 4}px)`,
                      ['--c' as string]: color,
                      borderColor: it.kind === 'study' ? color : undefined,
                      background: it.kind === 'entry' ? `color-mix(in srgb, ${color} 25%, transparent)` : undefined,
                      borderLeft: it.kind === 'entry' ? `${narrow ? 2 : 3}px solid ${color}` : undefined,
                    }}
                    onClick={(e) => {
                      e.stopPropagation() // sonst würde zusätzlich "Neuer Eintrag" aufgehen
                      if (it.kind === 'study') onOpenBlock(it.block!.id)
                      else onOpenEntry(it.entry.id)
                    }}
                  >
                    <div className={`font-semibold ${done ? 'line-through' : ''}`} lang="de">
                      {it.kind === 'study' ? <InlineIcon name="book" /> : !narrow && <InlineIcon name={CATEGORIES[it.entry.category].icon} />}
                      {it.kind === 'study' && !narrow ? `${blockTerms(it.entry.category).prefix}: ${it.entry.title}` : it.entry.title}
                    </div>
                    {height >= 32 && !narrow && (
                      <div className="text-slate-600 dark:text-slate-300">
                        {minutesToTime(it.start)}–{it.end === MINUTES_PER_DAY ? '24:00' : minutesToTime(it.end)}
                      </div>
                    )}
                  </button>
                )
              })}

              {/* Linie der aktuellen Uhrzeit mit kleiner Sonne (Aussehen: .now-line in sunset.css) */}
              {day === today && (
                <div className="pointer-events-none absolute right-0 left-0 z-10" style={{ top: now * PX_PER_MIN }}>
                  <div className="now-line h-0.5" />
                  <div className="now-dot absolute -top-1.5 -left-2 h-3.5 w-3.5 rounded-full" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
