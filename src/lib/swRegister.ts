import { registerSW } from 'virtual:pwa-register'
import { isTyping } from './swUpdate'

/** Enregistrement du service worker dès le démarrage (y compris sur l'écran d'accueil et l'onboarding,
 *  nécessaire à l'installation de l'appli), avec un signal « nouvelle version prête » pour le bandeau. */
type Listener = (ready: boolean) => void
let ready = false
const listeners = new Set<Listener>()

export function startServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  registerSW({
    // Nouvelle version active : on recharge tout de suite, sauf si l'utilisateur est en train d'écrire ;
    // dans ce cas le bandeau propose de recharger, et on recharge dès qu'il quitte le champ ou l'appli.
    onNeedReload() {
      if (!isTyping()) { window.location.reload(); return }
      ready = true; listeners.forEach((l) => l(true))
      const later = () => { if (!isTyping()) window.location.reload() }
      document.addEventListener('focusout', () => window.setTimeout(later, 300))
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') window.location.reload() })
    },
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

export function applyUpdate() { window.location.reload() }
export function dismissUpdate() { ready = false; listeners.forEach((l) => l(false)) }
