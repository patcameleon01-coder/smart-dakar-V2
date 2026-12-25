import { ConfirmPlace } from '../components/ConfirmPlace'
import { Reflexes } from '../components/Reflexes'
import { RatePlace } from '../components/RatePlace'
import { PlaceStats } from '../components/PlaceStats'
import { trackPlace } from '../lib/analytics'
import { supabase } from '../lib/supabase'
import { requireSupabase } from '../lib/supabase'
import { OrgMark } from '../components/OrgMark'
import { useEffect, useState, type FormEvent, Fragment } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Essentials, FactsSections, Story } from '../components/PlaceFacts'
import { useTranslation } from 'react-i18next'
import { TOP_ICON_BY_SLUG } from '../lib/categories'
import { embassyFlag } from '../lib/countries'
import { emblemFor } from '../lib/emblems'
import { useIsOnDuty } from '../lib/duty'
import { HoursEditor } from '../components/HoursEditor'
import { useExternalPhoto } from '../lib/externalPhotos'
import { Icon } from '../components/Icon'
import { Insurers } from '../components/Insurers'
import { splitInsurers } from '../lib/insurers'
import { TripPlanner } from '../components/TripPlanner'
import { BackendMissing, Empty, ErrorBox, Field, Loading, Notice, StaleNotice, VerificationBadge } from '../components/Ui'
import { useCategoryLabel } from '../components/CategoryGrid'
import { createReport, getEstablishment, hasStory, moderatePhoto, reportAnonymous, signPhotoUrls } from '../lib/api'
import { FlagHero, Gallery, PhotoHero, hasAcceptedPhoto } from '../components/Gallery'
import { PhotoUpload } from '../components/PhotoUpload'
import { useAuth } from '../lib/auth'
import { useFavorites } from '../lib/favorites'
import { formatConverted, useFx } from '../lib/fx'
import { usePrefs } from '../lib/prefs'
import { ageInDays, formatDate, formatXof, STALE_AFTER_DAYS, telHref, whatsappHref } from '../lib/format'
import { directionsUrl, distanceMeters, formatDistance, mapsSearchUrl } from '../lib/geo'
import { placeShareText, waShareUrl } from '../lib/share'
import { useLoaded } from '../lib/hooks'
import { usePosition } from '../lib/position'
import type { ReportRow } from '../lib/types'
import { autoDescription, isImportNote, osmRef } from '../lib/describe'
import { isOpenAt } from '../lib/hours'
import { anonId } from '../lib/analytics'

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const

function ReportForm({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [type, setType] = useState<ReportRow['type']>('error')
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

  const [why, setWhy] = useState('')
  if (state === 'done') return <Notice>{t('report.thanks')} {user && <Link to="/signalements">{t('report.track')}</Link>}</Notice>

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    try {
      if (user) await createReport({ establishmentId, userId: user.id, type, message: message.trim() })
      else await reportAnonymous({ establishmentId, type, message: message.trim(), anonId: anonId() ?? crypto.randomUUID() })
      setState('done')
    } catch (err) {
      setWhy(err instanceof Error && /Trop de signalements|beaucoup de signalements/.test(err.message) ? err.message : '')
      setState('error')
    }
  }

  return (
    <form className="stack card" onSubmit={submit}>
      <div className="row chips" role="group" aria-label={t('report.quick')}>
        {(['phone', 'hours', 'closed', 'place'] as const).map((k) => (
          <button key={k} type="button" className="btn small" onClick={() => { setType(k === 'closed' ? 'closed' : 'error'); setMessage(t(`report.quickText.${k}`)) }}>{t(`report.quickLabel.${k}`)}</button>
        ))}
      </div>
      <Field id="r-type" label={t('report.type')}>
        <select id="r-type" value={type} onChange={(e) => setType(e.target.value as ReportRow['type'])}>
          {(['error', 'closed', 'duplicate', 'fraud', 'other'] as const).map((k) => <option key={k} value={k}>{t(`report.types.${k}`)}</option>)}
        </select>
      </Field>
      <Field id="r-msg" label={t('report.message')} hint={t('report.messageHint')}>
        <textarea id="r-msg" required minLength={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      {state === 'error' && <Notice kind="bad">{why || t('state.error')}</Notice>}
      {!user && <p className="muted small">{t('report.anonymousNote')}</p>}
      <button className="btn primary" disabled={state === 'sending'}>{t('report.send')}</button>
    </form>
  )
}

/** État de fiabilité : pastille pleine = vérifiée, pointillée = à confirmer. */

/** Mission de contribution : les informations qui manquent pour faire monter la fiche. */
function Mission({ slug, lang, missing, done }: { slug: string; lang: 'fr' | 'en'; missing: string[]; done: number }) {
  const L = lang === 'en'
    ? { k: 'MISSION', h: 'Know this place? Help Dakar know itself better.', address: 'Address', phone: 'Phone', hours: 'Opening hours', photo: 'Photo' }
    : { k: 'MISSION', h: 'Vous connaissez ce lieu ? Aidez Dakar à mieux se connaître.', address: 'Adresse', phone: 'Téléphone', hours: 'Horaires', photo: 'Photo' }
  return (
    <section className="mission" aria-label={L.k}>
      <div className="row spread"><span className="mono">{L.k} · {missing.length}/4</span></div>
      <h2>{L.h}</h2>
      <div className="steps" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={i < done ? 'on' : ''} />)}</div>
      {missing.length > 0 && (
        <div className="mission-actions">
          {missing.map((m) => <Link key={m} className="btn" to={`/contribuer?lieu=${slug}`}><Icon name="plus" size={16} />{L[m as 'address']}</Link>)}
        </div>
      )}
    </section>
  )
}

