// robots.txt : tout est indexable sauf l'administration et les espaces personnels.
import { isOfficialHost, origin } from './_seo'

export const config = { runtime: 'edge' }

export default function handler(req: Request): Response {
  // Aperçus et anciennes adresses : rien à indexer (évite le contenu en double).
  if (!isOfficialHost(req)) return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } })
  // Robots d'extraction et d'entraînement : fermés. Les moteurs de recherche (Google, Bing) et les aperçus de liens
  // (WhatsApp, Facebook, Telegram) restent autorisés pour le référencement et le partage.
  const blocked = [
    'ShapBot', 'GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Google-Extended',
    'PerplexityBot', 'Bytespider', 'Amazonbot', 'Applebot-Extended', 'meta-externalagent', 'FacebookBot', 'Diffbot',
    'ImagesiftBot', 'DataForSeoBot', 'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'PetalBot',
  ].map((n) => `User-agent: ${n}`)
  const body = [
    ...blocked,
    'Disallow: /',
    '',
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
