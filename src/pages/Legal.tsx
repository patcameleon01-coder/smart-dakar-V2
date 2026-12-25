import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, Notice } from '../components/Ui'
import { anonId } from '../lib/analytics'
import { requireSupabase } from '../lib/supabase'
import { PRIVACY, PRIVACY_UPDATED, type PrivacyBlock } from './privacyContent'

/** Éditeur et moyen de contact, communs aux pages légales. */
function Publisher() {
  const { t } = useTranslation()
  return (
    <section className="card">
      <h2>{t('legal.publisherTitle')}</h2>
      <p>{t('legal.publisherText')} <a href="/a-propos#contact">{t('legal.contactLink')}</a></p>
    </section>
  )
}

/** Formulaire de contact sans compte (5 messages par appareil et par jour). */
function ContactForm() {
  const { t } = useTranslation()
  const [msg, setMsg] = useState('')
  const [reply, setReply] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [why, setWhy] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    const { error } = await requireSupabase().rpc('contact_anonymous', { p_message: msg.trim(), p_reply_to: reply.trim() || null, p_anon: anonId() ?? crypto.randomUUID() })
    if (error) { setWhy(/Trop de messages/.test(error.message) ? error.message : ''); setState('error') } else setState('done')
  }
  if (state === 'done') return <Notice>{t('legal.contactThanks')}</Notice>
  return (
    <form className="stack card" onSubmit={submit} id="contact">
      <h2>{t('legal.contactTitle')}</h2>
      <Field id="c-msg" label={t('legal.contactMessage')}>
        <textarea id="c-msg" required minLength={10} maxLength={2000} value={msg} onChange={(e) => setMsg(e.target.value)} />
      </Field>
      <Field id="c-reply" label={t('legal.contactReply')} hint={t('legal.contactReplyHint')}>
        <input id="c-reply" type="email" maxLength={160} value={reply} onChange={(e) => setReply(e.target.value)} autoComplete="email" />
      </Field>
      {state === 'error' && <Notice kind="bad">{why || t('state.error')}</Notice>}
      <button className="btn primary" disabled={state === 'sending'}>{t('report.send')}</button>
    </form>
  )
}

function Block({ b }: { b: PrivacyBlock }) {
  if (typeof b === 'string') return <p>{b}</p>
  if ('list' in b) return <ul className="policy-list">{b.list.map((x) => <li key={x}>{x}</li>)}</ul>
  return (
    <dl className="policy-rows">
      {b.rows.map(([h, d, more]) => <div key={h}><dt>{h}</dt><dd>{d}</dd>{more && <dd className="muted">{more}</dd>}</div>)}
    </dl>
  )
}

/** Politique de confidentialité : texte dans privacyContent.ts, fidèle au fonctionnement réel de l'application. */
export function PrivacyPage() {
  const { t, i18n } = useTranslation()
  const fr = i18n.language !== 'en'
  const text = fr ? PRIVACY.fr : PRIVACY.en
  const date = new Intl.DateTimeFormat(fr ? 'fr-FR' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(PRIVACY_UPDATED))
  return (
    <article className="stack">
      <h1>{t('legal.privacyTitle')}</h1>
      <p className="muted">{fr ? 'Version du' : 'Version of'} <time dateTime={PRIVACY_UPDATED}>{date}</time></p>
      <p>{text.intro}</p>
      <Publisher />
      {text.sections.map((s) => <section key={s.id} id={s.id} className="card"><h2>{s.h}</h2>{s.blocks.map((b, i) => <Block key={i} b={b} />)}</section>)}
    </article>
  )
}

export function TermsPage() {
  const { t } = useTranslation()
  const items = ['purpose', 'free', 'accuracy', 'contrib', 'pro', 'liability'] as const
  return (
    <article className="stack">
      <h1>{t('legal.termsTitle')}</h1>
      <Publisher />
      {items.map((k) => <section key={k} className="card"><h2>{t(`legal.terms.${k}.h`)}</h2><p>{t(`legal.terms.${k}.p`)}</p></section>)}
    </article>
  )
}

export function AboutPage() {
  const { t } = useTranslation()
  return (
    <article className="stack">
      <h1>{t('legal.aboutTitle')}</h1>
      <p>{t('legal.aboutText')}</p>
      <p className="muted">{t('legal.version', { v: __APP_VERSION__ })}</p>
      <p className="muted">{t('map.attribution')}</p>
      <ul className="list">
        <li><a className="item" href="/confidentialite">{t('legal.privacyTitle')}</a></li>
        <li><a className="item" href="/conditions">{t('legal.termsTitle')}</a></li>
      </ul>
      <Publisher />
      <ContactForm />
    </article>
  )
}
