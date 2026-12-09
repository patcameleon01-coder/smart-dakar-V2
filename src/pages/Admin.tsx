import { TrustAdmin } from '../components/TrustAdmin'
import { DutyAdmin } from '../components/DutyAdmin'
import { PaymentHoldsAdmin } from '../components/PaymentHoldsAdmin'
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Empty, ErrorBox, Field, Loading, Notice } from '../components/Ui'
import * as api from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate, formatXof } from '../lib/format'
import { useAsync } from '../lib/hooks'
import { UsageStats } from '../components/UsageStats'
import { HomeTilesAdmin } from '../components/HomeTilesAdmin'
import { TopPlacesAdmin } from '../components/TopPlacesAdmin'
import { AdsAdmin } from '../components/AdsAdmin'
import { TransitAdmin } from '../components/TransitAdmin'
import { PhotosAdmin } from '../components/PhotosAdmin'
import { ValidationAdmin } from '../components/ValidationAdmin'
import { RatingsAdmin } from '../components/RatingsAdmin'

type Tab = 'tocheck' | 'stats' | 'reports' | 'proposals' | 'listings' | 'validation' | 'quality' | 'export' | 'usage' | 'ads' | 'transit' | 'payments' | 'proaccounts' | 'roles' | 'audit' | 'photos' | 'ratings' | 'deleted' | 'holds' | 'duty' | 'top' | 'hometiles'

/**
 * Les boutons visibles ici ne sont qu'un confort d'interface.
 * La protection réelle est côté serveur : RLS + fonctions SECURITY DEFINER vérifient le rôle à chaque appel.
 */
export function AdminPage() {
  const { t, i18n } = useTranslation()
  const { user, loading, isStaff, isAdmin } = useAuth()
  const [tab, setTab] = useState<Tab>('tocheck')
  if (loading) return <Loading />
  if (!user) return <Navigate to="/connexion" state={{ from: '/admin' }} replace />
  if (!isStaff) return <Notice kind="bad">{t('admin.forbidden')}</Notice>

  const tabs: Tab[] = ['tocheck', 'reports', 'stats', 'proposals', 'listings', 'validation', 'photos', 'ratings', 'quality', 'export', ...(isAdmin ? (['top', 'hometiles', 'holds', 'duty', 'usage', 'ads', 'transit', 'payments', 'proaccounts', 'roles', 'audit', 'deleted'] as Tab[]) : [])]
  return (
    <div className="stack">
      <h1>{t('admin.title')}</h1>
      <div className="tabs" role="tablist" aria-label={t('admin.title')}>
        {tabs.map((k) => <button key={k} role="tab" aria-selected={tab === k} className={`btn small ${tab === k ? 'primary' : ''}`} onClick={() => setTab(k)}>{k === 'tocheck' ? (i18n.language === 'en' ? 'To check' : 'À vérifier') : k === 'photos' ? t('photos.tab') : k === 'ratings' ? t('rating.adminTab') : k === 'top' ? (i18n.language === 'en' ? 'Most visited' : 'Fiches les plus visitées') : k === 'hometiles' ? (i18n.language === 'en' ? 'Home: transport tiles' : 'Accueil : vignettes transport') : k === 'usage' ? (i18n.language === 'en' ? 'Usage' : 'Fréquentation') : k === 'ads' ? (i18n.language === 'en' ? 'Ads' : 'Publicités') : k === 'transit' ? (i18n.language === 'en' ? 'Transport' : 'Transports') : k === 'validation' ? (i18n.language === 'en' ? 'Validation' : 'Validation') : k === 'deleted' ? (i18n.language === 'en' ? 'Deleted' : 'Supprimées') : k === 'duty' ? (i18n.language === 'en' ? 'On-duty pharmacies' : 'Gardes') : k === 'holds' ? (i18n.language === 'en' ? 'Awaiting payment' : 'En attente de paiement') : t(`admin.tabs.${k}`)}</button>)}
      </div>
      <div role="tabpanel">
        {tab === 'tocheck' && <TrustAdmin />}
        {tab === 'stats' && <Stats />}
        {tab === 'reports' && <Reports staffId={user.id} />}
        {tab === 'proposals' && <Proposals staffId={user.id} />}
        {tab === 'listings' && <Listings />}
        {tab === 'validation' && <ValidationAdmin />}
        {tab === 'photos' && <PhotosAdmin />}
        {tab === 'ratings' && <RatingsAdmin />}
        {tab === 'quality' && <Quality />}
        {tab === 'export' && <Export />}
        {tab === 'usage' && isAdmin && <UsageStats />}
        {tab === 'top' && isAdmin && <TopPlacesAdmin />}
        {tab === 'hometiles' && isAdmin && <HomeTilesAdmin />}
        {tab === 'ads' && isAdmin && <AdsAdmin />}
        {tab === 'transit' && isAdmin && <TransitAdmin />}
        {tab === 'payments' && isAdmin && <Payments />}
        {tab === 'proaccounts' && isAdmin && <ProAccounts />}
        {tab === 'roles' && isAdmin && <Roles />}
        {tab === 'audit' && isAdmin && <Audit />}
        {tab === 'deleted' && isAdmin && <DeletedAdmin />}
        {tab === 'holds' && isAdmin && <PaymentHoldsAdmin />}
        {tab === 'duty' && isAdmin && <DutyAdmin />}
      </div>
    </div>
  )
}

