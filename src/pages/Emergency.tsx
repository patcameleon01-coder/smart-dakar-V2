import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../components/Icon'
import { BackendMissing, Empty, ErrorBox, Loading, Notice, StaleNotice } from '../components/Ui'
import { listEmergencyNumbers } from '../lib/api'
import { formatDate } from '../lib/format'
import { useLoaded } from '../lib/hooks'
import { readCache } from '../lib/cache'
import type { EmergencyNumber } from '../lib/types'
import { directionsUrl, formatDistance } from '../lib/geo'
import { pickPlaces, readPack, refreshOfflinePack, type PackKind } from '../lib/offlinePack'
import { usePosition } from '../lib/position'

export function EmergencyPage() {
  const { t, i18n } = useTranslation()
  const res = useLoaded(listEmergencyNumbers, [])
  // Copie locale affichée tout de suite : sans réseau, les numéros apparaissent sans attendre la fin des tentatives.
  const [saved] = useState(() => readCache<EmergencyNumber[]>('emergency'))
  const numbers = res.data ?? (res.loading ? saved?.data : null)
  const en = i18n.language === 'en'
  return (
    <div className="stack">
      <BackendMissing />
      <h1>{t('emergency.title')}</h1>
      <p className="muted">{t('emergency.intro')}</p>
      <Notice kind="warn">{t('emergency.caution')}</Notice>
      {(res.stale || (res.loading && saved)) && <StaleNotice savedAt={res.stale ? res.savedAt : saved?.savedAt} />}
      {res.loading && !saved ? <Loading /> : res.error && !numbers ? <ErrorBox error={res.error} onRetry={res.reload} /> : numbers && numbers.length > 0 ? (
        <ul className="list">
          {numbers.map((n) => {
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
      <OfflinePlaces />
    </div>
  )
}

const KINDS: Array<{ kind: PackKind; icon: string }> = [
  { kind: 'hopital', icon: 'plus' },
  { kind: 'pharmacie24', icon: 'moon' },
  { kind: 'police', icon: 'shield' },
]

/** Hôpitaux, pharmacies 24 h/24 et police : gardés sur le téléphone, utilisables sans connexion. */
function OfflinePlaces() {
  const { t, i18n } = useTranslation()
  const { pos, status, request } = usePosition()
  const [pack, setPack] = useState(readPack)
  const [kind, setKind] = useState<PackKind>('hopital')
  const [all, setAll] = useState(false)
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    if (!pack) void refreshOfflinePack(true).then(() => setPack(readPack()))
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  if (!pack) return null
  const list = pickPlaces(pack.places, kind, pos)
  const shown = all ? list : list.slice(0, 6)
  return (
    <section className="card stack" aria-labelledby="h-offline">
      <h2 id="h-offline">{t('emergency.places')}</h2>
      <p className="muted small"><Icon name="wifi_off" size={14} /> {t(online ? 'emergency.savedOnPhone' : 'emergency.offlineNow', { date: formatDate(new Date(pack.savedAt).toISOString(), i18n.language) ?? '—' })}</p>
      <div className="row" role="tablist">
        {KINDS.map((k) => (
          <button key={k.kind} role="tab" aria-selected={kind === k.kind} className={`btn small${kind === k.kind ? ' primary' : ''}`} onClick={() => { setKind(k.kind); setAll(false) }}>
            <Icon name={k.icon} size={16} />{t(`emergency.kind.${k.kind}`)}
          </button>
        ))}
      </div>
      {!pos && <button className="btn small" disabled={status === 'asking'} onClick={() => void request()}><Icon name="navigation" size={16} />{t('emergency.sortByDistance')}</button>}
      <ul className="list">
        {shown.map((p) => (
          <li key={p.id} className="item">
            <div className="row spread">
              <Link to={`/lieu/${p.slug}`} className="title" style={{ color: 'inherit', textDecoration: 'none' }}>{p.name}</Link>
              {p.dist != null && <span className="muted small">{formatDistance(p.dist)}</span>}
            </div>
            {p.commune && <div className="muted small">{p.commune}</div>}
            <div className="row">
              {p.phone && <a className="btn small primary" href={`tel:${p.phone.replace(/\s+/g, '')}`}><Icon name="phone" size={16} />{t('detail.call')}</a>}
              {p.lat != null && p.lng != null && <a className="btn small" href={directionsUrl({ lat: p.lat, lng: p.lng }, 'driving')} target="_blank" rel="noopener noreferrer"><Icon name="navigation" size={16} />{t('detail.directions')}</a>}
            </div>
          </li>
        ))}
      </ul>
      {!all && list.length > shown.length && <button className="btn small" onClick={() => setAll(true)}>{t('emergency.showAll', { n: list.length })}</button>}
    </section>
  )
}
