// Der grosse Ferien-Countdown als Bühne: Nachthimmel mit Sternen, eine Sonne, die mit jedem Schultag höher
// steigt, drehende Strahlen und glühende Ziffern, die bei jedem Wechsel von oben einfallen.
// Je näher die Ferien, desto dramatischer (lib/holidayCountdown.ts countdownPhase): letzte Woche wärmer,
// letzter Tag pulsierend, letzte 10 Sekunden eine riesige Zahl, bei 0 ein Funkenregen.
// Oben rechts ein gelber, schräg pulsierender Spruch aus SPLASHES, der alle 7 Sekunden wechselt (im grossen
// Fenster auch beim Antippen) – bis zur letzten Stunde, danach zählt nur noch die Zeit.
// Aussehen: styles/sunset.css (.fc-…). Bei "Bewegung reduzieren" steht alles still.

import { useEffect, useState, type CSSProperties } from 'react'
import { formatDate, formatWeekday } from '../../lib/dates'
import { PHASE_LINE, SPLASHES, countdownPhase, localDateTimeMs, sameLine, splashIndex, splitRemaining } from '../../lib/holidayCountdown'

/** Aktuelle Zeit, jede Sekunde neu – nur solange die App sichtbar ist. */
export function useSecondClock(): number {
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
const SPARKS = Array.from({ length: 18 }, (_, i) => ({ a: (360 / 18) * i + (i % 2) * 7, d: 90 + (i % 3) * 30, delay: (i % 5) * 60 }))

/**
 * size "tile": kompakt in der Ferien-Kachel (iPad), "stage": gross im Countdown-Fenster (Handy).
 * progress: Anteil der Zeit seit den letzten Ferien (0–1) – so hoch steht die Sonne.
 */
export function FinalCountdown({
  name,
  at,
  custom,
  progress,
  size,
}: {
  name: string
  at: string
  custom: boolean
  progress: number | null
  size: 'tile' | 'stage'
}) {
  const now = useSecondClock()
  const left = localDateTimeMs(at) - now
  // Startpunkt der Sprüche: zufällig beim Öffnen; jedes Antippen springt einen weiter
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * SPLASHES.length))
  const splash = splashIndex(now, seed)
  const phase = countdownPhase(left)
  const showSplash = SPLASHES.length > 0 && (phase === 'far' || phase === 'week' || phase === 'day')
  // Steht der Spruch schon oben, fällt die gleiche Zeile unten weg
  const line = showSplash && sameLine(SPLASHES[splash], PHASE_LINE[phase]) ? null : PHASE_LINE[phase]
  const r = splitRemaining(left)
  const [date, time] = at.split('T')
  const when = `${formatWeekday(date)} ${formatDate(date).slice(0, 6)}${custom ? ` · ${time}` : ''}`
  const rise = phase === 'done' ? 1 : Math.min(0.92, Math.max(0.08, progress ?? 0.5))
  const stage = size === 'stage'

  // Am letzten Tag fällt "0 Tage" weg – dann werden Stunden, Minuten und Sekunden gross
  const parts = [
    ...(r.days > 0 ? [{ key: 'd', value: String(r.days), label: r.days === 1 ? 'Tag' : 'Tage' }] : []),
    { key: 'h', value: pad(r.hours), label: 'Std' },
    { key: 'm', value: pad(r.minutes), label: 'Min' },
    { key: 's', value: pad(r.seconds), label: 'Sek' },
  ]

  return (
    <div className={`fc fc-${size} fc-phase-${phase} ${r.days === 0 ? 'fc-nodays' : ''} ${left > 0 && left <= 10_000 ? 'fc-ten' : ''}`} style={{ '--rise': rise } as CSSProperties}>
      <span aria-hidden className="fc-stars" />
      <span aria-hidden className="fc-rays" />
      <span aria-hidden className="fc-sun" />
      <span aria-hidden className="fc-horizon" />

      <div className="relative">
        {showSplash &&
          (stage ? (
            <button type="button" className="fc-splash" onClick={() => setSeed((x) => x + 1)} aria-label={`Spruch: ${SPLASHES[splash]} – antippen für den nächsten`}>
              <span key={splash}>{SPLASHES[splash]}</span>
            </button>
          ) : (
            <span className="fc-splash" aria-hidden>
              <span key={splash}>{SPLASHES[splash]}</span>
            </span>
          ))}
        <div className="fc-kicker">
          <span aria-hidden className="fc-live" />
          {phase === 'done' ? 'Es ist so weit' : 'Countdown'}
        </div>
        <div className={`fc-title ${stage ? 'mt-1.5' : 'mt-1'}`}>
          {phase === 'done' ? (
            <>
              <span className="serif font-normal">Endlich</span> {name}!
            </>
          ) : (
            <>
              <span className="serif font-normal">bis</span> {name}
            </>
          )}
        </div>

        {phase === 'done' ? (
          <div className="fc-done" role="status">
            {SPARKS.map((s, i) => (
              <span key={i} aria-hidden className="fc-spark" style={{ '--a': `${s.a}deg`, '--d': `${s.d}px`, '--delay': `${s.delay}ms` } as CSSProperties} />
            ))}
            <span className="fc-done-word">Ferien!</span>
          </div>
        ) : (
          <>
            <div
              className="fc-grid"
              role="timer"
              aria-label={`Noch ${r.days} Tage, ${r.hours} Stunden, ${r.minutes} Minuten und ${r.seconds} Sekunden bis ${name}`}
            >
              {parts.map((p) => (
                <div key={p.key} className={`fc-card fc-card-${p.key}`} aria-hidden>
                  {/* key = Wert: Jede neue Zahl fällt mit kurzem Aufleuchten ein */}
                  <span key={p.value} className="fc-num">
                    {p.value}
                  </span>
                  <span className="fc-label">{p.label}</span>
                </div>
              ))}
            </div>
            {/* Letzte 10 Sekunden: eine riesige Zahl über allem */}
            {left <= 10_000 && (
              <div aria-hidden className="fc-final">
                <span key={r.seconds}>{r.seconds}</span>
              </div>
            )}
          </>
        )}

        <div className="fc-foot">
          {line && <span className="fc-line">{line}</span>}
          <span className="fc-when">
            {custom ? `Ferienbeginn ${when}` : `ab ${when}, 00:00${stage ? '' : ' · Uhrzeit über das Uhr-Symbol'}`}
          </span>
        </div>
      </div>
    </div>
  )
}
