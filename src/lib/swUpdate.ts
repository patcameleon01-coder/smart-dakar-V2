/**
 * Mise à jour automatique de l'application installée.
 * Le service worker se met à jour en arrière-plan ; on recharge la page dès que la nouvelle version
 * prend la main, sans couper une saisie en cours, et on vérifie s'il existe une nouvelle version
 * à chaque retour dans l'appli (les PWA restent souvent ouvertes des jours sur les téléphones).
 */
export function isTyping(doc: Document = document): boolean {
  const el = doc.activeElement as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

export function setupAutoUpdate(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  const hadController = !!sw.controller
  let reloading = false

  const reloadWhenSafe = () => {
    if (reloading) return
    if (isTyping()) {
      // On attend que l'utilisateur quitte le champ ou l'appli pour ne pas perdre sa saisie.
      const retry = () => { document.removeEventListener('visibilitychange', retry); document.removeEventListener('focusout', retry); setTimeout(reloadWhenSafe, 300) }
      document.addEventListener('visibilitychange', retry)
      document.addEventListener('focusout', retry)
      return
    }
    reloading = true
    window.location.reload()
  }

  // Première installation : pas de rechargement ; ensuite, chaque nouvelle version recharge une fois.
  sw.addEventListener('controllerchange', () => { if (hadController) reloadWhenSafe() })

  const check = () => { void sw.getRegistration().then((r) => r?.update()).catch(() => { /* hors ligne */ }) }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
  window.addEventListener('online', check)
  window.setInterval(check, 30 * 60 * 1000)
}
