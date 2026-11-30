import { useState } from 'react'
import { countryCode } from '../lib/countries'
import { CountryFlag } from './CountryFlag'

export { countryCode }

/**
 * Repère visuel des organismes nommés (ambassades, administrations).
 * - Jamais de logo fabriqué : sans visuel officiel sourcé, un repère NEUTRE s'affiche
 *   (drapeau du pays pour une ambassade, initiales pour une administration ou un pays inconnu).
 * - `src` accepte une URL de drapeau/logo officiel ; s'il ne charge pas, on retombe sur le repère neutre.
 * - Source à citer pour tout visuel ajouté : voir docs/DATA-SOURCES.md (§ Visuels officiels).
 */
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/’/g, "'")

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
  const code = DIPLO.has(categorySlug) ? countryCode(name) : null
  const text = initials(name)
  if (src && !broken) {
    return <span className="mark"><img src={src} alt={alt ?? name} loading="lazy" decoding="async" onError={() => setBroken(true)} /></span>
  }
  if (code) return <span className="mark flagmark"><CountryFlag code={code} size={28} /></span>
  return <span className="mark" aria-hidden="true">{text}</span>
}
