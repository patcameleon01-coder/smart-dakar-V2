// Outils partagés par les fonctions de référencement (le préfixe « _ » empêche Vercel d'en faire une route).
export const SB_URL = (process.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '')
export const SB_KEY = process.env.VITE_SUPABASE_ANON_KEY ?? ''

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

/** Lecture publique (clé anonyme, soumise aux règles d'accès de la base : seules les fiches publiées sont lisibles). */
export async function sb<T>(path: string): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } })
  if (!r.ok) throw new Error(`Supabase ${r.status}`)
  return r.json() as Promise<T>
}

/** Adresse officielle unique du site (choisie le 3 déc. 2026) : toutes les URL publiées pour les moteurs de recherche pointent ici. */
export const SITE = (process.env.SITE_URL ?? 'https://smart-dakar-v2-final.vercel.app').replace(/\/$/, '')

/** Adresse publiée dans les balises canoniques, le plan du site et robots.txt : toujours l'adresse officielle. */
export function origin(_req: Request): string {
  return SITE
}

/** Vrai si la requête arrive sur l'adresse officielle (et non sur un aperçu ou une ancienne adresse). */
export function isOfficialHost(req: Request): boolean {
  return new URL(req.url).host === new URL(SITE).host
}
