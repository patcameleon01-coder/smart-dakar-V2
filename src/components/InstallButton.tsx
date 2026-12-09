import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useInstall } from '../lib/install'
import { Icon } from './Icon'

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

  async function onClick() {
    if (canPrompt) {
      const r = await install()
      setNote(r === 'accepted' ? t('install.done') : '')
      return
    }
    setHelp((h) => !h)
  }

  const steps = device === 'ios' || device === 'tablet' ? t('install.ios') : t('install.generic')
  return (
    <div className="stack">
      <button className={`btn ${compact ? 'small' : 'primary'}`} onClick={() => void onClick()} aria-expanded={help}>
        <Icon name="download" size={18} />{t('install.cta')}
      </button>
      {note && <div className="banner" role="status">{note}</div>}
      {help && <div className="banner" role="status"><strong>{t('install.howTitle')}</strong><p>{steps}</p></div>}
    </div>
  )
}
