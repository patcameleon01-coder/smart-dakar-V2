import { describe, expect, it, vi } from 'vitest'

// Données de TEST (fictives) : forme renvoyée par la jointure establishment_transit → transit_lines.
const rows = [
  { stop_name: 'Arrêt A', walk_m: 120, approx: false, rank: 1, transit_lines: { id: 'l1', network: 'dem-dikk', code: '10', name: 'L10', terminus_a: 'X', terminus_b: 'Y' } },
  { stop_name: null, walk_m: 300, approx: true, rank: 2, transit_lines: [{ id: 'l2', network: 'aftu', code: '59', name: 'L59', terminus_a: null, terminus_b: null }] },
  { stop_name: 'Z', walk_m: 10, approx: false, rank: 3, transit_lines: null },
]
vi.mock('./supabase', () => {
  const q: Record<string, unknown> = {}
  q.select = () => q; q.eq = () => q; q.order = () => q
  q.limit = () => Promise.resolve({ data: rows, error: null })
  return { supabase: { from: () => q } }
})

describe('lignes proches d’une fiche', () => {
  it('aplatit la jointure et ignore les lignes absentes', async () => {
    const { linesNearEstablishment } = await import('./transit')
    const r = await linesNearEstablishment('e1')
    expect(r.map((l) => l.code)).toEqual(['10', '59'])
    expect(r[0]).toMatchObject({ walk_m: 120, stop_name: 'Arrêt A', approx: false })
    expect(r[1].approx).toBe(true)
  })
})
