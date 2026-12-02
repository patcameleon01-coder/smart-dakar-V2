import { hasPlaces, useCategoryCounts } from '../lib/categoryCounts'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../components/Icon'
import { TripPlanner } from '../components/TripPlanner'
import { BackendMissing, Empty, ErrorBox, Loading, Notice } from '../components/Ui'
import { useCategoryLabel } from '../components/CategoryGrid'
import { searchEstablishments } from '../lib/api'
import { directionsUrl, type TravelMode } from '../lib/geo'
import { useDebounced, useLoaded } from '../lib/hooks'

const MODES = ['TER', 'BRT', 'dakar-dem-dikk', 'aftu', 'taxis', 'gares-routieres'] as const

export function TransportPage() {
  const { t } = useTranslation()
  const { label } = useCategoryLabel()
  const counts = useCategoryCounts()
  const [q, setQ] = useState('')
  const [mode, setMode] = useState<TravelMode>('transit')
  const [picked, setPicked] = useState<{ lat: number; lng: number; name: string; neighborhood: string | null; commune: string | null } | null>(null)
  const dq = useDebounced(q)
  const res = useLoaded(() => (dq.trim().length >= 2 ? searchEstablishments({ q: dq, pageSize: 8 }) : Promise.resolve({ data: [], stale: false })), [dq])

  return (
    <div className="stack">
      <BackendMissing />
      <h1>{t('transport.title')}</h1>
      <div className="grid-cats">
        {MODES.filter((m) => m === 'aftu' || hasPlaces(counts, m.toLowerCase())).map((m) => {
          const slug = m.toLowerCase()
          if (slug === 'aftu') return <Link key={slug} className="cat" to="/lignes"><Icon name="bus" size={24} /><span>{label(slug) ?? m}</span></Link>
          return <Link key={slug} className="cat" to={`/categorie/${slug}`}><Icon name="bus" size={24} /><span>{label(slug) ?? m}</span></Link>
        })}
      </div>
      <Link className="btn" to="/lignes"><Icon name="list" size={18} />{t('lines.title')}</Link>
      <Notice kind="warn">{t('transport.disclaimer')}</Notice>

      <section className="card stack" aria-labelledby="h-route">
        <h2 id="h-route">{t('transport.routeTitle')}</h2>
        <p className="muted">{t('transport.routeHelp')}</p>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('transport.destination')} aria-label={t('transport.destination')} />
        <div className="row" role="group" aria-label={t('transport.mode')}>
          {(['driving', 'walking', 'transit'] as const).map((m) => (
            <button key={m} className={`btn small ${mode === m ? 'primary' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>{t(`transport.modes.${m}`)}</button>
          ))}
        </div>
        {res.loading ? <Loading /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : dq.trim().length >= 2 && (
          res.data && res.data.length > 0 ? (
            <ul className="list">
              {res.data.filter((r) => r.lat != null && r.lng != null).map((r) => (
                <li key={r.id} className="item">
                  <span className="title">{r.name}</span>
                  <span className="muted">{[r.neighborhood, r.commune].filter(Boolean).join(' · ')}</span>
                  <button className="btn small primary" onClick={() => setPicked({ lat: r.lat as number, lng: r.lng as number, name: r.name, neighborhood: r.neighborhood, commune: r.commune })}><Icon name="bus" size={16} />{t('trip.goThere')}</button>
                  <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl({ lat: r.lat as number, lng: r.lng as number }, mode)}><Icon name="navigation" size={16} />{t('detail.directions')}</a>
                </li>
              ))}
            </ul>
          ) : <Empty>{t('search.empty')}</Empty>
        )}
      </section>
      {picked && <TripPlanner key={`${picked.lat},${picked.lng}`} dest={picked} />}
    </div>
  )
}
