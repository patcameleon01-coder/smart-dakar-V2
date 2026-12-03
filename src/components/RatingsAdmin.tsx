import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Empty, ErrorBox, Loading, Notice } from './Ui'
import { Stars } from './RatePlace'
import { requireSupabase } from '../lib/supabase'
import { useAsync } from '../lib/hooks'
import { formatDate } from '../lib/format'

type St = 'open' | 'accepted' | 'rejected'
interface Row { establishment_id: string; anon_id: string; name: string; slug: string; stars: number; comment: string; created_at: string }

/** Relecture des commentaires laissés avec les notes (modérateurs et administrateurs). */
export function RatingsAdmin() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState<St>('open')
  const [msg, setMsg] = useState<string | null>(null)
  const res = useAsync(async () => {
    const { data, error } = await requireSupabase().rpc('ratings_for_moderation', { p_status: status })
    if (error) throw error
    return (data ?? []) as Row[]
  }, [status])

  async function act(r: Row, s: St) {
    setMsg(null)
    const { error } = await requireSupabase().rpc('moderate_rating', { p_est: r.establishment_id, p_anon: r.anon_id, p_status: s })
    if (error) setMsg(error.message); else res.reload()
  }

  return (
    <div className="stack">
      <div className="row" role="tablist">
        {(['open', 'accepted', 'rejected'] as St[]).map((s) => (
          <button key={s} role="tab" aria-selected={status === s} className={`btn small ${status === s ? 'primary' : ''}`} onClick={() => setStatus(s)}>{t(`rating.status.${s}`)}</button>
        ))}
      </div>
      {msg && <Notice kind="bad">{msg}</Notice>}
      {res.loading ? <Loading /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : !res.data?.length ? <Empty>{t('rating.adminNone')}</Empty> : (
        <ul className="list">
          {res.data.map((r) => (
            <li key={r.establishment_id + r.anon_id} className="card stack">
              <span><Link to={`/lieu/${r.slug}`}>{r.name}</Link> · <Stars value={r.stars} label={t('rating.starN', { count: r.stars })} /> <span className="muted small">· {formatDate(r.created_at, i18n.language)}</span></span>
              <p>{r.comment}</p>
              <div className="row">
                {status !== 'accepted' && <button className="btn primary small" onClick={() => void act(r, 'accepted')}>{t('rating.accept')}</button>}
                {status !== 'rejected' && <button className="btn small" onClick={() => void act(r, 'rejected')}>{t('rating.reject')}</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
