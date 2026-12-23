import { supabase } from './supabase'

/**
 * Mesure d'audience anonyme : identifiant aléatoire local, au plus un envoi par jour et par type,
 * aucune donnée personnelle. Respecte « Ne pas suivre ». Échecs silencieux (jamais bloquant).
 */
const ANON = 'sd_anon'
const LAST = 'sd_visit_day'
const STAFF = 'sd:staff-device'

/**
 * Robots et navigateurs pilotés par script : leurs chargements de page ne comptent jamais comme des visites
 * (un robot n'a pas de stockage entre deux chargements, donc chaque passage créerait une « nouvelle » visite).
 */
const AUTOMATED = /bot|crawl|spider|scrap|headless|lighthouse|phantomjs|puppeteer|playwright|python-requests|curl\/|wget\/|httpx|aiohttp|go-http-client|libwww/i
export function isAutomated(): boolean {
  try {
    if (navigator.webdriver === true) return true
    return AUTOMATED.test(navigator.userAgent || '')
  } catch { return false }
}

/** Appareil d'un membre de l'équipe : ses visites ne comptent jamais dans les statistiques. */
export function isStaffDevice(): boolean {
  try { return localStorage.getItem(STAFF) === '1' } catch { return false }
}

/** Appelé quand un administrateur ou modérateur est connecté : l'appareil est exclu, ses visites passées retirées. */
export async function excludeThisDevice(): Promise<void> {
  if (!supabase || isStaffDevice()) return
  const id = anonId()
  if (!id) return
  const { error } = await supabase.rpc('exclude_my_device', { p_anon: id })
  if (!error) { try { localStorage.setItem(STAFF, '1') } catch { /* stockage indisponible */ } }
}

export function anonId(): string | null {
  try {
    let v = localStorage.getItem(ANON)
    if (!v) { v = crypto.randomUUID(); localStorage.setItem(ANON, v) }
    return v
  } catch { return null }
}

async function send(kind: 'visit' | 'standalone' | 'install'): Promise<void> {
  if (isStaffDevice() || isAutomated()) return
  const id = anonId()
  if (!id || !supabase) return
  try { await supabase.rpc('track_app_event', { p_anon: id, p_kind: kind }) } catch { /* facultatif */ }
}

export function trackUsage(): void {
  if (!supabase || isAutomated()) return
  try { if (navigator.doNotTrack === '1') return } catch { /* ignoré */ }
  const day = new Date().toISOString().slice(0, 10)
  try {
    if (localStorage.getItem(LAST) === day) return
    localStorage.setItem(LAST, day)
  } catch { return }
  void send('visit')
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (standalone) void send('standalone')
}

/** Déclenché par le navigateur quand l'utilisateur installe l'application (non fiable sur iOS). */
export function listenInstall(): () => void {
  const h = () => { try { if (navigator.doNotTrack === '1') return } catch { /* ignoré */ } void send('install') }
  window.addEventListener('appinstalled', h)
  return () => window.removeEventListener('appinstalled', h)
}

export type PlaceEvent = 'view' | 'call' | 'whatsapp' | 'directions' | 'website' | 'share'
const sentPlace = new Set<string>()

/**
 * Statistiques de fiche (visite, appel, WhatsApp, itinéraire, site, partage) : anonymes, au plus un envoi
 * par fiche, type et jour et par appareil. Respecte « Ne pas suivre ». Jamais bloquant.
 */
export function trackPlace(establishmentId: string, kind: PlaceEvent): void {
  if (!supabase || !establishmentId || isStaffDevice() || isAutomated()) return
  try { if (navigator.doNotTrack === '1') return } catch { /* ignoré */ }
  const key = `${establishmentId}:${kind}:${new Date().toISOString().slice(0, 10)}`
  if (sentPlace.has(key)) return
  sentPlace.add(key)
  const id = anonId()
  if (!id) return
  void supabase.rpc('track_establishment_event', { p_est: establishmentId, p_anon: id, p_kind: kind }).then(() => undefined, () => undefined)
}
