import { useState } from 'react'
import { useData } from '../../data/DataProvider'
import type { Entry } from '../../types'
import { Icon } from '../Icon'

/** Eintrag in "Dein Tag": Titel, Fach, Haken zum Abhaken (beim Abhaken läuft ein grüner Ring nach aussen) */
export function EntryCard({ entry, color, onOpen, onToggle }: { entry: Entry; color: string; onOpen: () => void; onToggle: (done: boolean) => void }) {
  const { subjectById } = useData()
  const [ring, setRing] = useState(false)
  return (
    // Farbiger Streifen links in der Fachfarbe
    <div className={`tile flex min-h-16 items-center gap-1 pr-2 ${entry.done ? 'opacity-70' : ''}`} style={{ boxShadow: `inset 5px 0 0 ${color}, var(--tile-shadow)` }}>
      <button className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4.5 text-left" onClick={onOpen}>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[17px] font-bold ${entry.done ? 'muted line-through' : ''}`}>{entry.title}</span>
          <span className="mt-1 flex items-center gap-2 text-[13px]">
            <span
              className="inline-flex h-[22px] items-center rounded-(--r-chip) px-2 text-xs font-bold"
              style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
            >
              {entry.subject_id ? subjectById.get(entry.subject_id)?.name : 'ohne Fach'}
            </span>
            <span className="muted">{{ test: 'Test', aufgabe: 'Aufgabe', event: 'Event', sonstiges: 'Sonstiges' }[entry.category]}</span>
          </span>
        </span>
      </button>
      <button
        className="grid h-11 w-11 shrink-0 place-items-center"
        aria-label={entry.done ? `${entry.title} als offen markieren` : `${entry.title} erledigt`}
        aria-pressed={entry.done}
        onClick={() => {
          if (!entry.done) setRing(true)
          onToggle(!entry.done)
        }}
      >
        <span
          className={`grid h-7 w-7 place-items-center rounded-[10px] border-2 ${
            entry.done ? 'border-transparent bg-green-600 text-white shadow-[0_4px_10px_-3px_rgb(22_163_74/0.6)]' : 'border-(--line)'
          } ${ring ? 'check-ring' : ''}`}
          onAnimationEnd={(e) => e.animationName === 'check-ring' && setRing(false)}
        >
          {entry.done && <Icon name="check" className="check-pop h-4 w-4" strokeWidth={3.4} />}
        </span>
      </button>
    </div>
  )
}
