// @vitest-environment node
import { describe, expect, it } from 'vitest'
import middleware, { config } from '../../middleware'

// La garde est testée à travers le middleware lui-même (une seule unité, sans import à résoudre au démarrage).
function isBlockedAgent(ua: string | null | undefined): boolean {
  const headers: Record<string, string> = ua == null ? {} : { 'user-agent': ua }
  return middleware(new Request('https://smart-dakar-v2-final.vercel.app/', { headers }))?.status === 403
}

const BROWSERS = [
  'Mozilla/5.0 (Linux; Android 12; TECNO KG5k) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 9; itel A56) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  'Mozilla/5.0 (Linux; Android 11; SM-A125F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36 EdgA/124.0.0.0',
  'Mozilla/5.0 (Linux; Android 10; Infinix X657B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/87.0.4280.141 Mobile Safari/537.36 OPR/62.3.3146.57763',
  'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0.38.108;]',
  'Mozilla/5.0 (Linux; U; Android 10; en-US; TECNO KB8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/78.0.3904.108 UCBrowser/13.4.0.1306 Mobile Safari/537.36',
]

const ALLOWED = [
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (compatible; Google-InspectionTool/1.0)',
  'Mozilla/5.0 (compatible; Google-Site-Verification/1.0)',
  'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  'Mozilla/5.0 (compatible; DuckDuckBot-Https/1.1; https://duckduckgo.com/duckduckbot)',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  'WhatsApp/2.23.20.0 A',
  'WhatsApp/2.23.20.0 N',
  'WhatsApp/2.2587.9 W',
  'Viber',
  'Mozilla/5.0 (compatible; Snap URL Preview Service; bot; snapchat; https://developers.snap.com/robots)',
  'Mozilla/5.0 (compatible; TikTokSpider; ttspider-feedback@tiktok.com)',
  'Mozilla/5.0 (compatible; redditbot/1.0; +http://www.reddit.com/feedback)',
  'facebookexternalhit/1.1;line-poker/1.0',
  'Mozilla/5.0 (Windows NT 6.1; WOW64) SkypeUriPreview Preview/0.5 skype-url-preview@microsoft.com',
  'Mozilla/5.0 (compatible; Pinterestbot/1.0; +http://www.pinterest.com/bot.html)',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0',
  'Mozilla/5.0 (compatible; Bluesky Cardyb/1.1; +mailto:support@bsky.app)',
  'Twitterbot/1.0',
  'TelegramBot (like TwitterBot)',
  'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
  'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
  'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
]

const BLOCKED = [
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ShapBot/0.1.0',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
  'Mozilla/5.0 (compatible; Amazonbot/0.1; +https://developer.amazon.com/support/amazonbot)',
  'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
  'Mozilla/5.0 (compatible; NouveauRobot/1.0; +http://exemple.org/bot)',
  'Mozilla/5.0 (compatible; UnSpider/2.0)',
  'python-requests/2.31.0',
  'curl/8.4.0',
  'Wget/1.21.4',
  'Go-http-client/2.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/124.0.0.0 Safari/537.36',
  'node-fetch/1.0 (+https://github.com/bitinn/node-fetch)',
  '',
]

describe('isBlockedAgent', () => {
  it.each(BROWSERS)('laisse passer le navigateur %#', (ua) => expect(isBlockedAgent(ua)).toBe(false))
  it.each(ALLOWED)('laisse passer le moteur de recherche ou l’aperçu de lien %#', (ua) => expect(isBlockedAgent(ua)).toBe(false))
  it.each(BLOCKED)('refuse le robot ou le script %#', (ua) => expect(isBlockedAgent(ua)).toBe(true))
  it('refuse une identité absente', () => {
    expect(isBlockedAgent(null)).toBe(true)
    expect(isBlockedAgent(undefined)).toBe(true)
  })
})

describe('middleware', () => {
  const req = (path: string, headers: Record<string, string>) => new Request('https://smart-dakar-v2-final.vercel.app' + path, { headers })

  it('refuse ShapBot avec un 403 sans mise en cache', async () => {
    const res = middleware(req('/', { 'user-agent': BLOCKED[0] }))
    expect(res?.status).toBe(403)
    expect(res?.headers.get('cache-control')).toBe('no-store')
    expect(res?.headers.get('x-robots-tag')).toBe('noindex')
  })

  it('laisse passer un visiteur normal, Googlebot et WhatsApp', () => {
    expect(middleware(req('/lieu/pharmacie-x', { 'user-agent': BROWSERS[0] }))).toBeUndefined()
    expect(middleware(req('/sitemap.xml', { 'user-agent': ALLOWED[0] }))).toBeUndefined()
    expect(middleware(req('/lieu/x', { 'user-agent': ALLOWED.find((u) => u.startsWith('WhatsApp'))! }))).toBeUndefined()
  })

  it('laisse robots.txt lisible même pour un robot refusé', () => {
    expect(middleware(req('/robots.txt', { 'user-agent': BLOCKED[0] }))).toBeUndefined()
  })

  it("l'en-tête de test ne peut que rendre la requête plus suspecte", () => {
    expect(middleware(req('/', { 'user-agent': BROWSERS[0], 'x-simule-agent': 'ShapBot/0.1.0' }))?.status).toBe(403)
    expect(middleware(req('/', { 'user-agent': BLOCKED[0], 'x-simule-agent': BROWSERS[0] }))?.status).toBe(403)
  })

  it('ne traite pas les fichiers de l’application', () => {
    const re = new RegExp('^' + config.matcher + '$')
    expect(re.test('/assets/index-abc.js')).toBe(false)
    expect(re.test('/icons/favicon.svg')).toBe(false)
    expect(re.test('/partage.jpg')).toBe(false) // image d'aperçu : lisible par toutes les applications
    expect(re.test('/')).toBe(true)
    expect(re.test('/lieu/pharmacie-x')).toBe(true)
  })
})
