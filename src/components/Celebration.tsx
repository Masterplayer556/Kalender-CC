// Kleine Feier, wenn die letzte Lernzeit eines kommenden Tests abgehakt ist: eine Sonne geht auf,
// Strahlen drehen sich, Funken fliegen – und nach gut drei Sekunden ist alles wieder weg (Tippen schliesst sofort).
// Aussehen in styles/sunset.css (.celebrate …). Bei "Bewegung reduzieren" erscheint sie ohne Bewegung.

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useData } from '../data/DataProvider'
import { justCompleted, studyState } from '../lib/celebrate'
import { todayKey } from '../lib/dates'

const SPARKS = Array.from({ length: 14 }, (_, i) => ({ angle: (360 / 14) * i + (i % 2) * 9, dist: 78 + (i % 3) * 22, delay: (i % 4) * 40 }))
const DURATION_MS = 3300

export function Celebration() {
  const { entries, blocksByEntry, loading, entryById } = useData()
  const before = useRef<Map<string, boolean> | null>(null)
  const [shown, setShown] = useState<{ key: number; title: string } | null>(null)

  useEffect(() => {
    if (loading) return
    const now = studyState(entries, blocksByEntry, todayKey())
    const prev = before.current
    before.current = now
    if (!prev) return // erstes Laden: nur merken
    const done = justCompleted(prev, now)
    if (done.length) setShown({ key: Date.now(), title: entryById.get(done[0])?.title ?? '' })
  }, [entries, blocksByEntry, loading, entryById])

  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => setShown(null), DURATION_MS)
    return () => clearTimeout(timer)
  }, [shown])

  if (!shown) return null
  return (
    <div key={shown.key} className="celebrate" role="status" onClick={() => setShown(null)}>
      <div className="celebrate-sun" aria-hidden>
        <span className="celebrate-rays" />
        <span className="celebrate-disc" />
        {SPARKS.map((s, i) => (
          <span key={i} className="celebrate-spark" style={{ '--a': `${s.angle}deg`, '--d': `${s.dist}px`, '--delay': `${s.delay}ms` } as CSSProperties} />
        ))}
      </div>
      <div className="celebrate-card">
        <div className="tag-label ink-accent">Alles gelernt</div>
        <div className="serif mt-1 text-[26px] leading-tight">{shown.title}</div>
        <div className="muted mt-1 text-sm font-semibold">Alle Lernzeiten erledigt – du bist bereit.</div>
      </div>
    </div>
  )
}
