import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { anonId } from '../lib/analytics'
import { supabase } from '../lib/supabase'

/**
 * « Ces informations sont-elles exactes ? » — l'avis des visiteurs alimente la vérification automatique :
 * 3 confirmations d'appareils différents suffisent pour le badge « Vérifié », sans intervention de l'administrateur.
 */
export function ConfirmPlace({ establishmentId, onNo }: { establishmentId: string; onNo: () => void }) {
  const { t } = useTranslation()
  const key = `sd:confirm:${establishmentId}`
  const [done, setDone] = useState<boolean | null>(() => { try { const v = localStorage.getItem(key); return v == null ? null : v === '1' } catch { return null } })
  const [counts, setCounts] = useState<{ yes: number; no: number } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    let live = true
    supabase.rpc('confirmation_counts', { p_est: establishmentId }).then(({ data }) => {
      const r = (data as { yes: number; no: number }[] | null)?.[0]
      if (live && r) setCounts({ yes: Number(r.yes), no: Number(r.no) })
    })
    return () => { live = false }
  }, [establishmentId, done])

  async function vote(ok: boolean) {
    setError('')
    if (!supabase) return
    const { error: e } = await supabase.rpc('confirm_place', { p_est: establishmentId, p_ok: ok, p_anon: anonId() ?? crypto.randomUUID() })
    if (e) { setError(/Trop d/.test(e.message) ? e.message : t('state.error')); return }
    try { localStorage.setItem(key, ok ? '1' : '0') } catch { /* stockage indisponible */ }
    setDone(ok)
    if (!ok) onNo()
  }

  return (
    <section className="card stack" aria-labelledby="h-confirm">
      <h2 id="h-confirm">{t('trust.question')}</h2>
      {done != null ? <p className="muted">{t('trust.thanks')}</p> : (
        <div className="row">
          <button className="btn primary" onClick={() => void vote(true)}>{t('trust.yes')}</button>
          <button className="btn" onClick={() => void vote(false)}>{t('trust.no')}</button>
        </div>
      )}
      {counts && (counts.yes > 0 || counts.no > 0) && <p className="muted small">{t('trust.counts', counts)}</p>}
      {error && <p className="muted" role="alert">{error}</p>}
      <details>
        <summary className="muted small">{t('trust.howTitle')}</summary>
        <p className="muted small">{t('trust.how')}</p>
      </details>
    </section>
  )
}
