// Kachel "Ferien": Countdown bis zu den nächsten Ferien mit Schultagen und Fortschritt seit den letzten.
// Der Fortschritt ist ein Balken, an dessen Ende eine kleine Sonne zu den Ferien wandert (.sun-track).
// Auf dem iPad (viel Platz) zusätzlich ein Countdown auf die Sekunde; auf dem Handy öffnet Antippen ihn gross.
// Einstellungen über die Symbole: Uhr = welche Ferien die Kachel zählt und ab welchem Moment (z. B. Freitag
// 15:10 nach der letzten Lektion), Stift = Ferien bearbeiten.

import { useEffect, useState, type CSSProperties } from 'react'
import { useData } from '../../data/DataProvider'
import { daysBetween, formatDate, formatWeekday, weeksAndDays, type DateKey } from '../../lib/dates'
import {
  asCountdownPref,
  chosenFerien,
  countdownTarget,
  lastWeekdayBefore,
  localDateTimeMs,
  splitRemaining,
  upcomingFerien,
  type HolidayCountdownPref,
} from '../../lib/holidayCountdown'
import { comparePeriods, holidayStatus } from '../../lib/periods'
import type { Period } from '../../types'
import { Icon } from '../Icon'
import { Modal } from '../Modal'
import type { PeriodRequest } from '../PeriodEditor'
import { TimeInput } from '../TimeInput'
import { useMediaQuery } from '../useMediaQuery'
import { Countdown, Tile } from './Tile'

