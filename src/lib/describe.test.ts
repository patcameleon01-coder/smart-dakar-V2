import { describe, expect, it } from 'vitest'
import { autoDescription, isImportNote, osmRef } from './describe'

const note = 'Donnée OpenStreetMap n4075391722 — non vérifiée. © OpenStreetMap contributors (ODbL). Adresse/téléphone à confirmer.'

describe('description des fiches importées', () => {
  it('reconnaît la note technique', () => {
    expect(isImportNote(note)).toBe(true)
    expect(isImportNote('Pharmacie familiale ouverte depuis 1990.')).toBe(false)
    expect(isImportNote(null)).toBe(false)
  })
  it('extrait la référence OpenStreetMap', () => {
    expect(osmRef(note)).toEqual({ type: 'node', id: '4075391722', url: 'https://www.openstreetmap.org/node/4075391722' })
    expect(osmRef('Donnée OpenStreetMap w191634699 — non vérifiée')?.type).toBe('way')
    expect(osmRef('rien')).toBeNull()
  })
  it('construit une phrase avec les seules données de la fiche', () => {
    expect(autoDescription({ name: 'X', neighborhood: 'Médina', commune: 'Dakar', address: 'Rue 11' }, 'Pharmacie', 'fr')).toBe('Pharmacie à Médina, Dakar, Rue 11.')
    expect(autoDescription({ name: 'X', neighborhood: null, commune: null, address: null }, null, 'fr')).toBe('Lieu à Dakar.')
    expect(autoDescription({ name: 'X', neighborhood: 'Dakar', commune: 'Dakar', address: null }, 'Bank', 'en')).toBe('Bank in Dakar.')
  })
})
