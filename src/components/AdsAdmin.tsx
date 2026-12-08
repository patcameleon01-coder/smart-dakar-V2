import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorBox, Field, Loading, Notice } from './Ui'
import { requireSupabase } from '../lib/supabase'
import { useAsync } from '../lib/hooks'
import { formatDate, formatXof } from '../lib/format'

interface Ad { id: string; advertiser: string; title: string; link_url: string; starts_on: string; ends_on: string; days: number; price_xof: number; paid_at: string | null; payment_ref: string | null; status: 'draft' | 'published' | 'archived'; establishment_id: string | null; establishments: { name: string; slug: string } | null }

const db = () => requireSupabase()
async function load(): Promise<Ad[]> {
  const { data, error } = await db().from('ads').select('id,advertiser,title,link_url,starts_on,ends_on,days,price_xof,paid_at,payment_ref,status,establishment_id,establishments(name,slug)').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as Ad[]
}
/** Publicités payantes : création, paiement, validation et publication réservées à l'administrateur (contrôle serveur). */
export function AdsAdmin() {
  const { i18n } = useTranslation()
  const fr = i18n.language !== 'en'
  const ads = useAsync(load, [])
  const [f, setF] = useState({ advertiser: '', title: '', body: '', link: 'https://', start: new Date().toISOString().slice(0, 10), days: 7 })
  const [refs, setRefs] = useState<Record<string, string>>({})
  const [links, setLinks] = useState<Record<string, string>>({})
  const [err, setErr] = useState<string | null>(null)
  const q = useAsync(async () => { const { data } = await db().rpc('ad_quote', { p_days: f.days }); return typeof data === 'number' ? data : null }, [f.days])
  const quote = q.data ?? null

  async function run(p: PromiseLike<{ error: { message: string } | null }>) {
    setErr(null)
    const { error } = await p
    if (error) setErr(error.message); else ads.reload()
  }
  function create(e: FormEvent) {
    e.preventDefault()
    void run(db().rpc('admin_create_ad', { p_advertiser: f.advertiser, p_title: f.title, p_body: f.body, p_link: f.link, p_start: f.start, p_days: f.days }))
  }
  if (ads.loading) return <Loading />
  if (ads.error) return <ErrorBox error={ads.error} onRetry={ads.reload} />
  return (
    <div className="stack">
      <Notice>{fr ? 'Le montant dépend de la durée (forfaits : 1 jour 2 000, 7 jours 10 000, 30 jours 30 000 FCFA ; remises : −10 % dès 30 jours, −15 % dès 60, −20 % dès 90 ; ajustables dans les tables ad_packs et ad_discounts). Une annonce n’apparaît en page d’accueil que si le paiement est enregistré, puis publiée par vous.' : 'The price depends on the duration (packs: 1 day 2,000, 7 days 10,000, 30 days 30,000 XOF; discounts: −10% from 30 days, −15% from 60, −20% from 90; adjustable in tables ad_packs and ad_discounts). An ad shows on the home page only once payment is recorded and you publish it.'}</Notice>
      {err && <Notice kind="bad">{err}</Notice>}
      <form className="card stack" onSubmit={create}>
        <Field id="ad-a" label={fr ? 'Annonceur' : 'Advertiser'}><input id="ad-a" value={f.advertiser} maxLength={80} required onChange={(e) => setF({ ...f, advertiser: e.target.value })} /></Field>
        <Field id="ad-t" label={fr ? 'Titre (60 max)' : 'Title (60 max)'}><input id="ad-t" value={f.title} maxLength={60} required onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field id="ad-b" label={fr ? 'Texte (160 max)' : 'Text (160 max)'}><input id="ad-b" value={f.body} maxLength={160} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
        <Field id="ad-l" label={fr ? 'Lien (https uniquement)' : 'Link (https only)'}><input id="ad-l" type="url" pattern="https://.+" value={f.link} required onChange={(e) => setF({ ...f, link: e.target.value })} /></Field>
        <Field id="ad-s" label={fr ? 'Début' : 'Start'}><input id="ad-s" type="date" value={f.start} required onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
        <Field id="ad-d" label={fr ? 'Durée (jours, 1 à 90)' : 'Duration (days, 1–90)'}><input id="ad-d" type="number" min={1} max={90} value={f.days} required onChange={(e) => setF({ ...f, days: Math.min(90, Math.max(1, Number(e.target.value) || 1)) })} /></Field>
        <p><strong>{fr ? 'Montant' : 'Price'} : {quote === null ? '—' : formatXof(quote, i18n.language)}</strong></p>
        <button className="btn primary">{fr ? 'Créer le brouillon' : 'Create draft'}</button>
      </form>
      <ul className="list">
        {ads.data?.map((a) => (
          <li key={a.id} className="card stack">
            <div className="row spread"><span className="title">{a.title} — {a.advertiser}</span><span className="badge">{a.status}</span></div>
            <span className="muted">{formatDate(a.starts_on, i18n.language)} → {formatDate(a.ends_on, i18n.language)} · {a.days} {fr ? 'j' : 'd'} · {formatXof(a.price_xof, i18n.language)} · {a.paid_at ? (fr ? 'payé' : 'paid') + ` (${a.payment_ref})` : (fr ? 'non payé' : 'unpaid')}</span>
            {!a.paid_at && a.status !== 'archived' && (
              <div className="row">
                <input aria-label={fr ? 'Référence de paiement' : 'Payment reference'} placeholder={fr ? 'Réf. Wave / Orange Money' : 'Payment ref'} value={refs[a.id] ?? ''} maxLength={80} onChange={(e) => setRefs({ ...refs, [a.id]: e.target.value })} />
                <button className="btn small" disabled={!(refs[a.id] ?? '').trim()} onClick={() => void run(db().rpc('admin_mark_ad_paid', { p_id: a.id, p_ref: refs[a.id] }))}>{fr ? 'Enregistrer le paiement' : 'Record payment'}</button>
              </div>
            )}
            {a.status !== 'archived' && (
              <div className="stack">
                <span className="small">{fr ? 'Fiche sponsorisée' : 'Sponsored listing'} : {a.establishments ? <a href={`/lieu/${a.establishments.slug}`}>{a.establishments.name}</a> : (fr ? 'aucune' : 'none')}</span>
                <div className="row">
                  <input aria-label={fr ? 'Lien de la fiche à sponsoriser' : 'Link of the listing to sponsor'} placeholder={fr ? 'Lien de la fiche (…/lieu/…)' : 'Listing link (…/lieu/…)'} value={links[a.id] ?? ''} maxLength={300} onChange={(e) => setLinks({ ...links, [a.id]: e.target.value })} />
                  <button className="btn small" disabled={!(links[a.id] ?? '').trim()} onClick={() => void run(db().rpc('admin_set_ad_establishment', { p_id: a.id, p_ref: links[a.id] }))}>{fr ? 'Rattacher' : 'Link'}</button>
                  {a.establishment_id && <button className="btn small" onClick={() => void run(db().rpc('admin_set_ad_establishment', { p_id: a.id, p_ref: '' }))}>{fr ? 'Détacher' : 'Unlink'}</button>}
                </div>
                <span className="muted small">{fr ? 'Pendant la période payée et publiée, la fiche passe en tête des recherches de son domaine, avec la mention « Sponsorisé ».' : 'While paid and published, the listing comes first in searches of its field, labelled "Sponsored".'}</span>
              </div>
            )}
            <div className="row">
              {a.status === 'draft' && a.paid_at && <button className="btn small primary" onClick={() => void run(db().rpc('admin_publish_ad', { p_id: a.id }))}>{fr ? 'Publier' : 'Publish'}</button>}
              {a.status !== 'archived' && <button className="btn small danger" onClick={() => void run(db().rpc('admin_archive_ad', { p_id: a.id }))}>{fr ? 'Archiver' : 'Archive'}</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
