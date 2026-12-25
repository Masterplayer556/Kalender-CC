// Kachel "Lernwoche": gelernte und geplante Stunden dieser Woche, Ring und ein Balken pro Fach.
// Golden Hour: Beginnt bald eine Lernzeit (oder läuft sie), leuchtet die Kachel warm und sagt, welche.

import { useData } from '../../data/DataProvider'
import { blockTerms, entryColor } from '../../lib/categories'
import { goldenLabel, nextGolden } from '../../lib/golden'
import { blockMinutes, formatDuration, hours, studyWeek } from '../../lib/week'
import type { StudyBlock } from '../../types'
import { CountUp } from '../CountUp'
import { Icon } from '../Icon'
import { useClock } from '../useClock'
import { Tile } from './Tile'

/** weekBlocks: Lernzeiten dieser Woche (nur solche mit Eintrag), nach Beginn sortiert */
export function StudyWeekTile({ weekBlocks, onOpenBlock }: { weekBlocks: StudyBlock[]; onOpenBlock: (id: string) => void }) {
  const { entryById, subjectById } = useData()
  const colorOf = (b: StudyBlock) => entryColor(entryById.get(b.entry_id)!, subjectById)
  // Lernzeit in Minuten (eine einzelne Lektion zählt weniger als ein ganzer Abend), gesamt und pro Fach
  const study = studyWeek(weekBlocks, (b) => entryById.get(b.entry_id)?.subject_id ?? null)
  const golden = nextGolden(weekBlocks, useClock())
  const goldenEntry = golden && entryById.get(golden.block.entry_id)
  return (
    <Tile
      i={3}
      className={`tile tone-2 col-span-2 flex flex-col gap-3 p-4 md:col-span-3 md:p-5 lg:col-span-4 ${golden ? 'is-golden' : ''}`}
      label="Lernzeiten diese Woche"
    >
      <div className="flex items-center gap-4">
        <WeekRing blocks={weekBlocks} colorOf={colorOf} />
        <div className="min-w-0">
          <span className="tag-label">Lernplan</span>
          {/* "von 2.3 h" bleibt zusammen (sonst rutscht das "h" allein in die nächste Zeile) */}
          <div className="num mt-1.5 text-4xl">
            <CountUp value={hours(study.done)} delay={200} format={(n) => decimal(Math.round(n * 10) / 10)} />{' '}
            <span className="whitespace-nowrap">
              <span className="serif text-2xl font-normal tracking-normal">von</span>{' '}
              <span className="text-2xl font-bold">
                {decimal(hours(study.planned))}
                <span className="ml-1 text-xl">h</span>
              </span>
            </span>
          </div>
          <div className="muted mt-1 text-sm">
            {weekBlocks.length
              ? `${weekBlocks.filter((b) => b.done).length} von ${weekBlocks.length} Lernzeiten erledigt`
              : 'Noch keine Lernzeiten geplant'}
          </div>
        </div>
      </div>
      {/* Pro Fach ein Balken, jeder für sich: ganze Länge = geplant (blass), gefüllt = erledigt */}
      {study.bySubject.length > 0 && (
        <ul className="space-y-1.5" aria-label="Lernzeit pro Fach">
          {study.bySubject.slice(0, 4).map((t) => {
            const color = t.subjectId ? (subjectById.get(t.subjectId)?.color ?? 'var(--accent)') : 'var(--accent)'
            const name = t.subjectId ? (subjectById.get(t.subjectId)?.name ?? 'Fach') : 'ohne Fach'
            const share = t.planned ? t.done / t.planned : 0
            return (
              <li key={t.subjectId ?? '-'} className="grid grid-cols-[minmax(0,5.5rem)_minmax(0,1fr)_auto] items-center gap-2 text-xs font-semibold">
                <span className="truncate">{name}</span>
                <span
                  className="relative h-2 overflow-hidden rounded-full"
                  style={{ background: `color-mix(in srgb, ${color} 18%, var(--line))` }}
                  role="img"
                  aria-label={`${name}: ${Math.round(share * 100)} % erledigt`}
                >
                  <span className="bar-grow absolute inset-y-0 left-0 rounded-full" style={{ width: `${share * 100}%`, background: color }} />
                </span>
                <span className="muted tabular-nums">
                  {formatDuration(t.done)} / {formatDuration(t.planned)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {golden && goldenEntry && (
        <button className="golden-note" onClick={() => onOpenBlock(golden.block.id)}>
          <Icon name="sun" className="golden-sun h-5 w-5 shrink-0" strokeWidth={2.2} />
          <span className="min-w-0 flex-1 truncate">
            <span className="serif mr-1.5 text-[17px] font-normal">Golden Hour</span>
            {blockTerms(goldenEntry.category).prefix}: {goldenEntry.title}
          </span>
          <span className="shrink-0 tabular-nums">{goldenLabel(golden.golden)}</span>
        </button>
      )}
    </Tile>
  )
}

/** Kommazahl mit gut sichtbarem Punkt: In der fetten Schrift ging er fast unter ("2.3" sah aus wie "23"). */
function decimal(n: number) {
  const [int, frac] = String(n).split('.')
  if (!frac) return int
  return (
    <>
      {int}
      <span className="decimal-dot">.</span>
      {frac}
    </>
  )
}

/** Ring mit einem Segment pro Lernzeit der Woche, so lang wie ihre Dauer: erledigte in Fachfarbe,
 *  geplante blass. Aussen ein feiner Kranz aus Strichen wie bei einer Sonnenuhr. */
function WeekRing({ blocks, colorOf }: { blocks: StudyBlock[]; colorOf: (b: StudyBlock) => string }) {
  const r = 44
  const c = 2 * Math.PI * r
  const ticks = 2 * Math.PI * 55
  const minutes = blocks.map(blockMinutes)
  const total = minutes.reduce((a, b) => a + b, 0)
  const done = blocks.reduce((sum, b, i) => sum + (b.done ? minutes[i] : 0), 0)
  const gap = blocks.length > 1 ? 4 : 0
  // Länge jedes Segments und wo es beginnt (Summe der vorherigen)
  const slots = minutes.map((m) => (total ? (m / total) * c : 0))
  const starts = slots.map((_, i) => slots.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <div className="relative h-[116px] w-[116px] shrink-0">
      <svg viewBox="0 0 116 116" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="58" cy="58" r="55" fill="none" stroke="var(--tone, var(--muted))" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" strokeDasharray={`0.1 ${ticks / 24 - 0.1}`} />
        <circle cx="58" cy="58" r={r} fill="none" stroke="var(--line)" strokeWidth="12" />
        {blocks.map((b, i) => {
          const slot = slots[i]
          const start = starts[i]
          return slot > gap ? (
            <circle
              key={b.id}
              cx="58"
              cy="58"
              r={r}
              fill="none"
              stroke={colorOf(b)}
              strokeOpacity={b.done ? 1 : 0.22}
              strokeWidth="12"
              strokeDasharray={`${slot - gap} ${c - slot + gap}`}
              strokeDashoffset={-start}
            />
          ) : null
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <span>
          <span className="num block text-2xl">{total ? Math.round((done / total) * 100) : 0}%</span>
          <span className="muted block text-[11px] font-semibold">gelernt</span>
        </span>
      </div>
    </div>
  )
}
