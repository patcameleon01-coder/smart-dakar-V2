import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Field, Notice } from './Ui'
import { uploadPhoto } from '../lib/api'
import { useAuth } from '../lib/auth'
import { ImageError } from '../lib/image'

/** Proposition d'une photo : jamais publiée automatiquement, elle reste privée jusqu'à validation par un modérateur. */
export function PhotoUpload({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [file, setFile] = useState<File | null>(null)
  const [alt, setAlt] = useState('')
  const [caption, setCaption] = useState('')
  const [source, setSource] = useState('')
  const [rights, setRights] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | string>('idle')
  if (!user) return <Notice>{t('photos.loginRequired')} <Link to="/connexion">{t('auth.signin')}</Link></Notice>
  if (state === 'done') return <Notice>{t('photos.sent')}</Notice>
  async function send() {
    if (!user || !file || !rights) return
    setState('sending')
    try {
      await uploadPhoto(user.id, establishmentId, file, alt, { caption, source })
      setState('done')
    } catch (e) {
      const code = e instanceof ImageError ? e.code : /quota|rate|limit/i.test(String((e as Error)?.message)) ? 'QUOTA' : 'ERROR'
      setState(code)
    }
  }
  const err = state !== 'idle' && state !== 'sending' ? t(`photos.err.${state}`, { defaultValue: t('photos.err.ERROR') }) : null
  return (
    <div className="stack card">
      <p className="muted">{t('photos.rules')}</p>
      <Field id="pu-f" label={t('pro.photoFile')}><input id="pu-f" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
      <Field id="pu-a" label={t('pro.photoAlt')}><input id="pu-a" value={alt} maxLength={160} onChange={(e) => setAlt(e.target.value)} /></Field>
      <Field id="pu-c" label={t('photos.caption')}><input id="pu-c" value={caption} maxLength={200} onChange={(e) => setCaption(e.target.value)} /></Field>
      <Field id="pu-s" label={t('photos.source')}><input id="pu-s" value={source} maxLength={200} onChange={(e) => setSource(e.target.value)} placeholder={t('photos.sourceHint')} /></Field>
      <label className="row"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> <span>{t('photos.rights')}</span></label>
      {err && <Notice kind="bad">{err}</Notice>}
      <button className="btn primary" disabled={!file || !rights || state === 'sending'} onClick={() => void send()}>{t('pro.photoSend')}</button>
    </div>
  )
}
