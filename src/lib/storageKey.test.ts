import { describe, expect, it } from 'vitest'
import { isFreeLicensePhoto, storageKey } from './api'

describe('visuel partagé entre fiches', () => {
  it('retrouve le fichier réel derrière le suffixe', () => {
    expect(storageKey('u/abc.webp#sgbs-ouakam')).toBe('u/abc.webp')
    expect(storageKey('u/abc.webp')).toBe('u/abc.webp')
  })
  it('affiche directement les logos servis par l\u2019appli', () => {
    expect(isFreeLicensePhoto('/brand/orabank.webp#orabank-senegal-siege')).toBe(true)
    expect(isFreeLicensePhoto('/brand/../secret.webp')).toBe(false)
  })
})
