import { describe, expect, it } from 'vitest'
import { categoryFamily, searchNearPack } from './nearPack'
import type { SearchResult } from './types'

const row = (o: Partial<SearchResult>): SearchResult => ({
  id: o.slug ?? 'x', slug: 'x', name: 'X', category_slug: 'pharmacies', commune: 'Grand Yoff', neighborhood: null, address: null,
  lat: 14.745, lng: -17.45, phone: null, verification: 'unverified', price_min: null, price_max: null, price_as_of: null,
  updated_at: '2026-12-10', distance_m: null, ...o,
})
const cats = [
  { id: 'a', slug: 'sante', parent_id: null },
  { id: 'b', slug: 'pharmacies', parent_id: 'a' },
  { id: 'c', slug: 'cliniques', parent_id: 'a' },
  { id: 'd', slug: 'banques', parent_id: null },
]
const rows = [
  row({ slug: 'p1', name: 'Pharmacie Amine Kané', lat: 14.7451, lng: -17.4501 }),
  row({ slug: 'p2', name: 'Pharmacie du Marché', lat: 14.76, lng: -17.45, neighborhood: 'HLM Grand Yoff' }),
  row({ slug: 'c1', name: 'Clinique Zénith', category_slug: 'cliniques', lat: 14.746, lng: -17.45 }),
  row({ slug: 'b1', name: 'CBAO — agence Grand Yoff', category_slug: 'banques', lat: 14.744, lng: -17.45 }),
]

describe('copie hors ligne « autour de chez moi »', () => {
  it('une catégorie parente couvre ses sous-catégories', () => {
    expect([...categoryFamily('sante', cats)].sort()).toEqual(['cliniques', 'pharmacies', 'sante'])
    expect([...categoryFamily('inconnue', cats)]).toEqual(['inconnue'])
  })
  it('filtre par mots sans accents ni casse, et trie par distance', () => {
    const r = searchNearPack(rows, { q: 'pharmacie', lat: 14.745, lng: -17.45 }, cats)
    expect(r.map((x) => x.slug)).toEqual(['p1', 'p2'])
    expect(r[0].distance_m).toBeLessThan(50)
    expect(searchNearPack(rows, { q: 'zenith' }, cats).map((x) => x.slug)).toEqual(['c1'])
  })
  it('respecte la catégorie, le rayon, le quartier et la pagination', () => {
    expect(searchNearPack(rows, { category: 'sante' }, cats).map((x) => x.slug).sort()).toEqual(['c1', 'p1', 'p2'])
    expect(searchNearPack(rows, { lat: 14.745, lng: -17.45, radiusM: 500 }, cats).map((x) => x.slug)).not.toContain('p2')
    expect(searchNearPack(rows, { neighborhood: 'hlm grand yoff' }, cats).map((x) => x.slug)).toEqual(['p2'])
    expect(searchNearPack(rows, { pageSize: 2, page: 1 }, cats)).toHaveLength(2)
  })
})
