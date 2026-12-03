import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, Notice } from './Ui'
import { useCategoryLabel } from './CategoryGrid'
import { compact, parseEstablishment, type EstablishmentInput } from '../lib/validate'
import type { EstablishmentDetail } from '../lib/types'
import { listQuartiers } from '../lib/api'
import { useLoaded } from '../lib/hooks'

type Initial = Partial<Pick<EstablishmentDetail, 'name' | 'category_id' | 'address' | 'neighborhood' | 'commune' | 'phone' | 'whatsapp' | 'website' | 'description_fr' | 'description_en' | 'lat' | 'lng'>>

interface Props {
  initial?: Initial
  submitLabel: string
  /** Reçoit uniquement les champs renseignés et valides. */
  onSubmit: (value: Partial<EstablishmentInput>) => Promise<void>
  lockCategory?: boolean
}

const str = (v: unknown) => (v == null ? '' : String(v))

export function EstablishmentForm({ initial = {}, submitLabel, onSubmit, lockCategory }: Props) {
  const { t, i18n } = useTranslation()
  const { categories } = useCategoryLabel()
  const [v, setV] = useState<Record<string, string>>({
    name: str(initial.name), category_id: str(initial.category_id), address: str(initial.address),
    neighborhood: str(initial.neighborhood), commune: str(initial.commune), phone: str(initial.phone),
    whatsapp: str(initial.whatsapp), website: str(initial.website), description_fr: str(initial.description_fr),
    description_en: str(initial.description_en), lat: str(initial.lat), lng: str(initial.lng),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle')

  const set = (k: string) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }))
  const err = (k: string) => (errors[k] ? t(`form.errors.${errors[k]}`, { defaultValue: t('form.errors.invalid') }) : undefined)
  const tops = categories.filter((c) => !c.parent_id)
  const subs = categories.filter((c) => c.parent_id)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const r = parseEstablishment(v)
    if (!r.ok) { setErrors(r.errors); return }
    setErrors({})
    setState('sending')
    try { await onSubmit(compact(r.value)); setState('idle') } catch { setState('error') }
  }

  const quartiers = useLoaded(listQuartiers, [])
  const text = (k: string, label: string, extra: Record<string, unknown> = {}) => (
    <Field id={`f-${k}`} label={label} hint={err(k)}>
      <input id={`f-${k}`} value={v[k]} onChange={set(k)} aria-invalid={Boolean(errors[k])} {...extra} />
    </Field>
  )

  return (
    <form className="stack card" onSubmit={submit} noValidate>
      {text('name', t('form.name'), { required: true, maxLength: 160 })}
      <Field id="f-cat" label={t('form.category')} hint={err('category_id')}>
        <select id="f-cat" value={v.category_id} onChange={set('category_id')} disabled={lockCategory} required>
          <option value="">—</option>
          {tops.map((top) => (
            <optgroup key={top.id} label={i18n.language === 'en' ? top.name_en : top.name_fr}>
              <option value={top.id}>{i18n.language === 'en' ? top.name_en : top.name_fr}</option>
              {subs.filter((s) => s.parent_id === top.id || s.parent_id === top.slug).map((s) => <option key={s.id} value={s.id}>{i18n.language === 'en' ? s.name_en : s.name_fr}</option>)}
            </optgroup>
          ))}
        </select>
      </Field>
      {text('address', t('form.address'))}
      {text('neighborhood', t('form.neighborhood'), { list: 'form-quartiers', autoComplete: 'off' })}
      <datalist id="form-quartiers">
        {(quartiers.data ?? []).map((x) => <option key={x.name} value={x.name}>{x.commune ?? ''}</option>)}
      </datalist>
      {text('commune', t('form.commune'))}
      {text('phone', t('form.phone'), { type: 'tel', inputMode: 'tel', placeholder: '+221 …' })}
      {text('whatsapp', 'WhatsApp', { type: 'tel', inputMode: 'tel' })}
      {text('website', t('form.website'), { type: 'url', inputMode: 'url', placeholder: 'https://' })}
      <div className="row" style={{ alignItems: 'start' }}>
        <div style={{ flex: 1, minWidth: 140 }}>{text('lat', t('form.lat'), { inputMode: 'decimal' })}</div>
        <div style={{ flex: 1, minWidth: 140 }}>{text('lng', t('form.lng'), { inputMode: 'decimal' })}</div>
      </div>
      <p className="muted">{t('form.coordsHelp')}</p>
      <Field id="f-dfr" label={t('form.descriptionFr')}><textarea id="f-dfr" maxLength={1000} value={v.description_fr} onChange={set('description_fr')} /></Field>
      <Field id="f-den" label={t('form.descriptionEn')}><textarea id="f-den" maxLength={1000} value={v.description_en} onChange={set('description_en')} /></Field>
      {state === 'error' && <Notice kind="bad">{t('state.error')}</Notice>}
      <button className="btn primary" disabled={state === 'sending'}>{submitLabel}</button>
    </form>
  )
}
