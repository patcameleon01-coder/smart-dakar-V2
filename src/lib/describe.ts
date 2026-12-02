// Les fiches importées portent une note technique d'import (« Donnée OpenStreetMap n123… »).
// On ne la montre pas comme description : on en tire la référence de source et on affiche une phrase lisible.

export interface OsmRef { type: 'node' | 'way'; id: string; url: string }

const NOTE = /^Donnée OpenStreetMap\b/i

export function isImportNote(text: string | null | undefined): boolean {
  return !!text && NOTE.test(text.trim())
}

export function osmRef(text: string | null | undefined): OsmRef | null {
  const m = /OpenStreetMap ([nw])(\d+)/.exec(text ?? '')
  if (!m) return null
  const type = m[1] === 'n' ? 'node' : 'way'
  return { type, id: m[2], url: `https://www.openstreetmap.org/${type}/${m[2]}` }
}

/** Phrase de présentation construite uniquement avec les informations de la fiche (rien d'inventé). */
export function autoDescription(
  e: { name: string; neighborhood: string | null; commune: string | null; address: string | null },
  category: string | null,
  lang: 'fr' | 'en',
): string {
  const area = [e.neighborhood, e.commune].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ')
  if (lang === 'en') {
    const what = category ? `${category}` : 'Place'
    return `${what} in ${area || 'Dakar'}${e.address ? `, ${e.address}` : ''}.`
  }
  const what = category ? `${category}` : 'Lieu'
  return `${what} à ${area || 'Dakar'}${e.address ? `, ${e.address}` : ''}.`
}
