import { useTranslation } from 'react-i18next'
import { getReflexes } from '../lib/api'
import { useLoaded } from '../lib/hooks'

/** Rubrique « Bons réflexes avant de partir » : exactement deux conseils, issus des informations de la fiche. */
export function Reflexes({ id }: { id: string }) {
  const { t, i18n } = useTranslation()
  const r = useLoaded(async () => ({ data: await getReflexes(id), stale: false }), [id])
  const list = r.data ? (i18n.language.startsWith('en') ? r.data.en : r.data.fr) : null
  if (!list || list.length !== 2) return null
  return (
    <section className="card stack" aria-labelledby="h-reflexes">
      <h2 id="h-reflexes">{t('reflexes.title')}</h2>
      <ul className="reflexes">
        {list.map(([action, text]) => <li key={action}><strong>{action}</strong> : {text}</li>)}
      </ul>
      <p className="muted small">{t('reflexes.note')}</p>
    </section>
  )
}
