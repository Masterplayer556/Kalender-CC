// Seite "Verlauf" (aus dem Noten-Tab, Tippen auf den Gesamtschnitt):
// oben der Gesamtschnitt von der ersten bis zur letzten Note als grosser Graph (bleibt beim Scrollen stehen),
// darunter jede Note als Zeitpunkt – mit Fachschnitt und Gesamtschnitt vorher → nachher.
// Beim Scrollen wandert die Markierung im Graph mit (der Zeitpunkt gleich unter dem Graph);
// Tippen auf einen Punkt springt zum Zeitpunkt.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useData } from '../data/DataProvider'
import { GradeChart, type ChartDot } from '../components/GradeChart'
import type { GradeRequest } from '../components/GradeEditor'
import { Icon } from '../components/Icon'
import { useMediaQuery } from '../components/useMediaQuery'
import { Delta, GradeBadge } from '../components/grades/GradeBadges'
import { formatDate, formatWeekday, todayKey } from '../lib/dates'
import { ALL_SEMESTERS, formatGrade, gradesInSemester, pickSemester, roundToHalf, semesterChoice, semesterLabel, semesterOf } from '../lib/grades'
import { gradeTimeline } from '../lib/gradeStats'
import type { Grade } from '../types'

// Wie im Noten-Tab: helle Achsen auf dem Verlauf
const heroChartStyle = {
  '--chart-axis': 'rgb(255 255 255 / 0.9)',
  '--chart-grid': 'rgb(255 255 255 / 0.24)',
  '--chart-ring': '#c2185b',
} as CSSProperties
const glass = 'bg-white/15 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18)]'

