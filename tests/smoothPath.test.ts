import { describe, expect, it } from 'vitest'
import { monthTicks, smoothPath } from '../src/components/GradeChart'
import { overallTrend, runningAverage, type TrendPoint } from '../src/lib/gradeStats'

/** Alle y-Werte der Bézier-Segmente (fein abgetastet). */
function sampleY(d: string): { seg: number; y: number }[] {
  const nums = d.match(/-?\d+(\.\d+)?(e-?\d+)?/g)!.map(Number)
  let [, y0] = nums
  const out: { seg: number; y: number }[] = []
  for (let k = 2, seg = 0; k < nums.length; k += 6, seg++) {
    const [, c1, , c2, , y1] = nums.slice(k, k + 6)
    for (let t = 0; t <= 1; t += 0.01) {
      const u = 1 - t
      out.push({ seg, y: u * u * u * y0 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * y1 })
    }
    y0 = y1
  }
  return out
}

describe('smoothPath', () => {
  it('schwingt nicht über, wenn zwei Punkte sehr nah beieinander liegen (Bug: Bogen bis 6)', () => {
    // Laufender Schnitt Sport: 3.5 → 3.0 → (1 Tag später) 3.6 → (7 Wochen später) 3.86
    const pts: [number, number][] = [
      [0, 3.5],
      [20, 3.0],
      [21, 3.6],
      [70, 3.86],
    ]
    const ys = sampleY(smoothPath(pts))
    for (const { seg, y } of ys) {
      const lo = Math.min(pts[seg][1], pts[seg + 1][1]) - 1e-9
      const hi = Math.max(pts[seg][1], pts[seg + 1][1]) + 1e-9
      expect(y).toBeGreaterThanOrEqual(lo)
      expect(y).toBeLessThanOrEqual(hi)
    }
  })
  it('bleibt bei zufälligen Fach- und Gesamtverläufen immer zwischen den Punkten', () => {
    let seed = 1
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const day = (n: number) => new Date(Date.UTC(2026, 7, 15 + n)).toISOString().slice(0, 10)
    // Abweichungen sammeln und am Ende einmal prüfen: ein expect pro Kurvenpunkt (Hunderttausende) machte den
    // Test so langsam, dass er auf dem CI-Runner das Zeitlimit von 5 s überschritt
    const outside: { seg: number; y: number; from: number; to: number }[] = []
    const check = (line: TrendPoint[]) => {
      if (line.length < 3) return
      // Pixel wie im Graph: 320 px breit, Notenachse 1–6 auf 120 px
      const t0 = Date.parse(line[0].date)
      const span = Date.parse(line[line.length - 1].date) - t0
      const pts = line.map((p) => [((Date.parse(p.date) - t0) / span) * 320, ((6 - p.value) / 5) * 120] as [number, number])
      for (const { seg, y } of sampleY(smoothPath(pts))) {
        const lo = Math.min(pts[seg][1], pts[seg + 1][1]) - 1e-6
        const hi = Math.max(pts[seg][1], pts[seg + 1][1]) + 1e-6
        if (y < lo || y > hi) outside.push({ seg, y, from: pts[seg][1], to: pts[seg + 1][1] })
      }
    }
    for (let run = 0; run < 300; run++) {
      const subjects = 1 + Math.floor(rnd() * 8)
      const grades = Array.from({ length: 3 + Math.floor(rnd() * 25) }, () => ({
        subject_id: 's' + Math.floor(rnd() * subjects),
        date: day(Math.floor(rnd() * 140)),
        grade: Math.round((1 + rnd() * 5) * 4) / 4,
        weight: [0.5, 1, 1, 2][Math.floor(rnd() * 4)],
      }))
      check(runningAverage(grades.filter((g) => g.subject_id === 's0')))
      check(overallTrend(grades))
    }
    expect(outside).toEqual([])
  })
})

describe('monthTicks', () => {
  it('beschriftet die ganze Achse, ab mehr als 12 Monaten mit Jahr und ausgedünnt', () => {
    const ticks = monthTicks('2025-08-15', '2027-03-10', 8)
    expect(ticks[0]).toEqual({ key: '2025-09-01', text: 'Sep 25' })
    expect(ticks.length).toBeLessThanOrEqual(8)
    expect(ticks.at(-1)!.key > '2026-09-01').toBe(true)
  })
  it('ohne Jahr bei bis zu 12 Monaten', () => {
    expect(monthTicks('2026-08-01', '2026-12-31', 10).map((t) => t.text)).toEqual(['Sep', 'Okt', 'Nov', 'Dez'])
  })
})
