import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PlaceFact, PlaceFacts as Facts } from '../lib/types'
import { formatDate } from '../lib/format'
import { Icon } from './Icon'

/** Bande « L'essentiel » : ouvert/fermé, distance, prix, quartier — lisible d'un coup d'œil sous le titre. */
export function Essentials({ openNow, dist, price, area, founded }: { openNow: boolean | null; dist: string | null; price: string | null; area: string | null; founded?: number | null }) {
  const { t } = useTranslation()
  const items: Array<{ k: string; node: React.ReactNode; tone?: 'ok' | 'bad' }> = []
  if (openNow != null) items.push({ k: 'open', node: openNow ? t('facts.openNow') : t('facts.closedNow'), tone: openNow ? 'ok' : 'bad' })
  if (dist) items.push({ k: 'dist', node: <><Icon name="navigation" size={14} />{dist}</> })
  if (area) items.push({ k: 'area', node: <><Icon name="map-pin" size={14} />{area}</> })
  if (price) items.push({ k: 'price', node: t('facts.from', { p: price }) })
  if (founded) items.push({ k: 'founded', node: t('facts.founded', { y: founded }) })
  if (items.length === 0) return null
  return (
    <ul className="essentials" aria-label={t('facts.essential')}>
      {items.map((i) => <li key={i.k} className={i.tone ? `is-${i.tone}` : undefined}>{i.node}</li>)}
    </ul>
  )
}

/** Récit de la fiche : la première phrase en accroche, le reste déplié à la demande s'il est long. */
export function Story({ text, lang }: { text: string; lang?: string }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const parts = text.split(/(?<=[.!?])\s+/)
  const lead = parts[0] ?? text
  const rest = parts.slice(1).join(' ')
  const long = rest.length > 320
  return (
    <section className="story stack" aria-labelledby="h-story" lang={lang}>
      <h2 id="h-story">{t('facts.story')}</h2>
      <p className="story-lead">{lead}</p>
      {rest && <p className={long && !open ? 'story-rest is-clamped' : 'story-rest'}>{rest}</p>}
      {long && <button type="button" className="btn small ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? t('facts.readLess') : t('facts.readMore')}</button>}
    </section>
  )
}

function FactList({ items }: { items: PlaceFact[] }) {
  return (
    <ul className="fact-list">
      {[...items].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)).map((f, i) => (
        <li key={`${f.label}-${f.year ?? i}`}>
          {f.year != null && <span className="fact-year">{f.year}</span>}
          <span className="fact-label">{f.label}</span>
          {f.value && <strong className="fact-value">{f.value}</strong>}
        </li>
      ))}
    </ul>
  )
}

/** Faits vérifiés : distinctions, réussite scolaire, filières, agréments, partenaires — chaque bloc n'apparaît que s'il est rempli. */
export function FactsSections({ facts, lang }: { facts: Facts; lang: 'fr' | 'en' }) {
  const { t, i18n } = useTranslation()
  const specialty = lang === 'en' ? facts.specialty_en ?? facts.specialty_fr : facts.specialty_fr
  const standing = lang === 'en' ? facts.standing_en ?? facts.standing_fr : facts.standing_fr
  const influence = lang === 'en' ? facts.influence_en ?? facts.influence_fr : facts.influence_fr
  const blocks: React.ReactNode[] = []
  if (specialty) blocks.push(<section key="sp" className="card stack fact-card" aria-labelledby="h-unique"><h2 id="h-unique"><Icon name="star" size={18} />{t('facts.unique')}</h2><p>{specialty}</p></section>)
  if (standing) blocks.push(<section key="st" className="card stack fact-card" aria-labelledby="h-standing"><h2 id="h-standing"><Icon name="award" size={18} />{t('facts.standing')}</h2><p>{standing}</p></section>)
  if (influence) blocks.push(<section key="in" className="card stack fact-card" aria-labelledby="h-influence"><h2 id="h-influence"><Icon name="globe" size={18} />{t('facts.influence')}</h2><p>{influence}</p></section>)
  if (facts.awards?.length) blocks.push(<section key="aw" className="card stack fact-card" aria-labelledby="h-awards"><h2 id="h-awards"><Icon name="award" size={18} />{t('facts.awards')}</h2><FactList items={facts.awards} /></section>)
  if (facts.results?.length) blocks.push(<section key="rs" className="card stack fact-card" aria-labelledby="h-results"><h2 id="h-results"><Icon name="graduation-cap" size={18} />{t('facts.results')}</h2><FactList items={facts.results} /></section>)
  if (facts.programs?.length) blocks.push(<section key="pg" className="card stack fact-card" aria-labelledby="h-programs"><h2 id="h-programs"><Icon name="graduation-cap" size={18} />{t('facts.programs')}</h2><ul className="chips-list">{facts.programs.map((p) => <li key={p}>{p}</li>)}</ul></section>)
  if (facts.accreditations?.length) blocks.push(<section key="ac" className="card stack fact-card" aria-labelledby="h-accr"><h2 id="h-accr"><Icon name="shield" size={18} />{t('facts.accreditations')}</h2><FactList items={facts.accreditations} /></section>)
  if (facts.partners?.length) blocks.push(<section key="pt" className="card stack fact-card" aria-labelledby="h-partners"><h2 id="h-partners"><Icon name="globe" size={18} />{t('facts.partners')}</h2><ul className="chips-list">{facts.partners.map((p) => <li key={p}>{p}</li>)}</ul></section>)
  if (blocks.length === 0) return null
  return (
    <div className="stack facts" lang={lang === 'en' && !facts.specialty_en ? 'fr' : undefined}>
      {blocks}
      {(facts.sources?.length ?? 0) > 0 && (
        <p className="muted small">
          {t('facts.sources')} : {facts.sources!.map((s, i) => <span key={s.url}>{i > 0 && ' · '}<a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.label}</a></span>)}
          {facts.checked_on && <> — {t('facts.checked', { d: formatDate(facts.checked_on, i18n.language) })}</>}
        </p>
      )}
    </div>
  )
}
