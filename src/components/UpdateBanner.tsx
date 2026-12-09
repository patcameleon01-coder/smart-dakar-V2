import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applyUpdate, dismissUpdate, onUpdateReady } from '../lib/swRegister'
import { Icon } from './Icon'

/** Bandeau « Nouvelle version disponible » : l'appli installée se met à jour d'un geste, sans devoir la fermer et la rouvrir. */
export function UpdateBanner() {
  const { t } = useTranslation()
  const [ready, setReady] = useState(false)
  useEffect(() => onUpdateReady(setReady), [])
  if (!ready) return null
  return (
    <div className="banner update" role="status">
      <Icon name="download" size={16} />
      <span>{t('swUpdate.ready')}</span>
      <button type="button" className="btn small primary" onClick={applyUpdate}>{t('swUpdate.apply')}</button>
      <button type="button" className="btn small" onClick={dismissUpdate}>{t('swUpdate.later')}</button>
    </div>
  )
}
