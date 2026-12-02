import { useEffect, useState } from 'react'
import { Flag } from '../components/Flag'
import { useTranslation } from 'react-i18next'
import { setLang } from '../i18n'
import { TriStripe } from '../components/Illustrations'

/** Écran de premier lancement : logo + chargement, puis choix de la langue (FR/EN), modifiable à tout moment ensuite. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const [ready, setReady] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (ready) return
    const id = setTimeout(() => setReady(true), 1100)
    return () => clearTimeout(id)
  }, [ready])
  function choose(l: 'fr' | 'en') {
    setLang(l)
    onDone()
  }
  return (
    <main className="splash">
      <div className="splash-top"><TriStripe width={96} /></div>
      <div className="splash-logo">
        <div className="splash-mark"><Flag width={72} className="brand-mark" /></div>
        <h1>Smart <span>Dakar</span></h1>
        <p>{t('welcome.tagline')}</p>
      </div>
      {!ready ? (
        <div className="splash-load" role="status">
          <div className="splash-bar"><i /></div>
          <span>{t('ui.loading')}</span>
        </div>
      ) : (
        <div className="splash-actions stack">
          <p className="muted">{t('welcome.free')}</p>
          <button className="btn primary block" lang="fr" onClick={() => choose('fr')}>Continuer en français</button>
          <button className="btn block" lang="en" onClick={() => choose('en')}>Continue in English</button>
        </div>
      )}
    </main>
  )
}
