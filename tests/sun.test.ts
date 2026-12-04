import { describe, expect, it } from 'vitest'
import { sunElevation } from '../src/lib/sun'

describe('sunElevation', () => {
  it('ohne Test und ab zwei Wochen steht die Sonne ganz oben', () => {
    expect(sunElevation(null)).toBe(1)
    expect(sunElevation(14)).toBe(1)
    expect(sunElevation(40)).toBe(1)
  })
  it('am Testtag ist sie untergegangen', () => {
    expect(sunElevation(0)).toBe(0)
  })
  it('sinkt in den letzten Tagen deutlich, steht eine Woche vorher noch gut sichtbar', () => {
    expect(sunElevation(7)).toBeCloseTo(0.707, 2)
    expect(sunElevation(1)).toBeCloseTo(0.267, 2)
    expect(sunElevation(3)).toBeLessThan(sunElevation(7))
  })
  it('vergangene Tage zählen wie der Testtag', () => {
    expect(sunElevation(-2)).toBe(0)
  })
})
