import { useCallback, useEffect, useRef, useState } from 'react'
import { readCache } from './cache'
import type { Loaded } from './types'

export interface AsyncState<T> {
  data: T | null
  stale: boolean
  savedAt?: number
  loading: boolean
  error: Error | null
  reload: () => void
}

/** Charge une donnée avec états explicites : chargement, erreur, copie locale périmée.
 *  `copy` : clé de la dernière copie gardée sur le téléphone, montrée dès l'ouverture pendant que la donnée fraîche arrive.
 *  À réserver aux données qui ne trompent pas si elles ont un peu vieilli (jamais un état « ouvert / fermé » : voir `clean`). */
export function useLoaded<T>(fn: () => Promise<Loaded<T>>, deps: unknown[], opts?: { copy?: string | null; clean?: (d: T) => T }): AsyncState<T> {
  const [s, setS] = useState<Omit<AsyncState<T>, 'reload'>>(() => {
    const hit = opts?.copy ? readCache<T>(opts.copy) : null
    return { data: hit ? (opts?.clean ? opts.clean(hit.data) : hit.data) : null, stale: false, loading: !hit, error: null }
  })
  const first = useRef(true)
  const [tick, setTick] = useState(0)
  const seq = useRef(0)
  useEffect(() => {
    const id = ++seq.current
    // Première lecture avec une copie déjà à l'écran : pas d'indicateur de chargement.
    const quiet = first.current
    first.current = false
    setS((p) => ({ ...p, loading: !(quiet && p.data != null), error: null }))
    fn().then(
      (r) => { if (id === seq.current) setS({ data: r.data, stale: r.stale, savedAt: r.savedAt, loading: false, error: null }) },
      (e: unknown) => { if (id === seq.current) setS({ data: null, stale: false, loading: false, error: e instanceof Error ? e : new Error(String(e)) }) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { ...s, reload: useCallback(() => setTick((t) => t + 1), []) }
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  return useLoaded(async () => ({ data: await fn(), stale: false }), deps)
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  return online
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}
