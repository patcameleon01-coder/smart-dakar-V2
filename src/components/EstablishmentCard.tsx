import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { OrgMark, wantsOrgMark } from './OrgMark'
import { VerificationBadge } from './Ui'
import { useFavorites } from '../lib/favorites'
import { formatDistance } from '../lib/geo'
import { TOP_ICON_BY_SLUG } from '../lib/categories'
import type { OpenResult } from '../lib/openSearch'

export function EstablishmentCard({ e, categoryLabel }: { e: OpenResult; categoryLabel?: string }) {
  const { t } = useTranslation()
  const { ids, toggle } = useFavorites()
  const nav = useNavigate()
  const fav = ids.has(e.id)
  const dist = formatDistance(e.distance_m)

  async function onFav() {
    try { navigator.vibrate?.(10) } catch { /* retour haptique facultatif, après action volontaire */ }
    const r = await toggle(e.id)
    if (r === 'login') nav('/connexion', { state: { from: `/lieu/${e.slug}` } })
  }

  return (
    <li className="item">
      <div className="row spread">
        <Link to={`/lieu/${e.slug}`} className="title" style={{ color: 'inherit', textDecoration: 'none' }}>
          {wantsOrgMark(e.category_slug) ? <OrgMark name={e.name} categorySlug={e.category_slug} /> : <Icon name={TOP_ICON_BY_SLUG[e.category_slug] ?? 'map-pin'} size={18} />} {e.name}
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
