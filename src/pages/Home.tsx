import { useEffect, useState, type FormEvent } from 'react'
import { useHomePoint } from '../lib/homePoint'
import { searchKey, searchWithOpen, withoutOpenState } from '../lib/openSearch'
import { KeyPlacesNear } from '../components/KeyPlacesNear'
import { WeekendIdeas } from '../components/WeekendIdeas'
import { Greeting } from '../components/Greeting'
import { FestiveBanner } from '../components/FestiveBanner'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useTranslation } from 'react-i18next'
import { Icon } from '../components/Icon'
import { CategoryGrid, useCategoryLabel } from '../components/CategoryGrid'
import { EstablishmentCard } from '../components/EstablishmentCard'
import { BackendMissing, Empty, ErrorBox, Loading, StaleNotice } from '../components/Ui'
import { listShowcase, listTips } from '../lib/api'
import { Showcase } from '../components/Showcase'
import { formatClock } from '../lib/format'
import { useLoaded, useNow } from '../lib/hooks'
import { DEFAULT_MOBILITY_TILES, listMobilityTiles } from '../lib/homeTiles'
import { usePosition } from '../lib/position'
import { fetchWeather, weatherKey, type Weather } from '../lib/weather'
import { config } from '../lib/config'
import { AdBanner } from '../components/AdBanner'
import { DailyDiscovery } from '../components/DailyDiscovery'
import { SortieDuJour } from '../components/SortieDuJour'
import { InstallButton, IosInstallBanner } from '../components/InstallButton'
import { PROFILE_SHORTCUTS, countVisit, usePrefs } from '../lib/prefs'

function Personal() {
  const { t } = useTranslation()
  const prefs = usePrefs()
  const [open, setOpen] = useState(true)
  useEffect(() => { countVisit() }, [])
  const msgs = ['personal.back1', 'personal.back2', 'personal.back3']
  const msg = prefs.visits <= 1 ? 'personal.first' : msgs[prefs.visits % msgs.length]
  const shortcuts = prefs.profile ? PROFILE_SHORTCUTS[prefs.profile] : null
  return (
    <>
      {open && (
        <aside className="card stack" aria-label={t('personal.discover')}>
          <p>{t(msg)}</p>
          <div className="row">
            <Link className="btn primary" to="/decouvrir">{t('personal.discover')}</Link>
            <button className="btn" onClick={() => setOpen(false)}>{t('personal.close')}</button>
          </div>
        </aside>
      )}
      <section className="stack" aria-labelledby="h-you">
        <h2 id="h-you">{shortcuts ? t('personal.forYou') : t('personal.hello')}</h2>
        {!shortcuts && <p className="muted">{t('personal.helloAsk')}</p>}
        {shortcuts && (
          <div className="grid-cats">
            {shortcuts.map((s) => <Link key={s.key} className="cat" to={s.to}><Icon name={s.icon} size={24} /><span>{t(`personal.shortcut.${s.key}`)}</span></Link>)}
          </div>
        )}
        <div className="row"><Link to="/guides" className="btn small">{t('guides.open')}</Link><Link to="/preferences" className="btn small">{shortcuts ? t('personal.edit') : t('personal.personalize')}</Link></div>
      </section>
    </>
  )
}

function Clock() {
  const { i18n } = useTranslation()
  const c = formatClock(useNow(15_000), i18n.language)
  return (
    <span className="meta-chip"><Icon name="clock" size={14} />{c.time}<span className="sr-only"> · {c.date}</span></span>
  )
}

function WeatherBox() {
  const { t } = useTranslation()
  const [w, setW] = useState<Weather | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'off' | 'error'>(config.weatherBase ? 'loading' : 'off')
  useEffect(() => {
    if (!config.weatherBase) return
    const ac = new AbortController()
    fetchWeather(ac.signal).then(
      (r) => { setW(r); setState(r ? 'ok' : 'off') },
      () => { if (!ac.signal.aborted) setState('error') },
    )
    return () => ac.abort()
  }, [])
  if (state !== 'ok' || !w) return null
  return <span className="meta-chip" title={t(`weather.${weatherKey(w.code)}`)}><Icon name="sun" size={14} />{Math.round(w.tempC)}°C<span className="sr-only"> · {t(`weather.${weatherKey(w.code)}`)}</span></span>
}

