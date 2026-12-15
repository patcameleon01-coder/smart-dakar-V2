import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EstablishmentCard } from './EstablishmentCard'
import { useCategoryLabel } from './CategoryGrid'
import { listStoryPlaces, teaserOf, type StoryPlace } from '../lib/api'
import { distanceMeters } from '../lib/geo'
import { config } from '../lib/config'
import { useHomePoint } from '../lib/homePoint'
import { useLoaded } from '../lib/hooks'
import { usePrefs } from '../lib/prefs'
import { fetchWeather, type Weather } from '../lib/weather'
import { isWeekend, moodOf, weekendCategories } from '../lib/weekend'

/** Rubriques de sortie : on n'y propose jamais un bureau, une banque ou un supermarché, même s'ils ont une belle fiche. */
const OUTING = new Set(['plages', 'monuments', 'parcs', 'musees', 'marches', 'centres-culturels', 'galeries-artisanat', 'lieux-de-priere', 'eglises', 'mosquees', 'jeux-enfants', 'loisirs', 'sorties', 'restaurants', 'centres-commerciaux', 'sport'])

/** Le samedi et le dimanche : idées de sorties selon la météo réelle et les objectifs choisis.
 *  Seuls les lieux qui ont une photo et une histoire à raconter sont proposés. */
export function WeekendIdeas() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language.startsWith('en') ? 'en' : 'fr'
  const { label } = useCategoryLabel()
  const prefs = usePrefs()
  const home = useHomePoint()
  const [round, setRound] = useState(0)
  const [liked, setLiked] = useState(false)
  const [w, setW] = useState<Weather | null>(null)
  const weekend = isWeekend()
  useEffect(() => {
    if (!weekend || !config.weatherBase) return
    const ac = new AbortController()
    fetchWeather(ac.signal).then(setW, () => undefined)
    return () => ac.abort()
  }, [weekend])
  const mood = moodOf(w)
  const cats = useMemo(() => weekendCategories(mood, prefs.goals, round), [mood, prefs.goals, round])
  const pool = useLoaded(() => (weekend ? listStoryPlaces() : Promise.resolve({ data: [] as StoryPlace[], stale: false })), [weekend])
  if (!weekend) return null
  const near = (e: StoryPlace) => (home && e.lat != null && e.lng != null ? distanceMeters(home, { lat: e.lat, lng: e.lng }) : Infinity)
  const outings = (pool.data ?? []).filter((e) => OUTING.has(e.category_slug)).map((e) => ({ ...e, distance_m: Number.isFinite(near(e)) ? near(e) : null }))
  const picks = new Map<string, StoryPlace>()
  // D'abord les rubriques du moment (météo, objectifs), deux lieux chacune, puis d'autres belles histoires pour compléter.
  for (const c of cats) for (const e of outings.filter((x) => x.category_slug === c).sort((a, b) => near(a) - near(b)).slice(0, 2)) picks.set(e.id, e)
  const rest = outings.filter((e) => !picks.has(e.id)).sort((a, b) => near(a) - near(b))
  for (let i = 0; picks.size < 6 && i < rest.length; i++) { const e = rest[(i + round * 3) % rest.length]; picks.set(e.id, e) }
  const list = [...picks.values()].slice(0, 6)
  if (list.length === 0) return null
  const intro = w ? t(`weekend.${mood}`, { t: Math.round(w.tempC) }) : t('weekend.noWeather')
  return (
    <section className="stack" aria-labelledby="h-weekend">
      <div className="section-head"><h2 id="h-weekend">{t('weekend.title')}</h2></div>
      <p className="muted">{intro} {t('weekend.verify')}</p>
      <ul className="tiles">{list.map((e) => <EstablishmentCard key={e.id} e={e} variant="tile" categoryLabel={label(e.category_slug)} teaser={teaserOf(lang === 'en' && e.story_en ? e.story_en : e.story_fr)} />)}</ul>
      <div className="row">
        <button type="button" className="btn small" onClick={() => { setRound((r) => r + 1); setLiked(false) }}>{t('weekend.more')}</button>
        <button type="button" className="btn small" aria-pressed={liked} onClick={() => setLiked(true)}>👍 {t('weekend.like')}</button>
      </div>
      {liked && <p role="status" className="muted">{t('weekend.thanks')}</p>}
    </section>
  )
}
