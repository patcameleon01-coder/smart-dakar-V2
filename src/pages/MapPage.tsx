import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import { BackendMissing, Empty, ErrorBox, Loading, StaleNotice } from '../components/Ui'
import { Icon } from '../components/Icon'
import { useCategoryLabel } from '../components/CategoryGrid'
import { searchEstablishments } from '../lib/api'
import { config } from '../lib/config'
import { directionsUrl, formatDistance } from '../lib/geo'
import { useLoaded, useOnline } from '../lib/hooks'
import { usePosition } from '../lib/position'
import type { SearchResult } from '../lib/types'

/** Balise en goutte : vert = vérifiée, jaune pointillé = à confirmer, noir = sélectionnée. */
const pinIcon = (active: boolean, verified: boolean) => {
  const fill = active ? '#17332a' : verified ? '#2f7a55' : '#e2cf7a'
  const ink = active || verified ? '#ffffff' : '#17332a'
  const w = active ? 40 : 30
  const h = Math.round(w * 1.3)
  return L.divIcon({
    className: 'pin',
    html: `<svg width="${w}" height="${h}" viewBox="-16 -40 32 42" aria-hidden="true"><path d="M0 0C-9-11-14-17-14-24A14 14 0 1 1 14-24C14-17 9-11 0 0Z" fill="${fill}" stroke="#fff" stroke-width="2.5"${verified || active ? '' : ' stroke-dasharray="4 3"'}/><circle cx="0" cy="-24" r="5" fill="${ink}"/></svg>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
  })
}

export function MapPage() {
  const { t, i18n } = useTranslation()
  const [sp, setSp] = useSearchParams()
  const { label, categories } = useCategoryLabel()
  const pos = usePosition()
  const online = useOnline()
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const cluster = useRef<L.MarkerClusterGroup | null>(null)
  const markers = useRef(new Map<string, L.Marker>())
  const [active, setActive] = useState<string | null>(null)
  const [tilesFailed, setTilesFailed] = useState(false)
  // Zone visible de la carte : la liste à côté montre les lieux visibles, du centre vers l'extérieur.
  const [view, setView] = useState<{ b: L.LatLngBounds; c: L.LatLng } | null>(null)

  const category = sp.get('cat') ?? ''
  const q = sp.get('q') ?? ''
  const res = useLoaded(
    async () => {
      // La base renvoie 50 fiches par page : on charge jusqu'à 6 pages pour que la carte montre tout le catalogue.
      const all: Awaited<ReturnType<typeof searchEstablishments>>['data'] = []
      let stale = false
      for (let page = 0; page < 6; page++) {
        const r = await searchEstablishments({ q, category, lat: pos.pos?.lat, lng: pos.pos?.lng, pageSize: 50, page })
        all.push(...r.data)
        stale = stale || r.stale
        if (r.data.length < 50) break
      }
      return { data: all, stale }
    },
    [q, category, pos.pos?.lat, pos.pos?.lng],
  )
  const rows = useMemo(() => (res.data ?? []).filter((r) => r.lat != null && r.lng != null), [res.data])

  // Initialisation unique de la carte.
  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, { zoomControl: true }).setView([config.dakarCenter.lat, config.dakarCenter.lng], 12)
    const tiles = L.tileLayer(config.tileUrl, {
      maxZoom: 19, subdomains: 'abc',
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    })
    tiles.on('tileerror', () => setTilesFailed(true))
    tiles.on('tileload', () => setTilesFailed(false))
    tiles.addTo(m)
    cluster.current = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 50, chunkedLoading: true })
    m.addLayer(cluster.current)
    const sync = () => setView({ b: m.getBounds(), c: m.getCenter() })
    m.on('moveend', sync)
    sync()
    map.current = m
    return () => { m.remove(); map.current = null; cluster.current = null }
  }, [])

  // Synchronisation marqueurs ↔ résultats.
  useEffect(() => {
    const g = cluster.current
    if (!g || !map.current) return
    g.clearLayers()
    markers.current.clear()
    rows.forEach((r) => {
      const mk = L.marker([r.lat as number, r.lng as number], { icon: pinIcon(false, r.verification === 'verified'), title: r.name, keyboard: true })
      mk.on('click', () => setActive(r.id))
      markers.current.set(r.id, mk)
      g.addLayer(mk)
    })
    // Sans filtre, on reste sur le centre de Dakar (ou sur vous) plutôt que d'afficher toute la région.
    if (!q && !category) {
      map.current.setView(pos.pos ? [pos.pos.lat, pos.pos.lng] : [config.dakarCenter.lat, config.dakarCenter.lng], pos.pos ? 15 : 13)
    } else if (rows.length > 0) {
      const b = L.latLngBounds(rows.map((r) => [r.lat as number, r.lng as number] as [number, number]))
      if (pos.pos) b.extend([pos.pos.lat, pos.pos.lng])
      map.current.fitBounds(b.pad(0.2), { maxZoom: 16 })
    }
  }, [rows, pos.pos, q, category])

  const visible = useMemo(() => {
    if (!view) return rows
    return rows
      .filter((r) => view.b.contains([r.lat as number, r.lng as number]))
      .map((r) => ({ r, d: view.c.distanceTo([r.lat as number, r.lng as number]) }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.r)
  }, [rows, view])

  useEffect(() => {
    const byId = new Map(rows.map((x) => [x.id, x]))
    markers.current.forEach((mk, id) => mk.setIcon(pinIcon(id === active, byId.get(id)?.verification === 'verified')))
    const r = rows.find((x) => x.id === active)
    if (r && map.current) map.current.panTo([r.lat as number, r.lng as number])
  }, [active, rows])

  // Position de l'utilisateur (affichée seulement après consentement).
  const youRef = useRef<L.LayerGroup | null>(null)
  useEffect(() => {
    if (!map.current) return
    youRef.current?.remove()
    youRef.current = null
    if (pos.pos) {
      const ring = L.circle([pos.pos.lat, pos.pos.lng], { radius: 500, color: '#17332a', weight: 1, dashArray: '4 4', fillColor: '#2f7a55', fillOpacity: 0.06, interactive: false })
      const dot = L.marker([pos.pos.lat, pos.pos.lng], {
        icon: L.divIcon({ className: 'you-dot', html: '<span class="pulse"></span><span class="core"></span>', iconSize: [28, 28], iconAnchor: [14, 14] }),
        keyboard: false,
      })
      dot.bindTooltip(t('map.you'))
      youRef.current = L.layerGroup([ring, dot]).addTo(map.current)
    }
  }, [pos.pos, t])

  function setParam(k: string, v: string) {
    const n = new URLSearchParams(sp)
    if (v) n.set(k, v); else n.delete(k)
    setSp(n, { replace: true })
  }

  const selected: SearchResult | undefined = rows.find((r) => r.id === active)
  const tops = categories.filter((c) => !c.parent_id)

  return (
    <div className="stack">
      <BackendMissing />
      <h1>{t('map.title')}</h1>
      <div className="row">
        <select aria-label={t('search.category')} value={category} onChange={(e) => setParam('cat', e.target.value)}>
          <option value="">{t('search.allCategories')}</option>
          {tops.map((c) => <option key={c.slug} value={c.slug}>{i18n.language === 'en' ? c.name_en : c.name_fr}</option>)}
        </select>
        {pos.pos
          ? <button className="btn small" onClick={pos.clear}>{t('map.stopSharing')}</button>
          : <button className="btn small" onClick={() => void pos.request()}><Icon name="navigation" size={16} />{t('home.useMyPosition')}</button>}
      </div>
      {(pos.status === 'denied' || pos.status === 'unavailable' || pos.status === 'timeout' || pos.status === 'unsupported') && <div className="banner warn" role="alert">{t(`geo.${pos.status}`)}</div>}
      {(!online || tilesFailed) && <div className="banner warn" role="status">{t('map.tilesUnavailable')}</div>}
      {res.stale && <StaleNotice savedAt={res.savedAt} />}
      {res.error && <ErrorBox error={res.error} onRetry={res.reload} />}

      <div className="split">
        <div ref={el} className="map" role="region" aria-label={t('map.title')} />
        <div className="stack">
          {selected && (
            <div className="card stack" aria-live="polite">
              <h2>{selected.name}</h2>
              <div className="muted">{[label(selected.category_slug), selected.neighborhood, selected.commune].filter(Boolean).join(' · ')}{formatDistance(selected.distance_m) && ` · ${formatDistance(selected.distance_m)}`}</div>
              <div className="row">
                <Link className="btn small primary" to={`/lieu/${selected.slug}`}>{t('map.details')}</Link>
                <a className="btn small" target="_blank" rel="noopener noreferrer" href={directionsUrl({ lat: selected.lat as number, lng: selected.lng as number })}><Icon name="navigation" size={16} />{t('detail.directions')}</a>
              </div>
            </div>
          )}
          {res.loading ? <Loading /> : visible.length === 0 && !res.error ? <Empty>{rows.length ? t('map.noneVisible') : t('search.empty')}</Empty> : (
            <ul className="list" style={{ maxHeight: '48vh', overflow: 'auto' }}>
              {visible.slice(0, 60).map((r) => (
                <li key={r.id}>
                  <button className="item" style={{ width: '100%', textAlign: 'left', font: 'inherit', cursor: 'pointer' }} aria-pressed={r.id === active} onClick={() => setActive(r.id)}>
                    <span className="title">{r.name}</span>
                    <span className="muted">{[label(r.category_slug), r.commune].filter(Boolean).join(' · ')}{formatDistance(r.distance_m) && ` · ${formatDistance(r.distance_m)}`}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="muted">{t('map.attribution')}</p>
    </div>
  )
}
