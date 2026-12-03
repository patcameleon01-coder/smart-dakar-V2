// robots.txt : tout est indexable sauf l'administration et les espaces personnels.
import { isOfficialHost, origin } from './_seo'

export const config = { runtime: 'edge' }

export default function handler(req: Request): Response {
  // Aperçus et anciennes adresses : rien à indexer (évite le contenu en double).
  if (!isOfficialHost(req)) return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } })
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /profil',
    'Disallow: /pro',
    'Disallow: /connexion',
    'Disallow: /nouveau-mot-de-passe',
    'Disallow: /api/',
    `Sitemap: ${origin(req)}/sitemap.xml`,
    '',
  ].join('\n')
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, s-maxage=86400' } })
}
