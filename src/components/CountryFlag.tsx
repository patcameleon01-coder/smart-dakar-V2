import { useState } from 'react'
import { flagUrl } from '../lib/countries'

/** Drapeau d'un pays (SVG local, rapport 4:3). Décoratif : le nom du pays est toujours écrit à côté. */
export function CountryFlag({ code, size = 20, className = '' }: { code: string; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (broken) return null
  return (
    <img
      className={`cflag ${className}`.trim()}
      src={flagUrl(code)}
      width={size}
      height={Math.round((size * 3) / 4)}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
    />
  )
}
