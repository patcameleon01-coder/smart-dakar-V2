import { describe, expect, it } from 'vitest'
import { splitInsurers } from './insurers'

describe('splitInsurers', () => {
  it('sépare les agréments des autres points', () => {
    const r = splitInsurers(['Ouverte tard le soir', 'Agréé Ascoma (réseau de soins, liste de février 2026)', 'Agréé TransVie (annuaire 2026)', 'Assurance : appelez pour confirmer'])
    expect(r.insurers).toEqual([{ name: 'Ascoma', note: 'liste de février 2026' }, { name: 'TransVie', note: 'annuaire 2026' }])
    expect(r.rest).toEqual(['Ouverte tard le soir'])
  })
  it('laisse intactes les fiches sans agrément', () => {
    expect(splitInsurers(['A'])).toEqual({ insurers: [], rest: ['A'] })
    expect(splitInsurers(null)).toEqual({ insurers: [], rest: [] })
  })
})
