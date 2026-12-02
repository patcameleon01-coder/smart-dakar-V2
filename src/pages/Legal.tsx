import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, Notice } from '../components/Ui'
import { anonId } from '../lib/analytics'
import { requireSupabase } from '../lib/supabase'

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

/**
 * Textes de base honnêtes sur le fonctionnement réel de l'application.
 * Ils doivent être relus par un juriste et complétés (identité de l'éditeur, contact DPO, droit applicable)
 * avant le lancement public — voir docs/LAUNCH-CHECKLIST.md.
 */
export function PrivacyPage() {
  const { t, i18n } = useTranslation()
  const fr = i18n.language !== 'en'
  const items = ['collect', 'geo', 'cache', 'rights', 'retention', 'processors'] as const
  return (
    <article className="stack">
      <h1>{t('legal.privacyTitle')}</h1>
      <Publisher />
      {items.map((k) => <section key={k} className="card"><h2>{t(`legal.privacy.${k}.h`)}</h2><p>{t(`legal.privacy.${k}.p`)}</p></section>)}
      <section className="card"><h2>{fr ? 'Mesure d’audience' : 'Audience measurement'}</h2><p>{fr ? 'Pour savoir combien d’appareils utilisent l’application, un identifiant aléatoire est enregistré sur votre appareil et envoyé au plus une fois par jour, avec le type d’usage (visite, ouverture depuis l’écran d’accueil, installation). Aucun nom, e-mail, adresse IP ni position n’y est associé. Le signal « Ne pas suivre » du navigateur est respecté.' : 'To know how many devices use the app, a random identifier is stored on your device and sent at most once a day, with the kind of use (visit, opened from home screen, install). No name, email, IP address or location is attached. The browser “Do Not Track” signal is honoured.'}</p></section>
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