function Stats() {
  const { t } = useTranslation()
  const s = useAsync(api.adminStats, [])
  if (s.loading) return <Loading />
  if (s.error || !s.data) return <ErrorBox error={s.error ?? new Error('x')} onRetry={s.reload} />
  const rows: [string, number][] = [['published', s.data.published], ['drafts', s.data.drafts], ['verified', s.data.verified], ['openReports', s.data.openReports], ['openProposals', s.data.openProposals]]
  return <dl className="kv card">{rows.map(([k, v]) => (<><dt key={k}>{t(`admin.stats.${k}`)}</dt><dd key={k + 'v'}><strong>{v}</strong></dd></>))}</dl>
}

function Reports({ staffId }: { staffId: string }) {
  const { t, i18n } = useTranslation()
  const r = useAsync(api.adminListReports, [])
  const [notes, setNotes] = useState<Record<string, string>>({})
  if (r.loading) return <Loading />
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />
  if (!r.data?.length) return <Empty>{t('admin.none')}</Empty>
  const act = async (id: string, s: 'accepted' | 'rejected' | 'in_review') => { await api.adminResolveReport(id, s, notes[id] ?? '', staffId); r.reload() }
  return (
    <ul className="list">{r.data.map((x) => (
      <li key={x.id} className="item">
        <div className="row spread"><span className="title">{t(`report.types.${x.type}`)}</span><span className="muted">{formatDate(x.created_at, i18n.language)}</span></div>
        <p style={{ margin: 0 }}>{x.message}</p>
        <Field id={`n-${x.id}`} label={t('admin.note')}><input id={`n-${x.id}`} value={notes[x.id] ?? ''} onChange={(e) => setNotes((p) => ({ ...p, [x.id]: e.target.value }))} /></Field>
        <div className="row">
          <button className="btn small" onClick={() => void act(x.id, 'in_review')}>{t('workflow.in_review')}</button>
          <button className="btn small primary" onClick={() => void act(x.id, 'accepted')}>{t('admin.accept')}</button>
          <button className="btn small danger" onClick={() => void act(x.id, 'rejected')}>{t('admin.reject')}</button>
        </div>
      </li>
    ))}</ul>
  )
}

