import { hasPlaces, useCategoryCounts } from '../lib/categoryCounts'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GUIDES } from '../lib/guides'
import { PROFILES, usePrefs, type ProfileKind } from '../lib/prefs'
import { useCategoryLabel } from '../components/CategoryGrid'

export function GuidesPage() {
  const { t } = useTranslation()
  const { profile } = usePrefs()
  const order = profile ? [profile, ...PROFILES.filter((p) => p !== profile)] : PROFILES
  return (
    <div className="stack">
      <h1>{t('guides.title')}</h1>
      <p className="muted">{t('guides.intro')}</p>
      <ul className="list">
        {order.map((p) => (
          <li key={p}><Link className="item" to={`/guides/${p}`}><span className="title">{t(`guides.${p}.title`)}</span><span className="muted">{t(`guides.${p}.sub`)}</span></Link></li>
        ))}
      </ul>
    </div>
  )
}

export function GuidePage() {
  const { t } = useTranslation()
  const { profile } = useParams()
  const { label } = useCategoryLabel()
  const counts = useCategoryCounts()
  if (!PROFILES.includes(profile as ProfileKind)) return <Navigate to="/guides" replace />
  const p = profile as ProfileKind
  return (
    <div className="stack">
      <Link to="/guides" className="muted">← {t('guides.title')}</Link>
      <h1>{t(`guides.${p}.title`)}</h1>
      <p className="muted">{t(`guides.${p}.sub`)}</p>
      {GUIDES[p].sections.map((s) => (
        <section key={s.key} className="card stack" aria-labelledby={`g-${s.key}`}>
          <h2 id={`g-${s.key}`}>{t(`guides.section.${s.key}`)}</h2>
          <p className="muted">{t(`guides.tip.${s.key}`)}</p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {s.cats.filter((c) => hasPlaces(counts, c)).map((c) => <Link key={c} className="btn small" to={`/categorie/${c}`}>{label(c) ?? c}</Link>)}
          </div>
        </section>
      ))}
      <p className="banner warn" role="note">{t('guides.verify')}</p>
    </div>
  )
}
