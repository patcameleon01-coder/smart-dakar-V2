import { describe, expect, it } from 'vitest'
import { placeShareText, waShareUrl } from './share'

describe('partage WhatsApp', () => {
  it('encode le texte dans un lien wa.me', () => {
    expect(waShareUrl('a b&c')).toBe('https://wa.me/?text=a%20b%26c')
  })
  it('compose une fiche complète sans champ vide', () => {
    const s = placeShareText({ name: 'Pharmacie X', slug: 'pharmacie-x', area: 'Yoff', phone: '+221 33 820 00 00', lat: 14.75, lng: -17.46, status: 'Ouvert maintenant' }, 'https://exemple.sn')
    expect(s).toContain('*Pharmacie X*')
    expect(s).toContain('Ouvert maintenant')
    expect(s).toContain('📞 +221 33 820 00 00')
    expect(s).toContain('destination=14.75,-17.46')
    expect(s.endsWith('https://exemple.sn/lieu/pharmacie-x')).toBe(true)
    expect(placeShareText({ name: 'Y', slug: 'y' }, 'https://e.sn')).toBe('📍 *Y*\nhttps://e.sn/lieu/y')
  })
})
