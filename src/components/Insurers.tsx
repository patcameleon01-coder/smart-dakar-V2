import { useTranslation } from 'react-i18next'
import type { Insurer } from '../lib/insurers'
import { Icon } from './Icon'

/** Encadré « Assurances acceptées », placé juste sous le nom du lieu. */
export function Insurers({ list, source }: { list: Insurer[]; source?: string | null }) {
  const { t } = useTranslation()
  if (list.length === 0) return null
  return (
    <section className="card insurers" aria-labelledby="h-insurers">
      <h2 id="h-insurers"><Icon name="shield" size={18} />{t('detail.insurers')}</h2>
      <ul>{list.map((i) => <li key={i.name}><strong>{i.name}</strong> <span className="muted small" lang="fr">{i.note}</span></li>)}</ul>
      <p className="small">{t('detail.insurersCall')}</p>
      {source && <details className="small"><summary>{t('detail.highlightsSource')}</summary><p className="muted" lang="fr">{source}</p></details>}
    </section>
  )
}
