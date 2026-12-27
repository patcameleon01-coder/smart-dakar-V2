import { beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.hoisted(() => vi.fn())
vi.mock('./supabase', () => ({ supabase: { rpc }, requireSupabase: () => ({ rpc }) }))
import { searchWithOpen } from './openSearch'
import { splitQuartier } from './format'

const answer = (rows: unknown[]) => { const p = Promise.resolve({ data: rows, error: null }); return Object.assign(p, { abortSignal: vi.fn(() => p) }) }

describe('recherche rapide', () => {
  beforeEach(() => { rpc.mockReset(); rpc.mockImplementation(() => answer([{ id: '1' }])) })
  it('ne relance pas une recherche identique toute récente', async () => {
    await searchWithOpen({ q: 'pharmacie a' })
    const r = await searchWithOpen({ q: 'pharmacie a' })
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(r.data).toEqual([{ id: '1' }])
    expect(r.stale).toBe(false)
  })
  it('transmet le signal d’arrêt et n’en tient pas compte dans la clé', async () => {
    const c = new AbortController()
    const call = answer([])
    rpc.mockImplementation(() => call)
    await searchWithOpen({ q: 'pharmacie b' }, c.signal)
    expect(call.abortSignal).toHaveBeenCalledWith(c.signal)
    await searchWithOpen({ q: 'pharmacie b' })
    expect(rpc).toHaveBeenCalledTimes(1)
  })
  it('une recherche arrêtée ne bloque pas la même recherche refaite ensuite', async () => {
    const c = new AbortController()
    rpc.mockImplementationOnce(() => { const p = new Promise((_, no) => c.signal.addEventListener('abort', () => no(new Error('abort')))); return Object.assign(p, { abortSignal: () => p }) })
    const first = searchWithOpen({ q: 'pharmacie c' }, c.signal).catch(() => 'arrêtée')
    c.abort()
    expect(await first).toBe('arrêtée')
    expect((await searchWithOpen({ q: 'pharmacie c' })).data).toEqual([{ id: '1' }])
  })
  it('garde la détection du quartier le plus long', () => {
    const names = ['Liberté 6', 'Liberté 6 Extension', 'Ngor']
    expect(splitQuartier('banque liberte 6 extension', names)).toEqual({ q: 'banque', quartier: 'Liberté 6 Extension' })
    expect(splitQuartier('hotel ngor', names)).toEqual({ q: 'hotel ngor', quartier: null })
  })
})
