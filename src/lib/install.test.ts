import { describe, expect, it } from 'vitest'
import { iosBrowser } from './install'
import { hasStory, teaserOf } from './api'

describe('iosBrowser', () => {
  it('reconnaît Safari, Chrome iOS et les navigateurs intégrés', () => {
    expect(iosBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1')).toBe('safari')
    expect(iosBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) CriOS/131.0 Mobile/15E148 Safari/604.1')).toBe('other')
    expect(iosBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]')).toBe('inapp')
    expect(iosBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Instagram 300.0')).toBe('inapp')
  })
})

describe('histoires du week-end', () => {
  it('écarte les fiches brutes et les textes trop courts', () => {
    expect(hasStory('Donnée OpenStreetMap ' + 'x'.repeat(200))).toBe(false)
    expect(hasStory('Court.')).toBe(false)
    expect(hasStory('Une plage ' + 'très belle '.repeat(20))).toBe(true)
  })
  it("garde la première phrase comme accroche", () => {
    expect(teaserOf('Bâtie en 1776. Elle abrite aujourd’hui un musée.')).toBe('Bâtie en 1776.')
    expect(teaserOf('mot '.repeat(60), 30).endsWith('…')).toBe(true)
  })
})

describe('notes internes', () => {
  it("ne prend pas une note de vérification pour une histoire", () => {
    expect(hasStory("Zoo ouvert du mardi au dimanche, 10h–13h ; entrée 500 F CFA (au-senegal.com, page modifiée le 23/11/2025) ; OpenStreetMap indique aussi 500 FCFA. Niveau B (tarif confirmé par deux sources), horaires C.")).toBe(false)
  })
})
