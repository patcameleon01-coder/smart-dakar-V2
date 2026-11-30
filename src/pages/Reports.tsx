import { Link, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Empty, ErrorBox, Loading } from '../components/Ui'
import { listMyProposals, listMyReports } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate } from '../lib/format'
import { useAsync } from '../lib/hooks'

export function ReportsPage() {
  const { t, i18n } = useTranslation()
  const { user, loading } = useAuth()
  const reports = useAsync(() => (user ? listMyReports() : Promise.resolve([])), [user?.id])
  const proposals = useAsync(() => (user ? listMyProposals() : Promise.resolve([])), [user?.id])

  if (loading) return <Loading />
  if (!user) return <Navigate to="/connexion" state={{ from: '/signalements' }} replace />

  const badge = (s: string) => <span className={`badge ${s === 'accepted' ? 'ok' : s === 'rejected' ? 'bad' : 'warn'}`}>{t(`workflow.${s}`)}</span>

  return (
    <div className="stack">
      <h1>{t('reports.title')}</h1>
      <section className="stack" aria-labelledby="h-r">
        <h2 id="h-r">{t('reports.mine')}</h2>
        {reports.loading ? <Loading /> : reports.error ? <ErrorBox error={reports.error} onRetry={reports.reload} /> : reports.data && reports.data.length > 0
          ? <ul className="list">{reports.data.map((r) => (
              <li key={r.id} className="item">
                <div className="row spread"><span className="title">{t(`report.types.${r.type}`)}</span>{badge(r.status)}</div>
                <p style={{ margin: 0 }}>{r.message}</p>
                {r.resolution_note && <p className="muted">{t('reports.answer')} : {r.resolution_note}</p>}
                <span className="muted">{formatDate(r.created_at, i18n.language)}</span>
              </li>
            ))}</ul>
          : <Empty>{t('reports.empty')}</Empty>}
      </section>
      <section className="stack" aria-labelledby="h-p">
        <h2 id="h-p">{t('reports.proposals')}</h2>
        {proposals.loading ? <Loading /> : proposals.error ? <ErrorBox error={proposals.error} onRetry={proposals.reload} /> : proposals.data && proposals.data.length > 0
          ? <ul className="list">{proposals.data.map((p) => (
              <li key={p.id} className="item">
                <div className="row spread"><span className="title">{String(p.payload.name ?? t('contribute.correction'))}</span>{badge(p.status)}</div>
                {p.review_note && <p className="muted">{t('reports.answer')} : {p.review_note}</p>}
                <span className="muted">{formatDate(p.created_at, i18n.language)}</span>
              </li>
            ))}</ul>
          : <Empty>{t('reports.noProposals')}</Empty>}
        <Link to="/contribuer" className="btn">{t('contribute.title')}</Link>
      </section>
    </div>
  )
}
