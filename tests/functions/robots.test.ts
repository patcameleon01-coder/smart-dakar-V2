import { describe, it, expect } from 'vitest'
import handler from '../../api/robots'

describe('robots.txt', () => {
  it('ferme le site à ShapBot et aux extracteurs, garde Google et Bing', async () => {
    const res = handler(new Request('https://smart-dakar-v2-final.vercel.app/robots.txt'))
    const txt = await res.text()
    expect(txt).toMatch(/User-agent: ShapBot\n(User-agent: [^\n]+\n)*Disallow: \/\n/)
    expect(txt).toContain('User-agent: GPTBot')
    expect(txt).toContain('User-agent: ClaudeBot')
    expect(txt).not.toMatch(/User-agent: Googlebot/i)
    expect(txt).not.toMatch(/User-agent: bingbot/i)
    expect(txt).toContain('User-agent: *\nAllow: /')
    expect(txt).toContain('Sitemap: https://smart-dakar-v2-final.vercel.app/sitemap.xml')
  })
})
