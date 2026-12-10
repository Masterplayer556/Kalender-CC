// "Heute"-Übersicht: was heute ansteht, die heutigen Lernzeiten, der nächste Test und der Ferien-Countdown.
// Erscheint oben in der Liste und – im iPad-Querformat – als Seitenleiste neben dem Kalender.

import { useClock } from './useClock'
import { useData } from '../data/DataProvider'
import { Icon, InlineIcon } from './Icon'
import { CATEGORIES, blockTerms, entryColor } from '../lib/categories'
import { addDays, blockEndTime, countdown, formatDate, formatTime, formatWeekday, isoToLocal, todayKey, weeksAndDays } from '../lib/dates'
import { compareEntries, entryCovers, nextTestDay } from '../lib/grouping'
import { asCountdownPref, chosenFerien } from '../lib/holidayCountdown'
import { PERIOD_KINDS, holidayStatus } from '../lib/periods'
import type { PeriodRequest } from './PeriodEditor'
import type { Entry, StudyBlock } from '../types'

export function TodayPanel({
  onOpenEntry,
  onOpenBlock,
  onOpenPeriod,
  entries,
  blocks,
}: {
  entries: Entry[] // bereits gefiltert (Filter nach Kategorie und Fach gelten auch hier)
  blocks: StudyBlock[] // bereits gefiltert
  onOpenEntry: (id: string) => void
  onOpenBlock: (blockId: string) => void
  onOpenPeriod: (req: PeriodRequest) => void
}) {
  const { entryById, subjectById, blocksByEntry, periods, periodsMissing, prefs } = useData()
  const today = todayKey()
  const now = new Date(useClock()).toISOString() // aktualisiert sich jede Minute
  const colorOf = (e: Entry) => entryColor(e, subjectById)

  const todayEntries = entries.filter((e) => entryCovers(e, today)).sort(compareEntries)
  const todayBlocks = blocks
    .filter((b) => isoToLocal(b.starts_at).date === today && entryById.has(b.entry_id))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  // Nächste offene Tests ab morgen (heutige stehen schon oben) – bei mehreren am gleichen Tag alle
  const nextTests = nextTestDay(entries, addDays(today, 1))
  const nextTest = nextTests[0] as Entry | undefined
  const nextTestBlocks = nextTest ? (blocksByEntry.get(nextTest.id) ?? []) : []
  // Nächste Lernzeit nach heute, falls heute keine mehr kommt
  const nextBlock = todayBlocks.some((b) => b.ends_at > now)
    ? undefined
    : blocks
        .filter((b) => isoToLocal(b.starts_at).date > today && entryById.has(b.entry_id) && !b.done)
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0]

  const nothingToday = todayEntries.length === 0 && todayBlocks.length === 0
  // gleiche Ferien wie die Ferien-Kachel (dort lassen sich bestimmte Ferien wählen)
  const holiday = holidayStatus(periods, today, chosenFerien(periods, today, asCountdownPref(prefs.holidayCountdown)))

  return (
    <section className="tile-2 space-y-3 p-4">
      <h2 className="section-title">
        Heute <span className="muted text-sm font-semibold tracking-normal normal-case">· {formatWeekday(today, 'long')}, {formatDate(today)}</span>
      </h2>

      {nothingToday && <p className="text-sm text-slate-500">Heute steht nichts an.</p>}

      {holiday && (
        <button
          className="flex w-full items-center gap-2 rounded-xl p-2 text-left"
          style={{
            background: `color-mix(in srgb, ${PERIOD_KINDS.ferien.color} 16%, transparent)`,
          }}
          onClick={() => onOpenPeriod({ periodId: holiday.period.id })}
        >
          <Icon name={PERIOD_KINDS.ferien.icon} className="h-6 w-6 shrink-0" style={{ color: PERIOD_KINDS.ferien.color }} />
          <span className="min-w-0 flex-1">
            {holiday.state === 'during' ? (
              <>
                <span className="block truncate font-medium">{holiday.period.name} – geniessen!</span>
                <span className="block text-xs text-slate-600 dark:text-slate-300">
                  {holiday.daysLeft === 1 ? 'Letzter Tag' : `noch ${holiday.daysLeft} Tage`} · bis{' '}
                  {formatWeekday(holiday.period.end_date)}, {formatDate(holiday.period.end_date)}
                </span>
              </>
            ) : (
              <>
                <span className="block truncate font-medium">{holiday.period.name}</span>
                <span className="block text-xs text-slate-600 dark:text-slate-300">
                  {countdown(today, holiday.period.start_date)}
                  {weeksAndDays(holiday.daysUntil) && ` (${weeksAndDays(holiday.daysUntil)})`} · noch {holiday.schoolDays}{' '}
                  {holiday.schoolDays === 1 ? 'Schultag' : 'Schultage'}
                </span>
              </>
            )}
          </span>
        </button>
      )}
      {/* Noch keine Ferien eingetragen → dezenter Hinweis, wo das geht */}
      {!holiday && !periodsMissing && (
        <button className="text-sm text-blue-700 dark:text-blue-300" onClick={() => onOpenPeriod({})}>
          Ferien eintragen, um den Countdown zu sehen →
        </button>
      )}

      {todayEntries.length > 0 && (
        <ul className="space-y-1">
          {todayEntries.map((e) => (
            <li key={e.id}>
              <button
                className="flex min-h-11 w-full items-center gap-2 rounded-xl bg-(--surface) px-2 text-left shadow-sm"
                onClick={() => onOpenEntry(e.id)}
              >
                <Icon name={CATEGORIES[e.category].icon} className="h-4 w-4 shrink-0" style={{ color: colorOf(e) }} />
                <span className={`min-w-0 flex-1 truncate font-medium ${e.done ? 'text-slate-400 line-through' : ''}`}>
                  {e.title}
                </span>
                {e.start_time && <span className="text-sm text-slate-500 tabular-nums">{formatTime(e.start_time)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {todayBlocks.length > 0 && (
        <ul className="space-y-1">
          {todayBlocks.map((b) => {
            const entry = entryById.get(b.entry_id)!
            const past = b.ends_at < now
            return (
              <li key={b.id}>
                <button
                  className={`study-stripes flex min-h-11 w-full items-center gap-2 rounded-xl border border-dashed px-2 text-left ${
                    b.done ? 'opacity-50' : ''
                  }`}
                  style={{ ['--c' as string]: colorOf(entry), borderColor: colorOf(entry) }}
                  onClick={() => onOpenBlock(b.id)}
                >
                  <Icon name={b.done ? 'check' : past ? 'clock' : 'book'} className="h-4 w-4 shrink-0" />
                  <span className={`min-w-0 flex-1 truncate ${b.done ? 'line-through' : ''}`}>{blockTerms(entry.category).prefix}: {entry.title}</span>
                  <span className="text-sm tabular-nums">
                    {isoToLocal(b.starts_at).time}–{blockEndTime(b.starts_at, b.ends_at)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {(nextTest || nextBlock) && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {nextTest && (
            <button
              className="rounded-xl bg-(--surface) p-2 text-left shadow-sm"
              onClick={() => onOpenEntry(nextTest.id)}
            >
              <div className="text-xs text-slate-500">
                {nextTests.length > 1 ? `Nächste Tests (${nextTests.length})` : 'Nächster Test'} · {countdown(today, nextTest.date)}
              </div>
              <div className="truncate font-medium"><InlineIcon name="doc" style={{ color: colorOf(nextTest) }} />{nextTest.title}</div>
              {nextTests.slice(1).map((t) => (
                <div key={t.id} className="truncate font-medium"><InlineIcon name="doc" style={{ color: colorOf(t) }} />{t.title}</div>
              ))}
              {nextTestBlocks.length > 0 && (
                <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500">
                  {/* Fortschritt: erledigte Lernzeiten, mit kleiner Sonne am Ende */}
                  <div className="sun-track sm flex-1">
                    <span style={{ width: `${Math.max(4, (nextTestBlocks.filter((b) => b.done).length / nextTestBlocks.length) * 100)}%` }} />
                  </div>
                  {nextTestBlocks.filter((b) => b.done).length}/{nextTestBlocks.length} gelernt
                </div>
              )}
            </button>
          )}
          {nextBlock && (
            <button
              className="rounded-xl bg-(--surface) p-2 text-left shadow-sm"
              onClick={() => onOpenBlock(nextBlock.id)}
            >
              <div className="text-xs text-slate-500">Nächste {blockTerms(entryById.get(nextBlock.entry_id)!.category).one} · {countdown(today, isoToLocal(nextBlock.starts_at).date)}</div>
              <div className="truncate font-medium"><InlineIcon name="book" />{entryById.get(nextBlock.entry_id)!.title}</div>
              <div className="text-xs text-slate-500 tabular-nums">
                {formatWeekday(isoToLocal(nextBlock.starts_at).date)}, {isoToLocal(nextBlock.starts_at).time}–
                {blockEndTime(nextBlock.starts_at, nextBlock.ends_at)}
              </div>
            </button>
          )}
        </div>
      )}
    </section>
  )
}