function Proposals({ staffId }: { staffId: string }) {
  const { t } = useTranslation()
  const p = useAsync(api.adminListProposals, [])
  const [err, setErr] = useState(false)
  if (p.loading) return <Loading />
  if (p.error) return <ErrorBox error={p.error} onRetry={p.reload} />
  if (!p.data?.length) return <Empty>{t('admin.none')}</Empty>
  return (
    <div className="stack">
      {err && <Notice kind="bad">{t('state.error')}</Notice>}
      <ul className="list">{p.data.map((x) => (
        <li key={x.id} className="item">
          <span className="title">{String(x.payload.name ?? t('contribute.correction'))}{x.establishment_id ? ` (${t('contribute.correction')})` : ` (${t('admin.newListing')})`}</span>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.85rem' }}>{JSON.stringify(x.payload, null, 2)}</pre>
          <div className="row">
            <button className="btn small primary" onClick={() => api.adminApproveProposal(x.id, '').then(p.reload, () => setErr(true))}>{t('admin.accept')}</button>
            <button className="btn small danger" onClick={() => api.adminRejectProposal(x.id, '', staffId).then(p.reload, () => setErr(true))}>{t('admin.reject')}</button>
          </div>
        </li>
      ))}</ul>
    </div>
  )
}

function Listings() {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<'draft' | 'unverified' | 'all'>('draft')
  const l = useAsync(() => api.adminListEstablishments(filter), [filter])
  const sources = useAsync(api.adminListSources, [])
  const [src, setSrc] = useState('')
  const [err, setErr] = useState(false)
  const run = (p: Promise<void>) => p.then(() => { setErr(false); l.reload() }, () => setErr(true))
  return (
    <div className="stack">
      <div className="row">
        <select aria-label={t('admin.filter')} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} style={{ width: 'auto' }}>
          <option value="draft">{t('admin.filters.draft')}</option><option value="unverified">{t('admin.filters.unverified')}</option><option value="all">{t('admin.filters.all')}</option>
        </select>
        <select aria-label={t('detail.source')} value={src} onChange={(e) => setSrc(e.target.value)} style={{ width: 'auto' }}>
          <option value="">{t('admin.pickSource')}</option>{sources.data?.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.trust_level}/5)</option>)}
        </select>
      </div>
      <p className="muted">{t('admin.verifyRule')}</p>
      {err && <Notice kind="bad">{t('state.error')}</Notice>}
      {l.loading ? <Loading /> : l.error ? <ErrorBox error={l.error} onRetry={l.reload} /> : !l.data?.length ? <Empty>{t('admin.none')}</Empty> : (
        <ul className="list">{l.data.map((e) => (
          <li key={e.id} className="item">
            <span className="title">{e.name}</span>
            <span className="muted">{t(`status.${e.status}`)} · {t(`verification.${e.verification}`)} · {e.commune ?? t('common.unknown')}</span>
            <div className="row">
              {e.status !== 'published' && <button className="btn small primary" onClick={() => void run(api.adminSetStatus(e.id, 'published'))}>{t('admin.publish')}</button>}
              {e.status === 'published' && <button className="btn small" onClick={() => void run(api.adminSetStatus(e.id, 'archived'))}>{t('admin.archive')}</button>}
              <button className="btn small" onClick={() => void run(api.adminSetStatus(e.id, 'closed'))}>{t('admin.markClosed')}</button>
              <button className="btn small" disabled={!src} onClick={() => void run(api.adminVerify(e.id, src))}>{t('admin.verify')}</button>
              <button className="btn small" onClick={() => void run(api.adminSetFeatured(e.id, true))}>{t('admin.feature')}</button>
            </div>
          </li>
        ))}</ul>
      )}
    </div>
  )
}

function Quality() {
  const { t } = useTranslation()
  const q = useAsync(api.adminQuality, [])
  if (q.loading) return <Loading />
  if (q.error) return <ErrorBox error={q.error} onRetry={q.reload} />
  if (!q.data?.length) return <Empty>{t('admin.none')}</Empty>
  return (
    <ul className="list">{q.data.map((e) => (
      <li key={e.id} className="item"><span className="title">{e.name}</span><span className="muted">{t('admin.missing')} : {e.missing.map((m) => t(`admin.fields.${m}`)).join(', ')}</span></li>
    ))}</ul>
  )
}

