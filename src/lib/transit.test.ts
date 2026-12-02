import { describe, expect, it } from 'vitest'
import { adviceForDistance, placeTerms, walkMinutes } from './transit'

describe('transit', () => {
  it('estime le temps de marche avec un facteur de détour', () => {
    expect(walkMinutes(800)).toBe(13)
    expect(walkMinutes(10)).toBe(1)
  })
  it('conseille un mode selon la distance', () => {
    expect(adviceForDistance(500)).toBe('walk')
    expect(adviceForDistance(2500)).toBe('taxi')
    expect(adviceForDistance(9000)).toBe('transit')
  })
  it('ne garde que les libellés de lieu utiles', () => {
    // « Dakar » seul désigne toute la ville : il est écarté pour éviter les faux rapprochements.
    expect(placeTerms({ neighborhood: 'Ouakam', commune: 'Dakar' })).toEqual(['Ouakam'])
    expect(placeTerms({ neighborhood: 'Ouakam', commune: 'Pikine' })).toEqual(['Ouakam', 'Pikine'])
    expect(placeTerms({ neighborhood: 'HLM', commune: null })).toEqual([])
  })
})
