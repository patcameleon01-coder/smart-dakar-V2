import { distanceMeters } from './geo'
import { readCache, writeCache } from './cache'
import { supabase } from './supabase'

/** Lieux d'urgence gardés sur le téléphone pour fonctionner sans connexion. */
export type PackKind = 'hopital' | 'pharmacie24' | 'police'
export interface PackPlace {
  id: string; slug: string; name: string; phone: string | null
  lat: number | null; lng: number | null; commune: string | null; kind: PackKind
}

export const PACK_KEY = 'offline-pack'
const KINDS: Record<string, PackKind> = {
  hopitaux: 'hopital', urgences: 'hopital', 'centres-de-sante': 'hopital',
  'pharmacies-de-nuit': 'pharmacie24', commissariats: 'police', gendarmeries: 'police',
}
const REFRESH_MS = 12 * 3600_000

/** Télécharge (au plus toutes les 12 h, et seulement en ligne) les lieux d'urgence. Ne lève jamais d'erreur. */
export async function refreshOfflinePack(force = false): Promise<void> {
  try {
    if (!supabase || (typeof navigator !== 'undefined' && navigator.onLine === false)) return
    const last = readCache<PackPlace[]>(PACK_KEY)
    if (!force && last && Date.now() - last.savedAt < REFRESH_MS) return
    const { data, error } = await supabase
      .from('establishments')
      .select('id,slug,name,phone,lat,lng,commune,categories!inner(slug)')
      .eq('status', 'published')
      .in('categories.slug', Object.keys(KINDS))
      .limit(1000)
    if (error || !data) return
    const rows = (data as unknown as Array<Omit<PackPlace, 'kind'> & { categories: { slug: string } | { slug: string }[] | null }>)
      .map(({ categories, ...r }) => {
        const slug = Array.isArray(categories) ? categories[0]?.slug : categories?.slug
        return { ...r, kind: KINDS[slug ?? ''] }
      })
      .filter((r): r is PackPlace => !!r.kind)
    if (rows.length > 0) writeCache(PACK_KEY, rows)
  } catch {
    /* le paquet hors ligne est facultatif */
  }
}

export function readPack(): { places: PackPlace[]; savedAt: number } | null {
  const c = readCache<PackPlace[]>(PACK_KEY)
  return c ? { places: c.data, savedAt: c.savedAt } : null
}

/** Les lieux d'un type, triés par distance si la position est connue, sinon par nom. */
export function pickPlaces(places: PackPlace[], kind: PackKind, pos: { lat: number; lng: number } | null): Array<PackPlace & { dist: number | null }> {
  return places
    .filter((p) => p.kind === kind)
    .map((p) => ({ ...p, dist: pos && p.lat != null && p.lng != null ? distanceMeters(pos, { lat: p.lat, lng: p.lng }) : null }))
    .sort((a, b) => {
      if (pos) return (a.dist ?? Infinity) - (b.dist ?? Infinity) || a.name.localeCompare(b.name, 'fr')
      return a.name.localeCompare(b.name, 'fr')
    })
}
