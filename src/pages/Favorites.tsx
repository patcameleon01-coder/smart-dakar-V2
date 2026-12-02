import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EstablishmentCard } from '../components/EstablishmentCard'
import { useCategoryLabel } from '../components/CategoryGrid'
import { Empty, ErrorBox, Loading, Notice, StaleNotice } from '../components/Ui'
import { listByIds, listFavorites } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useFavorites } from '../lib/favorites'
import { useLoaded } from '../lib/hooks'

export function FavoritesPage() {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const { ids } = useFavorites()
  const { label } = useCategoryLabel()
  const res = useLoaded(
    () => (user ? listFavorites() : listByIds([...ids]).then((data) => ({ data, stale: false }))),
    [user?.id, ids.size],
  )

  if (loading) return <Loading />
  return (
    <div className="stack">
      <h1>{t('nav.favorites')}</h1>
      {!user && (
        <Notice>{t('favorites.localNote')} <Link to="/connexion" state={{ from: '/favoris' }}>{t('auth.signin')}</Link></Notice>
      )}
      {res.stale && <StaleNotice savedAt={res.savedAt} />}
      {res.loading ? <Loading /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : res.data && res.data.length > 0
        ? <ul className="list">{res.data.map((e) => <EstablishmentCard key={e.id} e={e} categoryLabel={label(e.category_slug)} />)}</ul>
        : <Empty>{t('favorites.empty')}</Empty>}
    </div>
  )
}
