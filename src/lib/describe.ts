// Les fiches importées portent une note technique d'import (« Donnée OpenStreetMap n123… »).
// On ne la montre pas comme description : on en tire la référence de source et on affiche une phrase lisible.

export interface OsmRef { type: 'node' | 'way' | 'relation'; id: string; url: string }

const NOTE = /^Donnée OpenStreetMap\b/i

export function isImportNote(text: string | null | undefined): boolean {
  return !!text && NOTE.test(text.trim())
}

export function osmRef(text: string | null | undefined): OsmRef | null {
  const m = /OpenStreetMap ([nwa])(\d+)/.exec(text ?? '')
  if (!m) return null
  if (m[1] === 'a') {
    // Identifiant de surface (osmium) : pair = chemin (id / 2), impair = relation ((id - 1) / 2).
    const n = BigInt(m[2])
    const type = n % 2n === 0n ? 'way' : 'relation'
    const id = (type === 'way' ? n / 2n : (n - 1n) / 2n).toString()
    return { type, id, url: `https://www.openstreetmap.org/${type}/${id}` }
  }
  const type = m[1] === 'n' ? 'node' : 'way'
  return { type, id: m[2], url: `https://www.openstreetmap.org/${type}/${m[2]}` }
}

/** Phrase de présentation construite uniquement avec les informations de la fiche (rien d'inventé). */
export function autoDescription(
  e: { name: string; neighborhood: string | null; commune: string | null; address: string | null },
  category: string | null,
  lang: 'fr' | 'en',
): string {
  const parts = [e.neighborhood, e.commune].filter((v): v is string => !!v).filter((v, i, a) => a.indexOf(v) === i)
  const area = parts.join(', ') || 'Dakar'
  // L'adresse reprend souvent le quartier : on retire ce qui est déjà dit.
  let street = (e.address ?? '').trim()
  for (const p of parts) street = street.replace(new RegExp(`,?\\s*${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'gi'), ' ')
  street = street.replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '')
  const what = category ?? (lang === 'en' ? 'Place' : 'Lieu')
  return lang === 'en'
    ? `${what} · ${area}${street ? `. Address: ${street}` : ''}.`
    : `${what} · ${area}${street ? `. Adresse : ${street}` : ''}.`
}
