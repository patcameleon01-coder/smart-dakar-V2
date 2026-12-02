import { describe, expect, it } from 'vitest'
import { isOpenAt } from './hours'

// 2026-12-02 est un mercredi (weekday 3, 0 = dimanche).
const at = (iso: string) => new Date(iso)

describe('isOpenAt', () => {
  it('sans horaire : inconnu', () => expect(isOpenAt([], at('2026-12-02T10:00:00Z'))).toBeNull())
  it('journée classique', () => {
    const s = [{ weekday: 3, opens: '08:00', closes: '20:00' }]
    expect(isOpenAt(s, at('2026-12-02T10:00:00Z'))).toBe(true)
    expect(isOpenAt(s, at('2026-12-02T21:00:00Z'))).toBe(false)
    expect(isOpenAt(s, at('2026-12-03T10:00:00Z'))).toBe(false)
  })
  it('nuit : passe minuit', () => {
    const s = [{ weekday: 3, opens: '20:00', closes: '08:00' }]
    expect(isOpenAt(s, at('2026-12-02T23:00:00Z'))).toBe(true)
    expect(isOpenAt(s, at('2026-12-03T07:59:00Z'))).toBe(true)
    expect(isOpenAt(s, at('2026-12-03T08:00:00Z'))).toBe(false)
  })
  it('dimanche soir vers lundi matin', () => {
    const s = [{ weekday: 0, opens: '22:00', closes: '06:00' }]
    expect(isOpenAt(s, at('2026-12-07T03:00:00Z'))).toBe(true) // lundi 3 h
  })
  it('24h/24', () => {
    const s = [{ weekday: 3, opens: '00:00', closes: '00:00' }]
    expect(isOpenAt(s, at('2026-12-02T15:00:00Z'))).toBe(true)
  })
})
