// Page d'une fiche pour les moteurs de recherche et les aperçus de partage :
// on sert l'application habituelle, en remplaçant l'en-tête par le titre, la description et les données structurées du lieu.
import { esc, origin, sb, SB_KEY, SB_URL } from './_seo'

export const config = { runtime: 'edge' }

interface Row {
  slug: string; name: string; description_fr: string | null; address: string | null; phone: string | null; website: string | null
  neighborhood: string | null; commune: string | null; lat: number | null; lng: number | null; status: string
  categories: { name_fr: string; slug: string } | null
}

/** Photo acceptée de la fiche pour l'aperçu de partage ; null → image Smart Dakar par défaut (déjà dans index.html). */
export async function sharePhoto(slug: string, base: string): Promise<string | null> {
  try {
    const rows = await sb<{ storage_path: string }[]>(
      `photos?select=storage_path,establishments!inner(slug)&establishments.slug=eq.${encodeURIComponent(slug)}&moderation=eq.accepted&order=is_primary.desc,position.asc&limit=1`)
    const path = rows[0]?.storage_path
    if (!path) return null
    if (/^https:\/\/((upload|thumb|commons)\.wikimedia\.org|live\.staticflickr\.com)\//.test(path)) return path
    const key = path.split('#')[0]
    if (/^\/brand\/[a-z0-9-]+\.(webp|png|jpe?g)$/.test(key)) return base + key
    if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpe?g|png)$/.test(key)) return null
    // Stockage privé : lien signé d'une semaine (l'application de messagerie garde ensuite sa propre copie).
    const r = await fetch(`${SB_URL}/storage/v1/object/sign/establishment-photos/${key}`, {
      method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ expiresIn: 604800 }),
    })
    const signed = r.ok ? ((await r.json()) as { signedURL?: string }).signedURL : undefined
    return signed ? `${SB_URL}/storage/v1${signed}` : null
  } catch { return null }
}

export default async function handler(req: Request): Promise<Response> {
  const base = origin(req)
  const slug = new URL(req.url).searchParams.get('slug') ?? ''
  const shell = await fetch(`${new URL(req.url).origin}/index.html`) // coquille servie par ce même déploiement (aperçu compris)
  let html = await shell.text()
  if (!/^[a-z0-9-]{1,160}$/.test(slug)) return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })

  let e: Row | undefined
  let lookupFailed = false
  try {
    const rows = await sb<Row[]>(`establishments?slug=eq.${encodeURIComponent(slug)}&status=eq.published&select=slug,name,description_fr,address,phone,website,neighborhood,commune,lat,lng,status,categories(name_fr,slug)&limit=1`)
    e = rows[0]
  } catch { lookupFailed = true /* base injoignable : page générique, jamais un faux 404 */ }

  if (!e && !lookupFailed) {
    // Doublon archivé : redirection permanente vers la fiche conservée.
    try {
      const r = await fetch(`${SB_URL}/rest/v1/rpc/resolve_slug`, {
        method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ p_slug: slug }),
      })
      const kept = r.ok ? ((await r.json()) as string | null) : null
      if (kept && kept !== slug && /^[a-z0-9-]{1,160}$/.test(kept)) return Response.redirect(`${base}/lieu/${kept}`, 301)
    } catch { /* sans réponse : page 404 ci-dessous */ }
    // Fiche inexistante : vraie réponse 404 (et non indexable), l'application affiche son message.
    html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>')
    return new Response(html, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=600' } })
  }

  if (e) {
    const photo = await sharePhoto(e.slug, base)
    const place = [e.neighborhood, e.commune].filter(Boolean).join(', ')
    const cat = e.categories?.name_fr ?? 'Lieu'
    const title = `${e.name}${place ? ` — ${place}` : ''} | Smart Dakar`
    // Les notes techniques d'import (« Donnée OpenStreetMap … ») ne sont pas des descriptions pour les lecteurs.
    const own = e.description_fr?.trim()
    const usable = own && !/^Donnée OpenStreetMap/i.test(own) ? own : ''
    const desc = (usable || `${e.name} — ${cat}${place ? `, ${place}` : ''}, Dakar.${e.address ? ` Adresse : ${e.address}.` : ''}${e.phone ? ` Téléphone : ${e.phone}.` : ''} Itinéraire et informations pratiques sur Smart Dakar.`).slice(0, 300)
    const url = `${base}/lieu/${e.slug}`
    const ld: Record<string, unknown> = {
      '@context': 'https://schema.org', '@type': e.categories?.slug?.startsWith('pharmac') ? 'Pharmacy' : 'Place',
      name: e.name, url, description: desc,
      address: { '@type': 'PostalAddress', streetAddress: e.address ?? undefined, addressLocality: e.commune ?? 'Dakar', addressRegion: 'Dakar', addressCountry: 'SN' },
    }
    if (e.phone) ld.telephone = e.phone
    if (e.website) ld.sameAs = e.website
    if (e.lat != null && e.lng != null) ld.geo = { '@type': 'GeoCoordinates', latitude: e.lat, longitude: e.lng }
    const head = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(desc)}" />`,
      `<link rel="canonical" href="${esc(url)}" />`,
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(desc)}" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    ].join('\n    ')
    if (photo) {
      html = html
        .replace(/<meta property="og:image(:[a-z]+)?"[^>]*>\s*/g, '')
        .replace('</head>', `    <meta property="og:image" content="${esc(photo)}" />\n    <meta property="og:image:alt" content="${esc(e.name)}" />\n  </head>`)
    }
    html = html
      .replace(/<title>[\s\S]*?<\/title>/, '')
      .replace(/<meta name="description"[^>]*>/, '')
      .replace(/<meta property="og:title"[^>]*>/, '')
      .replace(/<meta property="og:description"[^>]*>/, '')
      .replace('</head>', `    ${head}\n  </head>`)
  }
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' },
  })
}
