import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Role } from './types'

interface AuthState {
  user: User | null
  session: Session | null
  roles: Role[]
  loading: boolean
  isStaff: boolean
  isAdmin: boolean
  signOut: () => Promise<void>
  refreshRoles: () => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(Boolean(supabase))

  const rolesInflight = useRef<{ uid: string; p: Promise<void> } | null>(null)
  function loadRoles(uid: string | undefined): Promise<void> {
    if (!supabase || !uid) { setRoles([]); return Promise.resolve() }
    // La session initiale et l'écoute d'authentification déclenchent la même lecture : une seule requête.
    if (rolesInflight.current?.uid === uid) return rolesInflight.current.p
    const p = (async () => {
      const { data } = await supabase.from('user_roles').select('role').eq('user_id', uid)
      setRoles(((data ?? []) as { role: Role }[]).map((r) => r.role))
    })().finally(() => { if (rolesInflight.current?.p === p) rolesInflight.current = null })
    rolesInflight.current = { uid, p }
    return p
  }

  useEffect(() => {
    if (!supabase) return
    let alive = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      setSession(data.session)
      void loadRoles(data.session?.user.id).finally(() => alive && setLoading(false))
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s)
      void loadRoles(s?.user.id)
    })
    return () => { alive = false; sub.subscription.unsubscribe() }
  }, [])

  // Membre de l'équipe connecté : cet appareil ne compte plus dans les statistiques (visites passées retirées aussi).
  const staff = roles.includes('moderator') || roles.includes('admin')
  useEffect(() => { if (staff) void import('./analytics').then((a) => a.excludeThisDevice()) }, [staff])

  const value = useMemo<AuthState>(() => ({
    user: session?.user ?? null,
    session,
    roles,
    loading,
    // Indications d'INTERFACE uniquement : la vraie protection est la RLS / les fonctions serveur.
    isStaff: roles.includes('moderator') || roles.includes('admin'),
    isAdmin: roles.includes('admin'),
    signOut: async () => { await supabase?.auth.signOut() },
    refreshRoles: () => loadRoles(session?.user.id),
  }), [session, roles, loading])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth hors AuthProvider')
  return v
}
