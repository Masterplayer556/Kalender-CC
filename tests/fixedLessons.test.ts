import { describe, expect, it } from 'vitest'
import { asFixedLessons, nextLessonBlock, type FixedLesson } from '../src/lib/fixedLessons'
import { fromRows, serverRows, toRows } from '../src/lib/syncedPrefs'

// Erfundene Zeiten
const di: FixedLesson = { label: 'Lernen (Di)', weekday: 2, start: '10:00', end: '10:45' }
const fr: FixedLesson = { label: 'Lernen (Fr)', weekday: 5, start: '08:00', end: '08:45' }

describe('feste Lektionen als Lernzeit', () => {
  it('nimmt den nächsten passenden Wochentag ab heute', () => {
    // 2026-11-04 ist ein Mittwoch
    expect(nextLessonBlock(di, [], '2026-11-04')).toEqual({ date: '2026-11-10', start: '10:00', end: '10:45', done: false })
    expect(nextLessonBlock(fr, [], '2026-11-04').date).toBe('2026-11-06')
  })

  it('heute zählt mit, wenn heute der Tag ist', () => {
    expect(nextLessonBlock(di, [], '2026-11-10').date).toBe('2026-11-10')
  })

  it('springt eine Woche weiter, wenn die Lektion schon eingetragen ist', () => {
    const blocks = [{ date: '2026-11-06', start: '08:00', end: '08:45', done: false }]
    expect(nextLessonBlock(fr, blocks, '2026-11-04').date).toBe('2026-11-13')
  })
})

describe('Schnellwahl schlägt nur kommende Schullektionen vor', () => {
  it('heutige Lektion, die schon begonnen hat → nächste Woche', () => {
    // Dienstag 2026-11-10, 10:30 (Lektion 10:00–10:45 läuft schon)
    expect(nextLessonBlock(di, [], '2026-11-10', 10 * 60 + 30).date).toBe('2026-11-17')
    expect(nextLessonBlock(di, [], '2026-11-10', 9 * 60).date).toBe('2026-11-10')
  })
  it('überspringt Ferien und freie Tage', () => {
    const ferien = { start_date: '2026-12-19', end_date: '2027-01-03' }
    // Dienstag 2026-12-15 → 22. und 29. Dezember in den Ferien → 5. Januar
    expect(nextLessonBlock(di, [{ date: '2026-12-15', start: '10:00', end: '10:45', done: false }], '2026-12-14', 0, [ferien]).date).toBe(
      '2027-01-05',
    )
    expect(nextLessonBlock(fr, [], '2026-11-04', 0, [{ start_date: '2026-11-06', end_date: '2026-11-06' }]).date).toBe('2026-11-13')
  })
})

describe('Einstellung lesen', () => {
  it('nichts gespeichert → keine Lektionen', () => {
    expect(asFixedLessons(undefined)).toEqual([])
    expect(asFixedLessons('kaputt')).toEqual([])
  })
  it('kaputte Einträge fallen weg, gültige bleiben', () => {
    const bad = [null, {}, { ...di, weekday: 7 }, { ...di, start: '25:00' }, { ...di, end: '09:00' }, { ...di, label: ' ' }]
    expect(asFixedLessons([...bad, di])).toEqual([di])
  })
  it('kommt unverändert vom Server zurück', () => {
    const rows = serverRows([{ name: 'fixedLessons', value: toRows({ fixedLessons: [di, fr] }).fixedLessons, updated_at: '2026-12-01T10:00:00Z' }])
    expect(fromRows({ fixedLessons: rows.fixedLessons.value }).fixedLessons).toEqual([di, fr])
  })
})
