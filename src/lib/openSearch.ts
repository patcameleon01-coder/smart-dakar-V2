import { foldText } from './format'
import { requireSupabase, supabase } from './supabase'
import { readCache, withCache } from './cache'
import { readNearPack, searchNearPack } from './nearPack'
import { config } from './config'
import { fallbackCategories, searchEstablishments, type SearchParams } from './api'
import type { Category, SearchResult } from './types'

/** Résultat de recherche enrichi : is_open = null quand les horaires de la fiche sont inconnus. */
export type OpenResult = SearchResult & { is_open?: boolean | null }

/** Clé de la copie locale d'une recherche. */
export function searchKey(p: SearchParams & { onlyOpen?: boolean }): string {
  return `searchopen:${JSON.stringify({ ...p, lat: p.lat?.toFixed(3), lng: p.lng?.toFixed(3) })}`
}

/** Copie d'une liste montrée avant la réponse du serveur : l'état « ouvert / fermé » est retiré, il a pu changer. */
export const withoutOpenState = (rows: OpenResult[]): OpenResult[] => rows.map((r) => ({ ...r, is_open: null }))

/** Recherche avec état « ouvert maintenant » (fuseau Africa/Dakar). Repli sur la recherche classique si la base ne le propose pas. */
/** Recherche identique refaite dans les 2 minutes (retour arrière, lettre effacée) : réponse immédiate, sans réseau. */
const REPEAT_MS = 120_000

export async function searchWithOpen(p: SearchParams & { onlyOpen?: boolean }, signal?: AbortSignal) {
  if (!supabase && config.demoData) return searchEstablishments(p)
  const sb = requireSupabase()
  const pageSize = p.pageSize ?? 20
  const page = p.page ?? 0
  const key = searchKey(p)
  try {
    return await fetchOpen(sb, key, p, pageSize, page, signal)
  } catch (err) {
    // Hors ligne : copie des lieux autour de chez moi (sans état « ouvert », inconnu sans réseau ; impossible de filtrer « ouvert maintenant »).
    const near = readNearPack()
    if (!near || p.onlyOpen) throw err
    const cats = readCache<Category[]>('categories')?.data ?? fallbackCategories()
    const data: OpenResult[] = searchNearPack(near.pack.rows, { ...p, lat: p.lat ?? near.pack.center.lat, lng: p.lng ?? near.pack.center.lng }, cats).map((r) => ({ ...r, is_open: null }))
    return { data, stale: true, savedAt: near.savedAt }
  }
}

async function fetchOpen(sb: ReturnType<typeof requireSupabase>, key: string, p: SearchParams & { onlyOpen?: boolean }, pageSize: number, page: number, signal?: AbortSignal) {
  return withCache(key, async () => {
    const call = sb.rpc('search_establishments', {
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
    const { data, error } = await (signal ? call.abortSignal(signal) : call)
    if (error) throw error
    return data as OpenResult[]
  }, { shareMs: REPEAT_MS })
}

/** Vrai si tous les mots tapés figurent dans le nom du lieu (accents, casse et ponctuation ignorés). */
export function nameMatches(name: string, typed: string): boolean {
  const words = foldText(typed).split(' ').filter(Boolean)
  const n = foldText(name)
  return words.length > 0 && words.every((w) => n.includes(w))
}

/** Lieux dont le nom correspond d'abord, puis les lieux du quartier. Sans aucun lieu du quartier : la recherche complète. */
export function mergeNameFirst(inQuarter: OpenResult[], full: OpenResult[], typed: string): OpenResult[] {
  if (inQuarter.length === 0) return full
  const named = full.filter((r) => nameMatches(r.name, typed))
  const ids = new Set(named.map((r) => r.id))
  const rows = [...named, ...inQuarter.filter((r) => !ids.has(r.id))]
  const total = Math.max(inQuarter[0].total_count ?? 0, rows.length)
  return rows.map((r) => ({ ...r, total_count: total }))
}

/**
 * Recherche dont un quartier a été reconnu (« petersen », « ipg keur massar ») : le quartier filtre toujours,
 * mais ne doit jamais cacher un lieu qui porte ce nom ni vider la recherche.
 */
export async function searchQuarterAware(p: SearchParams & { onlyOpen?: boolean }, typed: string, signal?: AbortSignal) {
  if ((p.page ?? 0) > 0) return searchWithOpen(p, signal)
  const [inQuarter, full] = await Promise.all([
    searchWithOpen(p, signal),
    searchWithOpen({ ...p, q: typed, neighborhood: '', pageSize: 50 }, signal).catch(() => null),
  ])
  return full ? { ...inQuarter, data: mergeNameFirst(inQuarter.data, full.data, typed) } : inQuarter
}
