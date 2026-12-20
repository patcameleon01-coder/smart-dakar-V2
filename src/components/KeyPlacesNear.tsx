import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { Loading } from './Ui'
import { useCategoryLabel } from './CategoryGrid'
import { useLoaded } from '../lib/hooks'
import { searchWithOpen } from '../lib/openSearch'
import { formatDistance } from '../lib/geo'
import { TOP_ICON_BY_SLUG } from '../lib/categories'

/** Types de lieux essentiels : on affiche le plus proche de chacun, sans que l'utilisateur ait à chercher. */
export const KEY_CATEGORIES = ['urgences', 'hopitaux', 'pharmacies', 'commissariats', 'mairies', 'banques', 'gares-routieres'] as const

/** Les 7 recherches ne partent que lorsque le bloc approche de l'écran : l'ouverture de l'accueil n'attend pas ce bloc. */
export function KeyPlacesNear({ point }: { point: { lat: number; lng: number } }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (seen || !ref.current) return
    // On attend que le haut de la page soit affiché (sinon le bloc, encore remonté par les squelettes, paraîtrait déjà visible).
    let io: IntersectionObserver | undefined
    const start = window.setTimeout(() => {
      if (!ref.current) return
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io?.disconnect() } }, { rootMargin: '300px' })
      io.observe(ref.current)
    }, 2500)
    return () => { window.clearTimeout(start); io?.disconnect() }
  }, [seen])
  if (!seen) return <div ref={ref} style={{ minHeight: 120 }} aria-hidden="true" />
  return <KeyPlacesList point={point} />
}

function KeyPlacesList({ point }: { point: { lat: number; lng: number } }) {
  const { t } = useTranslation()
  const { label } = useCategoryLabel()
  const r = useLoaded(async () => {
    const rows = await Promise.all(
      KEY_CATEGORIES.map(async (slug) => {
        const res = await searchWithOpen({ category: slug, lat: point.lat, lng: point.lng, pageSize: 1 })
        return { slug, place: res.data[0] ?? null, stale: res.stale }
      }),
    )
    return { data: rows, stale: rows.some((x) => x.stale) }
  }, [point.lat, point.lng])

  const rows = (r.data ?? []).filter((x) => x.place)
  return (
    <section aria-labelledby="h-keynear" className="stack">
      <div className="section-head"><h2 id="h-keynear">{t('ui.keyNearTitle')}</h2></div>
      <p className="muted small">{t('ui.keyNearNote')}</p>
      {r.loading ? <Loading /> : rows.length === 0 ? <p className="muted">{t('ui.keyNearNone')}</p> : (
        <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {rows.map(({ slug, place }) => place && (
            <li key={slug}>
              <Link to={`/lieu/${place.slug}`} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Icon name={TOP_ICON_BY_SLUG[slug] ?? 'map-pin'} size={24} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <small className="muted">{label(slug) ?? slug}</small>
                  <strong style={{ display: 'block' }}>{place.name}</strong>
                </span>
                {formatDistance(place.distance_m) && <span className="muted">{formatDistance(place.distance_m)}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
