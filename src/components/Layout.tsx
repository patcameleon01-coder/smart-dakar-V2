import { useEffect } from 'react'
import { Flag } from './Flag'
import { listenInstall, trackUsage } from '../lib/analytics'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { LangSwitch } from './LangSwitch'
import { useOnline } from '../lib/hooks'
import { useAuth } from '../lib/auth'
import { config, backendConfigured } from '../lib/config'

import { MovedBanner } from './MovedBanner'
import { UpdateBanner } from './UpdateBanner'

export function Layout() {
  const { t } = useTranslation()
  const online = useOnline()
  const { user } = useAuth()
  const { pathname } = useLocation()
  useEffect(() => { trackUsage(); return listenInstall() }, [])
  // Le bouton flottant n'apparaît ni sur la page Urgences ni sur les écrans de saisie, pour ne rien masquer.
  const showFab = !/^\/(urgences|connexion|contribuer|pro|admin|lieu\/)/.test(pathname)

  const nav = [
    { to: '/', icon: 'home', label: t('nav.home'), end: true },
    { to: '/recherche', icon: 'search', label: t('nav.search') },
    { to: '/carte', icon: 'map', label: t('nav.map'), center: true },
    { to: '/favoris', icon: 'heart', label: t('nav.favorites') },
    { to: user ? '/profil' : '/connexion', icon: 'user', label: user ? t('nav.profile') : t('nav.signin') },
  ]

  return (
    <div className="app">
      <a href="#main" className="sr-only">{t('nav.skip')}</a>
      <header className="topbar">
        <Link to="/" className="brand"><Flag width={30} className="brand-mark" />Smart Dakar</Link>
        <Link to="/urgences" className="sos" aria-label={t('home.emergency')}><Icon name="phone" size={18} /><span>SOS</span></Link>
        <LangSwitch />
      </header>
      {!online && <div className="banner warn" role="status" style={{ margin: '0.5rem 1rem 0' }}><Icon name="wifi_off" size={16} /> {t('state.offline')}</div>}
      {!backendConfigured && config.demoData && <div className="banner demo" role="status" style={{ margin: '0.5rem 1rem 0' }}>{t('state.demoBanner')}</div>}
      <MovedBanner />
        <UpdateBanner />
      <main id="main" className="main"><Outlet /></main>
      {showFab && (
        <aside aria-label={t('emergency.fab')}><Link to="/urgences" className="fab-sos" aria-label={t('emergency.fab')} onClick={() => { try { navigator.vibrate?.(12) } catch { /* retour haptique facultatif */ } }}>
          <Icon name="phone" size={20} /><span>{t('emergency.fab')}</span>
        </Link></aside>
      )}
      <nav className="bottomnav" aria-label={t('nav.main')}>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={n.center ? 'nav-center' : undefined}>
            {n.center ? <span className="nav-bubble"><Icon name={n.icon} /></span> : <Icon name={n.icon} />}<span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
