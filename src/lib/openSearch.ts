import { requireSupabase, supabase } from './supabase'
import { withCache } from './cache'
import { config } from './config'
import { searchEstablishments, type SearchParams } from './api'
import type { SearchResult } from './types'

/** Résultat de recherche enrichi : is_open = null quand les horaires de la fiche sont inconnus. */
export type OpenResult = SearchResult & { is_open?: boolean | null }

/** Recherche avec état « ouvert maintenant » (fuseau Africa/Dakar). Repli sur la recherche classique si la base ne le propose pas. */
export async function searchWithOpen(p: SearchParams & { onlyOpen?: boolean }) {
  if (!supabase && config.demoData) return searchEstablishments(p)
  const sb = requireSupabase()
  const pageSize = p.pageSize ?? 20
  const page = p.page ?? 0
  const key = `searchopen:${JSON.stringify({ ...p, lat: p.lat?.toFixed(3), lng: p.lng?.toFixed(3) })}`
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
