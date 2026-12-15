import { beforeEach, describe, expect, it } from 'vitest'
import { importMigration, isOldHost, migrationUrl } from './migrate'

describe("changement d'adresse", () => {
  beforeEach(() => localStorage.clear())
  it("reconnaît l'ancienne adresse", () => {
    expect(isOldHost('smart-dakar-v2.vercel.app')).toBe(true)
    expect(isOldHost('smart-dakar-v2-final.vercel.app')).toBe(false)
  })
  it('emporte préférences et favoris, sans écraser ceux de la nouvelle adresse', () => {
    localStorage.setItem('sd:prefs', '{"onboarded":true,"country":"CG"}')
    localStorage.setItem('sd:favs', '["a","b"]')
    localStorage.setItem('sd:cache:x', 'ignoré')
    const url = migrationUrl('/installer')
    expect(url.startsWith('https://smart-dakar-v2-final.vercel.app/installer#migrate=')).toBe(true)
    localStorage.clear()
    localStorage.setItem('sd:favs', '["déjà"]')
    const n = importMigration(url.slice(url.indexOf('#')))
    expect(n).toBe(1)
    expect(localStorage.getItem('sd:prefs')).toContain('CG')
    expect(localStorage.getItem('sd:favs')).toBe('["déjà"]')
    expect(localStorage.getItem('sd:cache:x')).toBeNull()
  })
  it('ignore un lien abîmé', () => {
    expect(importMigration('#migrate=%%%')).toBe(0)
  })
})

describe("appareil de l'équipe", () => {
  it("n'envoie plus aucune statistique une fois exclu", async () => {
    const a = await import('./analytics')
    localStorage.setItem('sd:staff-device', '1')
    expect(a.isStaffDevice()).toBe(true)
    localStorage.removeItem('sd:staff-device')
    expect(a.isStaffDevice()).toBe(false)
  })
})
