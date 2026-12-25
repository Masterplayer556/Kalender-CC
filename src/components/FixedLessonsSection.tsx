// "Mehr" → Feste Lernlektionen: Zeiten für die Schnellwahl bei den Lernzeiten (auf allen Geräten gleich).

import { useState } from 'react'
import { useData } from '../data/DataProvider'
import { asFixedLessons, isValidLesson, type FixedLesson } from '../lib/fixedLessons'
import { Icon } from './Icon'
import { TimeInput } from './TimeInput'

const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] // Woche beginnt am Montag

function Editor({ saved, onSave }: { saved: FixedLesson[]; onSave: (lessons: FixedLesson[]) => void }) {
  const [lessons, setLessons] = useState(saved)
  const update = (i: number, patch: Partial<FixedLesson>) =>
    setLessons(lessons.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const changed = JSON.stringify(lessons) !== JSON.stringify(saved)

  return (
    <>
      <ul className="space-y-3">
        {lessons.map((l, i) => (
          <li key={i} className="space-y-2 rounded-(--r-ctl) bg-(--surface-2) p-2">
            <div className="flex gap-2">
              <input
                className="input"
                placeholder="Name auf dem Knopf"
                aria-label="Name der Lektion"
                maxLength={30}
                value={l.label}
                onChange={(e) => update(i, { label: e.target.value })}
              />
              <button
                type="button"
                className="btn-icon text-slate-500"
                aria-label={`Lektion ${l.label} entfernen`}
                onClick={() => setLessons(lessons.filter((_, j) => j !== i))}
              >
                <Icon name="trash" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="input w-auto! flex-1"
                aria-label="Wochentag"
                value={l.weekday}
                onChange={(e) => update(i, { weekday: Number(e.target.value) })}
              >
                {WEEK_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {WEEKDAYS[d]}
                  </option>
                ))}
              </select>
              <TimeInput label="Von" value={l.start} onChange={(start) => update(i, { start })} />
              <span>–</span>
              <TimeInput label="Bis" value={l.end} onChange={(end) => update(i, { end })} />
            </div>
            {!isValidLesson(l) && (
              <p className="text-xs text-red-600">{l.label.trim() ? 'Ende muss nach dem Start liegen.' : 'Es braucht einen Namen.'}</p>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setLessons([...lessons, { label: '', weekday: 1, start: '08:00', end: '08:45' }])}
        >
          <Icon name="plus" /> Lektion hinzufügen
        </button>
        {changed && (
          <button
            type="button"
            className="btn-primary"
            disabled={!lessons.every(isValidLesson)}
            onClick={() => onSave(lessons.map((l) => ({ ...l, label: l.label.trim() })))}
          >
            Speichern
          </button>
        )}
      </div>
    </>
  )
}

export function FixedLessonsSection() {
  const { prefs, setPref } = useData()
  const saved = asFixedLessons(prefs.fixedLessons)
  return (
    <section className="tile space-y-3 p-4" aria-labelledby="lessons-title">
      <h2 id="lessons-title" className="font-bold">
        Feste Lernlektionen
      </h2>
      <p className="text-sm text-slate-500">Erscheinen im Eintrag bei den Lernzeiten als Schnellwahl.</p>
      {/* key: Kommt vom Server ein neuer Stand, beginnt das Formular mit diesen Werten */}
      <Editor key={JSON.stringify(saved)} saved={saved} onSave={(lessons) => setPref('fixedLessons', lessons)} />
    </section>
  )
}
