import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../lib/auth'
import { useLoaded } from '../lib/hooks'
import { requireSupabase } from '../lib/supabase'
import { Empty, ErrorBox, Loading, Notice } from './Ui'

interface Summary { verified: number; community: number; to_check: number; grace_until: string | null; checked: number; found: number; not_found: number; closed: number }
interface Row { id: string; slug: string; name: string; trust_reason: string | null; updated_at: string }

/**
 * Vérification automatique : l'administrateur ne valide plus les fiches une par une.
 * Il ne voit que les fiches signalées ou contestées (« À vérifier ») et règle la période de transition.
 */
export function TrustAdmin() {
  const { i18n } = useTranslation()
  const { isAdmin } = useAuth()
  const en = i18n.language === 'en'
  const sb = requireSupabase()
  const summary = useLoaded(async () => {
    const { data, error } = await sb.rpc('admin_trust_summary')
    if (error) throw error
    const r = (data as Summary[])[0]
    return { data: { verified: Number(r.verified), community: Number(r.community), to_check: Number(r.to_check), grace_until: r.grace_until, checked: Number(r.checked), found: Number(r.found), not_found: Number(r.not_found), closed: Number(r.closed) }, stale: false }
  }, [])
  const queue = useLoaded(async () => {
    const { data, error } = await sb.from('establishments').select('id,slug,name,trust_reason,updated_at')
      .eq('status', 'published').eq('trust', 'to_check').order('updated_at', { ascending: false }).limit(200)
    if (error) throw error
    return { data: data as Row[], stale: false }
  }, [])
  const [grace, setGrace] = useState('')
  const [msg, setMsg] = useState('')

  async function saveGrace(value: string | null) {
    setMsg('')
    const { data, error } = await sb.rpc('admin_set_trust_grace', { p_until: value })
    if (error) { setMsg(error.message); return }
    setMsg(en ? `${data} places recalculated.` : `${data} fiches recalculées.`)
    summary.reload()
  }

  const s = summary.data
  return (
    <div className="stack">
      <Notice>{en
        ? '“Verified” is now computed automatically every night: official source, place managed by its owner, or 3 visitors confirming. You only handle the places below.'
        : '« Vérifié » est calculé automatiquement chaque nuit : source officielle, fiche gérée par l’établissement, ou 3 visiteurs qui confirment. Vous ne traitez plus que les fiches ci-dessous.'}</Notice>
      {summary.loading ? <Loading /> : summary.error ? <ErrorBox error={summary.error} onRetry={summary.reload} /> : s && (
        <div className="row">
          <span className="badge ok">{en ? 'Verified' : 'Vérifiées'} : {s.verified}</span>
          <span className="badge">{en ? 'To confirm' : 'À confirmer'} : {s.community}</span>
          <span className="badge warn">{en ? 'To check' : 'À vérifier'} : {s.to_check}</span>
        </div>
      )}
      {s && (
        <p className="muted">{s.checked === 0
          ? (en ? 'Automatic existence check (Google Maps): waiting for the GOOGLE_PLACES_SERVER_KEY secret in Supabase.' : 'Contrôle automatique d’existence (Google Maps) : en attente du secret GOOGLE_PLACES_SERVER_KEY dans Supabase.')
          : (en ? `Automatic check: ${s.checked} places checked — ${s.found} found, ${s.not_found} not found, ${s.closed} permanently closed.` : `Contrôle automatique : ${s.checked} fiches contrôlées — ${s.found} trouvées, ${s.not_found} introuvables, ${s.closed} fermées définitivement.`)}</p>
      )}

      <h2>{en ? 'Places to check' : 'Fiches à vérifier'}</h2>
      {queue.loading ? <Loading /> : queue.error ? <ErrorBox error={queue.error} onRetry={queue.reload} /> : (queue.data ?? []).length === 0
        ? <Empty>{en ? 'Nothing to check: no reported or disputed place.' : 'Rien à vérifier : aucune fiche signalée ou contestée.'}</Empty>
        : (
          <ul className="list">
            {(queue.data ?? []).map((r) => (
              <li key={r.id} className="item">
                <Link to={`/lieu/${r.slug}`} className="title">{r.name}</Link>
                <div className="muted">{r.trust_reason}</div>
              </li>
            ))}
          </ul>
        )}
      <p className="muted small">{en ? 'Close the related reports in the Reports tab: the place is recalculated immediately.' : 'Traitez les signalements liés dans l’onglet Signalements : la fiche est recalculée aussitôt.'}</p>

      {isAdmin && s && (
        <section className="card stack">
          <h2>{en ? 'Transition period' : 'Période de transition'}</h2>
          <p className="muted">{s.grace_until
            ? (en ? `Places validated in bulk by the team stay “Verified” until ${s.grace_until}.` : `Les fiches validées en lot par l’équipe restent « Vérifiées » jusqu’au ${s.grace_until}.`)
            : (en ? 'No transition: only the automatic rule applies.' : 'Aucune transition : seule la règle automatique s’applique.')}</p>
          <div className="row">
            <input type="date" value={grace} onChange={(e) => setGrace(e.target.value)} aria-label={en ? 'End date' : 'Date de fin'} />
            <button className="btn small" disabled={!grace} onClick={() => void saveGrace(grace)}>{en ? 'Set' : 'Fixer'}</button>
            {s.grace_until && <button className="btn small" onClick={() => void saveGrace(null)}>{en ? 'End now' : 'Terminer maintenant'}</button>}
          </div>
          {msg && <p className="muted" role="status">{msg}</p>}
        </section>
      )}
    </div>
  )
}
