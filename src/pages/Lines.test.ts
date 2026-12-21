import { describe, expect, it } from 'vitest'
import { mergeDirections } from './Lines'
import type { LineRow } from '../lib/transit'

// Données de TEST (fictives).
const row = (id: string, code: string, a: string, b: string, via: string[]): LineRow => ({
  id, network: 'dem-dikk', code, name: `${code} ${a} - ${b}`, terminus_a: a, terminus_b: b, via, fare_fcfa: null,
  source: 's', source_url: null, status: 'published', verification: 'unverified',
})

describe('annuaire des lignes : aller et retour', () => {
  it('regroupe un aller et son retour et garde l’entrée la plus détaillée', () => {
    const r = mergeDirections([row('1', '10', 'Liberté 5', 'Palais 2', ['A', 'B', 'C']), row('2', '10', 'Palais 2', 'Liberté 5', ['A'])])
    expect(r).toHaveLength(1)
    expect(r[0].bothWays).toBe(true)
    expect(r[0].via).toHaveLength(3)
  })
  it('ne fusionne pas deux lignes différentes', () => {
    const r = mergeDirections([row('1', '10', 'X', 'Y', []), row('2', '11', 'X', 'Y', []), row('3', '10', 'X', 'Z', [])])
    expect(r).toHaveLength(3)
    expect(r.every((l) => !l.bothWays)).toBe(true)
  })
})
