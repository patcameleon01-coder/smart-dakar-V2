import { useState } from 'react'
import { PseudoEditor } from '../components/PseudoEditor'
import { Link, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LangSwitch } from '../components/LangSwitch'
import { Icon } from '../components/Icon'
import { Loading, Notice } from '../components/Ui'
import { useAuth } from '../lib/auth'
import { clearCache } from '../lib/cache'
import { getTheme, setTheme, type ThemeChoice } from '../lib/theme'
import { usePosition } from '../lib/position'
import { supabase } from '../lib/supabase'
import { clearPrefs } from '../lib/prefs'
import { InstallButton } from '../components/InstallButton'
import { MyProfileCard } from '../components/MyProfileCard'

export function ProfilePage() {
  const { t } = useTranslation()
  const { user, loading, isStaff, isAdmin, roles, signOut } = useAuth()
  const pos = usePosition()
  const [theme, setT] = useState<ThemeChoice>(getTheme())
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'info' | 'bad'; text: string } | null>(null)

  if (loading) return <Loading />
  if (!user) return <Navigate to="/connexion" state={{ from: '/profil' }} replace />

  async function deleteAccount() {
    if (!supabase) return
    setMsg(null)
    const { error } = await supabase.functions.invoke('delete-account', { body: { confirm: true } })
    if (error) return setMsg({ kind: 'bad', text: t('profile.deleteFailed') })
    clearCache()
    await signOut()
  }

  return (
    <div className="stack">
      <h1>{t('profile.title')}</h1>
      <div className="card stack">
        <div><strong>{user.email}</strong></div>
        <div className="muted">{roles.filter((r) => r !== 'user').join(', ') || t('profile.standardAccount')}</div>
        <PseudoEditor />
      </div>

      <MyProfileCard />
      <section className="card stack" aria-labelledby="h-set">
        <h2 id="h-set"><Icon name="settings" size={18} /> {t('settings.title')}</h2>
        <div className="row spread"><span>{t('settings.language')}</span><LangSwitch /></div>
        <div className="row spread">
          <label htmlFor="theme">{t('settings.theme')}</label>
          <select id="theme" style={{ width: 'auto' }} value={theme} onChange={(e) => { const v = e.target.value as ThemeChoice; setT(v); setTheme(v) }}>
            <option value="system">{t('settings.themeSystem')}</option>
            <option value="light">{t('settings.themeLight')}</option>
            <option value="dark">{t('settings.themeDark')}</option>
          </select>
        </div>
        <div className="row spread">
          <span>{t('settings.geo')}: {pos.pos ? t('settings.geoOn') : t('settings.geoOff')}</span>
          {pos.pos ? <button className="btn small" onClick={pos.clear}>{t('map.stopSharing')}</button> : <button className="btn small" onClick={() => void pos.request()}>{t('home.useMyPosition')}</button>}
        </div>
        <div className="row spread">
          <span>{t('settings.offlineData')}</span>
          <button className="btn small" onClick={() => { clearCache(); setMsg({ kind: 'info', text: t('settings.cacheCleared') }) }}>{t('settings.clearCache')}</button>
        </div>
        <InstallButton compact />
        <div className="row spread">
          <Link className="btn small" to="/preferences">{t('personal.yourPrefs')}</Link>
          <button className="btn small" onClick={() => { clearPrefs(); setMsg({ kind: 'info', text: t('personal.resetDone') }) }}>{t('personal.reset')}</button>
        </div>
      </section>

      <nav className="list" aria-label={t('profile.shortcuts')}>
        <Link className="item" to="/signalements"><span className="title"><Icon name="flag" size={18} /> {t('reports.title')}</span></Link>
        <Link className="item" to="/contribuer"><span className="title"><Icon name="plus" size={18} /> {t('contribute.title')}</span></Link>
        <Link className="item" to="/pro"><span className="title"><Icon name="briefcase" size={18} /> {t('pro.title')}</span></Link>
        {isStaff && <Link className="item" to="/admin"><span className="title"><Icon name="lock" size={18} /> {t('admin.title')}{isAdmin ? '' : ` (${t('admin.moderation')})`}</span></Link>}
        <Link className="item" to="/a-propos"><span className="title"><Icon name="info" size={18} /> {t('legal.aboutTitle')}</span></Link>
      </nav>

      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="row">
        <button className="btn" onClick={() => void signOut()}>{t('profile.signout')}</button>
        <button className="btn danger" onClick={() => setConfirmDelete(true)}>{t('profile.delete')}</button>
      </div>
      {confirmDelete && (
        <div className="banner bad stack" role="alertdialog" aria-labelledby="del-t">
          <strong id="del-t">{t('profile.deleteConfirmTitle')}</strong>
          <p>{t('profile.deleteConfirmBody')}</p>
          <div className="row">
            <button className="btn danger" onClick={() => void deleteAccount()}>{t('profile.deleteConfirm')}</button>
            <button className="btn" onClick={() => setConfirmDelete(false)}>{t('common.cancel')}</button>
          </div>
        </div>
      )}
    </div>
  )
}
