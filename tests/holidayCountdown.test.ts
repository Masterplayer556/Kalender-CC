import { describe, expect, it } from 'vitest'
import {
  asCountdownPref,
  chosenFerien,
  countdownPhase,
  SPLASHES,
  SPLASH_MS,
  splashIndex,
  sameLine,
  countdownTarget,
  lastWeekdayBefore,
  movedCountdown,
  localDateTimeMs,
  splitRemaining,
  upcomingFerien,
} from '../src/lib/holidayCountdown'
import { holidayStatus } from '../src/lib/periods'
import type { Period } from '../src/types'

const period = (partial: Partial<Period>): Period => ({
  id: partial.name ?? 'p',
  user_id: 'u',
  name: 'Ferien',
  kind: 'ferien',
  start_date: '2026-12-24',
  end_date: '2027-01-03',
  created_at: '',
  ...partial,
})

const winter = period({ name: 'Winterferien' })
const sport = period({ name: 'Sportferien', start_date: '2027-02-06', end_date: '2027-02-21' })
const herbst = period({ name: 'Herbstferien', start_date: '2026-10-03', end_date: '2026-10-18' })
const frei = period({ name: 'Auffahrt', kind: 'frei', start_date: '2026-12-10', end_date: '2026-12-10' })
const all = [sport, herbst, winter, frei]

describe('Ferien-Countdown', () => {
  it('kaputte oder fehlende Einstellung = automatisch', () => {
    expect(asCountdownPref(undefined)).toEqual({ periodId: null, times: {} })
    expect(asCountdownPref({ periodId: 3, times: { a: '2026-12-23T15:10', b: 'gestern' } })).toEqual({
      periodId: null,
      times: { a: '2026-12-23T15:10' },
    })
  })

  it('nur kommende Ferien sind wählbar, nach Beginn sortiert', () => {
    expect(upcomingFerien(all, '2026-12-08').map((p) => p.name)).toEqual(['Winterferien', 'Sportferien'])
  })

  it('gewählte Ferien zählen statt der nächsten – vergangene fallen zurück auf automatisch', () => {
    const pref = { periodId: 'Sportferien', times: {} }
    const chosen = chosenFerien(all, '2026-12-08', pref)
    expect(holidayStatus(all, '2026-12-08', chosen)).toMatchObject({ state: 'upcoming', period: sport, daysUntil: 60 })
    expect(chosenFerien(all, '2026-12-08', { periodId: 'Herbstferien', times: {} })).toBeNull()
    expect(holidayStatus(all, '2026-12-08', null)).toMatchObject({ period: winter, daysUntil: 16 })
  })

  it('verschobene Ferien nehmen den eingestellten Moment mit (KA-B10)', () => {
    // Sportferien ab Sa 6.2.2027, eingestellt Fr 5.2. 15:10
    const pref = { periodId: 'Sportferien', times: { Sportferien: '2027-02-05T15:10', Winterferien: '2026-12-23T12:00' } }
    const at = (start: string, p = pref) => movedCountdown(p, sport, start)?.times.Sportferien
    expect(at('2027-02-13')).toBe('2027-02-12T15:10') // eine Woche später
    expect(at('2027-02-08')).toBe('2027-02-05T15:10') // ab Montag: weiterhin der Freitag davor
    expect(at('2027-02-13', { ...pref, times: { ...pref.times, Sportferien: '2027-02-04T12:00' } })).toBe('2027-02-11T12:00') // anderer Tag
    expect(movedCountdown(pref, sport, '2027-02-13')).toMatchObject({ periodId: 'Sportferien', times: { Winterferien: '2026-12-23T12:00' } })
    expect(movedCountdown(pref, sport, sport.start_date)).toBeNull()
    expect(movedCountdown({ periodId: null, times: {} }, sport, '2027-02-13')).toBeNull()
  })

  it('Beginn: eingestellte Uhrzeit oder Mitternacht des ersten Ferientags', () => {
    expect(countdownTarget(winter, { periodId: null, times: {} })).toEqual({ at: '2026-12-24T00:00', custom: false })
    expect(countdownTarget(winter, { periodId: null, times: { Winterferien: '2026-12-23T15:10' } })).toEqual({
      at: '2026-12-23T15:10',
      custom: true,
    })
  })

  it('Restzeit in Tage, Stunden, Minuten, Sekunden', () => {
    const now = localDateTimeMs('2026-12-08T08:45') + 30_000
    expect(splitRemaining(localDateTimeMs('2026-12-23T15:10') - now)).toEqual({ days: 15, hours: 6, minutes: 24, seconds: 30 })
    expect(splitRemaining(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  })

  it('Vorschlag: letzter Wochentag vor den Ferien', () => {
    expect(lastWeekdayBefore('2026-12-24')).toBe('2026-12-23') // Do → Mi
    expect(lastWeekdayBefore('2027-02-06')).toBe('2027-02-05') // Sa → Fr
    expect(lastWeekdayBefore('2027-02-08')).toBe('2027-02-05') // Mo → Fr
  })

  it('Phasen werden zum Schluss immer dramatischer', () => {
    const h = 3_600_000
    expect(countdownPhase(10 * 24 * h)).toBe('far')
    expect(countdownPhase(3 * 24 * h)).toBe('week')
    expect(countdownPhase(5 * h)).toBe('day')
    expect(countdownPhase(20 * 60_000)).toBe('hour')
    expect(countdownPhase(9000)).toBe('minute')
    expect(countdownPhase(0)).toBe('done')
  })
})

describe('Splash-Sprüche', () => {
  it('ohne ß und ohne doppelte', () => {
    expect(SPLASHES.length).toBeGreaterThan(0)
    expect(new Set(SPLASHES).size).toBe(SPLASHES.length)
    expect(SPLASHES.some((s) => s.includes('ß'))).toBe(false)
  })

  it('wechseln alle 7 Sekunden der Reihe nach, jeder kommt dran', () => {
    expect(splashIndex(0, 3)).toBe(splashIndex(SPLASH_MS - 1, 3))
    const seen = new Set(Array.from({ length: SPLASHES.length }, (_, i) => splashIndex(i * SPLASH_MS, 11)))
    expect(seen.size).toBe(SPLASHES.length)
  })

  it('gleiche Zeile mit "." oder "!" gilt als gleich', () => {
    expect(sameLine('Durchhalten – es lohnt sich!', 'Durchhalten – es lohnt sich.')).toBe(true)
    expect(sameLine('Fast geschafft!', 'Durchhalten – es lohnt sich.')).toBe(false)
  })
})
