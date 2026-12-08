import { describe, expect, it } from 'vitest'
import { splitQuartier } from './format'

const names = ['Ouest Foire', 'Castor', 'Liberté 6', 'Liberté 6 Extension', 'HLM 1']
describe('quartier dans la recherche libre', () => {
  it('sépare le quartier en fin ou en début de recherche', () => {
    expect(splitQuartier('pharmacie Ouest Foire', names)).toEqual({ q: 'pharmacie', quartier: 'Ouest Foire' })
    expect(splitQuartier('castor boulangerie', names)).toEqual({ q: 'boulangerie', quartier: 'Castor' })
    expect(splitQuartier('banque liberte 6 extension', names)).toEqual({ q: 'banque', quartier: 'Liberté 6 Extension' })
  })
  it('ne touche pas une recherche sans quartier ni les noms trop courts', () => {
    expect(splitQuartier('pharmacie', names)).toEqual({ q: 'pharmacie', quartier: null })
    expect(splitQuartier('banque fass', [...names, 'Fass']).quartier).toBeNull()
  })
})
