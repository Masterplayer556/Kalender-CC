import { describe, expect, it } from 'vitest'
import { goldenLabel, goldenState, nextGolden } from '../src/lib/golden'

const at = (hhmm: string) => Date.parse(`2026-12-04T${hhmm}:00Z`)
const block = (from: string, to: string, done = false) => ({
  starts_at: `2026-12-04T${from}:00Z`,
  ends_at: `2026-12-04T${to}:00Z`,
  done,
})

describe('goldenState', () => {
  it('bis 60 Minuten vor Beginn', () => {
    expect(goldenState(block('17:00', '18:00'), at('16:35'))).toEqual({ state: 'soon', minutes: 25 })
    expect(goldenState(block('17:00', '18:00'), at('16:00'))).toEqual({ state: 'soon', minutes: 60 })
    expect(goldenState(block('17:00', '18:00'), at('15:59'))).toBeNull()
  })
  it('während sie läuft', () => {
    expect(goldenState(block('17:00', '18:00'), at('17:00'))).toEqual({ state: 'running' })
    expect(goldenState(block('17:00', '18:00'), at('17:59'))).toEqual({ state: 'running' })
  })
  it('nicht mehr nach dem Ende und nie, wenn erledigt', () => {
    expect(goldenState(block('17:00', '18:00'), at('18:00'))).toBeNull()
    expect(goldenState(block('17:00', '18:00', true), at('16:50'))).toBeNull()
  })
})

describe('goldenLabel / nextGolden', () => {
  it('Text', () => {
    expect(goldenLabel({ state: 'running' })).toBe('läuft gerade')
    expect(goldenLabel({ state: 'soon', minutes: 25 })).toBe('in 25 Min.')
  })
  it('nimmt die früheste Lernzeit in der Golden Hour', () => {
    const blocks = [block('19:00', '20:00'), block('16:30', '17:30'), block('17:10', '18:00'), block('15:00', '16:00')]
    expect(nextGolden(blocks, at('16:40'))?.block).toBe(blocks[1])
    expect(nextGolden(blocks, at('12:00'))).toBeNull()
  })
})