export function Home() {
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [q, setQ] = useState('')
  const pos = usePosition()
  const { label } = useCategoryLabel()
  const featured = useLoaded(listShowcase, [], { copy: 'showcase' })
  const tips = useLoaded(listTips, [], { copy: 'tips' })
  const mobility = useLoaded(listMobilityTiles, [], { copy: 'home-tiles-mobility' })
  const home = useHomePoint()
  // Ouvert d'abord, puis du plus proche au plus éloigné de chez l'utilisateur (GPS, sinon son quartier).
  const nearby = useLoaded(
    () => (home ? searchWithOpen({ lat: home.lat, lng: home.lng, pageSize: 6 }) : Promise.resolve({ data: [], stale: false })),
    [home?.lat, home?.lng],
    { copy: home ? searchKey({ lat: home.lat, lng: home.lng, pageSize: 6 }) : null, clean: withoutOpenState },
  )

  function submit(e: FormEvent) {
    e.preventDefault()
    nav(`/recherche?q=${encodeURIComponent(q.trim())}`)
  }

  return (
    <div className="stack">
      <BackendMissing />
      <h1 className="sr-only">Smart Dakar</h1>
      <header className="home-head">
        <div className="home-hello">
          <span>{t('ui.hello')}</span>
          <strong><Icon name="map-pin" size={16} />{t('ui.location')}</strong>
        </div>
        <div className="home-meta"><Clock /><WeatherBox /></div>
      </header>
      <FestiveBanner />
      <Greeting />
      <form className="searchbar search-pill" role="search" onSubmit={submit}>
        <Icon name="search" size={20} className="search-ico" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ui.searchPh')} aria-label={t('home.searchPlaceholder')} />
        <button className="btn primary search-go" type="submit" aria-label={t('nav.search')}><Icon name="list" size={18} /></button>
      </form>

      <IosInstallBanner />

      <DailyDiscovery variant="banner" />

      <SortieDuJour />

      <section aria-labelledby="h-cats" className="stack">
        <div className="section-head"><h2 id="h-cats">{t('home.categories')}</h2><Link to="/recherche">{t('ui.seeAll')} ›</Link></div>
        <CategoryGrid variant="pills" />
      </section>

      <Link to="/pharmacies-de-garde" className="duty-link"><img src="/logos/pharmacie.svg" alt="" width={36} height={36} /><span><strong>{t('duty.home')}</strong><small>{t('duty.verify')}</small></span><Icon name="navigation" size={18} /></Link>

      <section aria-labelledby="h-near" className="stack">
        <div className="section-head"><h2 id="h-near">{t('ui.nearbyTitle')}</h2><Link to="/carte">{t('ui.seeAll')} ›</Link></div>
        {(home?.source === 'quarter' || home?.source === 'commune') && <p className="muted">{t('near.fromQuarter', { q: home.label })}</p>}
        {!home && pos.status === 'idle' && (
          <div className="card stack">
            <p className="muted">{t('home.nearbyConsent')}</p>
            <button className="btn primary" onClick={() => void pos.request()}><Icon name="navigation" size={18} />{t('home.useMyPosition')}</button>
          </div>
        )}
        {!home && pos.status === 'asking' && <Loading />}
        {!home && (pos.status === 'denied' || pos.status === 'unavailable' || pos.status === 'timeout' || pos.status === 'unsupported') && (
          <div className="banner warn" role="alert">{t(`geo.${pos.status}`)} <button className="btn small" onClick={() => void pos.request()}>{t('state.retry')}</button></div>
        )}
        {home && (nearby.loading ? <Loading /> : nearby.error ? <ErrorBox error={nearby.error} onRetry={nearby.reload} /> : nearby.data && nearby.data.length > 0
          ? <ul className="tiles">{nearby.data.map((e) => <EstablishmentCard key={e.id} e={e} variant="tile" categoryLabel={label(e.category_slug)} />)}</ul>
          : <Empty>{t('home.nearbyEmpty')}</Empty>)}
      </section>

      {home && <KeyPlacesNear point={home} />}

      <WeekendIdeas />
      <AdBanner />
      <Personal />
      <InstallButton />

      <Link to="/urgences" className="btn danger"><Icon name="phone" size={18} />{t('home.emergency')}</Link>

      <section aria-labelledby="h-feat" className="stack">
        <div className="section-head"><h2 id="h-feat">{t('home.landmarks')}</h2><Link to="/recherche">{t('ui.seeAll')} ›</Link></div>
        <p className="muted">{t('home.landmarksCriteria')}</p>
        {featured.stale && <StaleNotice savedAt={featured.savedAt} />}
        {featured.loading ? <Loading /> : featured.error ? <ErrorBox error={featured.error} onRetry={featured.reload} /> : featured.data && featured.data.length > 0
          ? <Showcase places={featured.data} label={label} />
          : <Empty>{t('home.landmarksEmpty')}</Empty>}
      </section>

      <section aria-labelledby="h-mob" className="stack">
        <div className="section-head"><h2 id="h-mob">{t('home.mobility')}</h2><Link to="/lignes">{t('ui.lines')} ›</Link></div>
        <div className="grid-cats">
          {(mobility.data ?? (mobility.loading ? [] : DEFAULT_MOBILITY_TILES)).map((m) => {
            const name = (i18n.language === 'en' && m.label_en) || m.label_fr
            return (
              <Link key={m.id} className="cat cat-photo" to={m.href}>
                <img src={m.image_url} alt="" loading="lazy" decoding="async" width={330} height={220} title={m.image_credit ?? undefined} />
                <span>{name}</span>
                {m.image_credit && <small className="cat-credit">{m.image_credit}</small>}
              </Link>
            )
          })}
        </div>
        <Link to="/transports" className="btn">{t('home.mobilityMore')}</Link>
      </section>

      <section aria-labelledby="h-tips" className="stack">
        <h2 id="h-tips">{t('home.tips')}</h2>
        {tips.loading ? <Loading /> : tips.data && tips.data.length > 0
          ? <ul className="list">{tips.data.slice(0, 3).map((tip) => (
              <li key={tip.id}><Link className="item" to={`/conseils#${tip.slug}`}><span className="title">{i18n.language === 'en' ? tip.title_en : tip.title_fr}</span></Link></li>
            ))}</ul>
          : <Empty>{t('tips.empty')}</Empty>}
        <Link to="/conseils" className="btn">{t('home.tipsMore')}</Link>
      </section>

      {!user && !authLoading && (
        <section aria-labelledby="h-join" className="join-cta">
          <div className="join-ico" aria-hidden="true"><Icon name="user" size={26} /></div>
          <div className="stack">
            <h2 id="h-join">{t('join.title')}</h2>
            <p className="muted">{t('join.lead')}</p>
            <ul className="join-list">
              <li><Icon name="heart" size={18} />{t('join.fav')}</li>
              <li><Icon name="plus" size={18} />{t('join.contribute')}</li>
            </ul>
            <div className="row">
              <Link to="/connexion" state={{ from: '/', mode: 'signup' }} className="btn primary">{t('join.cta')}</Link>
              <Link to="/connexion" state={{ from: '/' }} className="btn">{t('join.signin')}</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
