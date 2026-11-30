import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { listFavoriteIds, setFavorite } from './api'

interface FavState {
  ids: Set<string>
  toggle: (establishmentId: string) => Promise<'ok' | 'login' | 'error'>
}

const Ctx = createContext<FavState | null>(null)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [ids, setIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!user) { setIds(new Set()); return }
    let alive = true
    listFavoriteIds().then((l) => alive && setIds(new Set(l)), () => { /* hors ligne : on garde l'état courant */ })
    return () => { alive = false }
  }, [user])

  const toggle = useCallback(async (id: string): Promise<'ok' | 'login' | 'error'> => {
    if (!user) return 'login'
    const on = !ids.has(id)
    // Mise à jour optimiste, annulée en cas d'échec réseau.
    setIds((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n })
    try {
      await setFavorite(id, user.id, on)
      return 'ok'
    } catch {
      setIds((p) => { const n = new Set(p); if (on) n.delete(id); else n.add(id); return n })
      return 'error'
    }
  }, [user, ids])

  const value = useMemo(() => ({ ids, toggle }), [ids, toggle])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useFavorites(): FavState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useFavorites hors FavoritesProvider')
  return v
}
