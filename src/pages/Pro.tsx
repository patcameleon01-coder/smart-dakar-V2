import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EstablishmentForm } from '../components/EstablishmentForm'
import { PlaceStats } from '../components/PlaceStats'
import { Empty, ErrorBox, Field, Loading, Notice } from '../components/Ui'
import {
  configuredProviders, createMyEstablishment, createProAccount, getMyEstablishment, listMyEstablishments,
  listMyPayments, listMyProAccounts, listTiers, startPayment, updateMyEstablishment, uploadPhoto,
} from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate, formatXof } from '../lib/format'
import { useAsync } from '../lib/hooks'
import type { ProTier } from '../lib/types'

export function ProPage() {
  const { t, i18n } = useTranslation()
  const { user, loading } = useAuth()
  const mine = useAsync(() => (user ? listMyEstablishments(user.id) : Promise.resolve([])), [user?.id])
  const accounts = useAsync(() => (user ? listMyProAccounts() : Promise.resolve([])), [user?.id])
  const payments = useAsync(() => (user ? listMyPayments() : Promise.resolve([])), [user?.id])
  const tiers = useAsync(() => listTiers(), [])

  if (loading) return <Loading />
  if (!user) return <Navigate to="/connexion" state={{ from: '/pro' }} replace />
  const acctFor = (id: string) => accounts.data?.find((a) => a.establishment_id === id)

  return (
    <div className="stack">
      <h1>{t('pro.title')}</h1>
      <Notice>{t('pro.freeRule')}</Notice>
      <section className="card stack" aria-labelledby="h-t">
        <h2 id="h-t">{t('pro.pricing')}</h2>
        {tiers.loading ? <Loading /> : tiers.error ? <ErrorBox error={tiers.error} onRetry={tiers.reload} /> : (
          <ul className="list">{tiers.data?.map((x) => (
            <li key={x.tier} className="item"><span className="title">{i18n.language === 'en' ? x.label_en : x.label_fr}</span><span>{formatXof(x.price_xof, i18n.language)} · {t('pro.oneTime')}</span></li>
          ))}</ul>
        )}
        <p className="muted">{t('pro.noBoost')}</p>
      </section>

      <section className="stack" aria-labelledby="h-m">
        <div className="row spread"><h2 id="h-m">{t('pro.myListings')}</h2><Link className="btn small primary" to="/pro/nouvelle-fiche">{t('pro.newListing')}</Link></div>
        {mine.loading ? <Loading /> : mine.error ? <ErrorBox error={mine.error} onRetry={mine.reload} /> : mine.data && mine.data.length > 0 ? (
          <ul className="list">{mine.data.map((e) => {
            const a = acctFor(e.id)
            return (
              <li key={e.id} className="item">
                <div className="row spread"><span className="title">{e.name}</span><span className={`badge ${a?.status === 'active' ? 'ok' : 'warn'}`}>{a ? t(`pro.accountStatus.${a.status}`) : t('pro.accountStatus.none')}</span></div>
                <span className="muted">{t(`status.${e.status}`)} · {t(`verification.${e.verification}`)}</span>
                <div className="row">
                  <Link className="btn small" to={`/pro/fiche/${e.id}`}>{t('pro.manage')}</Link>
                  {e.status === 'published' && <Link className="btn small" to={`/lieu/${e.slug}`}>{t('pro.viewPublic')}</Link>}
                </div>
                {e.status === 'published' && (
                  <details>
                    <summary>{i18n.language === 'en' ? 'Visits and contacts' : 'Visites et prises de contact'}</summary>
                    <PlaceStats id={e.id} />
                  </details>
                )}
              </li>
            )
          })}</ul>
        ) : <Empty>{t('pro.noListings')}</Empty>}
      </section>

      <section className="stack" aria-labelledby="h-p">
        <h2 id="h-p">{t('pro.payments')}</h2>
        {payments.data && payments.data.length > 0 ? (
          <table className="table">
            <thead><tr><th>{t('detail.priceDate')}</th><th>{t('detail.priceAmount')}</th><th>{t('pro.provider')}</th><th>{t('pro.state')}</th></tr></thead>
            <tbody>{payments.data.map((p) => (
              <tr key={p.id}><td>{formatDate(p.created_at, i18n.language)}</td><td>{formatXof(p.amount_xof, i18n.language)}</td><td>{p.provider}{p.mode === 'test' ? ` (${t('pro.testMode')})` : ''}</td><td>{t(`payment.${p.status}`)}</td></tr>
            ))}</tbody>
          </table>
        ) : <Empty>{t('pro.noPayments')}</Empty>}
      </section>
    </div>
  )
}

export function NewListingPage() {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const nav = useNavigate()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/connexion" state={{ from: '/pro/nouvelle-fiche' }} replace />
  return (
    <div className="stack">
      <h1>{t('pro.newListing')}</h1>
      <Notice>{t('pro.draftNote')}</Notice>
      <EstablishmentForm submitLabel={t('pro.create')} onSubmit={async (v) => { const r = await createMyEstablishment(v); nav(`/pro/fiche/${r.id}`) }} />
    </div>
  )
}

