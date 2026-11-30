/** Drapeau du Sénégal : trois bandes verticales vert / jaune / rouge, étoile verte à cinq branches centrée sur la bande jaune.
 *  Décoratif par défaut (le nom « Smart Dakar » l'accompagne) ; passer `label` pour l'exposer aux lecteurs d'écran. */
export function Flag({ width = 30, label, className = '' }: { width?: number; label?: string; className?: string }) {
  const a11y = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const }
  return (
    <svg
      className={`flag ${className}`.trim()}
      width={width}
      height={Math.round((width * 2) / 3)}
      viewBox="0 0 60 40"
      focusable="false"
      shapeRendering="geometricPrecision"
      {...a11y}
    >
      <rect x="0" y="0" width="20" height="40" fill="#00853f" />
      <rect x="20" y="0" width="20" height="40" fill="#fdef42" />
      <rect x="40" y="0" width="20" height="40" fill="#e31b23" />
      <polygon points="30.00,9.50 32.36,16.76 39.99,16.76 33.81,21.24 36.17,28.49 30.00,24.01 23.83,28.49 26.19,21.24 20.01,16.76 27.64,16.76" fill="#00853f" />
    </svg>
  )
}
