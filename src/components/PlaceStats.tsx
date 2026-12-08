import { useTranslation } from 'react-i18next'
import { requireSupabase } from '../lib/supabase'
import { useAsync } from '../lib/hooks'
import { formatDate } from '../lib/format'
import { Loading } from './Ui'

export interface PlaceStatsData {
  since: string | null
  online_since: string | null
  totals: Partial<Record<'view' | 'call' | 'whatsapp' | 'directions' | 'website' | 'share', number>>
  last30: Partial<Record<'view' | 'call' | 'whatsapp' | 'directions' | 'website' | 'share', number>>
  days: [string, number, number][]
}

export async function loadPlaceStats(id: string): Promise<PlaceStatsData> {
  const { data, error } = await requireSupabase().rpc('establishment_stats', { p_est: id })
  if (error) throw error
  return data as PlaceStatsData
}

const CONTACTS = ['call', 'whatsapp', 'directions', 'website'] as const
export const contactsOf = (x: PlaceStatsData['totals']) => CONTACTS.reduce((s, k) => s + (x[k] ?? 0), 0)

/** Statistiques d'une fiche, visibles par son propriétaire (espace pro) et par l'administrateur. */
export function PlaceStats({ id, compact = false }: { id: string; compact?: boolean }) {
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const s = useAsync(() => loadPlaceStats(id), [id])
  if (s.loading) return <Loading />
  if (s.error || !s.data) return <p className="muted small">{en ? 'Statistics unavailable.' : 'Statistiques indisponibles.'}</p>
  const d = s.data
  const since = formatDate(d.since, i18n.language)
  const L = en
    ? { views: 'Visits', contacts: 'Contacts via the app', call: 'Calls', whatsapp: 'WhatsApp', directions: 'Directions', website: 'Website', share: 'Shares', total: 'Total', m30: 'Last 30 days', note: `Unique visitors per day, counted since ${since ?? 'today'} (start of measurement). No personal data.` }
    : { views: 'Visites', contacts: "Prises de contact via l'application", call: 'Appels', whatsapp: 'WhatsApp', directions: 'Itinéraires', website: 'Site web', share: 'Partages', total: 'Total', m30: '30 derniers jours', note: `Visiteurs uniques par jour, comptés depuis le ${since ?? "aujourd'hui"} (début de la mesure). Aucune donnée personnelle.` }
  if (compact) {
    return <p className="muted small">{L.views} : <strong>{d.totals.view ?? 0}</strong> · {L.contacts} : <strong>{contactsOf(d.totals)}</strong> — {L.note}</p>
  }
  const rows: [string, number, number][] = [
    [L.views, d.totals.view ?? 0, d.last30.view ?? 0],
    [L.contacts, contactsOf(d.totals), contactsOf(d.last30)],
    ...CONTACTS.map((k) => [`— ${L[k]}`, d.totals[k] ?? 0, d.last30[k] ?? 0] as [string, number, number]),
    [L.share, d.totals.share ?? 0, d.last30.share ?? 0],
  ]
  return (
    <div className="stack">
      <table className="table">
        <thead><tr><th /><th>{L.total}</th><th>{L.m30}</th></tr></thead>
        <tbody>{rows.map(([k, a, b]) => <tr key={k}><td>{k}</td><td><strong>{a}</strong></td><td>{b}</td></tr>)}</tbody>
      </table>
      <p className="muted small">{L.note}</p>
    </div>
  )
}
