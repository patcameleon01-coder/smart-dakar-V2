import { Flag } from '../components/Flag'
import { useTranslation } from 'react-i18next'
import { setLang } from '../i18n'

/** Écran de premier lancement : choix de la langue (FR/EN), modifiable à tout moment ensuite. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  function choose(l: 'fr' | 'en') {
    setLang(l)
    onDone()
  }
  return (
    <div className="welcome">
      <div style={{ textAlign: 'center' }}><Flag width={84} className="brand-mark" /></div>
      <h1>Smart Dakar</h1>
      <p>{t('welcome.tagline')}</p>
      <p className="muted">{t('welcome.free')}</p>
      <div className="stack">
        <button className="btn primary" lang="fr" onClick={() => choose('fr')}>Continuer en français</button>
        <button className="btn" lang="en" onClick={() => choose('en')}>Continue in English</button>
      </div>
    </div>
  )
}
