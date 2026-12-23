import { describe, it, expect } from 'vitest'
import { isAutomated } from './analytics'

function agent(ua: string, webdriver = false) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true })
  Object.defineProperty(navigator, 'webdriver', { value: webdriver, configurable: true })
}

describe('isAutomated', () => {
  it('reconnaît ShapBot et les robots courants', () => {
    for (const ua of [
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ShapBot/0.1.0',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'python-requests/2.31.0',
      'curl/8.4.0',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36',
      'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) Chrome-Lighthouse',
    ]) {
      agent(ua)
      expect(isAutomated(), ua).toBe(true)
    }
  })

  it('reconnaît un navigateur piloté par script', () => {
    agent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', true)
    expect(isAutomated()).toBe(true)
  })

  it('laisse passer les vrais visiteurs', () => {
    for (const ua of [
      'Mozilla/5.0 (Linux; Android 12; TECNO KG5k) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
    ]) {
      agent(ua)
      expect(isAutomated(), ua).toBe(false)
    }
  })
})
