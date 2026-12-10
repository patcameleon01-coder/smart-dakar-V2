import { distanceMeters } from './geo'
import { readCache, writeCache } from './cache'
import { foldText } from './format'
import { supabase } from './supabase'
import type { Category, SearchResult } from './types'

/**
 * « Autour de chez moi » hors ligne : les lieux publiés dans un rayon d'environ 3 km du point « chez moi »
 * sont gardés sur le téléphone (rafraîchis au plus une fois par jour, et seulement en ligne).
 * Sans réseau, la recherche et « Près de chez vous » s'appuient sur cette copie, toujours signalée comme ancienne.
 */
export const NEAR_KEY = 'offline-near'
const HOME_STORE = 'sd:homepoint'
const REFRESH_MS = 24 * 3600_000
const MOVE_M = 1000
const D_LAT = 0.027 // ≈ 3 km
const D_LNG = 0.028
const MAX_ROWS = 1500

export interface NearPack { center: { lat: number; lng: number }; rows: SearchResult[] }

function homePoint(): { lat: number; lng: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(HOME_STORE) ?? 'null') as { lat?: number; lng?: number } | null
    return v && typeof v.lat === 'number' && typeof v.lng === 'number' ? { lat: v.lat, lng: v.lng } : null
  } catch { return null }
}

export function readNearPack(): { pack: NearPack; savedAt: number } | null {
  const c = readCache<NearPack>(NEAR_KEY)
  return c && Array.isArray(c.data?.rows) ? { pack: c.data, savedAt: c.savedAt } : null
}

/** Télécharge les lieux autour du point « chez moi ». Ne lève jamais d'erreur. */
export async function refreshNearPack(force = false): Promise<void> {
  try {
    if (!supabase || (typeof navigator !== 'undefined' && navigator.onLine === false)) return
    const home = homePoint()
    if (!home) return
    const last = readNearPack()
    if (!force && last && Date.now() - last.savedAt < REFRESH_MS && distanceMeters(last.pack.center, home) < MOVE_M) return
    const { data, error } = await supabase
      .from('establishments')
      .select('id,slug,name,commune,neighborhood,address,lat,lng,phone,verification,price_min,price_max,price_as_of,updated_at,trust,categories!inner(slug)')
      .eq('status', 'published')
      .eq('payment_hold', false)
      .gte('lat', home.lat - D_LAT).lte('lat', home.lat + D_LAT)
      .gte('lng', home.lng - D_LNG).lte('lng', home.lng + D_LNG)
      .limit(MAX_ROWS)
    if (error || !data) return
    const rows: SearchResult[] = (data as unknown as Array<Omit<SearchResult, 'category_slug' | 'distance_m'> & { categories: { slug: string } | { slug: string }[] | null }>)
      .map(({ categories, ...r }) => ({
        ...r,
        category_slug: (Array.isArray(categories) ? categories[0]?.slug : categories?.slug) ?? '',
        distance_m: null,
      }))
      .filter((r) => r.category_slug)
    if (rows.length > 0) writeCache<NearPack>(NEAR_KEY, { center: home, rows })
  } catch {
    /* la copie hors ligne est facultative */
  }
}

export interface OfflineQuery {
  q?: string; category?: string; commune?: string; neighborhood?: string
  lat?: number; lng?: number; radiusM?: number; maxPrice?: number; page?: number; pageSize?: number
}

/** Une catégorie et toutes ses sous-catégories (d'après la liste gardée sur le téléphone). */
export function categoryFamily(slug: string, cats: Pick<Category, 'id' | 'slug' | 'parent_id'>[]): Set<string> {
  const out = new Set([slug])
  const root = cats.find((c) => c.slug === slug)
  if (!root) return out
  const ids = new Set([root.id])
  let grew = true
  while (grew) {
    grew = false
    for (const c of cats) if (c.parent_id && ids.has(c.parent_id) && !ids.has(c.id)) { ids.add(c.id); out.add(c.slug); grew = true }
  }
  return out
}

/** Recherche dans la copie locale, avec les mêmes filtres que la recherche en ligne (sauf « ouvert maintenant »). */
export function searchNearPack(rows: SearchResult[], p: OfflineQuery, cats: Pick<Category, 'id' | 'slug' | 'parent_id'>[] = []): SearchResult[] {
  const words = p.q ? foldText(p.q).split(/\s+/).filter(Boolean) : []
  const family = p.category ? categoryFamily(p.category, cats) : null
  const commune = p.commune ? foldText(p.commune) : null
  const quarter = p.neighborhood ? foldText(p.neighborhood) : null
  const origin = p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng } : null
  const hits = rows
    .filter((r) => !family || family.has(r.category_slug))
    .filter((r) => !commune || foldText(r.commune ?? '') === commune)
    .filter((r) => !quarter || foldText(r.neighborhood ?? '') === quarter)
    .filter((r) => p.maxPrice == null || r.price_min == null || r.price_min <= p.maxPrice)
    .filter((r) => {
      if (words.length === 0) return true
      const hay = foldText([r.name, r.neighborhood, r.commune, r.address].filter(Boolean).join(' '))
      return words.every((w) => hay.includes(w))
    })
    .map((r) => ({ ...r, distance_m: origin && r.lat != null && r.lng != null ? Math.round(distanceMeters(origin, { lat: r.lat, lng: r.lng })) : null }))
    .filter((r) => !p.radiusM || r.distance_m == null || r.distance_m <= p.radiusM)
    .sort((a, b) => (a.distance_m ?? Infinity) - (b.distance_m ?? Infinity) || a.name.localeCompare(b.name, 'fr'))
  const size = p.pageSize ?? 20
  const page = p.page ?? 0
  return hits.slice(page * size, (page + 1) * size)
}
