import { splitQuartier } from '../lib/format'
import { useHomePointState } from '../lib/homePoint'
import { hasPlaces, useCategoryCounts } from '../lib/categoryCounts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EstablishmentCard } from '../components/EstablishmentCard'
import { useCategoryLabel } from '../components/CategoryGrid'
import { BackendMissing, Empty, ErrorBox, Field, Loading, StaleNotice } from '../components/Ui'
import { Icon } from '../components/Icon'
import { listCommunes, listQuartiers } from '../lib/api'
import { searchQuarterAware, searchWithOpen, type OpenResult } from '../lib/openSearch'
import { useDebounced, useLoaded } from '../lib/hooks'
import { usePosition } from '../lib/position'

const PAGE = 20

export function SearchPage() {
  const { t, i18n } = useTranslation()
  const { slug } = useParams()
  const [sp, setSp] = useSearchParams()
  const { label, categories } = useCategoryLabel()
  const pos = usePosition()

  const [q, setQ] = useState(sp.get('q') ?? '')
  const category = slug ?? sp.get('cat') ?? ''
  const commune = sp.get('commune') ?? ''
  const radius = Number(sp.get('radius') ?? '') || undefined
  const maxPrice = Number(sp.get('price') ?? '') || undefined
  const onlyOpen = sp.get('ouvert') === '1'
  const { home, pending: homePending } = useHomePointState()
  const neighborhood = sp.get('quartier') ?? ''
  const dnb = useDebounced(neighborhood)
  const dq = useDebounced(q, 220)
  const running = useRef<AbortController | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [page, setPage] = useState(0)
  const [acc, setAcc] = useState<OpenResult[]>([])
  const key = JSON.stringify([dq, category, commune, dnb, radius, maxPrice, onlyOpen, home?.lat, home?.lng, homePending])
  useEffect(() => { setPage(0); setAcc([]) }, [key])

  const quartiers = useLoaded(listQuartiers, [])
  // « pharmacie Ouest Foire » : le quartier tapé dans la recherche sert de filtre géographique.
  const quartierNames = useMemo(() => (quartiers.data ?? []).map((x) => x.name), [quartiers.data])
  const split = useMemo(() => (dnb ? { q: dq, quartier: null } : splitQuartier(dq, quartierNames)), [dq, dnb, quartierNames])
  const res = useLoaded(
    // Tant que le point « chez moi » se calcule, on attend : sinon la première liste arrive sans tri par distance.
    () => {
      if (homePending) return new Promise<never>(() => undefined)
      const params = { q: split.q, category, commune, neighborhood: dnb || split.quartier || '', radiusM: radius, maxPrice, onlyOpen, lat: home?.lat, lng: home?.lng, page, pageSize: PAGE }
      // La recherche précédente ne sert plus : on l'arrête pour ne pas faire attendre la nouvelle.
      running.current?.abort()
      const ctl = new AbortController()
      running.current = ctl
      return split.quartier ? searchQuarterAware(params, dq, ctl.signal) : searchWithOpen(params, ctl.signal)
    },
    [key, page, split.quartier],
  )
  const rows = useMemo(() => {
    const seen = new Set(acc.map((r) => r.id))
    return [...acc, ...(res.data ?? []).filter((r) => !seen.has(r.id))]
  }, [acc, res.data])

  // eslint-disable-next-line react-hooks/exhaustive-deps -- le libellé ne dépend que de la langue et des catégories
  const cards = useMemo(() => rows.map((e) => <EstablishmentCard key={e.id} e={e} categoryLabel={label(e.category_slug)} />), [rows, categories, i18n.language])

  function setParam(k: string, v: string) {
    const n = new URLSearchParams(sp)
    if (v) n.set(k, v); else n.delete(k)
    setSp(n, { replace: true })
  }

  const communes = useLoaded(listCommunes, [])
  // quartiers proposés : ceux de la commune choisie d'abord (ou tous si la commune n'est pas établie)
  const quartierList = useMemo(() => {
    const all = quartiers.data ?? []
    return commune ? all.filter((x) => !x.commune || x.commune === commune) : all
  }, [quartiers.data, commune])
  // Environ 1 500 quartiers : dessinés seulement quand les filtres sont ouverts, et pas à chaque lettre tapée.
  const quartierOptions = useMemo(() => (
    <datalist id="quartiers-list">
      {filtersOpen && quartierList.map((x) => <option key={x.name} value={x.name}>{x.commune ?? ''}</option>)}
    </datalist>
  ), [filtersOpen, quartierList])
  const communeList = communes.data ?? []
  const byDepartment = useMemo(() => {
    const m = new Map<string, typeof communeList>()
    for (const c of communeList) m.set(c.department, [...(m.get(c.department) ?? []), c])
    return [...m.entries()]
  }, [communeList])

  const current = categories.find((c) => c.slug === category)
  const top = current?.parent_id ? categories.find((c) => c.slug === current.parent_id || c.id === current.parent_id) : current
  const counts = useCategoryCounts()
  const children = categories.filter((c) => top && (c.parent_id === top.slug || c.parent_id === top.id) && (c.slug === current?.slug || hasPlaces(counts, c.slug)))
  const emptyCategory = !!current && counts != null && counts.get(current.slug) === 0
  const tops = categories.filter((c) => !c.parent_id)
  const hasMore = (res.data?.length ?? 0) >= PAGE

  // « pharmacie de garde » : la seule réponse fiable est la liste officielle de la semaine, pas toutes les pharmacies.
  if (/\bgarde\b/i.test(dq) && (/pharma/i.test(dq) || dq.trim().toLowerCase() === 'garde')) return <Navigate to="/pharmacies-de-garde" replace />

  return (
    <div className="stack">
      <BackendMissing />
      <h1>{current ? label(current.slug) : t('search.title')}</h1>

      <div className="searchbar" role="search">
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setParam('q', e.target.value) }}
          placeholder={t('search.placeholder')} aria-label={t('search.placeholder')} />
      </div>

      <div className="row chips">
        <button type="button" className="btn small" aria-pressed={onlyOpen} aria-current={onlyOpen ? 'true' : undefined} onClick={() => setParam('ouvert', onlyOpen ? '' : '1')}>
          <Icon name="clock" size={16} />{t('now.filter')}
        </button>
      </div>
      {onlyOpen && <p className="muted">{t('now.note')}</p>}
      {(home?.source === 'quarter' || home?.source === 'commune') && <p className="muted">{t('near.fromQuarter', { q: home.label })}</p>}

      {children.length > 0 && (
        <div className="row chips" role="group" aria-label={t('search.subcategories')}>
          {top && <Link className="btn small" aria-current={current?.slug === top.slug ? 'true' : undefined} to={`/categorie/${top.slug}`}>{t('search.allInCategory')}</Link>}
          {children.map((c) => <Link key={c.slug} className="btn small" aria-current={c.slug === current?.slug ? 'true' : undefined} to={`/categorie/${c.slug}`}>{i18n.language === 'en' ? c.name_en : c.name_fr}</Link>)}
        </div>
      )}

      <details className="card" onToggle={(e) => setFiltersOpen(e.currentTarget.open)}>
        <summary>{t('search.filters')}</summary>
        <div className="stack" style={{ marginTop: '0.75rem' }}>
          <Field id="f-cat" label={t('search.category')}>
            <select id="f-cat" value={category} onChange={(e) => setParam('cat', e.target.value)} disabled={Boolean(slug)}>
              <option value="">{t('search.allCategories')}</option>
              {tops.filter((c) => hasPlaces(counts, c.slug)).map((c) => <option key={c.slug} value={c.slug}>{i18n.language === 'en' ? c.name_en : c.name_fr}</option>)}
            </select>
          </Field>
          <Field id="f-commune" label={t('search.commune')}>
            <select id="f-commune" value={commune} onChange={(e) => setParam('commune', e.target.value)}>
              <option value="">{t('search.allCommunes')}</option>
              {commune && !communeList.some((c) => c.name === commune) && <option value={commune}>{commune}</option>}
              {byDepartment.map(([dep, list]) => (
                <optgroup key={dep} label={dep}>
                  {list.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field id="f-nb" label={t('search.neighborhood')}>
            <input id="f-nb" type="search" list="quartiers-list" autoComplete="off" value={neighborhood} onChange={(e) => setParam('quartier', e.target.value)} placeholder={t('search.neighborhoodHint')} />
            {quartierOptions}
          </Field>
          <Field id="f-radius" label={t('search.distance')} hint={pos.pos ? undefined : t('search.distanceNeedsPosition')}>
            <select id="f-radius" value={radius ?? ''} onChange={(e) => setParam('radius', e.target.value)} disabled={!pos.pos}>
              <option value="">{t('search.anyDistance')}</option>
              {[500, 1000, 2000, 5000, 10000].map((m) => <option key={m} value={m}>{m < 1000 ? `${m} m` : `${m / 1000} km`}</option>)}
            </select>
          </Field>
          <Field id="f-price" label={t('search.maxPrice')} hint={t('search.priceHint')}>
            <input id="f-price" type="number" min={0} step={500} inputMode="numeric" value={maxPrice ?? ''} onChange={(e) => setParam('price', e.target.value)} />
          </Field>
          {!pos.pos && <button className="btn" onClick={() => void pos.request()}><Icon name="navigation" size={18} />{t('home.useMyPosition')}</button>}
          {pos.status === 'denied' && <p className="muted" role="alert">{t('geo.denied')}</p>}
        </div>
      </details>

      <div className="row">
        <Link to={`/carte?${new URLSearchParams({ ...(category ? { cat: category } : {}), ...(q ? { q } : {}) }).toString()}`} className="btn small"><Icon name="map" size={16} />{t('search.seeOnMap')}</Link>
      </div>

      {!res.loading && rows.length > 0 && (
        <p className="muted" aria-live="polite"><strong>{t('search.count', { count: rows[0].total_count ?? rows.length })}</strong></p>
      )}
      {res.stale && <StaleNotice savedAt={res.savedAt} />}
      {res.error && <ErrorBox error={res.error} onRetry={res.reload} />}
      {rows.length > 0 && (
        <ul className="list" aria-live="polite">
          {cards}
        </ul>
      )}
      {res.loading && <Loading />}
      {!res.loading && !res.error && rows.length === 0 && (
        <div className="stack">
          <Empty>{emptyCategory ? t('search.emptyCategory') : q ? t('search.emptyFor', { q }) : t('search.empty')}</Empty>
          <p className="muted">{t('search.emptyHelp')}</p>
          <div className="row">
            {(q || category || commune || neighborhood || onlyOpen) && <Link className="btn small" to="/recherche">{t('search.reset')}</Link>}
            <Link className="btn small" to="/contribuer"><Icon name="plus" size={16} />{t('search.proposePlace')}</Link>
            {/taxi|bus|car rapide|ndiaga|transport/i.test(q) && <Link className="btn small" to="/transports">{t('nav.transport')}</Link>}
          </div>
        </div>
      )}
      <p className="muted small">{t('search.note')}</p>
      {hasMore && !res.loading && (
        <button className="btn" onClick={() => { setAcc(rows); setPage((p) => p + 1) }}>{t('search.loadMore')}</button>
      )}
    </div>
  )
}
