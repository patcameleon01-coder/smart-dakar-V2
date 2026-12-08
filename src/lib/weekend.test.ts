import { describe, expect, it } from 'vitest'
import { isWeekend, moodOf, weekendCategories } from './weekend'

describe('week-end', () => {
  it('samedi et dimanche seulement', () => {
    expect(isWeekend(new Date('2026-12-12T10:00:00Z'))).toBe(true)
    expect(isWeekend(new Date('2026-12-13T23:30:00Z'))).toBe(true)
    expect(isWeekend(new Date('2026-12-14T00:30:00Z'))).toBe(false)
    expect(isWeekend(new Date('2026-12-11T12:00:00Z'))).toBe(false)
  })
  it('météo → humeur', () => {
    expect(moodOf(null)).toBe('mild')
    expect(moodOf({ tempC: 31, code: 0, observedAt: '' })).toBe('hot')
    expect(moodOf({ tempC: 31, code: 61, observedAt: '' })).toBe('rain')
    expect(moodOf({ tempC: 24, code: 2, observedAt: '' })).toBe('mild')
  })
  it('rubriques : plages s’il fait chaud, musées s’il pleut, objectifs ajoutés', () => {
    expect(weekendCategories('hot', [])).toContain('plages')
    expect(weekendCategories('rain', [])).toContain('musees')
    expect(weekendCategories('rain', [])).not.toContain('plages')
    expect(weekendCategories('mild', ['restaurant'])).toContain('restaurants')
    expect(weekendCategories('mild', [], 1)).not.toEqual(weekendCategories('mild', [], 0))
  })
})
