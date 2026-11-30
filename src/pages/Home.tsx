import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../components/Icon'
import { CategoryGrid, useCategoryLabel } from '../components/CategoryGrid'
import { EstablishmentCard } from '../components/EstablishmentCard'
import { BackendMissing, Empty, ErrorBox, Loading, StaleNotice } from '../components/Ui'
import { listFeatured, listTips, searchEstablishments } from '../lib/api'
import { formatClock } from '../lib/format'
import { useLoaded, useNow } from '../lib/hooks'
import { usePosition } from '../lib/position'
import { fetchWeather, weatherKey, type Weather } from '../lib/weather'
import { config } from '../lib/config'
import { AdBanner } from '../components/AdBanner'
import { DailyDiscovery } from '../components/DailyDiscovery'
import { InstallButton } from '../components/InstallButton'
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
            <button className="btn primary" onClick={() => setOpen(false)}>{t('personal.discover')}</button>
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
    <div>
      <div style={{ fontSize: '1.9rem', fontWeight: 800 }}>{c.time}</div>
      <div className="muted" style={{ textTransform: 'capitalize' }}>{c.date} · Dakar</div>
    </div>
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
  if (state === 'off') return <div className="muted">{t('home.weatherOff')}</div>
  if (state === 'loading') return <div className="muted">{t('state.loading')}</div>
  if (state === 'error' || !w) return <div className="muted">{t('home.weatherError')}</div>
  return (
    <div style={{ textAlign: 'right' }}>
      <div style={{ fontSize: '1.9rem', fontWeight: 800 }}>{Math.round(w.tempC)}°C</div>
      <div className="muted">{t(`weather.${weatherKey(w.code)}`)}</div>
    </div>
  )
}

export function Home() {
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const pos = usePosition()
  const { label } = useCategoryLabel()
  const featured = useLoaded(listFeatured, [])
  const tips = useLoaded(listTips, [])
  const nearby = useLoaded(
    () => (pos.pos ? searchEstablishments({ lat: pos.pos.lat, lng: pos.pos.lng, pageSize: 5 }) : Promise.resolve({ data: [], stale: false })),
    [pos.pos?.lat, pos.pos?.lng],
  )

  function submit(e: FormEvent) {
    e.preventDefault()
    nav(`/recherche?q=${encodeURIComponent(q.trim())}`)
  }

  return (
    <div className="stack">
      <BackendMissing />
      <section className="hero stack" aria-label="Smart Dakar">
        <div className="row spread"><Clock /><WeatherBox /></div>
        <form className="searchbar" role="search" onSubmit={submit}>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.searchPlaceholder')} aria-label={t('home.searchPlaceholder')} />
          <button className="btn primary" type="submit"><Icon name="search" size={18} /><span className="sr-only">{t('nav.search')}</span></button>
        </form>
      </section>

      <Personal />

      <DailyDiscovery />

      <AdBanner />
      <InstallButton />

      <Link to="/urgences" className="btn danger"><Icon name="phone" size={18} />{t('home.emergency')}</Link>

      <section aria-labelledby="h-cats" className="stack">
        <h2 id="h-cats">{t('home.categories')}</h2>
        <CategoryGrid limit={6} />
        <Link to="/recherche" className="btn">{t('home.allCategories')}</Link>
      </section>

      <section aria-labelledby="h-near" className="stack">
        <h2 id="h-near">{t('home.nearby')}</h2>
        {pos.status === 'idle' && (
          <div className="card stack">
            <p className="muted">{t('home.nearbyConsent')}</p>
            <button className="btn primary" onClick={() => void pos.request()}><Icon name="navigation" size={18} />{t('home.useMyPosition')}</button>
          </div>
        )}
        {pos.status === 'asking' && <Loading />}
        {(pos.status === 'denied' || pos.status === 'unavailable' || pos.status === 'timeout' || pos.status === 'unsupported') && (
          <div className="banner warn" role="alert">{t(`geo.${pos.status}`)} <button className="btn small" onClick={() => void pos.request()}>{t('state.retry')}</button></div>
        )}
        {pos.status === 'granted' && (nearby.loading ? <Loading /> : nearby.error ? <ErrorBox error={nearby.error} onRetry={nearby.reload} /> : nearby.data && nearby.data.length > 0
          ? <ul className="list">{nearby.data.map((e) => <EstablishmentCard key={e.id} e={e} categoryLabel={label(e.category_slug)} />)}</ul>
          : <Empty>{t('home.nearbyEmpty')}</Empty>)}
      </section>

      <section aria-labelledby="h-feat" className="stack">
        <h2 id="h-feat">{t('home.landmarks')}</h2>
        <p className="muted">{t('home.landmarksCriteria')}</p>
        {featured.stale && <StaleNotice savedAt={featured.savedAt} />}
        {featured.loading ? <Loading /> : featured.error ? <ErrorBox error={featured.error} onRetry={featured.reload} /> : featured.data && featured.data.length > 0
          ? <ul className="list">{featured.data.map((e) => <EstablishmentCard key={e.id} e={e} categoryLabel={label(e.category_slug)} />)}</ul>
          : <Empty>{t('home.landmarksEmpty')}</Empty>}
      </section>

      <section aria-labelledby="h-mob" className="stack">
        <h2 id="h-mob">{t('home.mobility')}</h2>
        <div className="grid-cats">
          {['ter', 'brt', 'dakar-dem-dikk', 'aftu'].map((s) => (
            <Link key={s} className="cat" to={`/categorie/${s}`}><Icon name="bus" size={24} /><span>{label(s) ?? s}</span></Link>
          ))}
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
    </div>
  )
}
