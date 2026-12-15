import { useEffect, useState } from 'react'

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: BIPEvent | null = null
const subs = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as BIPEvent; subs.forEach((s) => s()) })
  window.addEventListener('appinstalled', () => { deferred = null; subs.forEach((s) => s()) })
}

export type Device = 'android' | 'ios' | 'tablet' | 'desktop'

export function detectDevice(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): Device {
  if (/iPhone|iPod/i.test(ua)) return 'ios'
  if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)) return 'tablet'
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? 'android' : 'tablet'
  return 'desktop'
}

export function isStandalone(): boolean {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  } catch { return false }
}

/** État d'installation : prompt natif disponible (Android/Chrome/Edge), déjà installée, ou instructions manuelles (iOS). */
export function useInstall() {
  const [, force] = useState(0)
  useEffect(() => { const f = () => force((n) => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  return {
    device: detectDevice(),
    installed: isStandalone(),
    canPrompt: deferred !== null,
    async install(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
      if (!deferred) return 'unavailable'
      const d = deferred
      deferred = null
      await d.prompt()
      const r = await d.userChoice
      subs.forEach((s) => s())
      return r.outcome
    },
  }
}

/** Navigateur utilisé sur iPhone/iPad : l'ajout à l'écran d'accueil est le plus fiable dans Safari. */
export function iosBrowser(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): 'safari' | 'other' | 'inapp' {
  if (/FBAN|FBAV|Instagram|Line\/|WhatsApp|Snapchat|TikTok|musical_ly|GSA\//i.test(ua)) return 'inapp'
  if (/CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|DuckDuckGo/i.test(ua)) return 'other'
  return 'safari'
}
