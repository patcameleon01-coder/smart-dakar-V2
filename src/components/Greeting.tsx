import { useTranslation } from 'react-i18next'
import { useAuth } from '../lib/auth'
import { dayIndex } from '../lib/guides'
import { dayPart, pseudoOf } from '../lib/greeting'

/** Salutation selon l'heure de Dakar, avec le pseudo du compte s'il existe. La question change chaque jour. */
export function Greeting() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const part = dayPart()
  const name = pseudoOf(user)
  const asks = t(`greet.ask.${part}`, { returnObjects: true }) as unknown
  const list = Array.isArray(asks) ? (asks as string[]) : []
  const ask = list.length ? list[dayIndex() % list.length] : ''
  return (
    <p className="home-greet" aria-live="off">
      <strong>{t(`greet.${part}`)}{name ? ` ${name}` : ''},</strong> <span>{ask.charAt(0).toLowerCase() + ask.slice(1)}</span>
    </p>
  )
}
