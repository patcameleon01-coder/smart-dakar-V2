// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import handler from '../../api/lieu'

const shell = readFileSync('index.html', 'utf-8')
const row = { slug: 'x-y', name: 'Lieu test', description_fr: null, address: null, phone: null, website: null, neighborhood: null, commune: 'Yoff', lat: null, lng: null, status: 'published', categories: null }
function mock(photos: { storage_path: string }[] | null) {
  vi.stubGlobal('fetch', vi.fn(async (u: string) => {
    if (u.endsWith('/index.html')) return new Response(shell)
    if (u.includes('/object/sign/')) return Response.json({ signedURL: '/object/sign/abc?token=t&x=1' })
    if (u.includes('photos?')) return photos ? Response.json(photos) : new Response('', { status: 500 })
    return Response.json([row])
  }))
}
const page = async () => (await handler(new Request('https://smart-dakar-v2-final.vercel.app/api/lieu?slug=x-y'))).text()
const images = (h: string) => [...h.matchAll(/property="og:image" content="([^"]+)"/g)].map((m) => m[1])
afterEach(() => vi.unstubAllGlobals())

describe('image d’aperçu des fiches', () => {
  it('image Smart Dakar sans photo ou si la base échoue', async () => {
    for (const p of [[], null]) { mock(p); expect(images(await page())).toEqual(['https://smart-dakar-v2-final.vercel.app/partage.jpg']) }
  })
  it('photo libre de droits de la fiche', async () => {
    mock([{ storage_path: 'https://thumb.wikimedia.org/a.jpg?sd=1' }]); expect(images(await page())).toEqual(['https://thumb.wikimedia.org/a.jpg?sd=1'])
  })
  it('photo privée : lien signé', async () => {
    const id = '1f07b892-1511-4dad-aa9c-f7bc3afe4544'
    mock([{ storage_path: `${id}/${id}.webp#banque` }]); const i = images(await page())
    expect(i).toHaveLength(1); expect(i[0]).toContain('/storage/v1/object/sign/abc?token=t&amp;x=1')
  })
})
