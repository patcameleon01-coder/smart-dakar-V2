import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EstablishmentCard } from './EstablishmentCard'
import { useCategoryLabel } from './CategoryGrid'
import { listEmblematic } from '../lib/api'
import { config } from '../lib/config'
import { useHomePoint } from '../lib/homePoint'
import { useLoaded } from '../lib/hooks'
import { searchWithOpen } from '../lib/openSearch'
import { usePrefs } from '../lib/prefs'
import { fetchWeather, type Weather } from '../lib/weather'
import { isWeekend, moodOf, weekendCategories } from '../lib/weekend'

/** Le samedi et le dimanche : idées de sorties selon la météo réelle et les objectifs choisis, lieux emblématiques d'abord. */
export function WeekendIdeas() {
  const { t } = useTranslation()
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
  const icons = useLoaded(listEmblematic, [])
  const extra = useLoaded(
    async () => {
      if (!weekend) return { data: [], stale: false }
      const all = await Promise.all(cats.map((c) => searchWithOpen({ category: c, lat: home?.lat, lng: home?.lng, pageSize: 3 })))
      return { data: all.flatMap((r) => r.data ?? []), stale: all.some((r) => r.stale) }
    },
    [weekend, cats.join(','), home?.lat, home?.lng],
  )
  if (!weekend) return null
  const picks = new Map<string, NonNullable<typeof icons.data>[number]>()
  for (const c of cats) {
    const fromIcons = (icons.data ?? []).filter((e) => e.category_slug === c)
    const fromSearch = (extra.data ?? []).filter((e) => e.category_slug === c)
    for (const e of [...fromIcons, ...fromSearch].slice(0, 2)) if (!picks.has(e.id)) picks.set(e.id, e)
  }
  const list = [...picks.values()].slice(0, 6)
  if (list.length === 0) return null
  const intro = w ? t(`weekend.${mood}`, { t: Math.round(w.tempC) }) : t('weekend.noWeather')
  return (
    <section className="stack" aria-labelledby="h-weekend">
      <div className="section-head"><h2 id="h-weekend">{t('weekend.title')}</h2></div>
      <p className="muted">{intro} {t('weekend.verify')}</p>
      <ul className="tiles">{list.map((e) => <EstablishmentCard key={e.id} e={e} variant="tile" categoryLabel={label(e.category_slug)} />)}</ul>
      <div className="row">
        <button type="button" className="btn small" onClick={() => { setRound((r) => r + 1); setLiked(false) }}>{t('weekend.more')}</button>
        <button type="button" className="btn small" aria-pressed={liked} onClick={() => setLiked(true)}>👍 {t('weekend.like')}</button>
      </div>
      {liked && <p role="status" className="muted">{t('weekend.thanks')}</p>}
    </section>
  )
}
