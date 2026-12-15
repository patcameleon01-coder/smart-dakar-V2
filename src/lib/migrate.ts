/**
 * Smart Dakar a changé d'adresse (smart-dakar-v2 → smart-dakar-v2-final). Une application installée depuis l'ancienne
 * adresse garde ses données (préférences, favoris, « chez moi ») sur cette ancienne adresse : on les emporte dans le lien
 * vers la nouvelle, qui les reprend au premier chargement sans écraser ce qu'elle a déjà.
 */
export const OLD_HOST = 'smart-dakar-v2.vercel.app'
export const NEW_ORIGIN = 'https://smart-dakar-v2-final.vercel.app'
const KEYS = ['sd:prefs', 'sd:lang', 'sd:homepoint', 'sd:theme', 'sd:favs', 'sd:fx', 'sd_anon', 'sd:staff-device']

export function isOldHost(host = typeof location !== 'undefined' ? location.host : ''): boolean {
  return host === OLD_HOST
}

function b64(s: string) { return btoa(unescape(encodeURIComponent(s))) }
function unb64(s: string) { return decodeURIComponent(escape(atob(s))) }

/** Lien vers la nouvelle adresse, avec les données locales de l'ancienne. */
export function migrationUrl(path = '/'): string {
  const data: Record<string, string> = {}
  try { for (const k of KEYS) { const v = localStorage.getItem(k); if (v != null) data[k] = v } } catch { /* stockage indisponible */ }
  return `${NEW_ORIGIN}${path}#migrate=${encodeURIComponent(b64(JSON.stringify(data)))}`
}

/** À l'arrivée sur la nouvelle adresse : reprend les données transmises (sans écraser l'existant) et nettoie l'adresse. */
export function importMigration(hash = typeof location !== 'undefined' ? location.hash : ''): number {
  const m = /^#migrate=(.+)$/.exec(hash)
  if (!m) return 0
  let n = 0
  try {
    const data = JSON.parse(unb64(decodeURIComponent(m[1]))) as Record<string, unknown>
    for (const k of KEYS) {
      const v = data[k]
      if (typeof v === 'string' && v.length < 20000 && localStorage.getItem(k) == null) { localStorage.setItem(k, v); n++ }
    }
  } catch { /* lien abîmé : on ignore */ }
  try { history.replaceState(null, '', location.pathname + location.search) } catch { /* rien */ }
  return n
}
