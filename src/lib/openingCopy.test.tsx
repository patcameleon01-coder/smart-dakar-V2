import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useLoaded } from './hooks'
import { withCache, writeCache } from './cache'
import { withoutOpenState, type OpenResult } from './openSearch'

describe('ouverture : copie du téléphone montrée tout de suite', () => {
  beforeEach(() => localStorage.clear())
  it('affiche la copie sans attendre, puis la donnée fraîche', async () => {
    writeCache('t1', ['ancien'])
    let give: (v: { data: string[]; stale: boolean }) => void = () => undefined
    const { result } = renderHook(() => useLoaded<string[]>(() => new Promise((r) => { give = r }), [], { copy: 't1' }))
    expect(result.current.data).toEqual(['ancien'])
    expect(result.current.loading).toBe(false)
    act(() => give({ data: ['frais'], stale: false }))
    await waitFor(() => expect(result.current.data).toEqual(['frais']))
  })
  it('sans copie : indicateur de chargement comme avant', () => {
    const { result } = renderHook(() => useLoaded<string[]>(() => new Promise(() => undefined), [], { copy: 'absent' }))
    expect(result.current).toMatchObject({ data: null, loading: true })
  })
  it('ne montre jamais un ancien état ouvert / fermé', () => {
    expect(withoutOpenState([{ id: 'a', is_open: true } as OpenResult])[0].is_open).toBeNull()
  })
  it('référentiel : pas de réseau si la copie a moins d’un jour, réseau ensuite', async () => {
    const get = vi.fn(async () => ['neuf'])
    localStorage.setItem('sd:cache:ref', JSON.stringify({ data: ['copie'], savedAt: Date.now() - 1000 }))
    expect((await withCache('ref', get, { diskMs: 86_400_000 })).data).toEqual(['copie'])
    expect(get).not.toHaveBeenCalled()
    localStorage.setItem('sd:cache:ref', JSON.stringify({ data: ['copie'], savedAt: Date.now() - 90_000_000 }))
    expect((await withCache('ref', get, { diskMs: 86_400_000 })).data).toEqual(['neuf'])
  })
})
