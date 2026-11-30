import { useTranslation } from 'react-i18next'
import { Icon } from '../components/Icon'
import { BackendMissing, Empty, ErrorBox, Loading, Notice, StaleNotice } from '../components/Ui'
import { listEmergencyNumbers } from '../lib/api'
import { formatDate } from '../lib/format'
import { useLoaded } from '../lib/hooks'

export function EmergencyPage() {
  const { t, i18n } = useTranslation()
  const res = useLoaded(listEmergencyNumbers, [])
  const en = i18n.language === 'en'
  return (
    <div className="stack">
      <BackendMissing />
      <h1>{t('emergency.title')}</h1>
      <p className="muted">{t('emergency.intro')}</p>
      <Notice kind="warn">{t('emergency.caution')}</Notice>
      {res.stale && <StaleNotice savedAt={res.savedAt} />}
      {res.loading ? <Loading /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : res.data && res.data.length > 0 ? (
        <ul className="list">
          {res.data.map((n) => {
            const note = en ? n.note_en : n.note_fr
            return (
              <li key={n.id} className="card stack">
                <h2>{en ? n.label_en : n.label_fr}</h2>
                <a className="btn primary" href={`tel:${n.number.replace(/\s+/g, '')}`}>
                  <Icon name="phone" size={18} />{t('emergency.call', { number: n.number })}
                </a>
                {note && <p className="muted">{note}</p>}
                <p className="muted">
                  {t('emergency.source')} : <a href={n.source_url} target="_blank" rel="noopener noreferrer">{n.source_name}</a>
                  {' · '}{t('emergency.consulted', { date: formatDate(n.consulted_on, i18n.language) ?? '—' })}
                </p>
              </li>
            )
          })}
        </ul>
      ) : <Empty>{t('emergency.empty')}</Empty>}
    </div>
  )
}
