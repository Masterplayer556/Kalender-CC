// "Golden Hour": Kurz bevor eine Lernzeit beginnt (und während sie läuft), leuchtet sie warm –
// in "Dein Tag" und in der Kachel "Lernplan".

import type { StudyBlock } from '../types'

/** So viele Minuten vor Beginn wird es golden */
export const GOLDEN_MINUTES = 60

export type Golden = { state: 'soon'; minutes: number } | { state: 'running' }

/** Ist diese Lernzeit gerade in der Golden Hour? (Erledigte nie.) */
export function goldenState(block: Pick<StudyBlock, 'starts_at' | 'ends_at' | 'done'>, nowMs: number): Golden | null {
  if (block.done) return null
  const start = Date.parse(block.starts_at)
  const end = Date.parse(block.ends_at)
  if (nowMs >= start && nowMs < end) return { state: 'running' }
  const minutes = Math.ceil((start - nowMs) / 60_000)
  return minutes > 0 && minutes <= GOLDEN_MINUTES ? { state: 'soon', minutes } : null
}

/** "läuft gerade" bzw. "in 25 Min." */
export function goldenLabel(g: Golden): string {
  return g.state === 'running' ? 'läuft gerade' : `in ${g.minutes} Min.`
}

/** Die nächste Lernzeit in der Golden Hour (laufende zuerst), sonst null */
export function nextGolden<T extends Pick<StudyBlock, 'starts_at' | 'ends_at' | 'done'>>(blocks: T[], nowMs: number): { block: T; golden: Golden } | null {
  const hits = blocks
    .map((block) => ({ block, golden: goldenState(block, nowMs) }))
    .filter((x): x is { block: T; golden: Golden } => x.golden !== null)
    .sort((a, b) => a.block.starts_at.localeCompare(b.block.starts_at))
  return hits[0] ?? null
}
