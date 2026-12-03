import { useEffect, useState } from 'react'
import { readCache, writeCache } from './cache'
import { supabase } from './supabase'

export interface DutyPharmacy {
  id: string; slug: string; name: string; neighborhood: string | null; commune: string | null; phone: string | null
  lat: number | null; lng: number | null; starts_on: string; ends_on: string; source: string
}

let cache: { at: number; data: DutyPharmacy[] } | null = null
let pending: Promise<DutyPharmacy[]> | null = null

/** Pharmacies de garde du jour (liste saisie par l'administrateur à partir de la liste officielle de la semaine). */
export async function fetchOnDuty(): Promise<DutyPharmacy[]> {
  if (cache && Date.now() - cache.at < 10 * 60_000) return cache.data
  if (!supabase) return []
  pending ??= (async () => {
    try {
      const { data, error } = await supabase!.rpc('pharmacies_on_duty')
      if (error) throw error
      cache = { at: Date.now(), data: (data ?? []) as DutyPharmacy[] }
      writeCache('duty', cache.data)
      return cache.data
    } catch (err) {
      // Hors connexion : dernière liste connue, seulement si sa période couvre aujourd'hui.
      const today = new Date().toISOString().slice(0, 10)
      const hit = readCache<DutyPharmacy[]>('duty')?.data.filter((p) => p.starts_on <= today && today <= p.ends_on)
      if (hit && hit.length > 0) return hit
      throw err
    } finally {
      pending = null
    }
  })()
  return pending
}

export function useOnDuty(): { list: DutyPharmacy[]; loading: boolean; error: unknown } {
  const [s, setS] = useState<{ list: DutyPharmacy[]; loading: boolean; error: unknown }>({ list: cache?.data ?? [], loading: !cache, error: null })
  useEffect(() => {
    let alive = true
    fetchOnDuty().then((list) => { if (alive) setS({ list, loading: false, error: null }) }, (error) => { if (alive) setS({ list: [], loading: false, error }) })
    return () => { alive = false }
  }, [])
  return s
}

export function useIsOnDuty(id: string | undefined): boolean {
  const { list } = useOnDuty()
  return !!id && list.some((p) => p.id === id)
}
