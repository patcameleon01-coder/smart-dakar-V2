// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { emblemFor } from './emblems'

const logo = (cat: string, name: string) => {
  const e = emblemFor(cat, name)
  return e ? `${e.kind}:${decodeURIComponent(e.src).replace(/^.*FilePath\//, '').replace(/\?.*$/, '')}` : null
}

describe('emblèmes des fiches', () => {
  it('associe les enseignes à leur logo', () => {
    expect(logo('banques', 'CBAO — agence Sud Foire')).toBe('logo:Logo CBAO groupe Attijari Wafa Bank.jpg')
    expect(logo('stations-service', 'Total — Liberté 6')).toBe('logo:TotalEnergies wordmark (2021-present).svg')
    expect(logo('hebergements', 'Hôtel Pullman')).toBe('logo:Pullman logo 2013.svg')
    expect(logo('gares-routieres', 'Terminus Dakar Dem Dikk')).toBe('logo:Nouveau logo Dakar Dem Dikk.pgn.jpg')
    expect(logo('ter', 'Gare TER Colobane')).toBe('logo:TER Dakar Logo.svg')
    expect(logo('universites', 'CESTI - UCAD')).toBe('logo:Logo Université Cheikh-Anta-Diop.svg')
  })
  it('PAMECAS : logo fourni par l’administrateur pour toutes les agences', () => {
    expect(emblemFor('banques', 'PAMECAS — agence Médina')?.src).toBe('/logos/pamecas.jpg')
    expect(emblemFor('banques', 'Pamecas Bargny — agence Bargny')?.kind).toBe('logo')
    expect(emblemFor('banques', 'Banque sans rapport')).toBeNull()
  })
  it('Sonatel : logo Wikimedia Commons', () => {
    expect(logo('electronique', 'Sonatel — Agence Orange des Almadies')).toBe('logo:Sonatel logo.svg')
    expect(logo('electronique', 'Sonatel (Grand Yoff)')).toBe('logo:Sonatel logo.svg')
    expect(logo('banques', 'CBAO — agence Sud Foire (Cité Sonatel II)')).not.toBe('logo:Sonatel logo.svg')
  })
  it('ne détourne pas un nom sans rapport', () => {
    expect(logo('mosquees', 'Grande Mosquée UCAD')).toBeNull()
    expect(logo('plages', 'Plage de la BCEAO')).toBeNull()
    expect(logo('loisirs', 'Terrou-Bi Casino & Spa')).toBeNull()
    expect(logo('eglises', 'Église Saint Jean Paul II')).toBeNull()
  })
  it('pharmacies, administrations et ambassades', () => {
    expect(emblemFor('pharmacies', 'Pharmacie Guigon')?.kind).toBe('pharmacy')
    expect(emblemFor('ministeres', 'Ministère de la justice')?.kind).toBe('arms')
    expect(emblemFor('ambassades', 'Ambassade de France')?.kind).toBe('flag')
  })
})