export function GradeTimelineView({ onOpenGrade, onBack }: { onOpenGrade: (req: GradeRequest) => void; onBack: () => void }) {
  const { grades, subjectById, prefs, setPref } = useData()
  const compact = useMediaQuery('(max-width: 639px)') // iPhone: Graph kleiner, damit genug Zeitleiste sichtbar bleibt
  const today = todayKey()
  const current = semesterOf(today)
  // Gleiches Semester wie im Noten-Tab (Einstellung "gradeSemester")
  const semester = pickSemester(prefs.gradeSemester, current.key)

  // Auch das gewählte Semester anbieten, wenn dort keine Noten (mehr) sind (wie im Noten-Tab)
  const semesterOptions = useMemo(() => {
    const map = new Map([[current.key, current.label]])
    for (const g of grades) {
      const s = semesterOf(g.date)
      map.set(s.key, s.label)
    }
    if (semester !== ALL_SEMESTERS && !map.has(semester)) map.set(semester, semesterLabel(semester))
    return [...map].sort((a, b) => b[0].localeCompare(a[0]))
  }, [grades, current.key, current.label, semester])

  // Nur Noten von Fächern, die es noch gibt (wie der Gesamtschnitt im Noten-Tab)
  const steps = useMemo(
    () => gradeTimeline(gradesInSemester(grades, semester).filter((g) => subjectById.has(g.subject_id))),
    [grades, semester, subjectById],
  )

  const [selected, setSelected] = useState<string | null>(null)
  const active = steps.find((s) => s.date === selected) ?? steps[steps.length - 1]

  const scrollRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const lockUntil = useRef(0) // nach einem Sprung kurz nicht nachführen (sonst springt die Markierung beim Hinscrollen mit)

  /** Wo die Zeitleiste "beginnt": iPhone gleich unter dem stehenden Graph, breit (Graph daneben) im oberen Drittel */
  const readLine = () => {
    const root = scrollRef.current!
    const top = root.getBoundingClientRect().top
    const besides = window.matchMedia('(min-width: 1024px)').matches
    return besides ? top + root.clientHeight * 0.35 : (heroRef.current?.getBoundingClientRect().bottom ?? top) + 16
  }

  // Beim Scrollen: der Zeitpunkt an der Linie wird im Graph markiert
  useEffect(() => {
    const root = scrollRef.current
    if (!root) return
    let frame = 0
    const update = () => {
      frame = 0
      if (performance.now() < lockUntil.current) return
      const cards = [...root.querySelectorAll<HTMLElement>('[data-date]')]
      if (!cards.length) return
      const atBottom = root.scrollTop + root.clientHeight >= root.scrollHeight - 4
      const line = readLine()
      // Ganz unten angekommen: der letzte Zeitpunkt; ganz oben: noch nichts gewählt ("jetzt")
      if (atBottom) return setSelected(cards[cards.length - 1].dataset.date!)
      if (root.scrollTop < 8) return setSelected(null)
      const hit = cards.filter((c) => c.getBoundingClientRect().bottom > line)[0] ?? cards[cards.length - 1]
      setSelected(hit.dataset.date!)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      root.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [steps])

  /** Punkt im Graph angetippt: Zeitpunkt markieren und dorthin scrollen (gleich unter den Graph) */
  const jumpTo = (date: string) => {
    const root = scrollRef.current
    const card = document.getElementById(`step-${date}`)
    setSelected(date)
    if (!root || !card) return
    lockUntil.current = performance.now() + 900
    const offset = card.getBoundingClientRect().top - readLine() + 8
    root.scrollTo({ top: root.scrollTop + offset, behavior: 'smooth' })
  }

  const dots: ChartDot[] = steps.map((s) => ({
    id: s.date,
    date: s.date,
    value: s.overallAfter,
    weight: 1,
    label: `${formatDate(s.date)}: Gesamtschnitt ${s.overallAfter.toFixed(2)}`,
  }))
  const line = steps.map((s) => ({ date: s.date, value: s.overallAfter }))

  // Grösster Sprung nach oben und nach unten (ab dem zweiten Zeitpunkt)
  const changes = steps.filter((s) => s.overallBefore !== null).map((s) => ({ date: s.date, d: s.overallAfter - s.overallBefore! }))
  const up = changes.reduce<(typeof changes)[number] | null>((best, c) => (c.d > 0.005 && (!best || c.d > best.d) ? c : best), null)
  const down = changes.reduce<(typeof changes)[number] | null>((worst, c) => (c.d < -0.005 && (!worst || c.d < worst.d) ? c : worst), null)

  const first = steps[0]
  const last = steps[steps.length - 1]

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] md:px-6 md:pb-10">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button className="btn-secondary px-3" onClick={onBack}>
            <Icon name="left" className="h-4 w-4" /> Noten
          </button>
          <select
            className="input w-auto! font-semibold"
            value={semester}
            aria-label="Schuljahr"
            onChange={(e) => setPref('gradeSemester', semesterChoice(e.target.value, current.key))}
          >
            {semesterOptions.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
                {key === current.key ? ' (aktuell)' : ''}
              </option>
            ))}
            <option value={ALL_SEMESTERS}>Alle Noten</option>
          </select>
        </div>

        {steps.length === 0 ? (
          <p className="muted py-8 text-center">Noch keine Noten in diesem Zeitraum.</p>
        ) : (
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
            {/* Graph: bleibt oben stehen, die Markierung folgt dem Zeitpunkt in der Mitte */}
            <section
              ref={heroRef}
              className="tile-hero sticky top-0 z-10 -mx-4 mb-4 rounded-t-none px-4 pt-3 pb-3 md:mx-0 md:rounded-t-(--r-tile) md:p-5 lg:top-2"
              aria-label="Verlauf des Gesamtschnitts"
            >
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold opacity-85">
                    {formatWeekday(active.date)} {formatDate(active.date)}
                    {active === last ? ' · jetzt' : ''}
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="num text-[38px] leading-none md:text-[56px]">{active.overallAfter.toFixed(2)}</span>
                    <span className="pb-1">
                      <Delta value={active.overallBefore === null ? null : active.overallAfter - active.overallBefore} />
                    </span>
                  </div>
                </div>
                <div className="shrink-0 text-right text-xs font-semibold opacity-85">
                  Start {first.overallAfter.toFixed(2)}
                  <br />
                  {steps.length} {steps.length === 1 ? 'Zeitpunkt' : 'Zeitpunkte'}
                </div>
              </div>
              <div className="mt-2" style={heroChartStyle}>
                <GradeChart
                  line={line}
                  dots={dots}
                  color="#ffffff"
                  height={compact ? 130 : 190}
                  range={[first.date, last.date]}
                  label="Verlauf des Gesamtschnitts von der ersten bis zur letzten Note"
                  selected={active.date}
                  onDot={jumpTo}
                />
              </div>
              {(up || down) && (
                <div className="mt-1 flex gap-2 overflow-x-auto text-xs font-bold whitespace-nowrap">
                  {up && (
                    <button className={`shrink-0 rounded-(--r-chip) px-2.5 py-1 ${glass}`} onClick={() => jumpTo(up.date)}>
                      grösster Sprung ▲ {up.d.toFixed(2)} · {formatDate(up.date).slice(0, 6)}
                    </button>
                  )}
                  {down && (
                    <button className={`shrink-0 rounded-(--r-chip) px-2.5 py-1 ${glass}`} onClick={() => jumpTo(down.date)}>
                      grösster Fall ▼ {Math.abs(down.d).toFixed(2)} · {formatDate(down.date).slice(0, 6)}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Zeitleiste: von der ersten bis zur letzten Note */}
            <ol className="relative space-y-3 border-l-2 border-(--line) pl-4" aria-label="Alle Zeitpunkte mit Noten">
              {steps.map((s, i) => {
                const isActive = s === active
                const change = s.overallBefore === null ? null : s.overallAfter - s.overallBefore
                return (
                  <li
                    key={s.date}
                    id={`step-${s.date}`}
                    data-date={s.date}
                    className={`tile relative p-4 transition-shadow ${isActive ? 'shadow-[0_0_0_2px_var(--accent-text)]' : ''}`}
                    onClick={() => setSelected(s.date)}
                  >
                    {/* Punkt auf der Zeitleiste */}
                    <span
                      aria-hidden
                      className="absolute top-5 -left-[23px] h-3 w-3 rounded-full border-2 border-(--surface)"
                      style={{ background: isActive ? 'var(--accent-text)' : 'var(--muted)' }}
                    />
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold">
                          {formatWeekday(s.date)} {formatDate(s.date)}
                        </div>
                        <div className="muted text-xs font-semibold">{i === 0 ? 'Start' : `Zeitpunkt ${i + 1}`}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="muted text-[11px] font-semibold tracking-wide uppercase">Gesamt</div>
                        <div className="flex items-center justify-end gap-1.5">
                          {s.overallBefore !== null && (
                            <span className="muted text-sm tabular-nums">{s.overallBefore.toFixed(2)} →</span>
                          )}
                          <span className="text-lg font-extrabold tabular-nums">{s.overallAfter.toFixed(2)}</span>
                        </div>
                        <div className="mt-0.5 flex justify-end">
                          <Delta value={change} />
                        </div>
                      </div>
                    </div>

                    <ul className="mt-3 divide-y divide-(--line)">
                      {s.grades.map((g: Grade) => {
                        const subject = subjectById.get(g.subject_id)
                        return (
                          <li key={g.id}>
                            <button
                              className="flex min-h-11 w-full items-center gap-3 py-1 text-left"
                              onClick={(e) => {
                                e.stopPropagation()
                                onOpenGrade({ gradeId: g.id })
                              }}
                            >
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: subject?.color }} />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold">{g.title}</span>
                                <span className="muted block truncate text-xs">{subject?.name}</span>
                              </span>
                              {g.weight !== 1 && <span className="muted text-xs">{formatGrade(g.weight)}×</span>}
                              <GradeBadge value={g.grade} />
                            </button>
                          </li>
                        )
                      })}
                    </ul>

                    {/* Was sich im Fach verändert hat */}
                    <div className="mt-2 space-y-1">
                      {s.subjects.map((c) => {
                        const subject = subjectById.get(c.subject_id)
                        const reportBefore = c.before === null ? null : roundToHalf(c.before)
                        const reportAfter = roundToHalf(c.after)
                        return (
                          <div key={c.subject_id} className="muted flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                            <span className="text-(--ink)">{subject?.name}</span>
                            <span className="tabular-nums">
                              {c.before === null ? `erste Note · Ø ${c.after.toFixed(2)}` : `Ø ${c.before.toFixed(2)} → ${c.after.toFixed(2)}`}
                            </span>
                            {reportBefore !== null && reportBefore !== reportAfter && (
                              <span className={`grade-badge rounded-(--r-chip) px-2 py-0.5 ${reportAfter > reportBefore ? 'grade-good' : 'grade-bad'}`}>
                                Zeugnis {formatGrade(reportBefore)} → {formatGrade(reportAfter)}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        )}
      </div>
    </div>
  )
}
