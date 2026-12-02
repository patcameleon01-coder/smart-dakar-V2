import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { listFavoriteIds, setFavorite } from './api'

interface FavState {
  ids: Set<string>
  /** 'ok' : enregistré (sur le compte si connecté, sinon sur cet appareil). */
  toggle: (establishmentId: string) => Promise<'ok' | 'login' | 'error'>
  /** Favoris gardés seulement sur cet appareil (visiteur sans compte). */
  local: boolean
}

const Ctx = createContext<FavState | null>(null)
const KEY = 'sd:favs'

function readLocal(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [] } catch { return [] }
}
function writeLocal(ids: Set<string>) {
  try { localStorage.setItem(KEY, JSON.stringify([...ids])) } catch { /* stockage indisponible : favoris de session */ }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [ids, setIds] = useState<Set<string>>(() => new Set(readLocal()))

  useEffect(() => {
    if (!user) { setIds(new Set(readLocal())); return }
    let alive = true
    ;(async () => {
      // À la connexion, les favoris enregistrés sans compte rejoignent le compte, puis la copie locale est vidée.
      const pending = readLocal()
      for (const id of pending) { try { await setFavorite(id, user.id, true) } catch { /* fiche retirée : ignorée */ } }
      if (pending.length) writeLocal(new Set())
      try { const l = await listFavoriteIds(); if (alive) setIds(new Set(l)) } catch { /* hors ligne : on garde l'état courant */ }
    })()
    return () => { alive = false }
  }, [user])

  const toggle = useCallback(async (id: string): Promise<'ok' | 'login' | 'error'> => {
    const on = !ids.has(id)
    const next = new Set(ids); if (on) next.add(id); else next.delete(id)
    setIds(next)
    if (!user) { writeLocal(next); return 'ok' }
    try {
      await setFavorite(id, user.id, on)
      return 'ok'
    } catch {
      setIds((p) => { const n = new Set(p); if (on) n.delete(id); else n.add(id); return n })
      return 'error'
    }
  }, [user, ids])

  const value = useMemo(() => ({ ids, toggle, local: !user }), [ids, toggle, user])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useFavorites(): FavState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useFavorites hors FavoritesProvider')
  return v
}
