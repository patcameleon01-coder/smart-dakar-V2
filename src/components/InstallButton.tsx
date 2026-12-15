import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useInstall } from '../lib/install'
import { Icon } from './Icon'
import { IosInstallGuide } from './IosInstallGuide'

const HIDE_KEY = 'sd:ios-install-hidden'

/**
 * Bouton d'installation de la PWA. Aucun APK ni lien de store n'est proposé : seuls
 * l'installation native du navigateur (Android, ordinateur) et la procédure iOS sont actives.
 */
export function InstallButton({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  const { device, installed, canPrompt, install } = useInstall()
  const [help, setHelp] = useState(false)
  const [note, setNote] = useState('')
  if (installed) return null
  const apple = device === 'ios' || device === 'tablet'

  async function onClick() {
    if (canPrompt) {
      const r = await install()
      setNote(r === 'accepted' ? t('install.done') : '')
      return
    }
    setHelp((h) => !h)
  }

  return (
    <div className="stack">
      <button className={`btn ${compact ? 'small' : 'primary'}`} onClick={() => void onClick()} aria-expanded={help}>
        <Icon name="download" size={18} />{t('install.cta')}
      </button>
      {note && <div className="banner" role="status">{note}</div>}
      {help && (apple
        ? <div className="card stack"><IosInstallGuide /><Link to="/installer" className="muted small">{t('iosGuide.share')} ›</Link></div>
        : <div className="banner" role="status"><strong>{t('install.howTitle')}</strong><p>{t('install.generic')}</p></div>)}
    </div>
  )
}

/** Sur iPhone/iPad non installé : bandeau discret en haut de l'accueil, qu'on peut masquer. */
export function IosInstallBanner() {
  const { t } = useTranslation()
  const { device, installed } = useInstall()
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(HIDE_KEY) === '1' } catch { return false } })
  const [open, setOpen] = useState(false)
  if (installed || hidden || (device !== 'ios' && device !== 'tablet')) return null
  function hide() { try { localStorage.setItem(HIDE_KEY, '1') } catch { /* stockage indisponible */ } setHidden(true) }
  return (
    <section className="card stack ios-banner" aria-labelledby="h-ios-install">
      <div className="row between">
        <h2 id="h-ios-install" className="h3">{t('iosGuide.banner')}</h2>
        <button type="button" className="btn small ghost" onClick={hide}>{t('iosGuide.hide')}</button>
      </div>
      {!open && <button type="button" className="btn primary" onClick={() => setOpen(true)}><Icon name="download" size={18} />{t('iosGuide.bannerCta')}</button>}
      {open && <IosInstallGuide />}
    </section>
  )
}
