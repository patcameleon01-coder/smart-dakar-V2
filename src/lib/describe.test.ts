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
    // identifiants de surface osmium : pair = chemin, impair = relation
    expect(osmRef('Donnée OpenStreetMap a1006156060 — non vérifiée')).toEqual({ type: 'way', id: '503078030', url: 'https://www.openstreetmap.org/way/503078030' })
    expect(osmRef('Donnée OpenStreetMap a784584567 — non vérifiée')?.type).toBe('relation')
    expect(osmRef('rien')).toBeNull()
  })
  it('construit une phrase avec les seules données de la fiche, sans répéter le quartier', () => {
    expect(autoDescription({ name: 'X', neighborhood: 'Keur Damel', commune: "Patte d'Oie", address: "Rue KD-20, Keur Damel, Patte d'Oie" }, 'Mosquées', 'fr'))
      .toBe("Mosquées · Keur Damel, Patte d'Oie. Adresse : Rue KD-20.")
    expect(autoDescription({ name: 'X', neighborhood: 'Médina', commune: 'Dakar', address: 'Rue 11' }, 'Pharmacies', 'fr')).toBe('Pharmacies · Médina, Dakar. Adresse : Rue 11.')
    expect(autoDescription({ name: 'X', neighborhood: null, commune: null, address: null }, null, 'fr')).toBe('Lieu · Dakar.')
    expect(autoDescription({ name: 'X', neighborhood: 'Dakar', commune: 'Dakar', address: null }, 'Bank', 'en')).toBe('Bank · Dakar.')
  })
})
