import { describe, expect, it } from 'vitest'
import { parseHash, rollToday, sectionOf } from '../src/lib/router'

describe('Tageswechsel', () => {
  it('stand auf heute → springt auf den neuen Tag', () => {
    expect(rollToday({ view: 'woche', date: '2026-11-25' }, '2026-11-25', '2026-11-26')).toEqual({
      view: 'woche',
      date: '2026-11-26',
    })
  })
  it('auch in der Heute-Übersicht (Datum für den Kalender danach)', () => {
    expect(rollToday({ view: 'heute', date: '2026-11-25' }, '2026-11-25', '2026-11-26')?.date).toBe('2026-11-26')
  })
  it('selbst gewählter anderer Tag bleibt', () => {
    expect(rollToday({ view: 'tag', date: '2026-12-03' }, '2026-11-25', '2026-11-26')).toBeNull()
  })
  it('gleicher Tag → nichts ändern', () => {
    expect(rollToday({ view: 'monat', date: '2026-11-26' }, '2026-11-26', '2026-11-26')).toBeNull()
  })
})

describe('Verlauf', () => {
  it('gehört zum Bereich Noten und lässt sich direkt öffnen', () => {
    expect(sectionOf('verlauf')).toBe('noten')
    expect(parseHash('#/verlauf', '2026-12-10', 'heute').view).toBe('verlauf')
  })
})
