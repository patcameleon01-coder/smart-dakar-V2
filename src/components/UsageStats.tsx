import { useTranslation } from 'react-i18next'
import { ErrorBox, Loading, Notice } from './Ui'
import { requireSupabase } from '../lib/supabase'
import { useAsync } from '../lib/hooks'
import { formatDate } from '../lib/format'

interface Usage {
  visitors_total: number; visitors_today: number; visitors_7d: number; visitors_30d: number
  installs_total: number; standalone_total: number; standalone_30d: number
  accounts_total: number; accounts_confirmed: number; accounts_30d: number
  first_event: string | null
  daily: { day: string; visitors: number; accounts: number }[]
}

async function load(): Promise<Usage> {
  const { data, error } = await requireSupabase().rpc('admin_usage_stats')
  if (error) throw error
  return data as Usage
}

const L = {
  fr: {
    title: 'Fréquentation', visitors: 'Appareils ayant utilisé l’application', today: 'aujourd’hui', d7: '7 derniers jours', d30: '30 derniers jours', total: 'depuis le début',
    installs: 'Installations sur téléphone', installed: 'Installations détectées par le navigateur', opened: 'Appareils ayant ouvert l’app depuis l’écran d’accueil', opened30: 'dont actifs sur 30 jours',
    accounts: 'Comptes créés', confirmed: 'e-mail confirmé', new30: 'créés sur 30 jours', daily: '14 derniers jours', day: 'Jour', vis: 'Appareils', acc: 'Nouveaux comptes',
    since: 'Mesure active depuis le', none: 'Aucune mesure enregistrée pour l’instant.',
    note: 'Ces chiffres comptent des appareils, pas des personnes : une même personne avec deux téléphones compte deux fois, et vider les données du navigateur crée un nouvel appareil. Les installations sont sous-estimées (iPhone et certains navigateurs ne signalent pas l’installation) ; une désinstallation n’est pas détectable. Les comptes viennent directement de la base d’authentification.',
  },
  en: {
    title: 'Usage', visitors: 'Devices that used the app', today: 'today', d7: 'last 7 days', d30: 'last 30 days', total: 'all time',
    installs: 'Phone installs', installed: 'Installs reported by the browser', opened: 'Devices that opened the app from the home screen', opened30: 'of which active in 30 days',
    accounts: 'Accounts created', confirmed: 'email confirmed', new30: 'created in 30 days', daily: 'Last 14 days', day: 'Day', vis: 'Devices', acc: 'New accounts',
    since: 'Measuring since', none: 'No measurement recorded yet.',
    note: 'These figures count devices, not people: one person with two phones counts twice, and clearing browser data creates a new device. Installs are under-counted (iPhone and some browsers do not report installation); an uninstall cannot be detected. Accounts come straight from the authentication database.',
  },
}

export function UsageStats() {
  const { i18n } = useTranslation()
  const lang = i18n.language === 'en' ? 'en' : 'fr'
  const l = L[lang]
  const s = useAsync(load, [])
  if (s.loading) return <Loading />
  if (s.error || !s.data) return <ErrorBox error={s.error ?? new Error('x')} onRetry={s.reload} />
  const d = s.data
  const Card = ({ title, big, rows }: { title: string; big: number; rows: [string, number][] }) => (
    <section className="card stack" aria-label={title}>
      <h2>{title}</h2>
      <p style={{ fontSize: '2.2rem', fontWeight: 800, margin: 0 }}>{big}</p>
      <dl className="kv">{rows.map(([k, v]) => (<><dt key={k}>{k}</dt><dd key={k + 'v'}><strong>{v}</strong></dd></>))}</dl>
    </section>
  )
  return (
    <div className="stack">
      <Card title={l.visitors} big={d.visitors_total} rows={[[l.today, d.visitors_today], [l.d7, d.visitors_7d], [l.d30, d.visitors_30d]]} />
      <Card title={l.installs} big={d.standalone_total} rows={[[l.opened, d.standalone_total], [l.opened30, d.standalone_30d], [l.installed, d.installs_total]]} />
      <Card title={l.accounts} big={d.accounts_total} rows={[[l.confirmed, d.accounts_confirmed], [l.new30, d.accounts_30d]]} />
      <section className="card stack">
        <h2>{l.daily}</h2>
        <table className="table"><thead><tr><th>{l.day}</th><th>{l.vis}</th><th>{l.acc}</th></tr></thead>
          <tbody>{d.daily.map((x) => <tr key={x.day}><td>{formatDate(x.day, i18n.language)}</td><td>{x.visitors}</td><td>{x.accounts}</td></tr>)}</tbody></table>
      </section>
      <p className="muted">{d.first_event ? `${l.since} ${formatDate(d.first_event, i18n.language)}.` : l.none}</p>
      <Notice>{l.note}</Notice>
    </div>
  )
}
