import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../components/Icon'
import { Empty, ErrorBox, Loading } from '../components/Ui'
import { useOnDuty } from '../lib/duty'
import { formatDate, telHref } from '../lib/format'
import { directionsUrl } from '../lib/geo'
import { waShareUrl } from '../lib/share'

/** Page publique : pharmacies de garde du jour, d'après la liste officielle de la semaine saisie par l'administrateur. */
export function OnDutyPage() {
  const { t, i18n } = useTranslation()
  const { list, loading, error } = useOnDuty()
  const first = list[0]
  return (
    <div className="stack">
      <header className="stack">
        <h1>{t('duty.title')}</h1>
        <p className="muted">{t('duty.intro')}</p>
        <p className="small">{t('duty.rule')}</p>
      </header>
      {loading ? <Loading /> : error ? <ErrorBox error={error as Error} /> : list.length === 0 ? (
        <div className="stack">
          <Empty>{t('duty.empty')}</Empty>
          <div className="row">
            <Link className="btn primary" to="/recherche?cat=pharmacies&ouvert=1"><Icon name="clock" size={18} />{t('duty.openNow')}</Link>
            <Link className="btn" to="/categorie/pharmacies-de-nuit"><Icon name="moon" size={18} />{t('duty.night')}</Link>
            <Link className="btn danger" to="/urgences"><Icon name="phone" size={18} />{t('home.emergency')}</Link>
          </div>
        </div>
      ) : (
        <>
          <a className="btn primary" target="_blank" rel="noopener noreferrer" href={waShareUrl([`💊 *${t('duty.title')}* — ${formatDate(new Date().toISOString().slice(0, 10), i18n.language)}`, ...list.map((p) => `• *${p.name}*${[p.neighborhood, p.commune].filter(Boolean).length ? ` — ${[p.neighborhood, p.commune].filter(Boolean).join(', ')}` : ''}${p.phone ? `\n   📞 ${p.phone}` : ''}`), t('duty.verify'), `${window.location.origin}/pharmacies-de-garde`].join('\n'))}><Icon name="message" size={18} />{t('duty.shareList')}</a>
          <p className="badge ok">{t('duty.period', { from: formatDate(first.starts_on, i18n.language), to: formatDate(first.ends_on, i18n.language) })} · {t('duty.source', { s: first.source })}</p>
          <ul className="list">
            {list.map((p) => (
              <li key={p.id} className="item">
                <div className="row spread">
                  <Link to={`/lieu/${p.slug}`} className="title" style={{ color: 'inherit', textDecoration: 'none' }}>
                    <img className="item-photo is-flag is-pharmacy" src="/logos/pharmacie.svg" alt="" /> {p.name}
                  </Link>
                  <span className="badge ok">{t('duty.badge')}</span>
                </div>
                <div className="muted">{[p.neighborhood, p.commune].filter(Boolean).join(' · ') || t('common.unknown')}</div>
                <div className="row">
                  {p.phone && <a className="btn small primary" href={telHref(p.phone)}><Icon name="phone" size={16} />{t('detail.call')}</a>}
                  {p.lat != null && p.lng != null && <a className="btn small" href={directionsUrl({ lat: p.lat, lng: p.lng }, 'driving')} target="_blank" rel="noopener noreferrer"><Icon name="navigation" size={16} />{t('detail.directions')}</a>}
                </div>
              </li>
            ))}
          </ul>
          <p className="muted">{t('duty.verify')}</p>
          <div className="row">
            <Link className="btn" to="/categorie/pharmacies-de-nuit"><Icon name="moon" size={18} />{t('duty.night')}</Link>
            <Link className="btn danger" to="/urgences"><Icon name="phone" size={18} />{t('home.emergency')}</Link>
          </div>
        </>
      )}
    </div>
  )
}
