import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EstablishmentCard } from './EstablishmentCard'
import { useCategoryLabel } from './CategoryGrid'
import { CityIllustration } from './Illustrations'
import { listEmblematic } from '../lib/api'
import { dayIndex } from '../lib/guides'
import { useLoaded } from '../lib/hooks'
import { usePrimaryPhoto } from '../lib/primaryPhotos'

function PromoVisual({ id }: { id: string }) {
  const photo = usePrimaryPhoto(id)
  if (photo) return <div className="promo-photo"><img src={photo.url} alt="" decoding="async" title={photo.caption ?? undefined} /></div>
  return <div className="promo-illu"><CityIllustration size={150} /></div>
}

/** « La découverte du jour » : un lieu emblématique ou très fréquenté, choisi par rotation quotidienne. Jamais payante ni sponsorisée. */
export function DailyDiscovery({ variant = 'list' }: { variant?: 'list' | 'banner' }) {
  const { t } = useTranslation()
  const { label } = useCategoryLabel()
  const r = useLoaded(listEmblematic, [], { copy: 'emblematic' })
  const list = r.data ?? []
  if (r.loading || r.error || list.length === 0) return null
  // Ordre fixe (par identifiant) : la fiche du jour ne change pas si le tri de la recherche évolue dans la journée.
  const stable = [...list].sort((x, y) => x.id.localeCompare(y.id))
  const e = stable[dayIndex() % stable.length]
  if (variant === 'banner') {
    const where = [label(e.category_slug), e.neighborhood ?? e.commune].filter(Boolean).join(' · ')
    return (
      <section className="promo" aria-labelledby="h-daily">
        <div className="promo-text">
          <span className="promo-kicker" id="h-daily">{t('guides.daily')}</span>
          <strong className="promo-title">{e.name}</strong>
          {where && <span className="promo-sub">{where}</span>}
          <Link to={`/lieu/${e.slug}`} className="btn promo-btn">{t('ui.see')} ›</Link>
        </div>
        <PromoVisual id={e.id} />
        <p className="sr-only">{t('guides.dailyNote')}</p>
      </section>
    )
  }
  return (
    <section className="stack" aria-labelledby="h-daily">
      <h2 id="h-daily">{t('guides.daily')}</h2>
      <p className="muted">{t('guides.dailyNote')}</p>
      <ul className="list"><EstablishmentCard e={e} categoryLabel={label(e.category_slug)} /></ul>
    </section>
  )
}
