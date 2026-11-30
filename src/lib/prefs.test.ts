import { describe, expect, it } from 'vitest'
import { COUNTRY_CODES, PROFILE_SHORTCUTS, PROFILES, flagEmoji } from './prefs'
import { detectDevice } from './install'

describe('prefs', () => {
  it('produit un drapeau emoji à partir du code pays', () => {
    expect(flagEmoji('SN')).toBe('🇸🇳')
    expect(flagEmoji('fr')).toBe('🇫🇷')
  })
  it('a des raccourcis pour chaque profil et des codes pays valides', () => {
    for (const p of PROFILES) expect(PROFILE_SHORTCUTS[p].length).toBeGreaterThan(0)
    for (const c of COUNTRY_CODES) expect(c).toMatch(/^[A-Z]{2}$/)
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length)
  })
})
describe('install', () => {
  it('détecte l\'appareil', () => {
    expect(detectDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)')).toBe('ios')
    expect(detectDevice('Mozilla/5.0 (Linux; Android 13; SM-A135F) Mobile')).toBe('android')
    expect(detectDevice('Mozilla/5.0 (Windows NT 10.0)')).toBe('desktop')
  })
})
