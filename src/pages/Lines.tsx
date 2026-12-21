import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BackendMissing, Empty, ErrorBox, Loading, Notice } from '../components/Ui'
import { useAsync, useDebounced } from '../lib/hooks'
import { listLines, NETWORKS, type LineRow, type Network } from '../lib/transit'

/** Regroupe l'aller et le retour d'une même ligne (même réseau, même numéro, mêmes terminus) en une seule entrée. */
export function mergeDirections(rows: LineRow[]): (LineRow & { bothWays: boolean })[] {
  const out = new Map<string, LineRow & { bothWays: boolean }>()
  for (const l of rows) {
    const ends = [l.terminus_a ?? '', l.terminus_b ?? ''].map(norm).sort().join('|')
    const key = `${l.network}:${norm(l.code)}:${ends}`
    const prev = out.get(key)
    if (!prev) { out.set(key, { ...l, bothWays: false }); continue }
    // On garde l'entrée qui a le plus d'arrêts renseignés.
    const keep = l.via.length > prev.via.length ? { ...l } : { ...prev }
    out.set(key, { ...keep, bothWays: true })
  }
  return [...out.values()]
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Annuaire des lignes (AFTU, Dem Dikk, TER, BRT) : terminus et arrêts tels que les donnent les sources. */
export function LinesPage() {
  const { t } = useTranslation()
  const [net, setNet] = useState<Network | 'all'>('all')
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const res = useAsync(listLines, [])
  const rows = mergeDirections(res.data ?? []).filter((l) => (net === 'all' || l.network === net)
    && (!dq.trim() || norm([l.code, l.name, l.terminus_a, l.terminus_b, ...l.via].filter(Boolean).join(' ')).includes(norm(dq))))

  return (
    <div className="stack">
      <BackendMissing />
      <h1>{t('lines.title')}</h1>
      <p className="muted">{t('lines.intro')}</p>
      <Notice kind="warn">{t('transport.disclaimer')}</Notice>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('lines.search')} aria-label={t('lines.search')} />
      <div className="row" role="group" aria-label={t('lines.network')}>
        {(['all', ...NETWORKS] as const).map((n) => (
          <button key={n} className={`btn small ${net === n ? 'primary' : ''}`} aria-pressed={net === n} onClick={() => setNet(n)}>{n === 'all' ? t('lines.all') : t(`trip.network.${n}`)}</button>
        ))}
      </div>
      {res.loading ? <Loading /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : rows.length === 0 ? <Empty>{t('lines.empty')}</Empty> : (
        <ul className="list">{rows.map((l) => <LineItem key={l.id} l={l} />)}</ul>
      )}
    </div>
  )
}

function LineItem({ l }: { l: LineRow & { bothWays?: boolean } }) {
  const { t } = useTranslation()
  return (
    <li className="item">
      <span className="title"><span className="badge">{t(`trip.network.${l.network}`)}</span> {t('trip.line')} {l.code}</span>
      <span>{l.terminus_a && l.terminus_a === l.terminus_b ? t('lines.sameEnds', { name: l.terminus_a }) : [l.terminus_a, l.terminus_b].filter(Boolean).join(' ⇄ ') || l.name}</span>
      {l.bothWays && <span className="muted small">{t('lines.bothWays')}</span>}
      {l.via.length > 0 && (
        <details>
          <summary>{t('lines.stops', { n: l.via.length })}</summary>
          <p className="muted">{l.via.join(' → ')}</p>
        </details>
      )}
      <span className="muted small">
        {l.verification === 'verified' ? t('verification.verified') : t('verification.unverified')} ·{' '}
        {l.source_url ? <a href={l.source_url} target="_blank" rel="noopener noreferrer">{t('lines.source')}</a> : l.source}
      </span>
    </li>
  )
}
