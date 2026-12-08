import { useEffect, useState } from 'react'
import { supabase } from './supabase'

let cache: Promise<Set<string>> | null = null
let at = 0

/** Fiches sponsorisées en ce moment (publicité payée, publiée et en cours) — rafraîchi toutes les 10 minutes. */
export function sponsoredIds(): Promise<Set<string>> {
  if (!supabase) return Promise.resolve(new Set())
  if (!cache || Date.now() - at > 600_000) {
    at = Date.now()
    cache = Promise.resolve(supabase.rpc('sponsored_ids')).then(({ data }) => new Set(((data ?? []) as unknown[]).map(String)), () => new Set<string>())
  }
  return cache
}

export function useSponsored(id: string | undefined): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let live = true
    if (id) void sponsoredIds().then((s) => { if (live) setOn(s.has(id)) })
    return () => { live = false }
  }, [id])
  return on
}
