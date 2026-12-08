import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { requireSupabase } from '../lib/supabase'
import { useAsync } from '../lib/hooks'
import { Empty, ErrorBox, Loading } from './Ui'

interface Row { id: string; slug: string; name: string; category: string; commune: string | null; views: number; contacts: number }

/** Tableau administrateur : fiches les plus visitées, avec les prises de contact passées par l'application. */
export function TopPlacesAdmin() {
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const [days, setDays] = useState<number | null>(30)
  const r = useAsync(async () => {
    const { data, error } = await requireSupabase().rpc('admin_top_establishments', { p_days: days, p_limit: 100 })
    if (error) throw error
    return (data ?? []) as Row[]
  }, [days])
  const periods: [number | null, string][] = [[7, en ? '7 days' : '7 jours'], [30, en ? '30 days' : '30 jours'], [null, en ? 'Since the start' : 'Depuis le début']]
  return (
    <div className="stack">
      <div className="row chips" role="group" aria-label={en ? 'Period' : 'Période'}>
        {periods.map(([d, l]) => <button key={l} className={`btn small ${days === d ? 'primary' : ''}`} aria-pressed={days === d} onClick={() => setDays(d)}>{l}</button>)}
      </div>
      {r.loading ? <Loading /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !r.data?.length ? <Empty>{en ? 'No visits recorded yet.' : 'Aucune visite enregistrée pour le moment.'}</Empty> : (
        <table className="table">
          <thead><tr><th>#</th><th>{en ? 'Listing' : 'Fiche'}</th><th>{en ? 'Category' : 'Catégorie'}</th><th>{en ? 'Visits' : 'Visites'}</th><th>{en ? 'Contacts' : 'Contacts'}</th></tr></thead>
          <tbody>{r.data.map((x, i) => (
            <tr key={x.id}><td>{i + 1}</td><td><Link to={`/lieu/${x.slug}`}>{x.name}</Link>{x.commune ? <span className="muted small"> · {x.commune}</span> : null}</td><td>{x.category}</td><td><strong>{x.views}</strong></td><td>{x.contacts}</td></tr>
          ))}</tbody>
        </table>
      )}
      <p className="muted small">{en ? 'Unique visitors per day and per listing; contacts = calls, WhatsApp, directions and website opened from the app.' : "Visiteurs uniques par jour et par fiche ; contacts = appels, WhatsApp, itinéraires et site web ouverts depuis l'application."}</p>
    </div>
  )
}
