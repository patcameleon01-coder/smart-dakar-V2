import { useTranslation } from 'react-i18next'
import { Notice } from '../components/Ui'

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
      <Notice kind="warn">{t('legal.reviewNeeded')}</Notice>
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
      <Notice kind="warn">{t('legal.reviewNeeded')}</Notice>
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
    </article>
  )
}
