import { useState } from 'react'

/**
 * Repère visuel des organismes nommés (ambassades, administrations).
 * - Jamais de logo fabriqué : sans visuel officiel sourcé, un repère NEUTRE s'affiche
 *   (code pays ISO pour une ambassade, initiales pour une administration).
 * - `src` accepte une URL de drapeau/logo officiel ; s'il ne charge pas, on retombe sur le repère neutre.
 * - Source à citer pour tout visuel ajouté : voir docs/DATA-SOURCES.md (§ Visuels officiels).
 */
const COUNTRIES: [string, string][] = [
  ['afrique du sud', 'ZA'], ['algerie', 'DZ'], ['allemagne', 'DE'], ['espagne', 'ES'], ['italie', 'IT'],
  ['belgique', 'BE'], ["cote d'ivoire", 'CI'], ['guinee-bissau', 'GW'], ['guinee bissau', 'GW'], ['guinee', 'GN'],
  ['france', 'FR'], ['mauritanie', 'MR'], ['etats-unis', 'US'], ['etats unis', 'US'], ['burkina faso', 'BF'],
  ['cameroun', 'CM'], ['gabon', 'GA'], ['japon', 'JP'], ['mali', 'ML'], ['maroc', 'MA'], ['niger', 'NE'],
  ['rwanda', 'RW'], ['gambie', 'GM'], ['royaume-uni', 'GB'], ['suisse', 'CH'], ['canada', 'CA'], ['portugal', 'PT'],
  ['nigeria', 'NG'], ['ghana', 'GH'], ['tunisie', 'TN'], ['egypte', 'EG'], ['bresil', 'BR'], ['inde', 'IN'],
]

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/’/g, "'")

export function countryCode(name: string): string | null {
  const n = norm(name)
  return COUNTRIES.find(([k]) => new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(n))?.[1] ?? null
}

export function initials(name: string): string {
  const stop = new Set(['de', 'du', 'des', 'la', 'le', 'les', "d'", 'et', 'a', 'au', 'aux', 'en', 'sur'])
  const words = name.split(/[\s'’-]+/).filter((w) => w && !stop.has(norm(w)))
  return words.slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '•'
}

const DIPLO = new Set(['ambassades'])
const ADMIN = new Set(['ministeres', 'prefectures', 'mairies', 'services-fiscaux', 'justice', 'poste', 'emploi-insertion', 'immigration'])

export function wantsOrgMark(categorySlug: string): boolean {
  return DIPLO.has(categorySlug) || ADMIN.has(categorySlug)
}

export function OrgMark({ name, categorySlug, src, alt }: { name: string; categorySlug: string; src?: string; alt?: string }) {
  const [broken, setBroken] = useState(false)
  const text = DIPLO.has(categorySlug) ? (countryCode(name) ?? initials(name)) : initials(name)
  if (src && !broken) {
    return <span className="mark"><img src={src} alt={alt ?? name} loading="lazy" decoding="async" onError={() => setBroken(true)} /></span>
  }
  return <span className="mark" aria-hidden="true">{text}</span>
}
