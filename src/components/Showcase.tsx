import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ShowcasePlace } from '../lib/api'

/** Nom court pour la vitrine : « Île de Gorée — Embarcadère (Gare Maritime) » devient « Île de Gorée ». */
export function showcaseName(name: string): string {
  return name.split(' — ')[0].replace(/\s*\((?!Lac)[^)]*\)\s*$/, '').trim()
}

/** Vitrine des lieux emblématiques : cartes photo en défilement horizontal, avec accroche et crédit de l'image. */
export function Showcase({ places, label }: { places: ShowcasePlace[]; label: (slug: string) => string | undefined }) {
  const { t, i18n } = useTranslation()
  const track = useRef<HTMLUListElement>(null)
  const en = i18n.language === 'en'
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
                {p.image
                  ? <img src={p.image} alt="" loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />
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
