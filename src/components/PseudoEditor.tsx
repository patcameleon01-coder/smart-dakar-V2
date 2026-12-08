import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { cleanPseudo, pseudoOf } from '../lib/greeting'

/** Pseudo du compte (métadonnées Supabase Auth), modifiable dans le profil. */
export function PseudoEditor() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [v, setV] = useState(() => pseudoOf(user) ?? '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  if (!user || !supabase) return null
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setMsg(null)
    const p = cleanPseudo(v)
    const { error } = await supabase.auth.updateUser({ data: { pseudo: p || null } })
    setBusy(false)
    setMsg(error ? { ok: false, text: t('greet.pseudoError') } : { ok: true, text: t('greet.pseudoSaved') })
    if (!error) setV(p)
  }
  return (
    <form className="stack" onSubmit={save}>
      <label htmlFor="pseudo">{t('greet.pseudo')}</label>
      <div className="row">
        <input id="pseudo" autoComplete="nickname" maxLength={30} value={v} onChange={(e) => setV(e.target.value)} aria-describedby="pseudo-hint" />
        <button className="btn" disabled={busy}>{t('greet.pseudoSave')}</button>
      </div>
      <small id="pseudo-hint" className="muted">{t('greet.pseudoHint')}</small>
      {msg && <p role="status" className={msg.ok ? 'muted' : 'bad'}>{msg.text}</p>}
    </form>
  )
}
