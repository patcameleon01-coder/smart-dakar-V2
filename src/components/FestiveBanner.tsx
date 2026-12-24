import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../lib/auth'
import { festiveOf, type FestiveArt } from '../lib/festive'
import { pseudoOf } from '../lib/greeting'
import { SeasonArt, seasonDeco } from './SeasonArt'

const SEEN = 'sd:festive-closed'

function Art({ kind }: { kind: FestiveArt }) {
  const star = 'M24 9l4.2 10.2 11 .8-8.4 7.1 2.7 10.7L24 32l-9.500 5.800 2.700-10.700-8.400-7.100 11-.8z'
  return (
    <svg viewBox="0 0 48 48" width={48} height={48} aria-hidden="true" className="festive-art">
      {kind === 'flag' && <><path d="M7 12h12v24H7z" fill="#00853f" /><path d="M19 12h11v24H19z" fill="#fdef42" /><path d="M30 12h11v24H30z" fill="#e31b23" /><path d="M24.500 18.500l1.300 3.900h4.100l-3.300 2.400 1.200 3.900-3.300-2.400-3.300 2.400 1.200-3.900-3.300-2.400h4.100z" fill="#00853f" /></>}
      {kind === 'star' && <path d={star} fill="#f2b705" />}
      {kind === 'crescent' && <><path d="M29 8a16.500 16.500 0 1 0 10 25A14 14 0 1 1 29 8z" fill="#f2b705" /><path d="M35 14l1.600 4 4.200.3-3.200 2.700 1 4.100-3.600-2.200-3.600 2.200 1-4.100-3.200-2.700 4.200-.3z" fill="#f2b705" /></>}
      {kind === 'sun' && <><circle cx="24" cy="24" r="8" fill="#f2b705" /><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11.300 11.300l4.200 4.200M32.500 32.500l4.200 4.200M36.700 11.300l-4.200 4.200M15.500 32.500l-4.200 4.200" stroke="#f2b705" strokeWidth="3" strokeLinecap="round" /></>}
    </svg>
  )
}

/** Vœux du moment, selon le calendrier des fêtes du Sénégal. Se ferme pour toute la durée de la fête. */
export function FestiveBanner() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const f = festiveOf()
  const [closed, setClosed] = useState(() => { try { return localStorage.getItem(SEEN) } catch { return null } })
  if (!f || closed === f.key) return null
  const name = pseudoOf(user)
  const close = () => { setClosed(f.key); try { localStorage.setItem(SEEN, f.key) } catch { /* ignoré */ } }
  const wish = t(`festive.${f.id}.${f.phase}`, { year: f.year })
  const deco = ['christmas', 'yearEnd', 'newYear'].includes(f.id) ? seasonDeco() : 0
  return (
    <aside className={deco ? `festive season season-${deco}` : 'festive'} aria-label={t('festive.label')}>
      {deco ? <SeasonArt deco={deco} /> : <Art kind={f.art} />}
      <p>
        <strong>{f.phase === 'day' && name ? `${wish}, ${name}` : wish}{t('festive.bang')}</strong>
        <span>{f.phase === 'day' ? t(`festive.${f.id}.text`) : t('festive.soonText')}</span>
      </p>
      <button type="button" onClick={close} aria-label={t('festive.close')}>×</button>
    </aside>
  )
}
