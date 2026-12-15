import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { IosInstallGuide } from '../components/IosInstallGuide'
import { InstallButton } from '../components/InstallButton'
import { useInstall } from '../lib/install'

/** Page partageable /installer : guide d'installation adapté à l'appareil (iPhone : écran d'accueil via Safari). */
export function InstallPage() {
  const { t } = useTranslation()
  const { device, installed } = useInstall()
  useEffect(() => { document.title = `${t('iosGuide.title')} · Smart Dakar` }, [t])
  const apple = device === 'ios' || device === 'tablet'
  return (
    <div className="stack">
      <h1>{apple ? t('iosGuide.title') : t('install.cta')}</h1>
      {installed && <div className="banner" role="status">{t('install.done')}</div>}
      {!installed && apple && <><p>{t('iosGuide.lead')}</p><IosInstallGuide /></>}
      {!installed && !apple && (
        <>
          <InstallButton />
          <h2 className="h3">{t('iosGuide.title')}</h2>
          <p className="muted">{t('iosGuide.lead')}</p>
          <IosInstallGuide />
        </>
      )}
    </div>
  )
}
