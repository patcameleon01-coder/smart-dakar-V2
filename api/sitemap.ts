// Plan du site pour les moteurs de recherche : pages principales + toutes les fiches publiées.
import { esc, origin, sb } from './_seo'

export const config = { runtime: 'edge' }

export default async function handler(req: Request): Promise<Response> {
  const base = origin(req)
  const pages = ['/', '/recherche', '/carte', '/transports', '/lignes', '/guides', '/pharmacies-de-garde', '/urgences', '/conseils']
  const slugs: Array<{ slug: string; updated_at: string | null }> = []
  try {
    for (let from = 0; from < 20000; from += 1000) {
      const part = await sb<Array<{ slug: string; updated_at: string | null }>>(`establishments?status=eq.published&select=slug,updated_at&order=slug&offset=${from}&limit=1000`)
      slugs.push(...part)
      if (part.length < 1000) break
    }
  } catch { /* plan partiel plutôt qu'une erreur */ }
  const url = (loc: string, lastmod?: string | null) => `  <url><loc>${esc(base + loc)}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    ...pages.map((p) => url(p)),
    ...slugs.map((s) => url(`/lieu/${s.slug}`, s.updated_at)),
  ].join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=21600' } })
}
