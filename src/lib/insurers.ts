import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Réseaux d'assurance santé d'une fiche, lus dans ses points « Agréé X (liste de …) ». */
export interface Insurer { name: string; note: string }

const LINE = /^Agréé (.+?) \((.+)\)$/
/** Conseil d'appel, déjà donné par l'encadré : inutile de le répéter plus bas. */
const ADVICE = /^Assurance : /

export function splitInsurers(highlights: string[] | null | undefined): { insurers: Insurer[]; rest: string[] } {
  const insurers: Insurer[] = []
  const others: string[] = []
  for (const h of highlights ?? []) {
    const m = LINE.exec(h)
    if (m) insurers.push({ name: m[1], note: m[2].replace(/^réseau de soins, /, '') })
    else others.push(h)
  }
  return { insurers, rest: insurers.length ? others.filter((h) => !ADVICE.test(h)) : others }
}

const HEALTH = new Set(['cliniques', 'hopitaux', 'centres-de-sante', 'laboratoires', 'dentistes', 'opticiens', 'pharmacies', 'pharmacies-de-nuit'])

const cache = new Map<string, string[]>()
const waiting = new Map<string, Array<(n: string[]) => void>>()
let timer: ReturnType<typeof setTimeout> | null = null

async function flush() {
  timer = null
  const cbs = new Map(waiting)
  waiting.clear()
  const ids = [...cbs.keys()]
  const found = new Map<string, string[]>()
  let ok = false
  try {
    if (supabase && ids.length) {
      const { data, error } = await supabase.from('establishments').select('id,highlights').in('id', ids)
      ok = !error
      for (const r of (data ?? []) as Array<{ id: string; highlights: string[] | null }>) found.set(r.id, splitInsurers(r.highlights).insurers.map((i) => i.name))
    }
  } catch { /* hors ligne : la carte s'affiche sans les agréments */ }
  for (const id of ids) {
    const n = found.get(id) ?? []
    if (ok) cache.set(id, n)
    for (const cb of cbs.get(id) ?? []) cb(n)
  }
}

/** Noms des réseaux pour une carte de résultat ; une seule requête pour toutes les cartes affichées ensemble. */
export function useCardInsurers(id: string, categorySlug: string): string[] {
  const [names, setNames] = useState<string[]>(() => cache.get(id) ?? [])
  useEffect(() => {
    if (!HEALTH.has(categorySlug)) return
    if (cache.has(id)) { setNames(cache.get(id) ?? []); return }
    let alive = true
    const list = waiting.get(id) ?? []
    list.push((n) => { if (alive) setNames(n) })
    waiting.set(id, list)
    if (!timer) timer = setTimeout(() => void flush(), 40)
    return () => { alive = false }
  }, [id, categorySlug])
  return names
}