function Payments() {
  const { t, i18n } = useTranslation()
  const p = useAsync(api.adminListPayments, [])
  if (p.loading) return <Loading />
  if (p.error) return <ErrorBox error={p.error} onRetry={p.reload} />
  if (!p.data?.length) return <Empty>{t('admin.none')}</Empty>
  return (
    <table className="table"><thead><tr><th>{t('detail.priceDate')}</th><th>{t('detail.priceAmount')}</th><th>{t('pro.provider')}</th><th>{t('pro.state')}</th></tr></thead>
      <tbody>{p.data.map((x) => <tr key={x.id}><td>{formatDate(x.created_at, i18n.language)}</td><td>{formatXof(x.amount_xof, i18n.language)}</td><td>{x.provider} ({x.mode})</td><td>{t(`payment.${x.status}`)}</td></tr>)}</tbody></table>
  )
}

function ProAccounts() {
  const { t, i18n } = useTranslation()
  const l = useAsync(api.adminListProAccounts, [])
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [err, setErr] = useState(false)
  async function act(id: string, ok: boolean) {
    setErr(false)
    try { await (ok ? api.adminApproveProAccount(id, notes[id] ?? '') : api.adminRejectProAccount(id, notes[id] ?? '')); l.reload() } catch { setErr(true) }
  }
  if (l.loading) return <Loading />
  if (l.error) return <ErrorBox error={l.error} onRetry={l.reload} />
  return (
    <div className="stack">
      <p className="muted">{t('admin.proHint')}</p>
      {err && <Notice kind="bad">{t('state.error')}</Notice>}
      {!l.data?.length ? <Empty>{t('admin.none')}</Empty> : (
        <ul className="list">
          {l.data.map((a) => (
            <li key={a.id} className="card stack">
              <div className="row spread"><span className="title">{a.establishments?.name ?? a.establishment_id}</span><span className={`badge ${a.status === 'pending_review' ? 'warn' : ''}`}>{t(`pro.accountStatus.${a.status}`)}</span></div>
              <span className="muted">{a.tier} · {formatDate(a.created_at, i18n.language)}</span>
              {a.status === 'pending_review' && (
                <>
                  <Field id={`pn-${a.id}`} label={t('admin.note')}><input id={`pn-${a.id}`} value={notes[a.id] ?? ''} onChange={(e) => setNotes({ ...notes, [a.id]: e.target.value })} /></Field>
                  <div className="row"><button className="btn primary small" onClick={() => void act(a.id, true)}>{t('admin.validate')}</button><button className="btn danger small" onClick={() => void act(a.id, false)}>{t('admin.reject')}</button></div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Roles() {
  const { t } = useTranslation()
  const r = useAsync(api.adminListRoles, [])
  const [uid, setUid] = useState('')
  const [role, setRole] = useState<'moderator' | 'admin'>('moderator')
  const [err, setErr] = useState(false)
  return (
    <div className="stack">
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); api.adminGrantRole(uid.trim(), role).then(() => { setUid(''); setErr(false); r.reload() }, () => setErr(true)) }}>
        <Field id="ru" label={t('admin.userId')}><input id="ru" value={uid} onChange={(e) => setUid(e.target.value)} required pattern="[0-9a-fA-F-]{36}" /></Field>
        <Field id="rr" label={t('admin.role')}><select id="rr" value={role} onChange={(e) => setRole(e.target.value as typeof role)}><option value="moderator">moderator</option><option value="admin">admin</option></select></Field>
        {err && <Notice kind="bad">{t('state.error')}</Notice>}
        <button className="btn primary">{t('admin.grant')}</button>
      </form>
      {r.loading ? <Loading /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : (
        <ul className="list">{r.data?.map((x) => (
          <li key={x.user_id + x.role} className="item"><div className="row spread"><span><code>{x.user_id}</code> · {x.role}</span>
            <button className="btn small danger" onClick={() => api.adminRevokeRole(x.user_id, x.role).then(r.reload, () => setErr(true))}>{t('admin.revoke')}</button></div></li>
        ))}</ul>
      )}
    </div>
  )
}

function Audit() {
  const { t, i18n } = useTranslation()
  const a = useAsync(api.adminListAudit, [])
  if (a.loading) return <Loading />
  if (a.error) return <ErrorBox error={a.error} onRetry={a.reload} />
  return (
    <table className="table"><thead><tr><th>{t('detail.priceDate')}</th><th>{t('admin.action')}</th><th>{t('admin.entity')}</th><th>{t('admin.actor')}</th></tr></thead>
      <tbody>{a.data?.map((x) => <tr key={x.id}><td>{formatDate(x.at, i18n.language)}</td><td>{x.action}</td><td>{x.entity}</td><td><code>{x.actor_id?.slice(0, 8) ?? 'system'}</code></td></tr>)}</tbody></table>
  )
}

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = name; a.click()
  URL.revokeObjectURL(url)
}

const csvCell = (v: unknown): string => {
  let s = v == null ? '' : typeof v === 'object' ? String((v as { slug?: string }).slug ?? '') : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // neutralise l'injection de formules dans les tableurs
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function Export() {
  const { t } = useTranslation()
  const [n, setN] = useState<number | null>(null)
  const [err, setErr] = useState(false)
  const [cat, setCat] = useState('')
  const cats = useAsync(api.listCategories, [])
  async function run(kind: 'json' | 'csv') {
    setErr(false)
    try {
      const rows = cat ? await api.adminExportGeo(cat) : await api.adminExportPublished()
      setN(rows.length)
      const stamp = new Date().toISOString().slice(0, 10)
      if (kind === 'json') download(`smart-dakar-${stamp}.json`, 'application/json', JSON.stringify(rows, null, 2))
      else {
        const cols = rows.length ? Object.keys(rows[0]) : []
        download(`smart-dakar-${stamp}.csv`, 'text/csv', [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n'))
      }
    } catch { setErr(true) }
  }
  return (
    <div className="card stack">
      <h2>{t('admin.export.title')}</h2>
      <p className="muted">{t('admin.export.help')}</p>
      <Field id="expcat" label={t('admin.export.category', { defaultValue: 'Catégorie (fiabilité A-D incluse)' })}>
        <select id="expcat" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">{t('admin.export.all', { defaultValue: 'Toutes (fiches publiées)' })}</option>
          {cats.data?.data.map((c) => <option key={c.slug} value={c.slug}>{c.slug}</option>)}
        </select>
      </Field>
      <div className="row">
        <button className="btn" onClick={() => void run('json')}>{t('admin.export.json')}</button>
        <button className="btn" onClick={() => void run('csv')}>{t('admin.export.csv')}</button>
      </div>
      {n !== null && <Notice>{t('admin.export.count', { n })}</Notice>}
      {err && <Notice kind="bad">{t('state.error')}</Notice>}
    </div>
  )
}

function DeletedAdmin() {
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const a = useAsync(api.adminListDeleted, [])
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState(false)
  async function restore(id: number) {
    setErr(false); setMsg(null)
    try { setMsg(await api.adminRestoreDeleted(id)); a.reload() } catch { setErr(true) }
  }
  if (a.loading) return <Loading />
  if (a.error) return <ErrorBox error={a.error} onRetry={a.reload} />
  return (
    <div className="stack">
      <p className="muted">{en ? 'Listings removed by clean-ups. Restore puts the listing back as it was.' : 'Fiches supprimées lors des nettoyages. « Restaurer » remet la fiche telle qu’elle était.'}</p>
      {msg && <Notice>{(en ? 'Restored: ' : 'Restaurée : ') + msg}</Notice>}
      {err && <Notice kind="bad">{en ? 'Restore failed (slug already exists?)' : 'Restauration impossible (fiche déjà existante ?)'}</Notice>}
      {a.data?.length === 0 ? <Empty>{en ? 'Nothing deleted yet.' : 'Aucune suppression enregistrée.'}</Empty> : (
        <table className="table"><thead><tr><th>{en ? 'Date' : 'Date'}</th><th>{en ? 'Name' : 'Nom'}</th><th>{en ? 'Category' : 'Catégorie'}</th><th>{en ? 'Status' : 'Statut'}</th><th /></tr></thead>
          <tbody>{a.data?.map((x) => <tr key={x.id}><td>{formatDate(x.deleted_at, i18n.language)}</td><td>{x.name}</td><td>{x.category}</td><td>{x.verification}</td><td><button className="btn small" onClick={() => void restore(x.id)}>{en ? 'Restore' : 'Restaurer'}</button></td></tr>)}</tbody></table>
      )}
    </div>
  )
}
