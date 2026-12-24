// Contrôle placé devant le site (Vercel Routing Middleware) : refuse les robots d'extraction et les scripts.
// Autorisés : navigateurs, moteurs de recherche, aperçus de liens. robots.txt reste lisible par tous
// pour que les robots honnêtes y trouvent l'interdiction.
// Ordre : 1) robots d'extraction / d'IA connus → refusés ; 2) moteurs de recherche et aperçus de liens → autorisés ;
// 3) tout autre robot qui s'annonce comme tel (bot, crawler, spider…) ou client de script → refusé ; 4) navigateurs → autorisés.
// Un robot qui ment sur son identité n'est pas détecté ici : seul un pare-feu avec analyse du trafic peut l'arrêter.

/** Robots d'extraction, d'entraînement d'IA, de SEO concurrent et outils de script connus. */
const KNOWN_BAD =
  /shapbot|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-web|anthropic-ai|ccbot|perplexitybot|perplexity-user|bytespider|amazonbot|meta-externalagent|meta-externalfetcher|facebookbot|diffbot|imagesiftbot|dataforseobot|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|barkrowler|blexbot|serpstatbot|scrapy|python-requests|python-urllib|aiohttp|httpx|go-http-client|libwww|wget\/|curl\/|headlesschrome|phantomjs|puppeteer|playwright|selenium|node-fetch|java\//i

/** Moteurs de recherche et robots d'aperçu de lien (partage WhatsApp, Telegram, Facebook…) : utiles au site. */
const ALLOWED_BOTS =
  /googlebot|google-inspectiontool|googleother|storebot-google|google-site-verification|bingbot|bingpreview|msnbot|duckduckbot|applebot|yandexbot|baiduspider|qwantify|bravebot|facebookexternalhit|whatsapp|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|skypeuripreview|vkshare|instagram|threads|snapchat|snap url preview|viber|tiktokspider|redditbot|line\/|linespider|kakaotalk|signal|microsoft teams|msteams|teamsbot|google-pagerenderer|googlemessages|cardyb|bluesky|mastodon|iframely|embedly|zoombot|webex|imessage|tumblr|flipboard|mattermost|rocket\.chat/i

/** Tout autre visiteur qui s'annonce comme un robot. */
const GENERIC_BOT = /bot|crawl|spider|scrap|slurp/i

function isBlockedAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim()
  if (KNOWN_BAD.test(ua)) return true
  if (ALLOWED_BOTS.test(ua)) return false
  if (ua.length < 8) return true // un vrai navigateur envoie toujours une identité complète
  return GENERIC_BOT.test(ua)
}

// Tout sauf les fichiers de l'application (déjà servis une fois la page autorisée).
export const config = {
  matcher: '/((?!assets/|icons/|logos/|locales/|brand/|partage.jpg).*)',
}

export default function middleware(request: Request): Response | undefined {
  const { pathname } = new URL(request.url)
  if (pathname === '/robots.txt') return undefined
  // « x-simule-agent » ne sert qu'à tester : il ne peut que rendre la requête plus suspecte, jamais moins.
  const simulated = request.headers.get('x-simule-agent')
  const blocked = isBlockedAgent(request.headers.get('user-agent')) || (simulated !== null && isBlockedAgent(simulated))
  if (!blocked) return undefined
  return new Response('Accès refusé aux robots automatiques.\n', {
    status: 403,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  })
}
