import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { ErrorBox, Loading, Notice } from './Ui'
import { searchEstablishments } from '../lib/api'
import { waShareUrl } from '../lib/share'
import { directionsUrl, formatDistance } from '../lib/geo'
import { useAsync, useDebounced } from '../lib/hooks'
import { usePosition } from '../lib/position'
import {
  adviceForDistance, linesForPlace, linesNearEstablishment, nearestHubs, nearestStations, placeTerms, planTripV2, straight, walkMinutes, WIDE_WALK_M,
  type Point, type TripLeg, type TripPlan,
} from '../lib/transit'

interface Dest extends Point { id?: string; name: string; neighborhood?: string | null; commune?: string | null }

/**
 * « Comment s'y rendre » : propose, pour une destination, des trajets en transport en commun (lignes réelles et arrêts),
 * les lignes qui desservent le quartier, la gare TER/BRT la plus proche et un mode conseillé.
 * Aucune donnée inventée : sans point de départ ou sans donnée de ligne, l'écran le dit et ouvre la navigation du téléphone.
 */
export function TripPlanner({ dest }: { dest: Dest }) {
  const { t } = useTranslation()
  const { pos, status, request, clear } = usePosition()
  const [manual, setManual] = useState<(Point & { name: string }) | null>(null)
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const origin: (Point & { name?: string }) | null = manual ?? pos
  const D = { lat: dest.lat, lng: dest.lng }

  const found = useAsync(async () => (dq.trim().length >= 2 ? (await searchEstablishments({ q: dq, pageSize: 5 })).data.filter((r) => r.lat != null && r.lng != null) : []), [dq])
  const plans = useAsync(async () => {
    if (!origin) return { list: [] as TripPlan[], wide: false }
    const list = await planTripV2(origin, D)
    if (list.length > 0) return { list, wide: false }
    // Rien à 500 m de marche : on regarde jusqu'à 900 m et on le dit clairement.
    return { list: await planTripV2(origin, D, WIDE_WALK_M), wide: true }
  }, [origin?.lat, origin?.lng, dest.lat, dest.lng])
  const area = useAsync(() => linesForPlace(placeTerms(dest)), [dest.neighborhood, dest.commune])
  const near = useAsync(() => (dest.id ? linesNearEstablishment(dest.id) : Promise.resolve([])), [dest.id])
  const rail = useAsync(() => nearestStations(D), [dest.lat, dest.lng])
  const hubs = useAsync(() => nearestHubs(D), [dest.lat, dest.lng])

  const dist = origin ? straight(origin, D) : null
  const advice = dist != null ? adviceForDistance(dist) : null
  const usedCodes = new Set((plans.data?.list ?? []).flatMap((p) => p.legs.filter((l) => l.type === 'ride').map((l) => `${l.network}-${l.code}`)))
  const hasPlans = (plans.data?.list ?? []).length > 0
  const netLabel = (n: string) => t(`trip.network.${n}`)

  return (
    <section className="card stack" aria-labelledby="h-trip">
      <h2 id="h-trip" tabIndex={-1}>{t('trip.title')}</h2>
      <p className="muted">{t('trip.help')}</p>

      <div className="stack">
        {origin ? (
          <div className="row">
            <span className="badge ok"><Icon name="navigation" size={14} />{manual ? manual.name : t('trip.myPosition')}</span>
            <button className="btn small" onClick={() => { setManual(null); clear() }}>{t('trip.changeOrigin')}</button>
          </div>
        ) : (
          <>
            <button className="btn primary" onClick={() => void request()} disabled={status === 'asking'}><Icon name="navigation" size={18} />{t('trip.useMyPosition')}</button>
            {status === 'denied' && <Notice kind="warn">{t('trip.denied')}</Notice>}
            {(status === 'unavailable' || status === 'timeout' || status === 'unsupported') && <Notice kind="warn">{t('trip.unavailable')}</Notice>}
            <label htmlFor="trip-from" className="muted">{t('trip.orFrom')}</label>
            <input id="trip-from" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('trip.fromPlaceholder')} />
            {found.loading && dq.trim().length >= 2 ? <Loading /> : (found.data ?? []).length > 0 && (
              <ul className="list">
                {(found.data ?? []).map((r) => (
                  <li key={r.id}>
                    <button className="item" style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }} onClick={() => { setManual({ lat: r.lat as number, lng: r.lng as number, name: r.name }); setQ('') }}>
                      <span className="title">{r.name}</span>
                      <span className="muted">{[r.neighborhood, r.commune].filter(Boolean).join(' · ')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted small">{t('trip.privacy')}</p>
          </>
        )}
      </div>

      {origin && dist != null && advice && (
        <div className="item">
          <span className="title">{t(`trip.advice.${advice}`)}</span>
          <span className="muted">{t('trip.distance', { d: formatDistance(dist) ?? '' })} · {t('trip.estimate')}</span>
          {advice === 'walk' && <span>{t('trip.walkTime', { n: walkMinutes(dist) })}</span>}
          <div className="row">
            <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl(D, 'walking')}>{t('transport.modes.walking')}</a>
            <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl(D, 'driving')}>{t('trip.taxiCar')}</a>
            <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl(D, 'transit')}>{t('trip.transitMaps')}</a>
          </div>
        </div>
      )}

      {origin && (
        <div className="stack">
          <h3>{t('trip.bestTitle')}</h3>
          <p className="muted small">{t('trip.bestHelp')}</p>
          {plans.loading ? <Loading /> : plans.error ? <ErrorBox error={plans.error} onRetry={plans.reload} /> : hasPlans ? (
            <ol className="list trip-plans">
              {plans.data?.wide && <li className="notice small">{t('trip.wideWalk', { m: WIDE_WALK_M })}</li>}
              {(plans.data?.list ?? []).map((p, i) => <PlanCard key={i} plan={p} best={i === 0} route={`${origin.name ?? t('trip.myPosition')} → ${dest.name}`} />)}
            </ol>
          ) : <p className="muted">{t('trip.noneFound')}</p>}
        </div>
      )}

      {(near.data ?? []).length > 0 && (
        <div className="stack">
          <h3>{t('trip.nearTitle')}</h3>
          <p className="muted small">{t('trip.nearHelp')}</p>
          <ul className="list">
            {(near.data ?? []).map((l) => (
              <li key={l.line_id} className="item">
                <span className="title"><span className="badge">{netLabel(l.network)}</span> {t('trip.line')} {l.code}</span>
                <span className="muted">{[l.terminus_a, l.terminus_b].filter(Boolean).join(' ⇄ ')}</span>
                <span className="muted small">{t('trip.nearStop', { d: formatDistance(l.walk_m) ?? '', name: l.stop_name ?? '' })}{l.approx ? ` · ${t('trip.nearApprox')}` : ''}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(rail.data ?? []).length > 0 && (
        <div className="stack">
          <h3>{t('trip.railTitle')}</h3>
          <ul className="list">
            {(rail.data ?? []).map((s) => (
              <li key={`${s.network}-${s.station}`} className="item">
                <span className="title"><span className="badge">{netLabel(s.network)}</span> {s.station}</span>
                <span className="muted">{t('trip.stationFromDest', { d: formatDistance(s.dist_m) ?? '' })}</span>
                <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl({ lat: s.lat, lng: s.lng }, 'transit')}><Icon name="navigation" size={16} />{t('trip.toStation')}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!hasPlans && (area.data ?? []).filter((l) => !usedCodes.has(`${l.network}-${l.code}`)).length > 0 && (
        <div className="stack">
          <h3>{t('trip.areaTitle', { place: dest.neighborhood || dest.commune || dest.name })}</h3>
          <p className="muted small">{t('trip.areaHelp')}</p>
          <ul className="list">
            {(area.data ?? []).filter((l) => !usedCodes.has(`${l.network}-${l.code}`)).slice(0, 10).map((l) => (
              <li key={l.line_id} className="item">
                <span className="title"><span className="badge">{netLabel(l.network)}</span> {t('trip.line')} {l.code}</span>
                <span className="muted">{[l.terminus_a, l.terminus_b].filter(Boolean).join(' ⇄ ')}</span>
                <span className="muted small">{t('trip.passesBy', { name: l.matched })}</span>
              </li>
            ))}
          </ul>
          <Link className="btn small" to="/lignes">{t('trip.allLines')}</Link>
        </div>
      )}

      {(hubs.data ?? []).length > 0 && (
        <div className="stack">
          <h3>{t('trip.hubTitle')}</h3>
          <p className="muted small">{t('trip.hubHelp')}</p>
          <ul className="list">
            {(hubs.data ?? []).map((h) => (
              <li key={h.name} className="item">
                <span className="title">{h.name}</span>
                <span className="muted">{t('trip.hubFrom', { d: formatDistance(h.dist_m) ?? '' })}</span>
                {h.lines.length > 0 ? (
                  <span>{t('trip.hubLines')} : {h.lines.slice(0, 10).map((l) => `${netLabel(l.network)} ${l.code}`).join(', ')}</span>
                ) : <span className="muted small">{t('trip.hubNoLine')}</span>}
                <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl({ lat: h.lat, lng: h.lng }, 'transit')}><Icon name="navigation" size={16} />{t('trip.toStation')}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Notice kind="warn">{t('transport.disclaimer')}</Notice>
    </section>
  )
}

export function PlanCard({ plan, best, route }: { plan: TripPlan; best: boolean; route?: string }) {
  const { t } = useTranslation()
  const net = (n?: string) => (n ? t(`trip.network.${n}`) : '')
  const first = plan.legs[0]
  return (
    <li className={`item trip-plan${best ? ' is-best' : ''}`}>
      <span className="title">
        {t('trip.minutes', { n: plan.minutes })}
        {' · '}{plan.legs.filter((l) => l.type === 'ride').map((l) => lineLabel(net(l.network), l.code)).join(' → ')}
      </span>
      <span className="muted small">
        {plan.kind === 'direct' ? t('trip.direct') : t('trip.transfer')} · {t('trip.walkTotal', { m: plan.walk_m })}
        {plan.fare != null && <> · {t('trip.fareTotal', { n: plan.fare })}</>}
      </span>
      <ol className="trip-legs">
        {plan.legs.map((l, i) => <li key={i}><Leg leg={l} index={i} last={i === plan.legs.length - 1} /></li>)}
      </ol>
      {plan.approx && <span className="muted small">{t('trip.approx')}</span>}
      <a className="btn small" target="_blank" rel="noopener noreferrer" href={waShareUrl(planShareText(plan, t, route))}><Icon name="message" size={16} />{t('trip.share')}</a>
      {first?.lat != null && first.lng != null && first.m > 50 && (
        <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl({ lat: first.lat, lng: first.lng }, 'walking')}>
          <Icon name="navigation" size={16} />{t('trip.walkToBoard')}
        </a>
      )}
    </li>
  )
}

function Leg({ leg, index, last }: { leg: TripLeg; index: number; last: boolean }) {
  const { t } = useTranslation()
  if (leg.type === 'ride') {
    return (
      <span>
        <strong>{sameAsNet(t(`trip.network.${leg.network}`), leg.code) ? t('trip.legRideNet', { net: t(`trip.network.${leg.network}`) }) : t('trip.legRide', { net: t(`trip.network.${leg.network}`), code: leg.code })}</strong>
        {leg.toward && <> {t('trip.legToward', { name: leg.toward })}</>}
        <br />
        <span className="muted">{t('trip.legFromTo', { from: leg.from ?? t('trip.unnamedStop'), to: leg.to ?? t('trip.unnamedStop'), km: (leg.m / 1000).toFixed(1) })}</span>
      </span>
    )
  }
  if (leg.transfer) return <span>{leg.m < 30 ? t('trip.legTransferHere') : t('trip.legTransfer', { m: leg.m, name: leg.to ?? t('trip.unnamedStop') })}</span>
  if (last) return <span>{t('trip.legArrive', { m: leg.m })}</span>
  if (index === 0) return <span>{leg.to ? t('trip.legWalkTo', { m: leg.m, name: leg.to }) : t('trip.legWalkStart', { m: leg.m })}</span>
  return <span>{t('trip.legWalkStart', { m: leg.m })}</span>
}

const sameAsNet = (net: string, code?: string) => !code || code.trim().toLowerCase() === net.trim().toLowerCase()
const lineLabel = (net: string, code?: string) => (sameAsNet(net, code) ? net : `${net} ${code}`)

/** Texte brut d'un itinéraire, pour le partage WhatsApp (mêmes libellés que l'affichage). */
export function planShareText(plan: TripPlan, t: (k: string, o?: Record<string, unknown>) => string, route?: string): string {
  const net = (n?: string) => (n ? t(`trip.network.${n}`) : '')
  const steps = plan.legs.map((l, i) => {
    let s: string
    if (l.type === 'ride') {
      s = (sameAsNet(net(l.network), l.code) ? t('trip.legRideNet', { net: net(l.network) }) : t('trip.legRide', { net: net(l.network), code: l.code }))
        + (l.toward ? ` ${t('trip.legToward', { name: l.toward })}` : '')
        + ` — ${t('trip.legFromTo', { from: l.from ?? t('trip.unnamedStop'), to: l.to ?? t('trip.unnamedStop'), km: (l.m / 1000).toFixed(1) })}`
    } else if (l.transfer) s = l.m < 30 ? t('trip.legTransferHere') : t('trip.legTransfer', { m: l.m, name: l.to ?? t('trip.unnamedStop') })
    else if (i === plan.legs.length - 1) s = t('trip.legArrive', { m: l.m })
    else if (i === 0 && l.to) s = t('trip.legWalkTo', { m: l.m, name: l.to })
    else s = t('trip.legWalkStart', { m: l.m })
    return `${i + 1}. ${s}`
  })
  return [...(route ? [`🗺️ ${route}`] : []), `🚌 *${t('trip.minutes', { n: plan.minutes })}* · ${plan.legs.filter((l) => l.type === 'ride').map((l) => lineLabel(net(l.network), l.code)).join(' → ')}`, ...steps, t('trip.shareNote'), `${typeof window !== 'undefined' ? window.location.origin : ''}/transports`].join('\n')
}
