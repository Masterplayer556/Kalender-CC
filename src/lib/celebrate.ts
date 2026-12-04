// Sonnen-Effekt: Sobald die letzte Lernzeit eines kommenden Tests abgehakt ist, gibt es eine kleine Feier.
// Dafür merkt sich die App pro Test, ob schon alle Lernzeiten erledigt sind, und vergleicht mit vorher.

import type { DateKey } from './dates'
import type { Entry, StudyBlock } from '../types'

/** Pro kommendem Test mit Lernzeiten: sind alle erledigt? (Tests ohne Lernzeiten fehlen.) */
export function studyState(entries: Entry[], blocksByEntry: Map<string, StudyBlock[]>, today: DateKey): Map<string, boolean> {
  const state = new Map<string, boolean>()
  for (const e of entries) {
    if (e.category !== 'test' || e.date < today) continue
    const blocks = blocksByEntry.get(e.id) ?? []
    if (blocks.length) state.set(e.id, blocks.every((b) => b.done))
  }
  return state
}

/**
 * Tests, die gerade fertig gelernt wurden: vorher noch offen, jetzt alle Lernzeiten erledigt.
 * Ein neuer Test, der schon fertig gelernt ankommt (z. B. beim ersten Laden), zählt nicht.
 */
export function justCompleted(before: Map<string, boolean>, after: Map<string, boolean>): string[] {
  return [...after].filter(([id, done]) => done && before.get(id) === false).map(([id]) => id)
}
