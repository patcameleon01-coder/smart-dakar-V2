import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EstablishmentForm } from '../components/EstablishmentForm'
import { ErrorBox, Loading, Notice } from '../components/Ui'
import { createProposal, getEstablishment } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLoaded } from '../lib/hooks'

/** Proposer une nouvelle fiche ou la correction d'une fiche existante. Rien n'est publié sans modération. */
export function ContributePage() {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const [sp] = useSearchParams()
  const slug = sp.get('lieu')
  const [done, setDone] = useState(false)
  const target = useLoaded(() => (slug ? getEstablishment(slug) : Promise.resolve({ data: null, stale: false })), [slug])

  if (loading || target.loading) return <Loading />
  if (!user) return <Navigate to="/connexion" state={{ from: `/contribuer${slug ? `?lieu=${slug}` : ''}` }} replace />
  if (target.error) return <ErrorBox error={target.error} onRetry={target.reload} />
  const est = target.data

  if (done) {
    return (
      <div className="stack">
        <Notice>{t('contribute.thanks')}</Notice>
        <Link className="btn primary" to="/signalements">{t('reports.title')}</Link>
      </div>
    )
  }

  return (
    <div className="stack">
      <h1>{est ? t('contribute.correctionOf', { name: est.name }) : t('contribute.title')}</h1>
      <Notice>{t('contribute.moderationNote')}</Notice>
      <EstablishmentForm
        initial={est ?? {}}
        lockCategory={Boolean(est)}
        submitLabel={t('contribute.submit')}
        onSubmit={async (value) => {
          await createProposal({ establishmentId: est?.id ?? null, userId: user.id, payload: value })
          setDone(true)
        }}
      />
    </div>
  )
}
