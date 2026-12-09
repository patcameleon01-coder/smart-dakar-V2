import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DailyDiscovery } from '../components/DailyDiscovery'
import { WeekendIdeas } from '../components/WeekendIdeas'
import { Showcase } from '../components/Showcase'
import { useCategoryLabel } from '../components/CategoryGrid'
import { EstablishmentCard } from '../components/EstablishmentCard'
import { Empty, ErrorBox, Loading, StaleNotice } from '../components/Ui'
import { Icon } from '../components/Icon'
import { CATEGORY_SEED } from '../lib/categories'
import { listEmblematic, listShowcase } from '../lib/api'
import { useLoaded } from '../lib/hooks'

/** Ordre de découverte : d'abord ce qui fait l'identité de Dakar, puis les sorties et l'hébergement. */
const ORDER = ['monuments', 'musees', 'plages', 'parcs', 'centres-culturels', 'galeries-artisanat', 'sorties', 'loisirs', 'excursions', 'jeux-enfants', 'bien-etre', 'sport', 'hebergements']

/** « Découvrir Dakar » : lieu du jour, lieux emblématiques, idées de sortie et entrées par thème. */
export function DiscoverPage() {
  const { t, i18n } = useTranslation()
  const en = i18n.language === 'en'
  const { label } = useCategoryLabel()
  const featured = useLoaded(listShowcase, [])
  const emblematic = useLoaded(listEmblematic, [])
  const [all, setAll] = useState(false)
  const must = [...(emblematic.data ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const tourism = CATEGORY_SEED.find((c) => c.slug === 'tourisme')?.children ?? []
  const themes = ORDER.map((s) => tourism.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => !!c)

  return (
    <div className="stack">
      <header className="stack">
        <h1>{t('personal.discover')}</h1>
        <p className="muted">{en
          ? 'Iconic places, ideas for going out and every theme to explore the city, from the Plateau to the islands.'
          : 'Lieux emblématiques, idées de sorties et tous les thèmes pour explorer la ville, du Plateau aux îles.'}</p>
      </header>

      <DailyDiscovery variant="banner" />

      <section aria-labelledby="h-disc-themes" className="stack">
        <h2 id="h-disc-themes">{en ? 'Explore by theme' : 'Explorer par thème'}</h2>
        <div className="grid-cats">
          {themes.map((c) => (
            <Link key={c.slug} className="cat" to={`/categorie/${c.slug}`}>
              <Icon name={c.icon ?? 'sun'} size={24} /><span>{en ? c.en : c.fr}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-disc-feat" className="stack">
        <h2 id="h-disc-feat">{t('home.landmarks')}</h2>
        {featured.stale && <StaleNotice savedAt={featured.savedAt} />}
        {featured.loading ? <Loading /> : featured.error ? <ErrorBox error={featured.error} onRetry={featured.reload} /> : featured.data && featured.data.length > 0
          ? <Showcase places={featured.data} label={label} />
          : <Empty>{t('home.landmarksEmpty')}</Empty>}
      </section>

      <WeekendIdeas />

      {must.length > 0 && (
        <section aria-labelledby="h-disc-all" className="stack">
          <h2 id="h-disc-all">{en ? 'Must-see places of Dakar' : 'Les incontournables de Dakar'} ({must.length})</h2>
          <ul className="list">
            {(all ? must : must.slice(0, 12)).map((e) => <EstablishmentCard key={e.id} e={e} categoryLabel={label(e.category_slug)} />)}
          </ul>
          {!all && must.length > 12 && (
            <button className="btn" onClick={() => setAll(true)}>{en ? `Show all ${must.length} places` : `Voir les ${must.length} lieux`}</button>
          )}
        </section>
      )}

      <div className="row">
        <Link to="/carte" className="btn"><Icon name="map" size={18} />{en ? 'See on the map' : 'Voir sur la carte'}</Link>
        <Link to="/guides" className="btn">{t('guides.open')}</Link>
      </div>
    </div>
  )
}
