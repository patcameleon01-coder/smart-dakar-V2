// Nombre de fiches par catégorie, pour ne pas proposer de catégories vides. Gardé 30 minutes.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

let cache: { at: number; map: Map<string, number> } | null = null
let pending: Promise<Map<string, number> | null> | null = null

export async function fetchCategoryCounts(): Promise<Map<string, number> | null> {
  if (cache && Date.now() - cache.at < 30 * 60_000) return cache.map
  if (!supabase) return null
  pending ??= (async () => {
    try {
      const { data, error } = await supabase!.rpc('category_counts')
      if (error || !data) return cache?.map ?? null
      const map = new Map<string, number>((data as { slug: string; n: number }[]).map((r) => [r.slug, Number(r.n)]))
      cache = { at: Date.now(), map }
      return map
    } finally { pending = null }
  })()
  return pending
}

/** null tant que les nombres ne sont pas connus (hors ligne, démo) : on affiche alors tout, sans rien cacher à tort. */
export function useCategoryCounts(): Map<string, number> | null {
  const [map, setMap] = useState<Map<string, number> | null>(cache?.map ?? null)
  useEffect(() => { let live = true; fetchCategoryCounts().then((m) => { if (live && m) setMap(m) }); return () => { live = false } }, [])
  return map
}

export function hasPlaces(counts: Map<string, number> | null, slug: string): boolean {
  return counts == null || !counts.has(slug) || (counts.get(slug) ?? 0) > 0
}
