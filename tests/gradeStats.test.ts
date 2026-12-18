import { describe, expect, it } from 'vitest'
import { overallDelta, gradeTimeline, overallTrend, runningAverage, trendDelta } from '../src/lib/gradeStats'

describe('runningAverage', () => {
  it('ein Punkt pro Datum, gewichtet und chronologisch', () => {
    const points = runningAverage([
      { date: '2026-09-10', grade: 5, weight: 1 },
      { date: '2026-08-20', grade: 4, weight: 1 },
      { date: '2026-09-10', grade: 6, weight: 2 },
    ])
    expect(points).toEqual([
      { date: '2026-08-20', value: 4 },
      // (4 + 5 + 6×2) / 4 = 21 / 4
      { date: '2026-09-10', value: 5.25 },
    ])
  })
  it('ohne Noten → leer', () => {
    expect(runningAverage([])).toEqual([])
  })
})

describe('overallTrend', () => {
  it('Durchschnitt der gerundeten Fachnoten nach jedem Datum', () => {
    const points = overallTrend([
      { subject_id: 'm', date: '2026-09-01', grade: 5.2, weight: 1 }, // Mathe → 5
      { subject_id: 'f', date: '2026-09-05', grade: 4.3, weight: 1 }, // Franz → 4.5
      { subject_id: 'm', date: '2026-09-05', grade: 6, weight: 1 }, // Mathe 5.6 → 5.5
    ])
    expect(points).toEqual([
      { date: '2026-09-01', value: 5 },
      { date: '2026-09-05', value: 5 }, // (5.5 + 4.5) / 2
    ])
  })
})

describe('trendDelta', () => {
  const points = [
    { date: '2026-09-01', value: 4.5 },
    { date: '2026-10-01', value: 4.75 },
    { date: '2026-10-20', value: 5 },
  ]
  it('vergleicht mit dem letzten Punkt vor dem Stichtag', () => {
    expect(trendDelta(points, '2026-10-05')).toBeCloseTo(0.25)
  })
  it('ohne früheren Punkt → Vergleich mit dem ersten', () => {
    expect(trendDelta(points, '2026-08-01')).toBeCloseTo(0.5)
  })
  it('nur ein Punkt → null', () => {
    expect(trendDelta(points.slice(0, 1), '2026-10-05')).toBeNull()
  })
})

describe('gradeTimeline', () => {
  const grades = [
    { subject_id: 'm', date: '2026-09-01', grade: 5, weight: 1 },
    { subject_id: 'f', date: '2026-09-05', grade: 4, weight: 1 },
    { subject_id: 'm', date: '2026-09-05', grade: 6, weight: 1 },
    { subject_id: 'm', date: '2026-10-01', grade: 4, weight: 2 },
  ]
  const steps = gradeTimeline(grades)
  it('ein Schritt pro Datum, chronologisch', () => {
    expect(steps.map((s) => s.date)).toEqual(['2026-09-01', '2026-09-05', '2026-10-01'])
    expect(steps[1].grades).toHaveLength(2)
  })
  it('erster Schritt: kein Vorher', () => {
    expect(steps[0].overallBefore).toBeNull()
    expect(steps[0].overallAfter).toBe(5)
    expect(steps[0].subjects).toEqual([{ subject_id: 'm', before: null, after: 5 }])
  })
  it('Fach- und Gesamtschnitt vorher → nachher', () => {
    // Mathe 5 → 5.5 (Zeugnis 5.5), Franz neu 4 → Gesamt (5.5 + 4) / 2
    expect(steps[1].overallBefore).toBe(5)
    expect(steps[1].overallAfter).toBe(4.75)
    expect(steps[1].subjects).toEqual([
      { subject_id: 'f', before: null, after: 4 },
      { subject_id: 'm', before: 5, after: 5.5 },
    ])
    // Mathe (5 + 6 + 4×2) / 4 = 4.75 → Zeugnis 5, Gesamt (5 + 4) / 2
    expect(steps[2].subjects).toEqual([{ subject_id: 'm', before: 5.5, after: 4.75 }])
    expect(steps[2].overallAfter).toBe(4.5)
  })
  it('letzter Schritt = Ende von overallTrend', () => {
    expect(steps.map((s) => s.overallAfter)).toEqual(overallTrend(grades).map((p) => p.value))
  })
})

describe('overallDelta', () => {
  const g = (subject_id: string, date: string, grade: number) => ({ subject_id, date, grade, weight: 1 })
  it('zeigt kein ▼, wenn nur ein neues Fach mit tieferer Note dazukommt', () => {
    const grades = [g('d', '2026-10-01', 5), g('m', '2026-10-02', 5), g('neu', '2026-12-10', 4)]
    // Mit allen Fächern: 5 → (5 + 5 + 4) / 3 = 4.67, also «schlechter»
    expect(overallDelta(grades, '2026-11-17')).toBe(0)
  })
  it('zeigt eine echte Veränderung der bisherigen Fächer', () => {
    const grades = [g('d', '2026-10-01', 5), g('m', '2026-10-02', 5), g('m', '2026-12-10', 6)]
    // m: (5 + 6) / 2 = 5.5 → Zeugnis 5.5; Gesamt 5 → 5.25
    expect(overallDelta(grades, '2026-11-17')).toBe(0.25)
    expect(overallDelta([g('d', '2026-10-01', 5)], '2026-11-17')).toBeNull()
  })
})
