import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { iosBrowser } from '../lib/install'

/** Pictogrammes du système iOS dessinés à l'identique (carré + flèche, plus, points) pour que l'utilisateur reconnaisse le bouton à toucher. */
function ShareGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12M8 7l4-4 4 4" /><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" />
    </svg>
  )
}
function PlusGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" />
    </svg>
  )
}
function DotsGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><circle cx="6" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="18" cy="12" r="1.8" /></svg>
  )
}

/**
 * Guide pas à pas pour iPhone et iPad : Apple ne permet pas d'installer une application web depuis un bouton,
 * on l'ajoute à l'écran d'accueil depuis Safari. Depuis iOS 26, l'icône s'ouvre comme une vraie application.
 */
export function IosInstallGuide() {
  const { t } = useTranslation()
  const browser = iosBrowser()
  const [copied, setCopied] = useState(false)
  const url = typeof window !== 'undefined' ? window.location.origin + '/' : ''

  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true) } catch { setCopied(false) }
  }

  return (
    <div className="ios-guide stack">
      {browser !== 'safari' && (
        <div className="banner warn" role="note">
          <strong>{t('iosGuide.notSafariTitle')}</strong>
          <p>{browser === 'inapp' ? t('iosGuide.inApp') : t('iosGuide.otherBrowser')}</p>
          <button type="button" className="btn small" onClick={() => void copy()}>{copied ? t('iosGuide.copied') : t('iosGuide.copy')}</button>
        </div>
      )}
      <ol className="ios-steps">
        <li>
          <span className="ios-step-icon"><DotsGlyph /></span>
          <div><strong>{t('iosGuide.s1Title')}</strong><p className="muted">{t('iosGuide.s1')}</p></div>
        </li>
        <li>
          <span className="ios-step-icon"><ShareGlyph /></span>
          <div><strong>{t('iosGuide.s2Title')}</strong><p className="muted">{t('iosGuide.s2')}</p></div>
        </li>
        <li>
          <span className="ios-step-icon"><PlusGlyph /></span>
          <div><strong>{t('iosGuide.s3Title')}</strong><p className="muted">{t('iosGuide.s3')}</p></div>
        </li>
        <li>
          <span className="ios-step-icon ios-step-app"><img src="/icons/icon-192.png" alt="" width="28" height="28" /></span>
          <div><strong>{t('iosGuide.s4Title')}</strong><p className="muted">{t('iosGuide.s4')}</p></div>
        </li>
      </ol>
      <p className="muted small">{t('iosGuide.why')}</p>
    </div>
  )
}
