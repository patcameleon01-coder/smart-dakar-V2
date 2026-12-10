import { describe, expect, it } from 'vitest'
import { mapsSearchUrl } from './geo'
describe('mapsSearchUrl', () => {
  it('recherche le nom et le quartier à Dakar', () => {
    expect(mapsSearchUrl('Clinique Fateh', 'Grand Yoff')).toBe('https://www.google.com/maps/search/?api=1&query=Clinique+Fateh%2C+Grand+Yoff%2C+Dakar')
    expect(mapsSearchUrl('SOS Cardio', null)).toBe('https://www.google.com/maps/search/?api=1&query=SOS+Cardio%2C+Dakar')
  })
})
