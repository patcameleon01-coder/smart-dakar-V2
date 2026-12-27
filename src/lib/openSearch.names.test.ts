import { describe, expect, it } from 'vitest'
import { mergeNameFirst, nameMatches, type OpenResult } from './openSearch'

const row = (id: string, name: string, total = 0) => ({ id, name, total_count: total }) as unknown as OpenResult

describe('recherche avec un nom de quartier', () => {
  it('reconnaît le nom malgré accents et tirets', () => {
    expect(nameMatches('IPG-ISTI — Campus Keur Massar', 'ipg keur massar')).toBe(true)
    expect(nameMatches('Gare Routière Petersen', 'PETERSEN')).toBe(true)
    expect(nameMatches('Pharmacie Médina', 'petersen')).toBe(false)
  })
  it('met les lieux portant ce nom en tête, sans doublon, puis ceux du quartier', () => {
    const quarter = [row('a', 'Coris Bank Médina', 73), row('g', 'Gare Routière Petersen', 73)]
    const full = [row('g', 'Gare Routière Petersen', 2), row('x', 'Lieu cité dans une adresse', 2)]
    const r = mergeNameFirst(quarter, full, 'petersen')
    expect(r.map((x) => x.id)).toEqual(['g', 'a'])
    expect(r[0].total_count).toBe(73)
  })
  it('ne vide jamais la recherche quand le quartier ne donne rien', () => {
    expect(mergeNameFirst([], [row('i', 'IPG-ISTI — Campus Keur Massar', 1)], 'ipg keur massar').map((x) => x.id)).toEqual(['i'])
  })
})
