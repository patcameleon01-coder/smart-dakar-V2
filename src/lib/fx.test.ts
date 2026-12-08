import { describe, expect, it } from 'vitest'
import { currencyOf, fixedRate, formatConverted, timeIn, timeZoneOf } from './fx'

describe('conversion FCFA et heure du pays', () => {
  it('connaît la monnaie et le fuseau des pays', () => {
    expect(currencyOf('FR')).toBe('EUR')
    expect(currencyOf('US')).toBe('USD')
    expect(currencyOf('ML')).toBe('XOF')
    expect(timeZoneOf('FR')).toBe('Europe/Paris')
    expect(currencyOf(null)).toBeNull()
  })
  it("utilise la parité fixe de l'euro", () => {
    const fx = fixedRate('EUR')!
    expect(fx.fixed).toBe(true)
    expect(formatConverted(655957, fx, 'fr')).toMatch(/1\s?000\s?€/)
    expect(fixedRate('USD')).toBeNull()
  })
  it("donne l'heure dans le fuseau du pays", () => {
    const at = new Date('2026-12-08T12:00:00Z')
    expect(timeIn('FR', 'fr', at)).toMatch(/13:00/)
    expect(timeIn('ZZ', 'fr', at)).toBeNull()
  })
})
