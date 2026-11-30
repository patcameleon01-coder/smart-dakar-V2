import { useTranslation } from 'react-i18next'
import { requireSupabase } from '../lib/supabase'
import { useAsync } from '../lib/hooks'

interface Ad { id: string; advertiser: string; title: string; body: string | null; link_url: string }

async function load(): Promise<Ad[]> {
  const { data, error } = await requireSupabase().from('ads').select('id,advertiser,title,body,link_url').limit(10)
  if (error) throw error
  return (data ?? []) as Ad[]
}

/** Bandeau publicitaire de la page d'accueil. Seules les annonces payées, validées et en cours (filtrées par la base) s'affichent. */
export function AdBanner() {
  const { i18n } = useTranslation()
  const s = useAsync(load, [])
  if (s.loading || s.error || !s.data?.length) return null
  const ad = s.data[Math.floor(Date.now() / 3_600_000) % s.data.length]
  if (!/^https:\/\//.test(ad.link_url)) return null
  return (
    <aside className="card stack" aria-label={i18n.language === 'en' ? 'Sponsored' : 'Publicité'}>
      <span className="muted" style={{ fontSize: '0.75rem' }}>{i18n.language === 'en' ? 'Sponsored' : 'Publicité'} · {ad.advertiser}</span>
      <a href={ad.link_url} target="_blank" rel="noopener noreferrer sponsored" className="title">{ad.title}</a>
      {ad.body && <p style={{ margin: 0 }}>{ad.body}</p>}
    </aside>
  )
}
