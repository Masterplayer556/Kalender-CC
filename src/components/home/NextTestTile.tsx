// Kachel "Nächster Test": Countdown, Titel, Fach und Lernfortschritt.
// Stehen am nächsten Testtag mehrere Tests an, zeigt sie alle: grosse Zahl "3 Tests" und darunter je eine
// Zeile pro Test (antippen öffnet ihn).
// Sonne, Strahlen, Horizont und Filmkorn kommen aus styles/sunset.css (.tile-hero, .hero-sun).
// Die Sonne sinkt, je näher der Test rückt (lib/sun.ts); kurz vorher wird es Dämmerung mit ersten Sternen.

import type { CSSProperties } from 'react'
import { useData } from '../../data/DataProvider'
import { entryColor } from '../../lib/categories'
import { daysBetween, formatDate, formatTime, formatWeekday, type DateKey } from '../../lib/dates'
import { sunElevation } from '../../lib/sun'
import type { Entry } from '../../types'
import { Countdown, Tile } from './Tile'

/** So viele Tests stehen als Zeile da, der Rest als "+ N weitere" */
const MAX_ROWS = 4

/** tests: alle offenen Tests am nächsten Testtag (lib/grouping.ts nextTestDay), leer = keiner geplant */
export function NextTestTile({ tests, today, onOpenEntry }: { tests: Entry[]; today: DateKey; onOpenEntry: (id: string) => void }) {
  const { subjectById, blocksByEntry } = useData()
  const nextTest = tests[0] as Entry | undefined
  const many = tests.length > 1
  const testBlocks = nextTest ? (blocksByEntry.get(nextTest.id) ?? []) : []
  const testDone = testBlocks.filter((b) => b.done).length
  const testDays = nextTest ? daysBetween(today, nextTest.date) : 0
  const subjectNames = [...new Set(tests.map((t) => (t.subject_id ? subjectById.get(t.subject_id)?.name : undefined)).filter(Boolean))]
  return (
    <Tile
      i={0}
      className="tile-hero hero-sun col-span-2 min-h-[220px] p-5 md:col-span-6 md:p-6 lg:col-span-8"
      style={{ '--sun-elev': sunElevation(nextTest ? testDays : null) } as CSSProperties}
      // Mehrere Tests: Die Zeilen sind eigene Knöpfe, die Fläche darunter öffnet den ersten (.tile-cover)
      onClick={nextTest && !many ? () => onOpenEntry(nextTest.id) : undefined}
      label={nextTest ? (many ? `${tests.length} Tests am ${formatDate(nextTest.date)}` : `Nächster Test: ${nextTest.title}`) : 'Kein Test geplant'}
    >
      <span aria-hidden className="hero-horizon" />
      {many && nextTest && (
        <button type="button" className="tile-cover absolute inset-0 rounded-[inherit]" onClick={() => onOpenEntry(nextTest.id)} aria-label={`${nextTest.title} öffnen`} />
      )}
      <div className={`relative flex h-full flex-col ${many ? 'pointer-events-none' : ''}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="tag-label hero-pill rounded-full px-3 py-1.5">
            {nextTest && <span aria-hidden className="live-dot" />}
            {many ? 'Nächste Tests' : 'Nächster Test'}
          </span>
          {nextTest && (
            <span className="text-sm font-bold">
              {formatWeekday(nextTest.date)} {formatDate(nextTest.date).slice(0, 6)}
              {!many && nextTest.start_time && ` · ${formatTime(nextTest.start_time)}`}
            </span>
          )}
        </div>
        {nextTest ? (
          <>
            <div className="mt-auto flex flex-wrap items-end gap-x-4 gap-y-1 pt-3">
              <span className="num text-[96px] md:text-[128px]">{testDays === 0 ? '0' : <Countdown days={testDays} />}</span>
              <span className="min-w-0 pb-2 md:pb-4">
                <span className="serif block text-[26px] leading-none md:text-[32px]">
                  {testDays === 0 ? 'Heute ist es so weit' : testDays === 1 ? 'Tag bis' : 'Tage bis'}
                </span>
                <span className="mt-1 block text-xl leading-tight font-extrabold md:text-[28px]">
                  {many ? `${tests.length} Tests` : nextTest.title}
                </span>
                {(many ? subjectNames.length > 0 : nextTest.subject_id) && (
                  <span className="block text-sm font-semibold opacity-85">
                    {many ? subjectNames.join(' · ') : subjectById.get(nextTest.subject_id!)?.name}
                  </span>
                )}
              </span>
            </div>
            {many ? (
              <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
                {tests.slice(0, tests.length > MAX_ROWS ? MAX_ROWS - 1 : MAX_ROWS).map((t) => (
                  <li key={t.id}>
                    <TestRow test={t} onOpen={() => onOpenEntry(t.id)} />
                  </li>
                ))}
                {tests.length > MAX_ROWS && (
                  <li className="hero-pill grid place-items-center rounded-2xl px-3 py-2 text-sm font-bold">
                    + {tests.length - MAX_ROWS + 1} weitere
                  </li>
                )}
              </ul>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                {testBlocks.length > 0 ? (
                  <>
                    <div className="progress-cells flex-1 text-white">
                      {testBlocks.map((b) => (
                        <span key={b.id} className={b.done ? 'on' : ''} />
                      ))}
                    </div>
                    <span className="shrink-0 text-sm font-bold">
                      {testDone}/{testBlocks.length} gelernt
                    </span>
                  </>
                ) : (
                  <span className="text-sm font-semibold opacity-85">Noch keine Lernzeiten geplant – im Test hinzufügen.</span>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="mt-auto pt-6">
            <div className="num text-5xl md:text-6xl">Kein Test</div>
            <p className="serif mt-2 text-2xl">In nächster Zeit steht kein Test an. Geniess es!</p>
          </div>
        )}
      </div>
    </Tile>
  )
}

/** Eine Zeile pro Test: Fachfarbe, Titel, Fach/Uhrzeit und Lernfortschritt als Kästchen. */
function TestRow({ test, onOpen }: { test: Entry; onOpen: () => void }) {
  const { subjectById, blocksByEntry } = useData()
  const blocks = blocksByEntry.get(test.id) ?? []
  const done = blocks.filter((b) => b.done).length
  const subject = test.subject_id ? subjectById.get(test.subject_id)?.name : undefined
  const meta = [subject, test.start_time && formatTime(test.start_time)].filter(Boolean).join(' · ')
  return (
    <button
      type="button"
      className="hero-pill pointer-events-auto flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition active:scale-[0.98]"
      onClick={onOpen}
    >
      <span aria-hidden className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: entryColor(test, subjectById), boxShadow: '0 0 0 1.5px rgb(255 255 255 / 0.7)' }} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-tight font-extrabold">{test.title}</span>
        <span className="block truncate text-xs font-semibold opacity-85">
          {meta || 'Test'}
          {blocks.length > 0 ? ` · ${done}/${blocks.length} gelernt` : ''}
        </span>
      </span>
      {blocks.length > 0 && blocks.length <= 6 && (
        <span className="progress-cells w-12 shrink-0 text-white" aria-hidden>
          {blocks.map((b) => (
            <span key={b.id} className={b.done ? 'on' : ''} />
          ))}
        </span>
      )}
    </button>
  )
}
