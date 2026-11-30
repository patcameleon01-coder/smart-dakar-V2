import { useTranslation } from 'react-i18next'
import { setLang } from '../i18n'
import type { Lang } from '../lib/types'

export function LangSwitch() {
  const { i18n, t } = useTranslation()
  const current = (i18n.language === 'en' ? 'en' : 'fr') as Lang
  return (
    <div className="seg" role="group" aria-label={t('settings.language')}>
      {(['fr', 'en'] as const).map((l) => (
        <button
          key={l}
          className={current === l ? 'on' : ''}
          aria-pressed={current === l}
          onClick={() => setLang(l)}
          lang={l}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
