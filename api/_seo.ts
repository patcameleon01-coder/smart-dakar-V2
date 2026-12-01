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

export function origin(req: Request): string {
  const u = new URL(req.url)
  return `${u.protocol}//${u.host}`
}