function HoldButton({ id, name }: { id: string; name: string }) {
  const { isAdmin } = useAuth()
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')
  if (!isAdmin) return null
  async function hold() {
    if (!window.confirm(en ? `Hide « ${name} » until payment?` : `Masquer « ${name} » jusqu'au paiement ?`)) return
    setState('busy')
    const { error } = await requireSupabase().rpc('set_payment_hold', { p_id: id, p_note: null })
    if (error) { setErr(error.message); setState('error') } else setState('done')
  }
  return (
    <div className="card stack">
      <strong>{en ? 'Admin' : 'Administration'}</strong>
      {state === 'done'
        ? <p className="muted">{en ? 'Hidden. Publish it again from Admin → Awaiting payment.' : 'Fiche masquée. Republiez-la depuis Admin → En attente de paiement.'}</p>
        : <button className="btn danger" disabled={state === 'busy'} onClick={() => void hold()}>{en ? 'Put on hold until payment' : 'Mettre en attente de paiement'}</button>}
      {state === 'error' && <p className="muted">{err}</p>}
    </div>
  )
}

export function Detail() {
  const { slug = '' } = useParams()
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const { label } = useCategoryLabel()
  const pos = usePosition()
  const { ids, toggle } = useFavorites()
  const res = useLoaded(() => getEstablishment(slug), [slug])
  // Fiche archivée comme doublon : on ouvre directement la fiche conservée.
  useEffect(() => {
    if (res.loading || res.error || res.data !== null || !supabase) return
    let live = true
    supabase.rpc('resolve_slug', { p_slug: slug }).then(({ data }) => {
      if (live && typeof data === 'string' && data && data !== slug) nav(`/lieu/${data}`, { replace: true })
    })
    return () => { live = false }
  }, [res.loading, res.error, res.data, slug]) // eslint-disable-line react-hooks/exhaustive-deps
  const [showReport, setShowReport] = useState(false)
  const [showPhoto, setShowPhoto] = useState(false)
  const lang = i18n.language === 'en' ? 'en' : 'fr'
  const d0 = res.loading ? null : res.data ?? null
  const onDuty = useIsOnDuty(d0?.id)
  const prefs = usePrefs()
  const fx = useFx(prefs.country)
  const auth = useAuth()
  useEffect(() => {
    if (!d0) return
    const prev = document.title
    document.title = `${d0.name} | Smart Dakar`
    return () => { document.title = prev }
  }, [d0?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (d0?.id && d0.status === 'published') trackPlace(d0.id, 'view') }, [d0?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sponsored, setSponsored] = useState(false)
  useEffect(() => {
    setSponsored(false)
    if (!d0?.id || !supabase) return
    let live = true
    supabase.rpc('is_sponsored', { p_est: d0.id }).then(({ data }) => { if (live) setSponsored(data === true) }, () => undefined)
    return () => { live = false }
  }, [d0?.id])
  const canEdit = !!d0 && !!auth.user && (auth.isStaff || d0.owner_id === auth.user.id)
  const hasOwnPhoto = !!d0 && (hasAcceptedPhoto(d0.photos ?? []) || !!emblemFor(d0.categories?.slug, d0.name) || !!d0.featured_image)
  // Photo de mise en avant : lien Wikimedia affiché tel quel, ou photo de l'appli (espace privé) via un lien signé.
  const [featuredUrl, setFeaturedUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    setFeaturedUrl(null)
    const src = d0?.featured_image
    if (src) void signPhotoUrls([src]).then((u) => { if (alive) setFeaturedUrl(u[src] ?? null) })
    return () => { alive = false }
  }, [d0?.featured_image])
  const ext = useExternalPhoto(d0 ? { id: d0.id, name: d0.name, lat: d0.lat, lng: d0.lng, neighborhood: d0.neighborhood, commune: d0.commune } : null, !!d0 && !hasOwnPhoto)

  if (res.loading) return <Loading />
  if (res.error) return <ErrorBox error={res.error} onRetry={res.reload} />
  const e = res.data
  function openUpload() {
    setShowPhoto(true)
    setTimeout(() => document.getElementById('photo-upload')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }
  if (!e) return <div className="stack"><BackendMissing /><Empty>{t('detail.notFound')}</Empty><Link to="/recherche" className="btn">{t('nav.search')}</Link></div>

  const NA = t('common.unknown')
  const emblem = emblemFor(e.categories?.slug, e.name)
  const rawDesc = lang === 'en' ? e.description_en ?? e.description_fr : e.description_fr ?? e.description_en
  const osm = osmRef(e.description_fr)
  const catName = label(e.categories?.slug) ?? (lang === 'en' ? e.categories?.name_en : e.categories?.name_fr) ?? null
  const desc = isImportNote(rawDesc) ? autoDescription(e, catName, lang) : rawDesc
  const factStory = lang === 'en' ? e.facts?.story_en ?? e.facts?.story_fr : e.facts?.story_fr
  const story = factStory ?? (!isImportNote(rawDesc) && hasStory(rawDesc) ? rawDesc : null)
  const dist = pos.pos && e.lat != null && e.lng != null ? formatDistance(distanceMeters(pos.pos, { lat: e.lat, lng: e.lng })) : null
  const wa = e.whatsapp ? whatsappHref(e.whatsapp) : null
  const priceAge = ageInDays(e.price_as_of)
  const updatedAge = ageInDays(e.updated_at)
  const fav = ids.has(e.id)
  const hours = [...e.opening_hours].sort((a, b) => a.weekday - b.weekday || a.opens.localeCompare(b.opens))
  const openNow = isOpenAt(hours)
  const photos = e.photos ?? []
  const { insurers, rest: tips } = splitInsurers(e.highlights)
  const missing = [!e.address && 'address', !e.phone && 'phone', hours.length === 0 && 'hours', photos.length === 0 && 'photo'].filter(Boolean) as string[]

  async function onFav() {
    if (!e) return
    const r = await toggle(e.id)
    if (r === 'login') nav('/connexion', { state: { from: `/lieu/${e.slug}` } })
  }

  return (
    <article className="stack">
      {res.stale && <StaleNotice savedAt={res.savedAt} />}
      {hasAcceptedPhoto(photos) ? <PhotoHero photos={photos} name={e.name} /> : emblem ? <FlagHero src={emblem.src} kind={emblem.kind} credit={emblem.credit} name={e.name} /> : featuredUrl ? (
        <figure className="photo-hero">
          <img src={featuredUrl} alt={e.name} decoding="async" referrerPolicy="no-referrer" />
          {e.featured_credit && <figcaption>{e.featured_credit}</figcaption>}
          <button className="hero-add" onClick={openUpload}><Icon name="plus" size={16} />{t('ui.addPhoto')}</button>
        </figure>
      ) : ext ? (
        <figure className="photo-hero">
          <img src={ext.url} alt={e.name} decoding="async" referrerPolicy="no-referrer" />
          <figcaption>{ext.creditUrl ? <a href={ext.creditUrl} target="_blank" rel="noopener noreferrer">{ext.credit}</a> : ext.credit}</figcaption>
          <button className="hero-add" onClick={openUpload}><Icon name="plus" size={16} />{t('ui.addPhoto')}</button>
        </figure>
      ) : (
        <div className="detail-hero">
          <span className="detail-hero-ico" aria-hidden="true"><Icon name={TOP_ICON_BY_SLUG[e.categories?.slug ?? ''] ?? 'map-pin'} size={44} /></span>
          <button className="hero-cta" onClick={openUpload}><Icon name="plus" size={16} />{t('ui.addFirst')}</button>
        </div>
      )}
      <header className="stack page-head">
        <h1>{e.categories?.slug === 'ambassades' && !embassyFlag(e.categories?.slug, e.name) && <><OrgMark name={e.name} categorySlug="ambassades" />{' '}</>}{e.name}</h1>
        <div className="row">
          <span className="muted">{label(e.categories?.slug) ?? (lang === 'en' ? e.categories?.name_en : e.categories?.name_fr) ?? NA}</span>
          <VerificationBadge status={e.verification} trust={e.trust} reason={e.trust_reason} />
          {e.status !== 'published' && <span className="badge warn">{t(`status.${e.status}`)}</span>}
          {onDuty && <Link to="/pharmacies-de-garde" className="badge ok">{t('duty.badge')}</Link>}
          {sponsored && <span className="badge">{t('ads.sponsored')}</span>}
        </div>
      </header>

      <Essentials openNow={openNow} dist={dist} area={[e.neighborhood, e.commune].filter(Boolean).join(', ') || null}
        price={e.price_min != null ? formatXof(e.price_min, i18n.language) : null} founded={e.facts?.founded ?? null} />

      <Insurers list={insurers} source={e.highlights_source} />

      {!e.offline_lite && (e.trust ? e.trust !== 'verified' : e.verification !== 'verified') && <Mission slug={e.slug} lang={lang} missing={missing} done={4 - missing.length} />}

      <Gallery photos={photos} name={e.name} skipFirst
        onMakePrimary={auth.isStaff ? async (id) => { await moderatePhoto(id, { is_primary: true }); res.reload() } : undefined} />

      {(
        <div className="detail-cta">
          {e.phone
            ? <a className="btn" href={telHref(e.phone)} onClick={() => trackPlace(e.id, 'call')}><Icon name="phone" size={18} />{t('detail.call')}</a>
            : <a className="btn" href={mapsSearchUrl(e.name, e.neighborhood ?? e.commune)} target="_blank" rel="noopener noreferrer" title={t('gmaps.hint')}><Icon name="phone" size={18} />{t('gmaps.find')}</a>}
          {e.lat != null && e.lng != null && <a className="btn primary" href={directionsUrl({ lat: e.lat, lng: e.lng }, 'driving')} target="_blank" rel="noopener noreferrer" onClick={() => trackPlace(e.id, 'directions')}><Icon name="navigation" size={18} />{t('detail.directions')}</a>}
        </div>
      )}
      <div className="row actions">
        {wa ? <a className="btn" href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackPlace(e.id, 'whatsapp')}><Icon name="message" size={18} />WhatsApp</a> : null}
        {e.lat != null && e.lng != null && <a className="btn" href={directionsUrl({ lat: e.lat, lng: e.lng }, 'walking')} target="_blank" rel="noopener noreferrer" onClick={() => trackPlace(e.id, 'directions')}>{t('detail.walking')}</a>}
        <a className="btn" href={waShareUrl(placeShareText({ name: e.name, slug: e.slug, address: e.address, area: [e.neighborhood, e.commune].filter(Boolean).join(', '), phone: e.phone, lat: e.lat, lng: e.lng }, window.location.origin))} target="_blank" rel="noopener noreferrer" onClick={() => trackPlace(e.id, 'share')}><Icon name="message" size={18} />{t('now.share')}</a>
        <button className="btn" aria-pressed={fav} onClick={onFav}><Icon name="heart" size={18} style={fav ? { fill: 'currentColor', color: 'var(--red)' } : undefined} />{fav ? t('detail.unfavorite') : t('detail.favorite')}</button>
      </div>

      {story
        ? <Story text={story} lang={lang === 'en' && !e.description_en && !(e.facts?.story_en) ? 'fr' : undefined} />
        : desc && <p lang={lang === 'en' && !e.description_en && !isImportNote(rawDesc) ? 'fr' : undefined}>{desc}</p>}

      {e.facts && <FactsSections facts={e.facts} lang={lang} />}

      {tips.length > 0 && (
        <section className="card stack highlights" aria-labelledby="h-highlights">
          <h2 id="h-highlights">{t('detail.highlights')}</h2>
          <ul lang={lang === 'en' ? 'fr' : undefined}>{tips.map((h) => <li key={h}>{h}</li>)}</ul>
          {e.highlights_source && insurers.length === 0 && <p className="muted small">{t('detail.highlightsSource')} : {e.highlights_source}</p>}
        </section>
      )}


      <section className="card stack" aria-labelledby="h-info">
        <h2 id="h-info">{t('detail.info')}</h2>
        <dl className="kv">
          {e.subcategory && <><dt>{t('detail.specialty')}</dt><dd>{e.subcategory}</dd></>}
          <dt>{t('detail.address')}</dt><dd>{e.address ?? NA}</dd>
          {(e.loc_street || e.loc_quarter || e.loc_landmark) && (
            <>
              <dt>{t('detail.locate')}</dt>
              <dd>
                {[e.loc_street, e.loc_quarter, e.loc_district && e.loc_district !== e.loc_quarter ? e.loc_district : null].filter(Boolean).join(', ')}
                {e.loc_landmark && <><br />{t('detail.landmark', { m: e.loc_landmark_m, name: e.loc_landmark })}</>}
                <br /><span className="muted small">{t('detail.locateSource')}</span>
              </dd>
            </>
          )}
          <dt>{t('detail.area')}</dt><dd>{[e.neighborhood, e.commune].filter(Boolean).join(', ') || NA}</dd>
          {dist && (<><dt>{t('detail.distance')}</dt><dd>{dist}</dd></>)}
          <dt>{t('detail.phone')}</dt><dd>{e.phone ?? NA}{e.phone && e.phone_source === 'osm' && <span className="muted small"> · {t('detail.toConfirmShort')}</span>}</dd>
          {e.whatsapp && <><dt>WhatsApp</dt><dd>{e.whatsapp}</dd></>}
          {e.email && <><dt>{t('detail.email')}</dt><dd><a href={`mailto:${e.email}`}>{e.email}</a></dd></>}
          {e.website && <><dt>{t('detail.website')}</dt><dd><a href={e.website} target="_blank" rel="noopener noreferrer nofollow" onClick={() => trackPlace(e.id, 'website')}>{e.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></dd></>}
          {e.payment_methods.length > 0 && <><dt>{t('detail.payments')}</dt><dd>{e.payment_methods.join(', ')}</dd></>}
          {e.services.length > 0 && <><dt>{t('detail.services')}</dt><dd>{e.services.join(', ')}</dd></>}
        </dl>
      </section>

      <section className="card stack" aria-labelledby="h-hours">
        <div className="row spread">
          <h2 id="h-hours">{t('detail.hours')}</h2>
          {openNow != null && <span className={`badge ${openNow ? 'ok' : 'bad'}`}>{openNow ? t('now.open') : t('now.closed')}</span>}
        </div>
        {e.hours_source === 'osm' && hours.length > 0 && <p className="muted small">{t('detail.toConfirm')}</p>}
        {e.hours_source === 'reglementaire' && hours.length > 0 && <p className="muted small">{t('detail.hoursRegulatory')}</p>}
        {e.hours_source === 'reglementaire-admin' && hours.length > 0 && <p className="muted small">{t('detail.hoursAdmin')}</p>}
        {hours.length === 0 ? <p className="muted">{t(e.offline_lite ? 'detail.offlineLite' : 'detail.hoursUnknown')}</p> : (
          <dl className="kv">
            {[...new Set(hours.map((h) => h.weekday))].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((wd) => (<Fragment key={wd}><dt>{t(`days.${DAYS[wd]}`)}</dt><dd>{hours.filter((h) => h.weekday === wd).map((h) => (h.opens.slice(0, 5) === '00:00' && ['00:00', '23:59'].includes(h.closes.slice(0, 5)) ? t('detail.allDay') : `${h.opens.slice(0, 5)} – ${h.closes.slice(0, 5)}`)).join(' · ')}</dd></Fragment>))}
          </dl>
        )}
        {canEdit && <HoursEditor establishmentId={e.id} initial={e.opening_hours} onSaved={res.reload} />}
      </section>

      <Reflexes id={e.id} />

      {e.lat != null && e.geo_precision === 'street' && <p className="muted small">{t('trust.approx')}</p>}
      {e.lat != null && e.lng != null && <TripPlanner dest={{ id: e.id, lat: e.lat, lng: e.lng, name: e.name, neighborhood: e.neighborhood, commune: e.commune }} />}

      {(e.price_min != null || e.price_history.length > 0) && (
      <section className="card stack" aria-labelledby="h-price">
        <h2 id="h-price">{t('detail.prices')}</h2>
        {e.price_min == null ? <p className="muted">{NA}</p> : (
          <>
            <p><strong>{formatXof(e.price_min, i18n.language)}{e.price_max != null && e.price_max !== e.price_min ? ` – ${formatXof(e.price_max, i18n.language)}` : ''}</strong>{fx && <span className="muted"> ({formatConverted(e.price_min, fx, i18n.language)}{e.price_max != null && e.price_max !== e.price_min ? ` – ${formatConverted(e.price_max, fx, i18n.language).replace('≈ ', '')}` : ''})</span>}</p>
            <p className="muted">{t('detail.priceAsOf', { date: formatDate(e.price_as_of, i18n.language) ?? NA })} {t('detail.priceDisclaimer')}</p>
            {priceAge != null && priceAge > STALE_AFTER_DAYS && <Notice kind="warn">{t('detail.priceOld')}</Notice>}
          </>
        )}
        {e.price_history.length > 0 && (
          <table className="table">
            <caption className="sr-only">{t('detail.priceHistory')}</caption>
            <thead><tr><th>{t('detail.priceLabel')}</th><th>{t('detail.priceAmount')}</th><th>{t('detail.priceDate')}</th></tr></thead>
            <tbody>{e.price_history.map((p) => <tr key={p.id}><td>{p.label}</td><td>{formatXof(p.amount, i18n.language)}</td><td>{formatDate(p.observed_on, i18n.language)}</td></tr>)}</tbody>
          </table>
        )}
      </section>
      )}

      <section className="card stack" aria-labelledby="h-prov">
        <h2 id="h-prov">{t('detail.provenance')}</h2>
        <dl className="kv">
          <dt>{t('detail.source')}</dt><dd>{osm ? <a href={osm.url} target="_blank" rel="noopener noreferrer">{t('detail.osmSource')}</a> : e.sources ? (e.sources.url ? <a href={e.sources.url} target="_blank" rel="noopener noreferrer">{e.sources.name}</a> : e.sources.name) : NA}</dd>
          <dt>{t('detail.status')}</dt><dd>{e.trust_reason ?? (e.verification === 'verified' ? t('verification.verified') : t('verification.unverified'))}</dd>
          <dt>{t('detail.updatedOn')}</dt><dd>{formatDate(e.updated_at, i18n.language) ?? NA}</dd>
        </dl>
        {(e.trust ? e.trust !== 'verified' : e.verification !== 'verified') && <p className="muted">{t('detail.unverifiedNote')}</p>}
        {updatedAge != null && updatedAge > STALE_AFTER_DAYS && <Notice kind="warn">{t('detail.oldNote')}</Notice>}
      </section>

      <RatePlace establishmentId={e.id} />
      <ConfirmPlace establishmentId={e.id} onNo={() => { setShowReport(true); setTimeout(() => document.getElementById('r-msg')?.focus(), 80) }} />

      <section className="stack" aria-labelledby="h-fix">
        <h2 id="h-fix">{t('detail.fix')}</h2>
        <div className="row">
          <button className="btn" onClick={() => setShowReport((v) => !v)} aria-expanded={showReport}><Icon name="flag" size={18} />{t('report.open')}</button>
          <Link className="btn" to={`/contribuer?lieu=${e.slug}`}><Icon name="edit" size={18} />{t('detail.suggestEdit')}</Link>
        </div>
        {showReport && <ReportForm establishmentId={e.id} />}
        <button className="btn" onClick={() => setShowPhoto((v) => !v)} aria-expanded={showPhoto}><Icon name="plus" size={18} />{t('photos.proposeTitle')}</button>
        <HoldButton id={e.id} name={e.name} />
        {showPhoto && <div id="photo-upload"><p className="muted">{t('ui.addFirstSub')}</p><PhotoUpload establishmentId={e.id} /></div>}
      </section>
      {auth.isAdmin && <section className="card stack" aria-label={lang === 'en' ? 'Listing statistics' : 'Statistiques de la fiche'}><strong>{lang === 'en' ? 'Statistics (admin)' : 'Statistiques (administrateur)'}</strong><PlaceStats id={e.id} compact /></section>}
    </article>
  )
}
