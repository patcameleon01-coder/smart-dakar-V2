import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { requireSupabase } from '../lib/supabase'
import { useLoaded } from '../lib/hooks'
import { Empty, ErrorBox, Loading } from './Ui'

interface Hold { id: string; slug: string; name: string; category_slug: string; neighborhood: string | null; commune: string | null; phone: string | null; payment_hold_at: string | null }

async function listHolds(): Promise<{ data: Hold[]; stale: false }> {
  const { data, error } = await requireSupabase().rpc('admin_payment_holds')
  if (error) throw error
  return { data: (data ?? []) as Hold[], stale: false }
}

/** Fiches commerciales en suspens : invisibles du public tant que l'administrateur n'a pas enregistré le paiement. */
export function PaymentHoldsAdmin() {
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const r = useLoaded(listHolds, [])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const list: Hold[] = r.data ?? []
  const cats = useMemo(() => [...new Set(list.map((h) => h.category_slug))].sort(), [list])
  const shown = list.filter((h) => (!cat || h.category_slug === cat) && (!q || h.name.toLowerCase().includes(q.toLowerCase())))

  async function release(h: Hold) {
    const note = window.prompt(en ? `Payment reference for « ${h.name} » (Wave, Orange Money, receipt…)` : `Référence du paiement pour « ${h.name} » (Wave, Orange Money, reçu…)`)
    if (note === null) return
    setBusy(h.id); setMsg(null)
    const { error } = await requireSupabase().rpc('release_payment_hold', { p_id: h.id, p_note: note || null })
    setBusy(null)
    if (error) return setMsg(error.message)
    setMsg(en ? `« ${h.name} » is now published.` : `« ${h.name} » est maintenant publiée.`)
    r.reload()
  }

  if (r.loading) return <Loading />
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />
  return (
    <section className="stack">
      <h2>{en ? 'Awaiting payment' : 'En attente de paiement'} ({list.length})</h2>
      <p className="muted">{en
        ? 'These listings are hidden from the public. Publish one once its payment is received; the action is logged in the audit trail.'
        : 'Ces fiches sont invisibles du public. Publiez-en une quand son paiement est reçu ; l’action est inscrite au journal d’audit.'}</p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={en ? 'Search a name' : 'Rechercher un nom'} aria-label={en ? 'Search a name' : 'Rechercher un nom'} />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={en ? 'Category' : 'Catégorie'}>
          <option value="">{en ? 'All categories' : 'Toutes les catégories'}</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {msg && <div className="banner" role="status">{msg}</div>}
      {shown.length === 0 ? <Empty>{en ? 'No listing awaiting payment.' : 'Aucune fiche en attente de paiement.'}</Empty> : (
        <ul className="list">
          {shown.map((h) => (
            <li key={h.id} className="item">
              <div className="row spread">
                <span className="title">{h.name}</span>
                <button className="btn small primary" disabled={busy === h.id} onClick={() => void release(h)}>{en ? 'Paid → publish' : 'Paiement reçu → publier'}</button>
              </div>
              <div className="muted">{[h.category_slug, h.neighborhood, h.commune, h.phone].filter(Boolean).join(' · ')}</div>
              <Link to={`/lieu/${h.slug}`} className="muted">{en ? 'Open listing' : 'Voir la fiche'}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
