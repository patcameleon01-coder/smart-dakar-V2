import { describe, expect, it } from 'vitest'
import { storageKey } from './api'

describe('visuel partagé entre fiches', () => {
  it('retrouve le fichier réel derrière le suffixe', () => {
    expect(storageKey('u/abc.webp#sgbs-ouakam')).toBe('u/abc.webp')
    expect(storageKey('u/abc.webp')).toBe('u/abc.webp')
  })
})
