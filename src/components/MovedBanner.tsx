import { useTranslation } from 'react-i18next'
import { isOldHost, migrationUrl } from '../lib/migrate'
import { Icon } from './Icon'

/** Sur l'ancienne adresse : bandeau fixe qui envoie vers la nouvelle (préférences et favoris compris), puis invite à réinstaller. */
export function MovedBanner() {
  const { t } = useTranslation()
  if (!isOldHost()) return null
  return (
    <div className="banner warn moved-banner" role="alert">
      <strong>{t('moved.title')}</strong>
      <p>{t('moved.body')}</p>
      <a className="btn primary" href={migrationUrl('/installer')}><Icon name="download" size={18} />{t('moved.cta')}</a>
    </div>
  )
}
