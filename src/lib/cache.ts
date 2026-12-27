import type { Loaded } from './types'

const PREFIX = 'sd:cache:'
const MAX_ENTRIES = 60
/** Entrées essentielles au mode hors ligne : jamais évincées par le nettoyage. */
const KEEP = new Set([PREFIX + 'offline-pack', PREFIX + 'offline-near', PREFIX + 'emergency', PREFIX + 'duty', PREFIX + 'categories'])

interface Entry<T> {
  data: T
  savedAt: number
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* quota dépassé ou stockage indisponible : le cache est facultatif */
  }
}

function prune(): void {
  try {
    const keys: { k: string; t: number }[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIX) && !KEEP.has(k)) {
        const raw = safeGet(k)
        let t = 0
        try { t = (JSON.parse(raw ?? '{}') as Entry<unknown>).savedAt ?? 0 } catch { /* entrée corrompue */ }
        keys.push({ k, t })
      }
    }
    if (keys.length <= MAX_ENTRIES) return
    keys.sort((a, b) => a.t - b.t)
    for (const { k } of keys.slice(0, keys.length - MAX_ENTRIES)) localStorage.removeItem(k)
  } catch {
    /* ignore */
  }
}

export function readCache<T>(key: string): Entry<T> | null {
  const raw = safeGet(PREFIX + key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Entry<T>
  } catch {
    return null
  }
}

export function writeCache<T>(key: string, data: T): void {
  safeSet(PREFIX + key, JSON.stringify({ data, savedAt: Date.now() } satisfies Entry<T>))
  prune()
}

/**
 * Réseau d'abord ; en cas d'échec, repli sur la dernière copie locale, signalée « stale ».
 * Une donnée issue du cache n'est jamais présentée comme fraîche.
 */
/** Requêtes identiques simultanées : une seule part sur le réseau, les autres attendent la même réponse. */
const inflight = new Map<string, Promise<unknown>>()
/** Référentiels qui changent rarement (catégories, quartiers…) : réponse récente gardée en mémoire quelques minutes. */
const recent = new Map<string, { at: number; data: unknown }>()

export async function withCache<T>(key: string, fetcher: () => Promise<T>, opts?: { shareMs?: number; diskMs?: number }): Promise<Loaded<T>> {
  const shareMs = opts?.shareMs ?? 0
  const hot = recent.get(key)
  if (shareMs > 0 && hot && Date.now() - hot.at < shareMs) return { data: hot.data as T, stale: false }
  // Référentiel presque fixe (quartiers…) : la copie du téléphone suffit tant qu'elle a moins de `diskMs`.
  if (opts?.diskMs) {
    const disk = readCache<T>(key)
    if (disk && Date.now() - disk.savedAt < opts.diskMs) return { data: disk.data, stale: false }
  }
  const pending = inflight.get(key) as Promise<Loaded<T>> | undefined
  if (pending) return pending
  const run = (async (): Promise<Loaded<T>> => {
    try {
      const data = await fetcher()
      writeCache(key, data)
      if (shareMs > 0) recent.set(key, { at: Date.now(), data })
      return { data, stale: false }
    } catch (err) {
      const hit = readCache<T>(key)
      if (hit) return { data: hit.data, stale: true, savedAt: hit.savedAt }
      throw err
    } finally {
      inflight.delete(key)
    }
  })()
  inflight.set(key, run)
  return run
}

export function clearCache(): void {
  try {
    const rm: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIX)) rm.push(k)
    }
    rm.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}
