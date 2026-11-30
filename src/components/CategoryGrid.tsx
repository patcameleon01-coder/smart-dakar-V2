import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { listCategories } from '../lib/api'
import { useLoaded } from '../lib/hooks'
import type { Category } from '../lib/types'

export function useCategoryLabel() {
  const { i18n } = useTranslation()
  const cats = useLoaded(listCategories, [])
  const map = new Map<string, Category>((cats.data ?? []).map((c) => [c.slug, c]))
  const label = (slug: string | null | undefined) => {
    if (!slug) return undefined
    const c = map.get(slug)
    return c ? (i18n.language === 'en' ? c.name_en : c.name_fr) : undefined
  }
  return { label, categories: cats.data ?? [], loading: cats.loading }
}

export function CategoryGrid({ limit }: { limit?: number }) {
  const { i18n } = useTranslation()
  const { categories } = useCategoryLabel()
  const tops = categories.filter((c) => !c.parent_id).slice(0, limit)
  return (
    <div className="grid-cats">
      {tops.map((c) => (
        <Link key={c.slug} to={`/categorie/${c.slug}`} className="cat">
          <Icon name={c.icon} size={26} />
          <span>{i18n.language === 'en' ? c.name_en : c.name_fr}</span>
        </Link>
      ))}
    </div>
  )
}
