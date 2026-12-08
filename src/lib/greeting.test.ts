import { describe, expect, it } from 'vitest'
import { cleanPseudo, dayPart, pseudoOf } from './greeting'

describe('dayPart (heure de Dakar)', () => {
  it('matin, après-midi, soir', () => {
    expect(dayPart(new Date('2026-12-08T04:59:00Z'))).toBe('evening')
    expect(dayPart(new Date('2026-12-08T05:00:00Z'))).toBe('morning')
    expect(dayPart(new Date('2026-12-08T11:59:00Z'))).toBe('morning')
    expect(dayPart(new Date('2026-12-08T12:00:00Z'))).toBe('afternoon')
    expect(dayPart(new Date('2026-12-08T17:59:00Z'))).toBe('afternoon')
    expect(dayPart(new Date('2026-12-08T18:00:00Z'))).toBe('evening')
  })
})

describe('pseudoOf', () => {
  it('préfère le pseudo, puis le nom affiché', () => {
    expect(pseudoOf({ user_metadata: { pseudo: ' Alfredo ', display_name: 'Patrick' } } as never)).toBe('Alfredo')
    expect(pseudoOf({ user_metadata: { display_name: 'Patrick' } } as never)).toBe('Patrick')
    expect(pseudoOf({ user_metadata: {} } as never)).toBeNull()
    expect(pseudoOf(null)).toBeNull()
  })
  it('nettoie', () => {
    expect(cleanPseudo('<b>Al</b>')).toBe('bAl/b')
    expect(cleanPseudo('x'.repeat(40))).toHaveLength(30)
  })
})
