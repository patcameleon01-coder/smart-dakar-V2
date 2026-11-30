import { useCallback, useEffect, useRef, useState } from 'react'
import type { Loaded } from './types'

export interface AsyncState<T> {
  data: T | null
  stale: boolean
  savedAt?: number
  loading: boolean
  error: Error | null
  reload: () => void
}

/** Charge une donnée avec états explicites : chargement, erreur, copie locale périmée. */
export function useLoaded<T>(fn: () => Promise<Loaded<T>>, deps: unknown[]): AsyncState<T> {
  const [s, setS] = useState<Omit<AsyncState<T>, 'reload'>>({ data: null, stale: false, loading: true, error: null })
  const [tick, setTick] = useState(0)
  const seq = useRef(0)
  useEffect(() => {
    const id = ++seq.current
    setS((p) => ({ ...p, loading: true, error: null }))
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
