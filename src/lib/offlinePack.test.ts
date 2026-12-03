import { describe, expect, it } from 'vitest'
import { pickPlaces, type PackPlace } from './offlinePack'

const P = (id: string, kind: PackPlace['kind'], lat: number | null, lng: number | null, name = id): PackPlace =>
  ({ id, slug: id, name, phone: null, lat, lng, commune: null, kind })

describe('paquet hors ligne', () => {
  const places = [P('loin', 'hopital', 14.80, -17.30), P('pres', 'hopital', 14.70, -17.45), P('pharma', 'pharmacie24', 14.70, -17.45), P('sanspos', 'hopital', null, null, 'Aaa')]
  it('filtre par type et trie par distance quand la position est connue', () => {
    const r = pickPlaces(places, 'hopital', { lat: 14.7, lng: -17.45 })
    expect(r.map((p) => p.id).slice(0, 2)).toEqual(['pres', 'loin'])
    expect(r.every((p) => p.kind === 'hopital')).toBe(true)
  })
  it('trie par nom sans position', () => {
    expect(pickPlaces(places, 'hopital', null).map((p) => p.id)).toEqual(['sanspos', 'loin', 'pres'])
  })
})
