// Kachel "Nächster Test": Countdown, Titel, Fach und Lernfortschritt.
// Sonne, Strahlen, Horizont und Filmkorn kommen aus styles/sunset.css (.tile-hero, .hero-sun).
// Die Sonne sinkt, je näher der Test rückt (lib/sun.ts); kurz vorher wird es Dämmerung mit ersten Sternen.

import type { CSSProperties } from 'react'
import { useData } from '../../data/DataProvider'
import { daysBetween, formatDate, formatTime, formatWeekday, type DateKey } from '../../lib/dates'
import { sunElevation } from '../../lib/sun'
import type { Entry } from '../../types'
import { Countdown, Tile } from './Tile'

export function NextTestTile({ nextTest, today, onOpenEntry }: { nextTest: Entry | undefined; today: DateKey; onOpenEntry: (id: string) => void }) {
  const { subjectById, blocksByEntry } = useData()
  const testBlocks = nextTest ? (blocksByEntry.get(nextTest.id) ?? []) : []
  const testDone = testBlocks.filter((b) => b.done).length
  const testDays = nextTest ? daysBetween(today, nextTest.date) : 0
  return (
    <Tile
      i={0}
      className="tile-hero hero-sun col-span-2 min-h-[220px] p-5 md:col-span-6 md:p-6 lg:col-span-8"
      style={{ '--sun-elev': sunElevation(nextTest ? testDays : null) } as CSSProperties}
      onClick={nextTest ? () => onOpenEntry(nextTest.id) : undefined}
      label={nextTest ? `Nächster Test: ${nextTest.title}` : 'Kein Test geplant'}
    >
      <span aria-hidden className="hero-horizon" />
      <div className="relative flex h-full flex-col">
        <div className="flex items-center justify-between gap-2">
          <span className="tag-label hero-pill rounded-full px-3 py-1.5">
            {nextTest && <span aria-hidden className="live-dot" />}
            Nächster Test
          </span>
          {nextTest && (
            <span className="text-sm font-bold">
              {formatWeekday(nextTest.date)} {formatDate(nextTest.date).slice(0, 6)}
              {nextTest.start_time && ` · ${formatTime(nextTest.start_time)}`}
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
                <span className="mt-1 block text-xl leading-tight font-extrabold md:text-[28px]">{nextTest.title}</span>
                {nextTest.subject_id && (
                  <span className="block text-sm font-semibold opacity-85">{subjectById.get(nextTest.subject_id)?.name}</span>
                )}
              </span>
            </div>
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
