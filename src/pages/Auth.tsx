import { Flag } from '../components/Flag'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Field, Notice } from '../components/Ui'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { backendConfigured } from '../lib/config'
import { cleanPseudo } from '../lib/greeting'

type Mode = 'signin' | 'signup' | 'forgot'

function mapError(msg: string, t: (k: string) => string): string {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return t('auth.errors.invalid')
  if (m.includes('already registered') || m.includes('already been registered')) return t('auth.errors.exists')
  if (m.includes('email not confirmed')) return t('auth.errors.unconfirmed')
  if (m.includes('rate') || m.includes('too many')) return t('auth.errors.rate')
  if (m.includes('password')) return t('auth.errors.weak')
  return t('state.error')
}

export function AuthPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const nav = useNavigate()
  const loc = useLocation() as { state?: { from?: string; mode?: Mode } }
  const [mode, setMode] = useState<Mode>(loc.state?.mode === 'signup' ? 'signup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'info' | 'bad'; text: string } | null>(null)

  if (user) return <Navigate to={loc.state?.from ?? '/profil'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setMsg(null)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        nav(loc.state?.from ?? '/profil', { replace: true })
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { display_name: cleanPseudo(name) || undefined, pseudo: cleanPseudo(name) || undefined }, emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        setMsg({ kind: 'info', text: data.session ? t('auth.signedUp') : t('auth.checkEmail') })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/nouveau-mot-de-passe` })
        if (error) throw error
        // Message volontairement identique que le compte existe ou non (pas d'énumération de comptes).
        setMsg({ kind: 'info', text: t('auth.resetSent') })
      }
    } catch (err) {
      setMsg({ kind: 'bad', text: mapError(err instanceof Error ? err.message : '', t) })
    } finally { setBusy(false) }
  }

  if (!backendConfigured) {
    return <div className="stack"><h1>{t('auth.signin')}</h1><Notice kind="warn">{t('state.backendMissing')}</Notice></div>
  }

  return (
    <div className="stack auth">
      <header className="auth-head">
        <div className="auth-mark"><Flag width={56} className="brand-mark" /></div>
        <h1>{mode === 'forgot' ? t('auth.forgot') : t('ui.welcomeBack')}</h1>
        <p className="muted">{mode === 'forgot' ? t('auth.optional') : t('ui.welcomeSub')}</p>
      </header>
      {mode !== 'forgot' && (
        <div className="auth-tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'on' : ''} onClick={() => { setMode('signin'); setMsg(null) }}>{t('ui.tabSignin')}</button>
          <button role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => { setMode('signup'); setMsg(null) }}>{t('ui.tabSignup')}</button>
        </div>
      )}
      <form className="stack card" onSubmit={submit}>
        {mode === 'signup' && (
          <Field id="a-name" label={t('auth.name')}><input id="a-name" autoComplete="nickname" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        )}
        <Field id="a-email" label={t('auth.email')}>
          <input id="a-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {mode !== 'forgot' && (
          <Field id="a-pass" label={t('auth.password')} hint={mode === 'signup' ? t('auth.passwordHint') : undefined}>
            <input id="a-pass" type="password" required minLength={mode === 'signup' ? 10 : undefined} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        )}
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        <button className="btn primary block" disabled={busy}>{mode === 'signin' ? t('auth.signin') : mode === 'signup' ? t('auth.signup') : t('auth.sendReset')}</button>
        {mode === 'signin' && <button type="button" className="linkbtn" onClick={() => { setMode('forgot'); setMsg(null) }}>{t('auth.forgot')}</button>}
        {mode === 'forgot' && <button type="button" className="linkbtn" onClick={() => { setMode('signin'); setMsg(null) }}>{t('auth.haveAccount')}</button>}
      </form>
      <Link to="/" className="btn block">{t('ui.guest')}</Link>
      <p className="muted auth-legal">{t('auth.optional')} <Link to="/conditions">{t('legal.termsTitle')}</Link> · <Link to="/confidentialite">{t('legal.privacyTitle')}</Link></p>
    </div>
  )
}

/** Page ouverte depuis le lien reçu par e-mail : l'utilisateur définit un nouveau mot de passe. */
export function NewPasswordPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<{ kind: 'info' | 'bad'; text: string } | null>(null)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((evt) => { if (evt === 'PASSWORD_RECOVERY' || evt === 'SIGNED_IN') setReady(true) })
    void supabase.auth.getSession().then(({ data: s }) => { if (s.session) setReady(true) })
    return () => data.subscription.unsubscribe()
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return setMsg({ kind: 'bad', text: mapError(error.message, t) })
    setMsg({ kind: 'info', text: t('auth.passwordUpdated') })
    setTimeout(() => nav('/profil'), 1200)
  }

  return (
    <div className="stack">
      <h1>{t('auth.newPassword')}</h1>
      {!ready ? <Notice kind="warn">{t('auth.recoveryLinkNeeded')}</Notice> : (
        <form className="stack card" onSubmit={submit}>
          <Field id="np" label={t('auth.password')} hint={t('auth.passwordHint')}>
            <input id="np" type="password" required minLength={10} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          <button className="btn primary">{t('auth.save')}</button>
        </form>
      )}
    </div>
  )
}
