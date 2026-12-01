import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Empty, ErrorBox, Loading, Notice } from './Ui'
import * as api from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatDate } from '../lib/format'

type St = api.ModPhoto['moderation']

/** Modération des images (modérateurs et administrateurs) : aperçu, légende, ordre, image principale, approbation, rejet, suppression. */
export function PhotosAdmin() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState<St>('open')
  const res = useAsync(() => api.listPhotosForModeration(status), [status])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState<string | null>(null)
  const [edit, setEdit] = useState<Record<string, { caption: string; position: string; note: string }>>({})
  useEffect(() => {
    let alive = true
    void api.signPhotoUrls((res.data ?? []).map((p) => p.storage_path)).then((u) => { if (alive) setUrls(u) })
    return () => { alive = false }
  }, [res.data])

  async function act(fn: () => Promise<void>) {
    setMsg(null)
    try { await fn(); res.reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Error') }
  }
  const val = (p: api.ModPhoto) => edit[p.id] ?? { caption: p.caption ?? '', position: String(p.position), note: p.moderation_note ?? '' }
  const set = (p: api.ModPhoto, k: 'caption' | 'position' | 'note', v: string) => setEdit({ ...edit, [p.id]: { ...val(p), [k]: v } })

  return (
    <div className="stack">
      <div className="row" role="tablist">
        {(['open', 'accepted', 'rejected'] as St[]).map((s) => (
          <button key={s} role="tab" aria-selected={status === s} className={`btn small ${status === s ? 'primary' : ''}`} onClick={() => setStatus(s)}>{t(`photos.status.${s}`)}</button>
        ))}
      </div>
      {status === 'open' && (() => {
        const free = (res.data ?? []).filter((p) => api.isFreeLicensePhoto(p.storage_path))
        if (!free.length) return null
        const en = i18n.language === 'en'
        return (
          <div className="card stack">
            <p className="muted">{en
              ? `${free.length} free-licence photos (Wikimedia Commons, Flickr) are waiting. Check the previews below, then approve them in one go; author and licence stay displayed.`
              : `${free.length} photos libres (Wikimedia Commons, Flickr) attendent. Contrôlez les aperçus ci-dessous, puis approuvez-les d\u2019un coup ; l\u2019auteur et la licence restent affichés.`}</p>
            <button className="btn primary" onClick={() => {
              if (!window.confirm(en ? `Approve ${free.length} free-licence photos?` : `Approuver ${free.length} photos libres ?`)) return
              void act(async () => { for (const p of free) await api.moderatePhoto(p.id, { moderation: 'accepted' }) })
            }}>{en ? `Approve the ${free.length} free photos` : `Approuver les ${free.length} photos libres`}</button>
          </div>
        )
      })()}
      {msg && <Notice kind="bad">{msg}</Notice>}
      {res.loading ? <Loading /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : !res.data || res.data.length === 0 ? <Empty>{t('photos.none')}</Empty> : (
        <ul className="list">
          {res.data.map((p) => {
            const v = val(p)
            return (
              <li key={p.id} className="card stack">
                {urls[p.storage_path] ? <img src={urls[p.storage_path]} alt={p.alt_text ?? ''} loading="lazy" style={{ maxWidth: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 8 }} /> : <Loading />}
                <div><strong>{p.establishments?.name ?? p.establishment_id}</strong> <span className="muted">· {formatDate(p.created_at, i18n.language)}{p.is_primary ? ` · ${t('photos.primary')}` : ''}</span></div>
                <div className="muted">{t('photos.author')} : {p.uploaded_by ?? '—'}{p.source ? ` · ${t('photos.source')} : ${p.source}` : ''}</div>
                <input aria-label={t('photos.caption')} placeholder={t('photos.caption')} value={v.caption} maxLength={200} onChange={(e) => set(p, 'caption', e.target.value)} />
                <div className="row">
                  <input aria-label={t('photos.order')} type="number" style={{ width: 90 }} value={v.position} onChange={(e) => set(p, 'position', e.target.value)} />
                  <input aria-label={t('photos.note')} placeholder={t('photos.note')} value={v.note} maxLength={500} onChange={(e) => set(p, 'note', e.target.value)} style={{ flex: 1 }} />
                </div>
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <button className="btn small primary" onClick={() => void act(() => api.moderatePhoto(p.id, { moderation: 'accepted', caption: v.caption || null, position: Number(v.position) || 0, moderation_note: v.note || null }))}>{t('photos.approve')}</button>
                  {p.moderation === 'accepted' && <button className="btn small" onClick={() => void act(() => api.moderatePhoto(p.id, { is_primary: true }))}>{t('photos.makePrimary')}</button>}
                  {p.moderation === 'accepted' && <button className="btn small" onClick={() => void act(() => api.moderatePhoto(p.id, { caption: v.caption || null, position: Number(v.position) || 0 }))}>{t('photos.save')}</button>}
                  <button className="btn small" onClick={() => void act(() => api.moderatePhoto(p.id, { moderation: 'rejected', moderation_note: v.note || null }))}>{p.moderation === 'accepted' ? t('photos.suspend') : t('photos.reject')}</button>
                  <button className="btn small danger" onClick={() => { if (window.confirm(t('photos.confirmDelete'))) void act(() => api.deletePhoto(p)) }}>{t('photos.delete')}</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
