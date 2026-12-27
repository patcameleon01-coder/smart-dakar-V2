import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { listCategories } from '../lib/api'
import { useLoaded } from '../lib/hooks'
import type { Category } from '../lib/types'

export function useCategoryLabel() {
  const { i18n } = useTranslation()
  const cats = useLoaded(listCategories, [], { copy: 'categories' })
  const map = new Map<string, Category>((cats.data ?? []).map((c) => [c.slug, c]))
  const label = (slug: string | null | undefined) => {
    if (!slug) return undefined
    const c = map.get(slug)
    return c ? (i18n.language === 'en' ? c.name_en : c.name_fr) : undefined
  }
  return { label, categories: cats.data ?? [], loading: cats.loading }
}

import { hasPlaces, useCategoryCounts } from '../lib/categoryCounts'

export function CategoryGrid({ limit, variant = 'grid' }: { limit?: number; variant?: 'grid' | 'pills' }) {
  const { i18n } = useTranslation()
  const { categories } = useCategoryLabel()
  const counts = useCategoryCounts()
  const tops = categories.filter((c) => !c.parent_id && hasPlaces(counts, c.slug)).slice(0, limit)
  if (variant === 'pills') {
    return (
      <div className="cat-pills">
        {tops.map((c) => (
          <Link key={c.slug} to={`/categorie/${c.slug}`} className="cat-pill">
            <span className="cat-pill-ico"><Icon name={c.icon} size={24} /></span>
            <span>{i18n.language === 'en' ? c.name_en : c.name_fr}</span>
          </Link>
        ))}
      </div>
    )
  }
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
