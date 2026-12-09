import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Icon } from './Icon'

/** Bandeau « Nouvelle version disponible » : l'appli installée se met à jour d'un geste, sans devoir la fermer et la rouvrir.
 *  Vérifie aussi régulièrement s'il existe une nouvelle version (toutes les 30 min et au retour sur l'appli). */
export function UpdateBanner() {
  const { t } = useTranslation()
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return
      const check = () => { if (navigator.onLine) reg.update().catch(() => undefined) }
      window.setInterval(check, 30 * 60 * 1000)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
    },
  })
  useEffect(() => { if (needRefresh) { try { navigator.vibrate?.(8) } catch { /* facultatif */ } } }, [needRefresh])
  if (!needRefresh) return null
  return (
    <div className="banner update" role="status">
      <Icon name="download" size={16} />
      <span>{t('swUpdate.ready')}</span>
      <button type="button" className="btn small primary" onClick={() => updateServiceWorker(true)}>{t('swUpdate.apply')}</button>
      <button type="button" className="btn small" onClick={() => setNeedRefresh(false)} aria-label={t('swUpdate.later')}>{t('swUpdate.later')}</button>
    </div>
  )
}
