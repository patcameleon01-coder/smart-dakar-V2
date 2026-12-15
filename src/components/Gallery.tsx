import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { signPhotoUrls } from '../lib/api'
import type { Photo } from '../lib/types'

/** Galerie publique : seules les images approuvées s'affichent. Image principale d'abord, défilement horizontal, zoom, chargement différé. */
function accepted(photos: Photo[]) {
  return photos.filter((p) => p.moderation === 'accepted').sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || (a.position ?? 0) - (b.position ?? 0))
}

/** Drapeau du pays en grand, au même format que la photo de profil (fiches d'ambassade sans photo). */
export function FlagHero({ src, name, kind = 'flag', credit }: { src: string; name: string; kind?: string; credit?: string }) {
  return (
    <figure className={`photo-hero flag-hero is-${kind}`}>
      {kind === 'flag' && <div className="flag-bg" style={{ backgroundImage: `url(${src})` }} aria-hidden="true" />}
      <img src={src} alt={name} decoding="async" />
      {credit && <figcaption>{credit}</figcaption>}
    </figure>
  )
}

/** Photo de profil de la fiche (photo principale approuvée), avec crédit visible de l'auteur et de la licence. */
export function PhotoHero({ photos, name }: { photos: Photo[]; name: string }) {
  const first = useMemo(() => accepted(photos)[0], [photos])
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    if (first) void signPhotoUrls([first.storage_path]).then((u) => { if (alive) setUrl(u[first.storage_path] ?? null) })
    return () => { alive = false }
  }, [first])
  if (!first) return null
  return (
    <figure className="photo-hero">
      {url ? <img src={url} alt={first.alt_text ?? name} decoding="async" /> : <div className="photo-hero-ph" />}
      {first.caption && <figcaption>{first.caption}</figcaption>}
    </figure>
  )
}

export function hasAcceptedPhoto(photos: Photo[]): boolean {
  return accepted(photos).length > 0
}

export function Gallery({ photos, name, skipFirst = false, onMakePrimary }: { photos: Photo[]; name: string; skipFirst?: boolean; onMakePrimary?: (id: string) => Promise<void> }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState<string | null>(null)
  const list = useMemo(() => accepted(photos).slice(skipFirst ? 1 : 0), [photos, skipFirst])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    let alive = true
    void signPhotoUrls(list.map((p) => p.storage_path)).then((u) => { if (alive) setUrls(u) })
    return () => { alive = false }
  }, [list])
  useEffect(() => {
    if (open === null) return
    closeRef.current?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen((i) => (i === null ? i : (i + 1) % list.length))
      if (e.key === 'ArrowLeft') setOpen((i) => (i === null ? i : (i - 1 + list.length) % list.length))
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, list.length])
  if (list.length === 0) return null
  return (
    <>
      <div className="row" style={{ overflowX: 'auto', flexWrap: 'nowrap' }} role="list" aria-label={t('photos.gallery')}>
        {list.map((p, i) => urls[p.storage_path] && (
          <div key={p.id} role="listitem" className="gallery-item">
            <button type="button" onClick={() => setOpen(i)} aria-label={t('photos.zoom')} style={{ border: 0, padding: 0, background: 'none' }}>
              <img src={urls[p.storage_path]} alt={p.alt_text ?? p.caption ?? name} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" width={240} height={160} style={{ borderRadius: 12, objectFit: 'cover' }} />
            </button>
            {onMakePrimary && (
              <button type="button" className="btn small" disabled={busy !== null}
                onClick={() => { setBusy(p.id); void onMakePrimary(p.id).finally(() => setBusy(null)) }}>
                {busy === p.id ? '…' : t('photos.setPrimary')}
              </button>
            )}
          </div>
        ))}
      </div>
      {open !== null && list[open] && urls[list[open].storage_path] && (
        <div role="dialog" aria-modal="true" aria-label={name} onClick={() => setOpen(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgb(0 0 0 / .88)', zIndex: 60, display: 'grid', placeItems: 'center', padding: '1rem' }}>
          <figure style={{ margin: 0, maxWidth: '100%', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <img src={urls[list[open].storage_path]} alt={list[open].alt_text ?? name} style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 8 }} />
            {list[open].caption && <figcaption style={{ color: '#fff', marginTop: '.5rem' }}>{list[open].caption}</figcaption>}
          </figure>
          <button ref={closeRef} className="btn" style={{ position: 'fixed', top: 12, right: 12 }} onClick={() => setOpen(null)}>{t('personal.close')}</button>
        </div>
      )}
    </>
  )
}
