import { config } from './config'

/** Retire espaces et ponctuation d'un numéro, conserve le + initial. */
export function cleanPhone(raw: string): string {
  const trimmed = raw.trim()
  return (trimmed.startsWith('+') ? '+' : '') + trimmed.replace(/[^0-9]/g, '')
}

/** Valide un numéro sénégalais (mobile 7x / fixe 33) avec ou sans indicatif +221. Ne devine rien. */
export function isValidSnPhone(raw: string): boolean {
  const n = cleanPhone(raw).replace(/^\+?221/, '')
  return /^(7[05678]\d{7}|33\d{7}|3[0-9]\d{7})$/.test(n)
}

export function telHref(phone: string): string {
  return `tel:${cleanPhone(phone)}`
}

/** Lien WhatsApp : wa.me exige l'indicatif international sans « + ». Retourne null si le numéro est inexploitable. */
export function whatsappHref(raw: string): string | null {
  let n = cleanPhone(raw).replace(/^\+/, '')
  if (/^7[05678]\d{7}$/.test(n)) n = `221${n}`
  if (!/^\d{10,15}$/.test(n)) return null
  return `https://wa.me/${n}`
}

export function formatXof(amount: number, locale: string): string {
  return `${new Intl.NumberFormat(locale).format(amount)} FCFA`
}

/** Date locale sûre (fuseau Africa/Dakar). */
export function formatDate(iso: string | null | undefined, locale: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: config.timeZone }).format(d)
}

export function formatClock(now: Date, locale: string): { date: string; time: string } {
  return {
    date: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: config.timeZone }).format(now),
    time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: config.timeZone }).format(now),
  }
}

/** Ancienneté en jours (pour signaler une donnée potentiellement périmée). */
export function ageInDays(iso: string | null | undefined, now = Date.now()): number | null {
  if (!iso) return null
  const t = new Date(iso).getTime()
  return Number.isNaN(t) ? null : Math.floor((now - t) / 86_400_000)
}

export const STALE_AFTER_DAYS = 365

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Où se trouve le lieu, en une ligne courte : quartier et commune sans répétition, sinon le début de l'adresse. */
export function placeLine(e: { neighborhood?: string | null; commune?: string | null; address?: string | null }): string | null {
  const norm = (v: string) => v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const parts: string[] = []
  for (const v of [e.neighborhood, e.commune]) if (v && v.trim() && !parts.some((p) => norm(p) === norm(v))) parts.push(v.trim())
  if (parts.length) return parts.join(', ')
  const a = e.address?.trim()
  if (!a) return null
  return a.length > 48 ? `${a.slice(0, 46).trimEnd()}…` : a
}

/**
 * Repère un quartier connu à la fin ou au début d'une recherche libre (« pharmacie Ouest Foire ») :
 * renvoie la recherche sans le quartier et le nom du quartier, pour filtrer par position plutôt que par texte.
 * Seuls les noms d'au moins 5 lettres sont reconnus, le plus long d'abord.
 */
/** Minuscules, sans accents ni ponctuation : pour comparer des noms de lieux. */
export function foldText(v: string): string {
  return v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

/** Noms de quartiers normalisés et triés (le plus long d'abord) : calculés une seule fois par liste, pas à chaque lettre tapée. */
const quarterIndex = new WeakMap<string[], { n: string; fn: string }[]>()
function indexQuartiers(names: string[]) {
  let idx = quarterIndex.get(names)
  if (!idx) {
    idx = [...new Set(names)].map((n) => ({ n, fn: foldText(n) })).filter((x) => x.fn.length >= 5).sort((a, b) => b.fn.length - a.fn.length)
    quarterIndex.set(names, idx)
  }
  return idx
}

export function splitQuartier(q: string, names: string[]): { q: string; quartier: string | null } {
  const fold = foldText
  const fq = fold(q)
  if (!fq) return { q, quartier: null }
  for (const { n, fn } of indexQuartiers(names)) {
    if (fq === fn) return { q: '', quartier: n }
    if (fq.endsWith(' ' + fn)) return { q: fq.slice(0, -fn.length).trim(), quartier: n }
    if (fq.startsWith(fn + ' ')) return { q: fq.slice(fn.length).trim(), quartier: n }
  }
  return { q, quartier: null }
}
