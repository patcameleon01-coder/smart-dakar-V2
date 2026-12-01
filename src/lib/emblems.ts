import { embassyFlag } from './countries'

/**
 * Visuel d'identité d'une fiche sans photo validée :
 *  - ambassade → drapeau du pays ;
 *  - pharmacie → symbole commun (croix verte + bâton d'Esculape, dessin original) ;
 *  - administration d'État → armoiries du Sénégal (Wikimedia Commons, domaine public) ;
 *  - enseigne connue → logo officiel publié sur Wikimedia Commons (lien Wikidata, propriété P154).
 * Aucun logo n'est redessiné ; les marques restent la propriété de leurs titulaires (usage d'identification).
 */
export type EmblemKind = 'flag' | 'pharmacy' | 'arms' | 'logo'
export interface Emblem { src: string; kind: EmblemKind; credit?: string }

const commons = (file: string, w = 480) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`

const BRANDS: Array<[RegExp, string, string]> = [
  [/^total(energies)?\b/i, 'TotalEnergies wordmark (2021-present).svg', 'TotalEnergies'],
  [/^shell\b/i, 'Shell wordmark 2019.svg', 'Shell'],
  [/^(ola|oilibya)\b/i, 'Ola energy PNG.png', 'OLA Energy'],
  [/^ecobank\b/i, 'Ecobank Logo.svg', 'Ecobank'],
  [/^(bank of africa|boa)\b/i, 'Bank of Africa Logo.png', 'Bank of Africa'],
  [/^soci[ée]t[ée] g[ée]n[ée]rale\b/i, 'Logo-SG-Société-Générale.svg', 'Société Générale'],
  [/^auchan\b/i, 'Auchan Retail logo.svg', 'Auchan'],
  [/^kfc\b/i, 'KFC 2026 (wordmark).svg', 'KFC'],
  [/^axa\b/i, 'AXA Logo.svg', 'AXA'],
]

const PHARMACY = new Set(['pharmacies', 'pharmacies-de-nuit'])
const STATE = new Set(['ministeres', 'prefectures', 'justice', 'services-fiscaux', 'immigration'])

export function emblemFor(categorySlug: string | null | undefined, name: string): Emblem | null {
  const flag = embassyFlag(categorySlug, name)
  if (flag) return { src: flag, kind: 'flag' }
  if (categorySlug && PHARMACY.has(categorySlug)) return { src: '/logos/pharmacie.svg', kind: 'pharmacy' }
  const brand = BRANDS.find(([rx]) => rx.test(name.trim()))
  if (brand) return { src: commons(brand[1]), kind: 'logo', credit: `Logo ${brand[2]} · Wikimedia Commons` }
  if (categorySlug && STATE.has(categorySlug)) return { src: commons('Coat of arms of Senegal.svg', 400), kind: 'arms', credit: 'Armoiries du Sénégal · Wikimedia Commons' }
  return null
}