export function HolidayTile({ today, onOpenPeriod }: { today: DateKey; onOpenPeriod: (req: PeriodRequest) => void }) {
  const { periods, periodsMissing, prefs } = useData()
  const pref = asCountdownPref(prefs.holidayCountdown)
  const holiday = holidayStatus(periods, today, chosenFerien(periods, today, pref))
  const [dialog, setDialog] = useState<'countdown' | 'settings' | null>(null)
  const roomy = useMediaQuery('(min-width: 768px)')
  const lastFerien = periods
    .filter((p) => p.kind === 'ferien' && p.end_date < today)
    .sort(comparePeriods)
    .at(-1)
  const ferienProgress =
    holiday?.state === 'upcoming' && lastFerien
      ? daysBetween(lastFerien.end_date, today) / Math.max(1, daysBetween(lastFerien.end_date, holiday.period.start_date))
      : null
  const target = holiday?.state === 'upcoming' ? countdownTarget(holiday.period, pref) : null
  const openPeriod = () => (holiday ? onOpenPeriod({ periodId: holiday.period.id }) : onOpenPeriod({}))
  const canSet = !periodsMissing && upcomingFerien(periods, today).length > 0
  const iconBtn = 'tone-ink pointer-events-auto -my-2 grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/5 active:scale-90 md:h-10 md:w-10'
  return (
    <>
      <Tile i={1} className="tile tone-1 col-span-1 flex min-h-[170px] flex-col p-4 md:col-span-3 md:p-5 lg:col-span-4" label="Ferien">
        {/* Die ganze Kachel ist ein Knopf: auf dem Handy grosser Countdown, auf dem iPad (zeigt ihn schon) die Ferien.
            Die Symbol-Knöpfe liegen darüber (Knöpfe dürfen nicht ineinander stecken). */}
        <button
          type="button"
          className="tile-cover absolute inset-0 rounded-[inherit]"
          onClick={() => (!roomy && target ? setDialog('countdown') : openPeriod())}
          aria-label={!roomy && target && holiday ? `Countdown bis ${holiday.period.name} öffnen` : holiday ? `${holiday.period.name} öffnen` : 'Ferien eintragen'}
        />
        <div className="pointer-events-none relative flex flex-1 flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="tag-label">Ferien</span>
            <span className="-mr-1.5 flex items-center md:mr-0 md:gap-1">
              {canSet && (
                <button type="button" className={iconBtn} onClick={() => setDialog('settings')} aria-label="Countdown einstellen: Ferien und Uhrzeit wählen">
                  <Icon name="clock" className="h-5 w-5" strokeWidth={2.2} />
                </button>
              )}
              {holiday && !roomy && (
                <button type="button" className={iconBtn} onClick={openPeriod} aria-label={`${holiday.period.name} bearbeiten`}>
                  <Icon name="pencil" className="h-5 w-5" strokeWidth={2.2} />
                </button>
              )}
              {/* Sonne dreht sich ganz langsam, mitten in den Ringen der Kachel (auf dem Handy nur, wenn Platz ist) */}
              {(roomy || !(canSet || holiday)) && <Icon name="sun" className="tone-ink h-6 w-6 animate-[spin_26s_linear_infinite]" />}
            </span>
          </div>
          {periodsMissing ? (
            <p className="muted mt-auto text-sm">Ferien sind noch nicht eingerichtet (siehe README).</p>
          ) : !holiday ? (
            <p className="mt-auto text-[15px] font-bold">Ferien eintragen, um den Countdown zu sehen →</p>
          ) : holiday.state === 'during' ? (
            <div className="mt-auto">
              <div className="serif text-[44px] leading-none md:text-[54px]">Ferien!</div>
              <div className="mt-1 truncate font-bold">{holiday.period.name}</div>
              <div className="muted text-sm">{holiday.daysLeft === 1 ? 'Letzter Tag – geniessen!' : `noch ${holiday.daysLeft} Tage`}</div>
            </div>
          ) : (
            <>
              {roomy && target && <LiveCountdown at={target.at} custom={target.custom} />}
              <div className="mt-auto pt-4">
                <div className="num text-5xl md:text-[64px]"><Countdown days={holiday.daysUntil} delay={80} /></div>
                <div className="mt-1 leading-tight font-bold">
                  <span className="serif text-[1.3em]">{holiday.daysUntil === 1 ? 'Tag bis' : 'Tage bis'}</span> {holiday.period.name}
                </div>
                {weeksAndDays(holiday.daysUntil) && <div className="text-sm font-semibold opacity-85">= {weeksAndDays(holiday.daysUntil)}</div>}
                <div className="muted text-sm">
                  noch {holiday.schoolDays} {holiday.schoolDays === 1 ? 'Schultag' : 'Schultage'}
                </div>
                {ferienProgress !== null && (
                  <div className="sun-track mt-4 mr-2" role="img" aria-label={`${Math.round(ferienProgress * 100)} % der Zeit seit den letzten Ferien`}>
                    <span style={{ width: `${Math.min(100, Math.max(4, ferienProgress * 100))}%` }} />
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Tile>
      {/* ausserhalb der Kachel: deren Einblend-Animation (transform) würde den Dialog sonst einsperren */}
      {dialog === 'countdown' && holiday?.state === 'upcoming' && target && (
        <CountdownDialog
          name={holiday.period.name}
          at={target.at}
          custom={target.custom}
          daysUntil={holiday.daysUntil}
          schoolDays={holiday.schoolDays}
          progress={ferienProgress}
          onSettings={canSet ? () => setDialog('settings') : undefined}
          onEdit={() => {
            setDialog(null)
            openPeriod()
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'settings' && (
        <CountdownSettings
          today={today}
          pref={pref}
          current={holiday?.state === 'upcoming' ? holiday.period : null}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}

/** Aktuelle Zeit, jede Sekunde neu – nur solange die App sichtbar ist. */
function useSecondClock(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = () => {
      clearTimeout(timer)
      if (document.visibilityState === 'hidden') return
      setNow(Date.now())
      timer = setTimeout(run, 1000 - (Date.now() % 1000) + 10) // kurz nach der nächsten vollen Sekunde
    }
    run()
    document.addEventListener('visibilitychange', run)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', run)
    }
  }, [])
  return now
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Tage · Std · Min · Sek bis zum Ferienbeginn, darunter der Moment, ab dem gezählt wird. */
function LiveCountdown({ at, custom, big = false }: { at: string; custom: boolean; big?: boolean }) {
  const left = localDateTimeMs(at) - useSecondClock()
  const [date, time] = at.split('T')
  const when = `${formatWeekday(date)} ${formatDate(date).slice(0, 6)}${custom ? ` · ${time}` : ''}`
  if (left <= 0) {
    return (
      <div className={big ? '' : 'mt-5'}>
        <div className={`serif leading-none ${big ? 'text-5xl' : 'text-3xl'}`}>Es ist so weit!</div>
        <div className="muted mt-1 text-sm font-semibold">Seit {when} – schöne Ferien</div>
      </div>
    )
  }
  const r = splitRemaining(left)
  const parts = [
    { value: String(r.days), label: r.days === 1 ? 'Tag' : 'Tage' },
    { value: pad(r.hours), label: 'Std' },
    { value: pad(r.minutes), label: 'Min' },
    { value: pad(r.seconds), label: 'Sek' },
  ]
  return (
    <div className={big ? '' : 'mt-5'}>
      <div className={`grid gap-2 ${big ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-4'}`} role="timer" aria-label={`Noch ${r.days} Tage, ${r.hours} Stunden und ${r.minutes} Minuten`}>
        {parts.map((p) => (
          <div key={p.label} className={`rounded-2xl bg-white/45 px-1 text-center dark:bg-white/10 ${big ? 'py-5 sm:py-4' : 'py-2.5'}`}>
            <div className={`num leading-none tabular-nums ${big ? 'text-[64px] sm:text-[44px]' : 'text-3xl lg:text-[34px]'}`}>{p.value}</div>
            <div className="muted mt-1 text-[11px] font-bold tracking-wide uppercase">{p.label}</div>
          </div>
        ))}
      </div>
      <div className="muted mt-2 text-xs font-semibold">
        {custom ? `Ferienbeginn ${when}` : `bis ${when}, 00:00 – genaue Uhrzeit über das Uhr-Symbol`}
      </div>
    </div>
  )
}

/** Handy: grosser Countdown nach dem Antippen der Kachel, mit Wegen zu den Einstellungen. */
function CountdownDialog({
  name,
  at,
  custom,
  daysUntil,
  schoolDays,
  progress,
  onSettings,
  onEdit,
  onClose,
}: {
  name: string
  at: string
  custom: boolean
  daysUntil: number
  schoolDays: number
  progress: number | null
  onSettings?: () => void
  onEdit: () => void
  onClose: () => void
}) {
  return (
    <Modal
      title={name}
      eyebrow="Ferien-Countdown"
      icon="sun"
      onClose={onClose}
      footer={
        <>
          {onSettings && (
            <button type="button" className="btn-secondary flex items-center gap-1.5" onClick={onSettings}>
              <Icon name="clock" className="h-4 w-4" strokeWidth={2.4} /> Einstellen
            </button>
          )}
          <div className="flex-1" />
          <button type="button" className="btn-secondary flex items-center gap-1.5" onClick={onEdit}>
            <Icon name="pencil" className="h-4 w-4" strokeWidth={2.4} /> Ferien bearbeiten
          </button>
        </>
      }
    >
      <div className="tone-1 rounded-3xl p-4" style={{ background: 'var(--tone-1-bg)' }}>
        <LiveCountdown at={at} custom={custom} big />
      </div>
      <div className="mt-5 flex items-end gap-4">
        <div className="num text-[72px] leading-[0.85]">{daysUntil}</div>
        <div className="min-w-0 pb-1 leading-tight">
          <div className="font-bold">
            <span className="serif text-[1.3em] font-normal">{daysUntil === 1 ? 'Tag bis' : 'Tage bis'}</span> {name}
          </div>
          {weeksAndDays(daysUntil) && <div className="text-sm font-semibold opacity-85">= {weeksAndDays(daysUntil)}</div>}
          <div className="muted text-sm">
            noch {schoolDays} {schoolDays === 1 ? 'Schultag' : 'Schultage'}
          </div>
        </div>
      </div>
      {progress !== null && (
        <div className="mt-5" style={{ '--tone': 'var(--tone-1)' } as CSSProperties}>
          <div className="sun-track mr-2" role="img" aria-label={`${Math.round(progress * 100)} % der Zeit seit den letzten Ferien geschafft`}>
            <span style={{ width: `${Math.min(100, Math.max(4, progress * 100))}%` }} />
          </div>
          <div className="muted mt-2 text-xs font-semibold">{Math.round(progress * 100)} % seit den letzten Ferien geschafft</div>
        </div>
      )}
    </Modal>
  )
}

/** Dialog: welche Ferien die Kachel zählt und ab welchem Moment sie beginnen. */
function CountdownSettings({
  today,
  pref,
  current,
  onClose,
}: {
  today: DateKey
  pref: HolidayCountdownPref
  current: Period | null
  onClose: () => void
}) {
  const { periods, setPref } = useData()
  const ferien = upcomingFerien(periods, today)
  const [choice, setChoice] = useState<string | null>(pref.periodId && ferien.some((p) => p.id === pref.periodId) ? pref.periodId : null)
  // Ferien, deren Beginn man gerade einstellt: die gewählten, sonst die nächsten
  const period = (choice ? ferien.find((p) => p.id === choice) : ferien[0]) ?? current
  const initial = (p: Period | null) => {
    const saved = p ? pref.times[p.id] : undefined
    return {
      exact: !!saved,
      date: saved?.slice(0, 10) ?? (p ? lastWeekdayBefore(p.start_date) : today),
      time: saved?.slice(11) ?? '16:00',
    }
  }
  const [form, setForm] = useState(() => initial(period))

  function pick(id: string | null) {
    setChoice(id)
    setForm(initial((id ? ferien.find((p) => p.id === id) : ferien[0]) ?? null))
  }

  // Der Moment muss vor dem Ende der Ferien liegen (sonst wären sie schon vorbei, wenn sie "beginnen")
  const valid = !form.exact || !period || form.date <= period.end_date

  function save() {
    if (!valid) return
    const times = { ...pref.times }
    // Einstellungen vergangener oder gelöschter Ferien fallen weg
    for (const id of Object.keys(times)) if (!ferien.some((p) => p.id === id)) delete times[id]
    if (period) {
      if (form.exact) times[period.id] = `${form.date}T${form.time}`
      else delete times[period.id]
    }
    setPref('holidayCountdown', { periodId: choice, times })
    onClose()
  }

  return (
    <Modal
      title="Ferien-Countdown"
      eyebrow="Ferien"
      icon="clock"
      onClose={onClose}
      footer={
        <>
          <div className="flex-1" />
          <button type="button" className="btn-secondary" onClick={onClose}>
            Abbrechen
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={!valid}>
            Speichern
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <span className="label">Welche Ferien?</span>
          <div className="space-y-2">
            <FerienChoice pressed={choice === null} onClick={() => pick(null)} title="Automatisch" detail={ferien[0] ? `immer die nächsten – jetzt ${ferien[0].name}` : 'immer die nächsten'} />
            {ferien.map((p) => (
              <FerienChoice
                key={p.id}
                pressed={choice === p.id}
                onClick={() => pick(p.id)}
                title={p.name}
                detail={`ab ${formatWeekday(p.start_date)} ${formatDate(p.start_date)} · in ${daysBetween(today, p.start_date)} Tagen`}
              />
            ))}
          </div>
        </div>

        {period && (
          <div>
            <label className="flex items-center justify-between gap-3">
              <span>
                <span className="block font-semibold">Genauer Beginn</span>
                <span className="block text-sm text-slate-500">
                  z. B. nach der letzten Lektion. Aus = ab Mitternacht ({formatWeekday(period.start_date)} {formatDate(period.start_date).slice(0, 6)})
                </span>
              </span>
              <input
                type="checkbox"
                className="switch"
                checked={form.exact}
                onChange={(e) => setForm({ ...form, exact: e.target.checked })}
              />
            </label>
            {form.exact && (
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <div>
                  <label className="label" htmlFor="countdown-date">Datum</label>
                  <input
                    id="countdown-date"
                    type="date"
                    className="input"
                    value={form.date}
                    max={period.end_date}
                    onChange={(e) => e.target.value && setForm({ ...form, date: e.target.value })}
                  />
                </div>
                <div>
                  <span className="label">Uhrzeit</span>
                  <TimeInput label="Uhrzeit" value={form.time} onChange={(time) => setForm({ ...form, time })} />
                </div>
              </div>
            )}
            {!valid && (
              <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                Der Beginn muss vor dem Ende der Ferien liegen.
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

function FerienChoice({ pressed, onClick, title, detail }: { pressed: boolean; onClick: () => void; title: string; detail: string }) {
  return (
    <button type="button" className="choice choice-sm w-full justify-start! gap-3! px-4! text-left" aria-pressed={pressed} onClick={onClick}>
      <Icon name={pressed ? 'check' : 'sun'} className="h-5 w-5 shrink-0" strokeWidth={2.2} />
      <span className="min-w-0">
        <span className="block truncate font-bold">{title}</span>
        <span className="block truncate text-xs opacity-75">{detail}</span>
      </span>
    </button>
  )
}
