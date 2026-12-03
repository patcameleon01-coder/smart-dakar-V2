import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { signPhotoUrls, type ShowcasePlace } from '../lib/api'

/** Nom court pour la vitrine : « Île de Gorée — Embarcadère (Gare Maritime) » devient « Île de Gorée ». */
export function showcaseName(name: string): string {
  return name.split(' — ')[0].replace(/\s*\((?!Lac)[^)]*\)\s*$/, '').trim()
}

/** Wikimedia refuse parfois une rafale d'images : on réessaie deux fois avec un délai, puis on affiche le fond de repli. */
function ShowcaseImage({ src, eager, pos }: { src: string; eager: boolean; pos?: string | null }) {
  const [attempt, setAttempt] = useState(0)
  if (attempt > 2) return <span className="showcase-fallback" aria-hidden="true" />
  const url = attempt === 0 ? src : `${src}${src.includes('?') ? '&' : '?'}retry=${attempt}`
  return <img key={url} src={url} alt="" style={pos ? { objectPosition: pos } : undefined} loading={eager ? 'eager' : 'lazy'} decoding="async"
    onError={() => { setTimeout(() => setAttempt((a) => a + 1), 1200 * (attempt + 1)) }} />
}

/** Vitrine des lieux emblématiques : cartes photo en défilement horizontal, avec accroche et crédit de l'image. */
export function Showcase({ places, label }: { places: ShowcasePlace[]; label: (slug: string) => string | undefined }) {
  const { t, i18n } = useTranslation()
  const track = useRef<HTMLUListElement>(null)
  const en = i18n.language === 'en'
  // Les photos approuvées de l'appli sont dans un espace privé : on obtient des liens signés ; Wikimedia s'affiche tel quel.
  const [urls, setUrls] = useState<Record<string, string>>({})
  useEffect(() => {
    let alive = true
    const paths = places.map((p) => p.image).filter((x): x is string => !!x)
    void signPhotoUrls(paths).then((u) => { if (alive) setUrls(u) })
    return () => { alive = false }
  }, [places])
  const scroll = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * Math.round(track.current.clientWidth * 0.8), behavior: 'smooth' })

  return (
    <div className="showcase">
      <ul ref={track} className="showcase-track" aria-label={t('home.landmarks')}>
        {places.map((p, i) => {
          const tagline = (en ? p.tagline_en : p.tagline_fr) ?? (en ? p.tagline_fr : p.tagline_en)
          const kicker = (en ? p.kicker_en : p.kicker_fr) ?? label(p.category_slug) ?? ''
          return (
            <li key={p.id} className="showcase-item">
              <Link to={`/lieu/${p.slug}`} className="showcase-card">
                {p.image && urls[p.image]
                  ? <ShowcaseImage src={urls[p.image]} eager={i < 2} pos={p.image_pos} />
                  : <span className="showcase-fallback" aria-hidden="true" />}
                <span className="showcase-rank" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="showcase-text">
                  <span className="showcase-kicker">{kicker}{p.commune ? ` · ${p.commune}` : ''}</span>
                  <span className="showcase-name">{showcaseName(p.name)}</span>
                  {tagline && <span className="showcase-tagline">{tagline}</span>}
                </span>
              </Link>
              {p.credit && <small className="showcase-credit">{p.credit}</small>}
            </li>
          )
        })}
      </ul>
      <div className="showcase-nav" aria-hidden="true">
        <button type="button" className="btn small" tabIndex={-1} onClick={() => scroll(-1)}>‹</button>
        <button type="button" className="btn small" tabIndex={-1} onClick={() => scroll(1)}>›</button>
      </div>
    </div>
  )
}
