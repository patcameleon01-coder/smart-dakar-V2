// Garde anti-robots : décide si un « user-agent » doit être refusé devant le site.
// Ordre : 1) robots d'extraction / d'IA connus → refusés ; 2) moteurs de recherche et aperçus de liens → autorisés ;
// 3) tout autre robot qui s'annonce comme tel (bot, crawler, spider…) ou client de script → refusé ; 4) navigateurs → autorisés.
// Un robot qui ment sur son identité n'est pas détecté ici : seul un pare-feu avec analyse du trafic peut l'arrêter.

/** Robots d'extraction, d'entraînement d'IA, de SEO concurrent et outils de script connus. */
const KNOWN_BAD =
  /shapbot|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-web|anthropic-ai|ccbot|perplexitybot|perplexity-user|bytespider|amazonbot|meta-externalagent|meta-externalfetcher|facebookbot|diffbot|imagesiftbot|dataforseobot|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|barkrowler|blexbot|serpstatbot|scrapy|python-requests|python-urllib|aiohttp|httpx|go-http-client|libwww|wget\/|curl\/|headlesschrome|phantomjs|puppeteer|playwright|selenium|node-fetch|java\//i

/** Moteurs de recherche et robots d'aperçu de lien (partage WhatsApp, Telegram, Facebook…) : utiles au site. */
const ALLOWED_BOTS =
  /googlebot|google-inspectiontool|googleother|storebot-google|google-site-verification|bingbot|bingpreview|msnbot|duckduckbot|applebot|yandexbot|baiduspider|qwantify|bravebot|facebookexternalhit|whatsapp|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|skypeuripreview|vkshare/i

/** Tout autre visiteur qui s'annonce comme un robot. */
const GENERIC_BOT = /bot|crawl|spider|scrap|slurp/i

export function isBlockedAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim()
  if (ua.length < 8) return true // un vrai navigateur envoie toujours une identité complète
  if (KNOWN_BAD.test(ua)) return true
  if (ALLOWED_BOTS.test(ua)) return false
  return GENERIC_BOT.test(ua)
}
