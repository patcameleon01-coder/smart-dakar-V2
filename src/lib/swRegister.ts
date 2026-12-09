import { registerSW } from 'virtual:pwa-register'

/** Enregistrement du service worker dès le démarrage (y compris sur l'écran d'accueil et l'onboarding,
 *  nécessaire à l'installation de l'appli), avec un signal « nouvelle version prête » pour le bandeau. */
type Listener = (ready: boolean) => void
let ready = false
const listeners = new Set<Listener>()
let update: ((reload?: boolean) => Promise<void>) | null = null

export function startServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  update = registerSW({
    onNeedRefresh() { ready = true; listeners.forEach((l) => l(true)) },
    onRegisteredSW(_url, reg) {
      if (!reg) return
      const check = () => { if (navigator.onLine) reg.update().catch(() => undefined) }
      window.setInterval(check, 30 * 60 * 1000)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
    },
  })
}

export function onUpdateReady(l: Listener): () => void {
  listeners.add(l); l(ready)
  return () => { listeners.delete(l) }
}

export function applyUpdate() {
  // Page pas encore contrôlée par le service worker (toute première visite) : un simple rechargement suffit.
  if (!navigator.serviceWorker.controller) { window.location.reload(); return }
  void update?.(true)
  // Filet de sécurité : si la nouvelle version n'a pas pris la main au bout de 4 s, on recharge.
  window.setTimeout(() => window.location.reload(), 4000)
}
export function dismissUpdate() { ready = false; listeners.forEach((l) => l(false)) }
