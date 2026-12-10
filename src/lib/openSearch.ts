import { requireSupabase, supabase } from './supabase'
import { readCache, withCache } from './cache'
import { readNearPack, searchNearPack } from './nearPack'
import { config } from './config'
import { fallbackCategories, searchEstablishments, type SearchParams } from './api'
import type { Category, SearchResult } from './types'

/** Résultat de recherche enrichi : is_open = null quand les horaires de la fiche sont inconnus. */
export type OpenResult = SearchResult & { is_open?: boolean | null }

/** Recherche avec état « ouvert maintenant » (fuseau Africa/Dakar). Repli sur la recherche classique si la base ne le propose pas. */
export async function searchWithOpen(p: SearchParams & { onlyOpen?: boolean }) {
  if (!supabase && config.demoData) return searchEstablishments(p)
  const sb = requireSupabase()
  const pageSize = p.pageSize ?? 20
  const page = p.page ?? 0
  const key = `searchopen:${JSON.stringify({ ...p, lat: p.lat?.toFixed(3), lng: p.lng?.toFixed(3) })}`
  try {
    return await fetchOpen(sb, key, p, pageSize, page)
  } catch (err) {
    // Hors ligne : copie des lieux autour de chez moi (sans état « ouvert », inconnu sans réseau ; impossible de filtrer « ouvert maintenant »).
    const near = readNearPack()
    if (!near || p.onlyOpen) throw err
    const cats = readCache<Category[]>('categories')?.data ?? fallbackCategories()
    const data: OpenResult[] = searchNearPack(near.pack.rows, { ...p, lat: p.lat ?? near.pack.center.lat, lng: p.lng ?? near.pack.center.lng }, cats).map((r) => ({ ...r, is_open: null }))
    return { data, stale: true, savedAt: near.savedAt }
  }
}

async function fetchOpen(sb: ReturnType<typeof requireSupabase>, key: string, p: SearchParams & { onlyOpen?: boolean }, pageSize: number, page: number) {
  return withCache(key, async () => {
    const { data, error } = await sb.rpc('search_establishments', {
      q: p.q || null,
      cat_slug: p.category || null,
      in_commune: p.commune || null,
      user_lat: p.lat ?? null,
      user_lng: p.lng ?? null,
      radius_m: p.radiusM ?? null,
      max_price: p.maxPrice ?? null,
      in_neighborhood: p.neighborhood || null,
      only_open: p.onlyOpen ?? false,
      page_size: pageSize,
      page_offset: page * pageSize,
    })
    if (error) throw error
    return data as OpenResult[]
  })
}
