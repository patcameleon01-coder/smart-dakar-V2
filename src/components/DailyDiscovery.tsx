import { useTranslation } from 'react-i18next'
import { EstablishmentCard } from './EstablishmentCard'
import { useCategoryLabel } from './CategoryGrid'
import { searchEstablishments } from '../lib/api'
import { dayIndex } from '../lib/guides'
import { useLoaded } from '../lib/hooks'

/** « La découverte du jour » : une fiche publiée, choisie par rotation quotidienne. Jamais payante ni sponsorisée. */
export function DailyDiscovery() {
  const { t } = useTranslation()
  const { label } = useCategoryLabel()
  const r = useLoaded(() => searchEstablishments({ pageSize: 50 }), [])
  const list = r.data ?? []
  if (r.loading || r.error || list.length === 0) return null
  const e = list[dayIndex() % list.length]
  return (
    <section className="stack" aria-labelledby="h-daily">
      <h2 id="h-daily">{t('guides.daily')}</h2>
      <p className="muted">{t('guides.dailyNote')}</p>
      <ul className="list"><EstablishmentCard e={e} categoryLabel={label(e.category_slug)} /></ul>
    </section>
  )
}
