import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { countryName, usePrefs } from '../lib/prefs'
import { formatConverted, timeIn, useFx } from '../lib/fx'
import { useNow } from '../lib/hooks'
import { CountryFlag } from './CountryFlag'

/**
 * « Mon espace » : statut, nationalité, quartier. Pour un visiteur étranger : l'heure de son pays et le taux
 * de conversion de sa monnaie en francs CFA. Tout reste sur l'appareil (préférences locales).
 */
export function MyProfileCard() {
  const { t, i18n } = useTranslation()
  const p = usePrefs()
  const now = useNow(30_000)
  const fx = useFx(p.country)
  const lang = i18n.language
  if (!p.profile && !p.country && !p.quarter) return null
  const foreign = !!p.country && p.country !== 'SN'
  const home = foreign ? timeIn(p.country!, lang, now) : null
  return (
    <section className="card stack me-card" aria-labelledby="h-me">
      <h2 id="h-me">{t('me.title')}</h2>
      <dl className="me-grid">
        {p.profile && <><dt>{t('me.status')}</dt><dd>{t(`me.statusLabel.${p.profile}`)}</dd></>}
        {p.country && <><dt>{t('me.nationality')}</dt><dd><CountryFlag code={p.country} size={18} /> {countryName(p.country, lang)}</dd></>}
        <dt>{t('me.quarter')}</dt><dd>{p.quarter ?? <Link to="/preferences">{t('me.addQuarter')}</Link>}</dd>
        {home && <><dt>{t('me.homeTime', { country: countryName(p.country!, lang) })}</dt><dd>{home}</dd></>}
        {foreign && fx && fx.currency !== 'XOF' && (
          <><dt>{t('me.rate')}</dt><dd>1 000 FCFA {formatConverted(1000, fx, lang)}{fx.fixed ? ` · ${t('me.fixedParity')}` : ''}</dd></>
        )}
      </dl>
      {foreign && fx && !fx.fixed && <p className="muted" style={{ fontSize: '.8rem' }}>{t('me.rateSource')}</p>}
      <div className="row"><Link to="/preferences" className="btn small">{t('personal.edit')}</Link></div>
    </section>
  )
}
