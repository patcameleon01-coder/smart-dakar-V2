import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { signPhotoUrls } from './api'

/** Photo principale approuvée d'une fiche, pour les cartes de résultats (recherche, accueil, favoris…).
 *  Les demandes des cartes affichées en même temps sont regroupées en une seule requête. */
export interface CardPhoto { url: string; caption: string | null }

const cache = new Map<string, CardPhoto | null>()
const waiting = new Map<string, Array<(p: CardPhoto | null) => void>>()
let timer: ReturnType<typeof setTimeout> | null = null

async function flush() {
  timer = null
  const ids = [...waiting.keys()]
  const cbs = new Map(waiting)
  waiting.clear()
  const found = new Map<string, CardPhoto>()
  try {
    if (supabase && ids.length) {
      const { data } = await supabase.from('photos')
        .select('establishment_id,storage_path,caption,is_primary,position')
        .in('establishment_id', ids).eq('moderation', 'accepted')
        .order('is_primary', { ascending: false }).order('position', { ascending: true })
      const firsts = new Map<string, { storage_path: string; caption: string | null }>()
      for (const r of (data ?? []) as Array<{ establishment_id: string; storage_path: string; caption: string | null }>) {
        if (!firsts.has(r.establishment_id)) firsts.set(r.establishment_id, r)
      }
      const urls = await signPhotoUrls([...firsts.values()].map((r) => r.storage_path))
      for (const [id, r] of firsts) if (urls[r.storage_path]) found.set(id, { url: urls[r.storage_path], caption: r.caption })
    }
  } catch { /* sans photo : la carte garde son icône */ }
  for (const id of ids) {
    const p = found.get(id) ?? null
    cache.set(id, p)
    for (const cb of cbs.get(id) ?? []) cb(p)
  }
}

export function usePrimaryPhoto(id: string): CardPhoto | null {
  const [photo, setPhoto] = useState<CardPhoto | null>(() => cache.get(id) ?? null)
  useEffect(() => {
    if (cache.has(id)) { setPhoto(cache.get(id) ?? null); return }
    let alive = true
    const list = waiting.get(id) ?? []
    list.push((p) => { if (alive) setPhoto(p) })
    waiting.set(id, list)
    if (!timer) timer = setTimeout(() => void flush(), 40)
    return () => { alive = false }
  }, [id])
  return photo
}