export function ManageListingPage() {
  const { id = '' } = useParams()
  const { t, i18n } = useTranslation()
  const { user, loading } = useAuth()
  const est = useAsync(() => getMyEstablishment(id), [id])
  const accounts = useAsync(() => listMyProAccounts(), [id])
  const tiers = useAsync(() => listTiers(), [])
  const [tier, setTier] = useState<ProTier>('individual')
  const [provider, setProvider] = useState(configuredProviders[0] ?? '')
  const [msg, setMsg] = useState<{ kind: 'info' | 'bad'; text: string } | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [alt, setAlt] = useState('')

  if (loading || est.loading) return <Loading />
  if (!user) return <Navigate to="/connexion" state={{ from: `/pro/fiche/${id}` }} replace />
  if (est.error) return <ErrorBox error={est.error} onRetry={est.reload} />
  const e = est.data
  if (!e || e.owner_id !== user.id) return <Empty>{t('detail.notFound')}</Empty>
  const acct = accounts.data?.find((a) => a.establishment_id === e.id)

  async function pay() {
    if (!user || !e) return
    setMsg(null)
    try {
      if (!acct) await createProAccount(user.id, e.id, tier)
      const list = await listMyProAccounts()
      const a = list.find((x) => x.establishment_id === e.id)
      if (!a) throw new Error('no account')
      const r = await startPayment(a.id, provider, `${a.id}:${provider}:${crypto.randomUUID()}`)
      if (r.checkoutUrl) window.location.assign(r.checkoutUrl)
      else setMsg({ kind: 'info', text: t('pro.paymentPending') })
      accounts.reload()
    } catch { setMsg({ kind: 'bad', text: t('pro.paymentError') }) }
  }

  async function upload() {
    if (!user || !e || !photo) return
    try { await uploadPhoto(user.id, e.id, photo, alt); setMsg({ kind: 'info', text: t('pro.photoSent') }); setPhoto(null); setAlt('') }
    catch (err) { setMsg({ kind: 'bad', text: err instanceof Error && err.message === 'FILE_TOO_LARGE' ? t('pro.photoTooLarge') : t('pro.photoInvalid') }) }
  }

  return (
    <div className="stack">
      <h1>{e.name}</h1>
      <Notice kind="warn">{t('pro.editResets')}</Notice>
      <EstablishmentForm
        initial={e}
        submitLabel={t('pro.save')}
        onSubmit={async (v) => { await updateMyEstablishment(e.id, v); setMsg({ kind: 'info', text: t('pro.saved') }) }}
      />

      <section className="card stack" aria-labelledby="h-ph">
        <h2 id="h-ph">{t('pro.photos')}</h2>
        <p className="muted">{t('pro.photoRules')}</p>
        <Field id="ph-f" label={t('pro.photoFile')}><input id="ph-f" type="file" accept="image/jpeg,image/png,image/webp" onChange={(ev) => setPhoto(ev.target.files?.[0] ?? null)} /></Field>
        <Field id="ph-a" label={t('pro.photoAlt')}><input id="ph-a" value={alt} maxLength={160} onChange={(ev) => setAlt(ev.target.value)} /></Field>
        <button className="btn" disabled={!photo} onClick={() => void upload()}>{t('pro.photoSend')}</button>
      </section>

      <section className="card stack" aria-labelledby="h-st">
        <h2 id="h-st">{t('pro.statusTitle')}</h2>
        {acct?.status === 'active' ? (
          <p><span className="badge ok">{t('pro.accountStatus.active')}</span> {formatDate(acct.activated_at, i18n.language)} · {t('pro.noExpiry')}</p>
        ) : acct?.status === 'pending_review' ? (
          <Notice kind="info">{t('pro.pendingReview')}</Notice>
        ) : configuredProviders.length === 0 ? (
          <Notice kind="warn">{t('pro.paymentsDisabled')}</Notice>
        ) : (
          <>
            {!acct && (
              <Field id="tier" label={t('pro.tier')}>
                <select id="tier" value={tier} onChange={(ev) => setTier(ev.target.value as ProTier)}>
                  {tiers.data?.map((x) => <option key={x.tier} value={x.tier}>{(i18n.language === 'en' ? x.label_en : x.label_fr)} — {formatXof(x.price_xof, i18n.language)}</option>)}
                </select>
              </Field>
            )}
            <Field id="prov" label={t('pro.provider')}>
              <select id="prov" value={provider} onChange={(ev) => setProvider(ev.target.value)}>{configuredProviders.map((p) => <option key={p} value={p}>{p}</option>)}</select>
            </Field>
            <p className="muted">{t('pro.serverAmount')}</p>
            <button className="btn primary" onClick={() => void pay()}>{t('pro.pay')}</button>
          </>
        )}
      </section>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </div>
  )
}
