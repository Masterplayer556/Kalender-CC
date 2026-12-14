import { describe, expect, it } from 'vitest'
import { smoothPath } from '../src/components/GradeChart'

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
})
