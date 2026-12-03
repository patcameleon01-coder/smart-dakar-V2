import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { anonId } from '../lib/analytics'
import { supabase } from '../lib/supabase'
import { formatDate } from '../lib/format'

export interface RatingSummary { avg: number | null; count: number; comments: { stars: number; comment: string; at: string }[] }

/** Note moyenne affichée à partir de ce nombre de notes, pour éviter qu'un seul avis fasse la réputation d'un lieu. */
export const MIN_RATINGS = 3

export function Stars({ value, label }: { value: number; label: string }) {
  const full = Math.round(value)
  return <span className="stars" role="img" aria-label={label}>{'★'.repeat(full)}<span className="muted">{'★'.repeat(5 - full)}</span></span>
}

/** Avis des visiteurs : une note de 1 à 5 par appareil (modifiable) et un commentaire facultatif, publié après modération. */
export function RatePlace({ establishmentId }: { establishmentId: string }) {
  const { t, i18n } = useTranslation()
  const key = `sd:rating:${establishmentId}`
  const [mine, setMine] = useState<number | null>(() => { try { const v = localStorage.getItem(key); return v ? Number(v) : null } catch { return null } })
  const [stars, setStars] = useState<number>(mine ?? 0)
  const [comment, setComment] = useState('')
  const [editing, setEditing] = useState(mine == null)
  const [sum, setSum] = useState<RatingSummary | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let live = true
    supabase.rpc('rating_summary', { p_est: establishmentId }).then(({ data }) => {
      if (live && data) { const d = data as RatingSummary; setSum({ avg: d.avg == null ? null : Number(d.avg), count: Number(d.count), comments: d.comments ?? [] }) }
    })
    return () => { live = false }
  }, [establishmentId, mine])

  async function send() {
    setMsg('')
    if (!supabase || stars < 1) return
    setBusy(true)
    const { error } = await supabase.rpc('rate_place', { p_est: establishmentId, p_stars: stars, p_comment: comment.trim() || null, p_anon: anonId() ?? crypto.randomUUID() })
    setBusy(false)
    if (error) { setMsg(/Trop d|trop long/.test(error.message) ? error.message : t('state.error')); return }
    try { localStorage.setItem(key, String(stars)) } catch { /* stockage indisponible */ }
    setMine(stars); setEditing(false)
    setMsg(comment.trim() ? t('rating.thanksComment') : t('rating.thanks'))
    setComment('')
  }

  const showAvg = sum && sum.count >= MIN_RATINGS && sum.avg != null
  return (
    <section className="card stack" aria-labelledby="h-rating">
      <h2 id="h-rating">{t('rating.title')}</h2>
      {showAvg ? (
        <p><Stars value={sum.avg!} label={t('rating.avgLabel', { avg: sum.avg })} /> <strong>{sum.avg!.toLocaleString(i18n.language)}</strong> <span className="muted small">· {t('rating.count', { count: sum.count })}</span></p>
      ) : sum && sum.count > 0 ? <p className="muted small">{t('rating.few', { count: sum.count, min: MIN_RATINGS })}</p> : <p className="muted small">{t('rating.none')}</p>}

      {editing ? (
        <div className="stack">
          <div className="row" role="radiogroup" aria-label={t('rating.yourRating')}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={t('rating.starN', { count: n })}
                className={`btn small star-btn ${n <= stars ? 'primary' : ''}`} onClick={() => setStars(n)}>★</button>
            ))}
          </div>
          <label className="stack small" htmlFor="rate-c">
            <span className="muted">{t('rating.commentLabel')}</span>
            <textarea id="rate-c" maxLength={280} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('rating.commentPh')} />
          </label>
          <div className="row">
            <button className="btn primary" disabled={stars < 1 || busy} onClick={() => void send()}>{t('rating.send')}</button>
            {mine != null && <button className="btn" onClick={() => { setEditing(false); setStars(mine) }}>{t('rating.cancel')}</button>}
          </div>
          <p className="muted small">{t('rating.rule')}</p>
        </div>
      ) : (
        <p className="muted small">{t('rating.yours', { count: mine ?? 0 })} <button className="btn small" onClick={() => setEditing(true)}>{t('rating.change')}</button></p>
      )}
      {msg && <p className="muted" role="status">{msg}</p>}

      {sum && sum.comments.length > 0 && (
        <ul className="list">
          {sum.comments.map((c, i) => (
            <li key={i} className="stack">
              <span><Stars value={c.stars} label={t('rating.starN', { count: c.stars })} /> <span className="muted small">· {formatDate(c.at, i18n.language)}</span></span>
              <span>{c.comment}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
