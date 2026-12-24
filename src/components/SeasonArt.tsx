/** Décor de Noël et du Nouvel An : guirlande aux couleurs du Sénégal (dessin original). */
const Y = '#fdd835'
const FLAG = ['#00853f', Y, '#e31b23']

export function SeasonArt() {
  // Trois festons ; les ampoules suivent la courbe du fil.
  const bulbs: { x: number; y: number; a: number }[] = []
  for (let s = 0; s < 3; s++) for (let i = 1; i <= 5; i++) {
    const u = i / 6, x = s * 120 + u * 120, y = 4 + 4 * 30 * u * (1 - u)
    bulbs.push({ x, y, a: (Math.atan((30 * 4 * (1 - 2 * u)) / 120) * 180) / Math.PI })
  }
  return (
    <svg viewBox="0 0 360 62" className="season-svg" aria-hidden="true">
      {[0, 1, 2].map((s) => <path key={s} d={`M${s * 120} 4q60 60 120 0`} fill="none" stroke="var(--ink-2)" strokeWidth="1.600" />)}
      {bulbs.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.a})`} className={`tw tw${i % 3}`}>
          <rect x="-2.600" y="-1" width="5.200" height="5" rx="1" fill="var(--ink-2)" />
          <path d="M-4.600 8.500C-4.600 5 -2.500 4 0 4s4.600 1 4.600 4.500S2 17 0 17s-4.600-5-4.600-8.500z" fill={FLAG[i % 3]} />
          <path d="M-2 8.500c0-1.500.6-2.300 1.500-2.600" stroke="#fff" strokeOpacity=".75" strokeWidth="1.300" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {[120, 240].map((x) => <path key={x} transform={`translate(${x} 6)`} d="M0 -6l1.900 4.300 4.700.5-3.500 3.200 1 4.600L0 4.200l-4.100 2.400 1-4.600-3.500-3.200 4.700-.5z" fill={Y} stroke="#b78a00" strokeWidth=".6" />)}
    </svg>
  )
}
