import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

/** Sorties proposées pour le 1er janvier 2027 (jour férié). Liste fixe, affichée uniquement ce jour-là. */
export const SORTIE_DU_JOUR_DATE = { year: 2027, month: 0, day: 1 } as const

export const SORTIES_DU_JOUR: { slug: string; name: string; commune: string }[] = [
  { slug: 'parc-forestier-et-zoologique-de-hann', name: 'Parc forestier et zoologique de Hann', commune: 'Hann-Bel Air' },
  { slug: 'village-des-tortues-noflaye', name: 'Village des tortues de Noflaye', commune: 'Sangalkam' },
  { slug: 'plage-de-ngor', name: 'Plage de Ngor', commune: 'Ngor' },
  { slug: 'plages-de-l-le-de-ngor-5b20', name: "Plages de l'Île de Ngor", commune: 'Ngor' },
  { slug: 'plage-des-mamelles', name: 'Plage des Mamelles', commune: 'Ouakam' },
  { slug: 'plage-ouakam', name: 'Plage de Ouakam', commune: 'Ouakam' },
  { slug: 'jardin-botanique-ucad', name: "Jardin botanique de l'UCAD", commune: 'Fann-Point E-Amitié' },
  { slug: 'oceanium-de-dakar-3973', name: 'Océanium de Dakar', commune: 'Dakar-Plateau' },
  { slug: 'musee-des-civilisations-noires-aa6a', name: 'Musée des Civilisations Noires', commune: 'Gueule Tapée-Fass-Colobane' },
  { slug: 'pathe-dakar-0b772', name: 'Pathé Dakar', commune: 'Mermoz-Sacré Cœur' },
  { slug: 'cinema-liberte-bc90d', name: 'Cinéma Liberté', commune: 'Grand Dakar' },
]

/** Vrai si la date locale est le 1er janvier 2027. */
export function isSortieDuJour(now: Date = new Date()): boolean {
  return now.getFullYear() === SORTIE_DU_JOUR_DATE.year && now.getMonth() === SORTIE_DU_JOUR_DATE.month && now.getDate() === SORTIE_DU_JOUR_DATE.day
}

export function SortieDuJour() {
  const { i18n } = useTranslation()
  if (!isSortieDuJour()) return null
  const en = i18n.language.startsWith('en')
  return (
    <section className="stack" aria-labelledby="h-sortie">
      <h2 id="h-sortie">{en ? 'Going out today' : 'Sorties du jour'}</h2>
      <p className="muted">
        {en
          ? 'Public holiday: many places change their hours. Check with each place before you go.'
          : 'Jour férié : beaucoup de lieux changent leurs horaires. Vérifiez auprès de chaque lieu avant de vous déplacer.'}
      </p>
      <ul className="list">
        {SORTIES_DU_JOUR.map((s) => (
          <li key={s.slug}><Link to={`/lieu/${s.slug}`}><strong>{s.name}</strong> <span className="muted">{s.commune}</span></Link></li>
        ))}
      </ul>
    </section>
  )
}
