import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { OrgMark, wantsOrgMark } from './OrgMark'
import { VerificationBadge } from './Ui'
import { useFavorites } from '../lib/favorites'
import { formatDistance } from '../lib/geo'
import { TOP_ICON_BY_SLUG } from '../lib/categories'
import type { OpenResult } from '../lib/openSearch'
import { usePrimaryPhoto } from '../lib/primaryPhotos'
import { embassyFlag } from '../lib/countries'
import { useStreetPhoto } from '../lib/externalPhotos'

export function EstablishmentCard({ e, categoryLabel, variant = 'row' }: { e: OpenResult; categoryLabel?: string; variant?: 'row' | 'tile' }) {
  const { t } = useTranslation()
  const { ids, toggle } = useFavorites()
  const nav = useNavigate()
  const fav = ids.has(e.id)
  const dist = formatDistance(e.distance_m)
  const realPhoto = usePrimaryPhoto(e.id)
  const flag = realPhoto ? null : embassyFlag(e.category_slug, e.name)
  const street = useStreetPhoto({ id: e.id, name: e.name, lat: e.lat, lng: e.lng }, !realPhoto && !flag)
  const photo = realPhoto ?? (flag ? { url: flag, caption: null } : street ? { url: street.url, caption: street.credit } : null)

  async function onFav() {
    try { navigator.vibrate?.(10) } catch { /* retour haptique facultatif, après action volontaire */ }
    const r = await toggle(e.id)
    if (r === 'login') nav('/connexion', { state: { from: `/lieu/${e.slug}` } })
  }

  const icon = wantsOrgMark(e.category_slug) ? <OrgMark name={e.name} categorySlug={e.category_slug} /> : <Icon name={TOP_ICON_BY_SLUG[e.category_slug] ?? 'map-pin'} size={26} />
  const favBtn = (
    <button className="btn small icon fav" onClick={onFav} aria-pressed={fav} aria-label={fav ? t('detail.unfavorite') : t('detail.favorite')}>
      <Icon name="heart" size={18} style={fav ? { fill: 'currentColor', color: 'var(--red)' } : undefined} />
    </button>
  )

  if (variant === 'tile') {
    return (
      <li className="tile">
        <Link to={`/lieu/${e.slug}`} className={`tile-media${photo ? ' has-photo' : ''}${flag ? ' is-flag' : ''}`} aria-label={e.name}>
          {photo ? <img src={photo.url} alt="" loading="lazy" decoding="async" title={photo.caption ?? undefined} /> : icon}
        </Link>
        {favBtn}
        {e.is_open != null && <span className={`badge tile-badge ${e.is_open ? 'ok' : 'bad'}`}>{e.is_open ? t('now.open') : t('now.closed')}</span>}
        <Link to={`/lieu/${e.slug}`} className="tile-name">{e.name}</Link>
        <span className="tile-meta">{[e.neighborhood ?? e.commune ?? categoryLabel].filter(Boolean).join('') || t('common.unknown')}</span>
        <div className="tile-foot">
          <strong>{dist ?? '—'}</strong>
          <Link to={`/lieu/${e.slug}`} className="tile-go" aria-label={e.name}><Icon name="navigation" size={16} /></Link>
        </div>
      </li>
    )
  }

  return (
    <li className="item">
      <div className="row spread">
        <Link to={`/lieu/${e.slug}`} className="title" style={{ color: 'inherit', textDecoration: 'none' }}>
          {photo ? <img className={`item-photo${flag ? ' is-flag' : ''}`} src={photo.url} alt="" loading="lazy" decoding="async" title={photo.caption ?? undefined} /> : wantsOrgMark(e.category_slug) ? <OrgMark name={e.name} categorySlug={e.category_slug} /> : <Icon name={TOP_ICON_BY_SLUG[e.category_slug] ?? 'map-pin'} size={18} />} {e.name}
        </Link>
        <button className="btn small icon" onClick={onFav} aria-pressed={fav}
          aria-label={fav ? t('detail.unfavorite') : t('detail.favorite')}>
          <Icon name="heart" size={18} style={fav ? { fill: 'currentColor', color: 'var(--red)' } : undefined} />
        </button>
      </div>
      <div className="muted">
        {[categoryLabel, e.neighborhood, e.commune].filter(Boolean).join(' · ') || t('common.unknown')}
        {dist && <> · <strong>{dist}</strong></>}
      </div>
      <div className="row">
        <VerificationBadge status={e.verification} />
        {e.is_open != null && <span className={`badge ${e.is_open ? 'ok' : 'bad'}`}>{e.is_open ? t('now.open') : t('now.closed')}</span>}
      </div>
    </li>
  )
}
