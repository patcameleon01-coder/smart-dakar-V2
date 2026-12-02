import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { config, backendConfigured } from '../lib/config'
import { formatDate } from '../lib/format'
import type { Verification, Trust } from '../lib/types'

export function Loading() {
  const { t } = useTranslation()
  return (
    <div role="status" className="skeleton-wrap" aria-busy="true">
      <span className="sr-only">{t('state.loading')}</span>
      <div className="skeleton" /><div className="skeleton short" /><div className="skeleton" />
    </div>
  )
}

export function ErrorBox({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { t } = useTranslation()
  const notConfigured = error.message === 'BACKEND_NOT_CONFIGURED'
  return (
    <div className="banner bad" role="alert">
      <p>{notConfigured ? t('state.backendMissing') : t('state.error')}</p>
      {onRetry && !notConfigured && <button className="btn small" onClick={onRetry}>{t('state.retry')}</button>}
    </div>
  )
}

export function Empty({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="empty">
      <Icon name="search" size={28} />
      <p>{children ?? t('state.empty')}</p>
    </div>
  )
}

export function BackendMissing() {
  const { t } = useTranslation()
  // En mode démo, la bannière « démonstration » est déjà affichée par la mise en page.
  if (backendConfigured || config.demoData) return null
  return <div className="banner warn" role="status">{t('state.backendMissing')}</div>
}

export function StaleNotice({ savedAt }: { savedAt?: number }) {
  const { t, i18n } = useTranslation()
  const when = savedAt ? formatDate(new Date(savedAt).toISOString(), i18n.language) : null
  return (
    <div className="banner warn" role="status">
      <Icon name="wifi_off" size={16} /> {t('state.stale', { date: when ?? '—' })}
    </div>
  )
}

export function VerificationBadge({ status, trust, reason }: { status: Verification; trust?: Trust; reason?: string | null }) {
  const { t } = useTranslation()
  // Niveau calculé automatiquement quand il est connu ; sinon (démo, ancien cache) l'ancien statut.
  if (trust === 'verified') return <span className="badge ok" title={reason ?? undefined}><Icon name="badge-check" size={14} />{t('verification.verified')}</span>
  if (trust === 'to_check') return <span className="badge warn" title={reason ?? undefined}>{t('trust.toCheck')}</span>
  if (trust === 'community') return <span className="badge" title={reason ?? undefined}>{t('trust.community')}</span>
  if (status === 'verified') return <span className="badge ok"><Icon name="badge-check" size={14} />{t('verification.verified')}</span>
  if (status === 'pending') return <span className="badge warn">{t('verification.pending')}</span>
  if (status === 'rejected') return <span className="badge bad">{t('verification.rejected')}</span>
  return <span className="badge">{t('verification.unverified')}</span>
}

export function Field({ id, label, children, hint }: { id: string; label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <span className="muted">{hint}</span>}
    </div>
  )
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'warn' | 'bad'; children: ReactNode }) {
  return <div className={`banner ${kind === 'info' ? '' : kind}`} role={kind === 'bad' ? 'alert' : 'status'}>{children}</div>
}
