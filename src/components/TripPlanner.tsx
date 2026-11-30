import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { ErrorBox, Loading, Notice } from './Ui'
import { searchEstablishments } from '../lib/api'
import { directionsUrl, formatDistance } from '../lib/geo'
import { useAsync, useDebounced } from '../lib/hooks'
import { usePosition } from '../lib/position'
import {
  adviceForDistance, linesForPlace, nearestHubs, nearestStations, placeTerms, planTrip, straight, walkMinutes,
  type Point, type TripOption,
} from '../lib/transit'

interface Dest extends Point { name: string; neighborhood?: string | null; commune?: string | null }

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
  const trips = useAsync(() => (origin ? planTrip(origin, D) : Promise.resolve([] as TripOption[])), [origin?.lat, origin?.lng, dest.lat, dest.lng])
  const area = useAsync(() => linesForPlace(placeTerms(dest)), [dest.neighborhood, dest.commune])
  const rail = useAsync(() => nearestStations(D), [dest.lat, dest.lng])
  const hubs = useAsync(() => nearestHubs(D), [dest.lat, dest.lng])

  const dist = origin ? straight(origin, D) : null
  const advice = dist != null ? adviceForDistance(dist) : null
  const directIds = new Set((trips.data ?? []).map((x) => x.line_id))
  const netLabel = (n: string) => t(`trip.network.${n}`)

  return (
    <section className="card stack" aria-labelledby="h-trip">
      <h2 id="h-trip">{t('trip.title')}</h2>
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
          <h3>{t('trip.directTitle')}</h3>
          {trips.loading ? <Loading /> : trips.error ? <ErrorBox error={trips.error} onRetry={trips.reload} /> : (trips.data ?? []).length > 0 ? (
            <ul className="list">
              {(trips.data ?? []).map((x) => (
                <li key={x.line_id} className="item">
                  <span className="title"><span className="badge">{netLabel(x.network)}</span> {t('trip.line')} {x.code}{x.network === 'ter' ? '' : ''}</span>
                  <span>{t('trip.walkTo', { m: x.walk_start_m, name: x.board_name ?? t('trip.unnamedStop') })}</span>
                  <span>{t('trip.rideStops', { n: x.stops_count, name: x.alight_name ?? t('trip.unnamedStop') })}</span>
                  <span>{t('trip.walkEnd', { m: x.walk_end_m })}</span>
                  {x.fare_fcfa != null && <span className="muted">{t('trip.fare', { n: x.fare_fcfa })}</span>}
                  <span className="muted small">{t('verification.unverified')} · {x.name}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">{t('trip.noDirect')}</p>}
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

      {(area.data ?? []).filter((l) => !directIds.has(l.line_id)).length > 0 && (
        <div className="stack">
          <h3>{t('trip.areaTitle', { place: dest.neighborhood || dest.commune || dest.name })}</h3>
          <p className="muted small">{t('trip.areaHelp')}</p>
          <ul className="list">
            {(area.data ?? []).filter((l) => !directIds.has(l.line_id)).slice(0, 10).map((l) => (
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
