import { embassyFlag } from './countries'

/**
 * Visuel d'identité d'une fiche sans photo validée :
 *  - ambassade → drapeau du pays ;
 *  - pharmacie → symbole commun (croix verte + bâton d'Esculape, dessin original) ;
 *  - administration d'État → armoiries du Sénégal (Wikimedia Commons, domaine public) ;
 *  - enseigne connue → logo officiel publié sur Wikimedia Commons (lien Wikidata, propriété P154),
 *    ou logo fourni par l'administrateur (public/logos), p. ex. La Brioche Dorée.
 * Aucun logo n'est redessiné ; les marques restent la propriété de leurs titulaires (usage d'identification).
 */
export type EmblemKind = 'flag' | 'pharmacy' | 'arms' | 'logo'
export interface Emblem { src: string; kind: EmblemKind; credit?: string }

const commons = (file: string, w = 480) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`

const BRANDS: Array<[RegExp, string, string, string[]?]> = [
  [/^total(energies)?\b/i, 'TotalEnergies wordmark (2021-present).svg', 'TotalEnergies'],
  [/^shell\b/i, 'Shell wordmark 2019.svg', 'Shell'],
  [/^(ola|oilibya)\b/i, 'Ola energy PNG.png', 'OLA Energy'],
  [/^petrosen\b/i, 'Petrosen.logo noir.jpg', 'Petrosen'],
  [/^ecobank\b/i, 'Ecobank Logo.svg', 'Ecobank'],
  [/^(bank of africa|boa)\b/i, 'Bank of Africa Logo.png', 'Bank of Africa'],
  [/^soci[ée]t[ée] g[ée]n[ée]rale\b/i, 'Logo-SG-Société-Générale.svg', 'Société Générale'],
  [/^cbao\b/i, 'Logo CBAO groupe Attijari Wafa Bank.jpg', 'CBAO'],
  [/^banque atlantique\b/i, 'Logo-banque-atlantique.png', 'Banque Atlantique'],
  [/^bceao\b|banque centrale des [ée]tats/i, 'Central Bank of West African States wordmark.svg', 'BCEAO'],
  [/^sonatel\b/i, 'Sonatel logo.svg', 'Sonatel'],
  [/^orange\b/i, 'Orange logo.svg', 'Orange'],
  [/^auchan\b/i, 'Auchan Retail logo.svg', 'Auchan'],
  [/^casino\b/i, 'Logo of Casino Supermarchés.svg', 'Casino'],
  [/^(la )?brioche dor[ée]e\b/i, '/logos/brioche-doree.png', 'La Brioche Dorée'],
  [/\bpamecas\b/i, '/logos/pamecas.jpg', 'PAMECAS'],
  [/^kfc\b/i, 'KFC 2026 (wordmark).svg', 'KFC'],
  [/^axa\b/i, 'AXA Logo.svg', 'AXA'],
  [/\bnovotel\b/i, 'Novotel logo 2019.png', 'Novotel'],
  [/\bibis\b/i, 'Ibis-logo-2019.svg', 'ibis'],
  [/\bpullman\b/i, 'Pullman logo 2013.svg', 'Pullman'],
  [/\bradisson\b/i, 'Radisson logo.svg', 'Radisson'],
  [/\bdem dik?k\b|\bddd\b/i, 'Nouveau logo Dakar Dem Dikk.pgn.jpg', 'Dakar Dem Dikk'],
  [/\bter\b/i, 'TER Dakar Logo.svg', 'TER Dakar', ['ter']],
  [/\bucad\b|cheikh.?anta.?diop/i, 'Logo Université Cheikh-Anta-Diop.svg', 'UCAD', ['universites']],
  [/^ism\b/i, 'LOGO-ISM-SENEGAL-WIKI.jpg', 'Groupe ISM'],
  [/institut fran[cç]ais/i, 'LogoIF général.png', 'Institut français'],
  [/mozdahir/i, 'Institut Mozdahir International (IMI).png', 'Mozdahir'],
  [/croix.rouge s[ée]n[ée]galaise/i, 'Senegala Ruĝa Kruco.png', 'Croix-Rouge sénégalaise'],
  [/^rts\b|radiodiffusion t[ée]l[ée]vision s[ée]n[ée]galaise/i, 'RTS Senegal.PNG', 'RTS'],
  [/\bunicef\b/i, 'Logo of UNICEF.svg', 'UNICEF'],
]

const PHARMACY = new Set(['pharmacies', 'pharmacies-de-nuit'])
const STATE = new Set(['ministeres', 'prefectures', 'justice', 'services-fiscaux', 'immigration'])

export function emblemFor(categorySlug: string | null | undefined, name: string): Emblem | null {
  const flag = embassyFlag(categorySlug, name)
  if (flag) return { src: flag, kind: 'flag' }
  if (categorySlug && PHARMACY.has(categorySlug)) return { src: '/logos/pharmacie.svg', kind: 'pharmacy' }
  const brand = BRANDS.find(([rx, , , cats]) => rx.test(name.trim()) && (!cats || (!!categorySlug && cats.includes(categorySlug))))
  if (brand) return brand[1].startsWith('/')
    ? { src: brand[1], kind: 'logo', credit: `Logo ${brand[2]}` }
    : { src: commons(brand[1]), kind: 'logo', credit: `Logo ${brand[2]} · Wikimedia Commons` }
  if (categorySlug && STATE.has(categorySlug)) return { src: commons('Coat of arms of Senegal.svg', 400), kind: 'arms', credit: 'Armoiries du Sénégal · Wikimedia Commons' }
  return null
}
