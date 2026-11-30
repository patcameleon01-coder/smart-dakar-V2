import { describe, expect, it } from 'vitest'
import { cleanPhone, isValidSnPhone, slugify, telHref, whatsappHref, ageInDays } from './format'
import { distanceMeters, formatDistance, directionsUrl } from './geo'
import { parseEstablishment } from './validate'
import { readCache, withCache, writeCache } from './cache'

describe('téléphones', () => {
  it('valide les numéros sénégalais courants', () => {
    expect(isValidSnPhone('77 123 45 67')).toBe(true)
    expect(isValidSnPhone('+221 78 123 45 67')).toBe(true)
    expect(isValidSnPhone('33 821 00 00')).toBe(true)
    expect(isValidSnPhone('12345')).toBe(false)
    expect(isValidSnPhone('+33 6 12 34 56 78')).toBe(false)
  })
  it('construit les liens tel: et WhatsApp', () => {
    expect(cleanPhone(' +221 77-123 45 67 ')).toBe('+221771234567')
    expect(telHref('77 123 45 67')).toBe('tel:771234567')
    expect(whatsappHref('77 123 45 67')).toBe('https://wa.me/221771234567')
    expect(whatsappHref('abc')).toBeNull()
  })
})

describe('géo', () => {
  it('calcule la distance Plateau → Ngor (~8-10 km)', () => {
    const d = distanceMeters({ lat: 14.6697, lng: -17.438 }, { lat: 14.75, lng: -17.513 })
    expect(d).toBeGreaterThan(8000)
    expect(d).toBeLessThan(13000)
  })
  it('formate les distances', () => {
    expect(formatDistance(420)).toBe('420 m')
    expect(formatDistance(2400)).toBe('2.4 km')
    expect(formatDistance(null)).toBeNull()
  })
  it('génère un lien d’itinéraire avec mode', () => {
    const u = new URL(directionsUrl({ lat: 14.7, lng: -17.4 }, 'walking'))
    expect(u.searchParams.get('destination')).toBe('14.7,-17.4')
    expect(u.searchParams.get('travelmode')).toBe('walking')
  })
})

describe('utilitaires', () => {
  it('slugify retire accents et symboles', () => expect(slugify('Hôpital Principal de Dakar !')).toBe('hopital-principal-de-dakar'))
  it('ageInDays', () => expect(ageInDays('2026-01-01T00:00:00Z', Date.parse('2026-01-11T00:00:00Z'))).toBe(10))
})

describe('validation de fiche', () => {
  it('accepte une fiche minimale et ignore les champs vides', () => {
    const r = parseEstablishment({ name: 'Pharmacie Test', category_id: 'x', phone: '', lat: '', lng: '' })
    expect(r.ok).toBe(true)
  })
  it('refuse téléphone, url et coordonnées invalides', () => {
    const r = parseEstablishment({ name: 'Test', category_id: 'x', phone: '123', website: 'pas-une-url', lat: '48.8', lng: '2.3' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(expect.arrayContaining(['phone', 'website', 'lat', 'lng']))
  })
  it('exige latitude ET longitude ensemble', () => {
    const r = parseEstablishment({ name: 'Test', category_id: 'x', lat: '14.7' })
    expect(r.ok).toBe(false)
  })
})

describe('cache hors ligne', () => {
  it('sert la copie locale marquée « stale » si le réseau échoue', async () => {
    const fresh = await withCache('k', async () => ['a'])
    expect(fresh).toEqual({ data: ['a'], stale: false })
    const offline = await withCache('k', async () => { throw new Error('offline') })
    expect(offline.stale).toBe(true)
    expect(offline.data).toEqual(['a'])
    expect(offline.savedAt).toBeGreaterThan(0)
  })
  it('propage l’erreur s’il n’y a aucune copie', async () => {
    await expect(withCache('absent', async () => { throw new Error('offline') })).rejects.toThrow('offline')
  })
  it('write/read', () => { writeCache('z', 1); expect(readCache<number>('z')?.data).toBe(1) })
})
