import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Empty, ErrorBox, Loading, Notice } from './Ui'
import { useCategoryLabel } from './CategoryGrid'
import * as api from '../lib/api'
import { useAsync, useDebounced, useLoaded } from '../lib/hooks'

const PAGE = 25

/** File de validation : fiches publiées mais non vérifiées, les plus complètes d'abord (les plus rapides à contrôler). */
export function ValidationAdmin() {
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const { categories } = useCategoryLabel()
  const communes = useLoaded(api.listCommunes, [])
  const sources = useAsync(api.adminListSources, [])

  const [cat, setCat] = useState('')
  const [commune, setCommune] = useState('')
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const [src, setSrc] = useState('')
  const [page, setPage] = useState(0)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { setPage(0); setPicked(new Set()); setConfirming(false) }, [cat, commune, dq])

  const queue = useAsync(() => api.adminValidationQueue({ cat, commune, q: dq, page, pageSize: PAGE }), [cat, commune, dq, page])
  const rows = queue.data ?? []
  const total = rows[0]?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE))
  const tops = categories.filter((c) => !c.parent_id)
  const allPicked = rows.length > 0 && rows.every((r) => picked.has(r.id))
  const srcName = useMemo(() => sources.data?.find((s) => s.id === src)?.name ?? '', [sources.data, src])

  const T = en
    ? { title: 'Validation queue', rule: 'Verify only after checking the listing against the chosen source. Most complete listings come first.', all: 'All categories', allC: 'All communes', search: 'Search a name', source: 'Source used for the check', pickSource: 'Choose a source', left: 'to validate', selectPage: 'Select page', verifySel: 'Verify selection', confirm: 'Confirm', cancel: 'Cancel', verify: 'Verify', archive: 'Archive', closed: 'Closed', none: 'Nothing left to validate here.', prev: 'Previous', next: 'Next', done: 'verified', fail: 'Action failed. Check your role and try again.', missing: 'missing', web: 'Search web', map: 'Map', conf: 'Verify {n} listings against "{s}"?' }
    : { title: 'File de validation', rule: 'Ne vérifiez qu\'après avoir contrôlé la fiche auprès de la source choisie. Les fiches les plus complètes passent en premier.', all: 'Toutes catégories', allC: 'Toutes communes', search: 'Rechercher un nom', source: 'Source utilisée pour le contrôle', pickSource: 'Choisir une source', left: 'à valider', selectPage: 'Sélectionner la page', verifySel: 'Vérifier la sélection', confirm: 'Confirmer', cancel: 'Annuler', verify: 'Vérifier', archive: 'Archiver', closed: 'Fermé', none: 'Plus rien à valider ici.', prev: 'Précédent', next: 'Suivant', done: 'vérifiée(s)', fail: 'Action impossible. Vérifiez votre rôle puis réessayez.', missing: 'manque', web: 'Chercher sur le web', map: 'Carte', conf: 'Vérifier {n} fiches avec la source « {s} » ?' }

  async function run(job: () => Promise<unknown>, okText: string) {
    setBusy(true)
    try { await job(); setMsg({ kind: 'ok', text: okText }); setPicked(new Set()); setConfirming(false); queue.reload() }
    catch { setMsg({ kind: 'bad', text: T.fail }) }
    finally { setBusy(false) }
  }
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const togglePage = () => setPicked(allPicked ? new Set() : new Set(rows.map((r) => r.id)))
  const missingOf = (r: api.ValidationRow) => [!r.address && (en ? 'address' : 'adresse'), !r.phone && (en ? 'phone' : 'téléphone'), !r.website && 'web'].filter(Boolean).join(', ')

  return (
    <div className="stack">
      <h2>{T.title}</h2>
      <p className="muted">{T.rule}</p>
      <div className="row">
        <select aria-label={T.all} value={cat} onChange={(e) => setCat(e.target.value)} style={{ width: 'auto' }}>
          <option value="">{T.all}</option>
          {tops.map((c) => <option key={c.slug} value={c.slug}>{en ? c.name_en : c.name_fr}</option>)}
        </select>
        <select aria-label={T.allC} value={commune} onChange={(e) => setCommune(e.target.value)} style={{ width: 'auto' }}>
          <option value="">{T.allC}</option>
          {(communes.data ?? []).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} aria-label={T.search} style={{ width: 'auto', flex: '1 1 160px' }} />
      </div>
      <div className="row">
        <select aria-label={T.source} value={src} onChange={(e) => { setSrc(e.target.value); setConfirming(false) }} style={{ width: 'auto' }}>
          <option value="">{T.pickSource}</option>
          {sources.data?.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.trust_level}/5)</option>)}
        </select>
        <span className="badge">{total} {T.left}</span>
      </div>

      {msg && <Notice kind={msg.kind === 'ok' ? undefined : 'bad'}>{msg.text}</Notice>}

      <div className="row">
        <button className="btn small" onClick={togglePage} disabled={!rows.length}>{T.selectPage}</button>
        {!confirming
          ? <button className="btn small primary" disabled={!src || picked.size === 0 || busy} onClick={() => setConfirming(true)}>{T.verifySel} ({picked.size})</button>
          : (
            <>
              <span className="muted">{T.conf.replace('{n}', String(picked.size)).replace('{s}', srcName)}</span>
              <button className="btn small primary" disabled={busy} onClick={() => void run(async () => { const n = await api.adminVerifyMany([...picked], src); setMsg({ kind: 'ok', text: `${n} ${T.done}` }) }, '')}>{T.confirm}</button>
              <button className="btn small" onClick={() => setConfirming(false)}>{T.cancel}</button>
            </>
          )}
      </div>

      {queue.loading ? <Loading /> : queue.error ? <ErrorBox error={queue.error} onRetry={queue.reload} /> : !rows.length ? <Empty>{T.none}</Empty> : (
        <ul className="list">
          {rows.map((r) => (
            <li key={r.id} className="item">
              <label className="row" style={{ cursor: 'pointer' }}>
                <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} style={{ width: 22, minHeight: 22 }} aria-label={r.name} />
                <span className="title">{r.name}</span>
              </label>
              <span className="muted">{[r.category_name, r.neighborhood, r.commune].filter(Boolean).join(' · ')}</span>
              <span className="muted">{[r.address, r.phone, r.website].filter(Boolean).join(' · ') || '—'}{missingOf(r) ? ` · ${T.missing} : ${missingOf(r)}` : ''}</span>
              <div className="row">
                <button className="btn small primary" disabled={!src || busy} onClick={() => void run(() => api.adminVerify(r.id, src), `${r.name} : ${T.done}`)}>{T.verify}</button>
                <button className="btn small" disabled={busy} onClick={() => void run(() => api.adminSetStatus(r.id, 'archived'), `${r.name} : ${T.archive}`)}>{T.archive}</button>
                <button className="btn small" disabled={busy} onClick={() => void run(() => api.adminSetStatus(r.id, 'closed'), `${r.name} : ${T.closed}`)}>{T.closed}</button>
                <a className="btn small" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent([r.name, r.commune, 'Dakar'].filter(Boolean).join(' '))}`}>{T.web}</a>
                {r.lat != null && r.lng != null && <a className="btn small" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=19/${r.lat}/${r.lng}`}>{T.map}</a>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="row spread">
        <button className="btn small" disabled={page === 0} onClick={() => setPage(page - 1)}>{T.prev}</button>
        <span className="muted">{page + 1} / {pages}</span>
        <button className="btn small" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{T.next}</button>
      </div>
    </div>
  )
}
