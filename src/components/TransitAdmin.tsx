import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorBox, Loading, Notice } from './Ui'
import { requireSupabase } from '../lib/supabase'
import { useAsync } from '../lib/hooks'
import { NETWORKS, type LineRow } from '../lib/transit'

/** Publication des réseaux de transport importés en brouillon (action réservée à l'administrateur, contrôlée côté serveur). */
export function TransitAdmin() {
  const { i18n } = useTranslation()
  const fr = i18n.language !== 'en'
  const lines = useAsync(async () => {
    const { data, error } = await requireSupabase().from('transit_lines').select('id,network,status,verification,has:transit_line_stops(count)')
    if (error) throw error
    return (data ?? []) as unknown as (Pick<LineRow, 'id' | 'network' | 'status' | 'verification'> & { has: { count: number }[] })[]
  }, [])
  const [err, setErr] = useState<string | null>(null)

  async function setStatus(network: string, status: 'published' | 'draft') {
    setErr(null)
    const { error } = await requireSupabase().rpc('admin_set_transit_status', { p_network: network, p_status: status })
    if (error) setErr(error.message); else lines.reload()
  }

  if (lines.loading) return <Loading />
  if (lines.error) return <ErrorBox error={lines.error} onRetry={lines.reload} />
  return (
    <div className="stack">
      <Notice kind="warn">{fr
        ? 'Lignes importées en brouillon, non vérifiées (sources : OpenStreetMap/ODbL, demdikk.sn, liste AFTU 2015 incomplète). Publier les rend visibles dans « Comment s’y rendre » et « Lignes ».'
        : 'Lines are imported as unverified drafts (OpenStreetMap/ODbL, demdikk.sn, incomplete 2015 AFTU list). Publishing makes them visible in “How to get there” and “Lines”.'}</Notice>
      {err && <Notice kind="bad">{err}</Notice>}
      <ul className="list">
        {NETWORKS.map((n) => {
          const rows = (lines.data ?? []).filter((l) => l.network === n)
          const pub = rows.filter((l) => l.status === 'published').length
          const geo = rows.filter((l) => (l.has?.[0]?.count ?? 0) > 0).length
          return (
            <li key={n} className="item">
              <span className="title">{n.toUpperCase()} — {rows.length} {fr ? 'lignes' : 'lines'}</span>
              <span className="muted">{fr ? `${pub} publiées · ${geo} avec arrêts géolocalisés` : `${pub} published · ${geo} with geolocated stops`}</span>
              <div className="row">
                <button className="btn small primary" disabled={rows.length === 0 || pub === rows.length} onClick={() => void setStatus(n, 'published')}>{fr ? 'Publier' : 'Publish'}</button>
                <button className="btn small" disabled={pub === 0} onClick={() => void setStatus(n, 'draft')}>{fr ? 'Repasser en brouillon' : 'Back to draft'}</button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
