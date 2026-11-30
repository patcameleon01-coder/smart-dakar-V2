import { useTranslation } from 'react-i18next'
import { BackendMissing, Empty, ErrorBox, Loading, Notice, StaleNotice } from '../components/Ui'
import { listTips } from '../lib/api'
import { formatDate } from '../lib/format'
import { useLoaded } from '../lib/hooks'

export function TipsPage() {
  const { t, i18n } = useTranslation()
  const res = useLoaded(listTips, [])
  const en = i18n.language === 'en'
  return (
    <div className="stack">
      <BackendMissing />
      <h1>{t('tips.title')}</h1>
      <p className="muted">{t('tips.intro')}</p>
      <Notice kind="warn">{t('tips.caution')}</Notice>
      {res.stale && <StaleNotice savedAt={res.savedAt} />}
      {res.loading ? <Loading /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : res.data && res.data.length > 0
        ? res.data.map((tip) => (
            <article key={tip.id} id={tip.slug} className="card stack">
              <h2>{en ? tip.title_en : tip.title_fr}</h2>
              <p style={{ whiteSpace: 'pre-line' }}>{en ? tip.body_en : tip.body_fr}</p>
              <p className="muted">
                {t('tips.asOf', { date: formatDate(tip.as_of, i18n.language) ?? '—' })}
                {tip.source_url && <> · <a href={tip.source_url} target="_blank" rel="noopener noreferrer">{t('detail.source')}</a></>}
              </p>
            </article>
          ))
        : <Empty>{t('tips.empty')}</Empty>}
    </div>
  )
}
