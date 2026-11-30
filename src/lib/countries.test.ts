import { describe, expect, it } from 'vitest'
import { COUNTRY_CODES, countryCode, flagUrl } from './countries'

describe('pays', () => {
  it('trouve le pays d\'une ambassade', () => {
    expect(countryCode("Ambassade d'Afrique du Sud")).toBe('ZA')
    expect(countryCode('Ambassade des États-Unis')).toBe('US')
    expect(countryCode('Ambassade de Guinée-Bissau')).toBe('GW')
    expect(countryCode('Ambassade de Guinée')).toBe('GN')
    expect(countryCode('Consulat général de Guinée équatoriale')).toBe('GQ')
    expect(countryCode('Ambassade de la République démocratique du Congo')).toBe('CD')
    expect(countryCode('Ambassade de la République du Congo')).toBe('CG')
    expect(countryCode('Ambassade de la République de Corée')).toBe('KR')
    expect(countryCode("Ambassade de Côte d'Ivoire")).toBe('CI')
    expect(countryCode('Ambassade du Niger')).toBe('NE')
    expect(countryCode('Ambassade du Nigéria')).toBe('NG')
    expect(countryCode('Ambassade de République tchèque')).toBe('CZ')
    expect(countryCode('Ambassade des Émirats arabes unis')).toBe('AE')
    expect(countryCode('Délégation de l\'Union européenne')).toBe('EU')
    expect(countryCode('Nonciature apostolique (Saint-Siège)')).toBe('VA')
    expect(countryCode('Haut-Commissariat de Gambie')).toBe('GM')
    expect(countryCode('Consulat de Maurice')).toBe('MU')
    expect(countryCode('Ambassade de Somalie')).toBe('SO')
    expect(countryCode('Ambassade du Mali')).toBe('ML')
  })
  it('ne devine pas un pays inexistant', () => {
    expect(countryCode('Ordre Souverain Militaire de Malte')).toBeNull()
    expect(countryCode('Pharmacie de la Paix')).toBeNull()
  })
  it('a un code valide et unique par pays', () => {
    for (const c of COUNTRY_CODES) expect(c).toMatch(/^[A-Z]{2}$/)
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length)
    expect(flagUrl('SN')).toBe('/flags/sn.svg')
  })
})
