/** Partage WhatsApp : lien wa.me avec un texte prérempli (fonctionne sur mobile et ordinateur). */
export function waShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

export interface SharePlace {
  name: string
  slug: string
  address?: string | null
  area?: string | null
  phone?: string | null
  lat?: number | null
  lng?: number | null
  status?: string | null
}

/** Texte d'une fiche : nom, statut (ex. « Ouvert maintenant »), adresse, téléphone, itinéraire et lien vers la fiche. */
export function placeShareText(p: SharePlace, origin: string): string {
  const lines = [`📍 *${p.name}*`]
  if (p.status) lines.push(p.status)
  const where = [p.address, p.area].filter(Boolean).join(', ')
  if (where) lines.push(where)
  if (p.phone) lines.push(`📞 ${p.phone}`)
  if (p.lat != null && p.lng != null) lines.push(`🧭 https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`)
  lines.push(`${origin}/lieu/${p.slug}`)
  return lines.join('\n')
}
