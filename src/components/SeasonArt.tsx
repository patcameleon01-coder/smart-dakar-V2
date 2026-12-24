/** Décors de Noël et du Nouvel An (dessins originaux). 1 guirlande · 2 nuit sur Dakar · 3 baobab de fête. */
export type Deco = 1 | 2 | 3
const DEFAULT_DECO: Deco = 1
export function seasonDeco(): Deco {
  const d = Number(new URLSearchParams(location.search).get('decor'))
  return d === 1 || d === 2 || d === 3 ? d : DEFAULT_DECO
}
const G = '#00853f', Y = '#fdd835', R = '#e31b23'
const FLAG = [G, Y, R]

function Garland() {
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

function Firework({ x, y, r, c, k }: { x: number; y: number; r: number; c: string; k: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`tw tw${k}`} stroke={c} strokeLinecap="round" strokeWidth="2">
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, l = i % 2 ? r * 0.72 : r; return <line key={i} x1={Math.cos(a) * r * 0.35} y1={Math.sin(a) * r * 0.35} x2={Math.cos(a) * l} y2={Math.sin(a) * l} /> })}
    </g>
  )
}

function Night() {
  const dark = '#0a2130', win = '#ffd66b'
  const b = [[128, 40, 20], [150, 54, 16], [168, 34, 22], [212, 46, 18], [232, 60, 15], [249, 38, 22]]
  return (
    <svg viewBox="0 -44 360 234" preserveAspectRatio="xMidYMax slice" className="season-svg" aria-hidden="true">
      <defs><linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c2f4a" /><stop offset=".7" stopColor="#1f5c74" /><stop offset="1" stopColor="#d98b4a" /></linearGradient></defs>
      <rect y="-44" width="360" height="234" fill="url(#sn)" />
      {[[20, 84], [14, -34], [150, 86], [206, -30], [232, 20], [298, -12], [300, 92], [250, -34], [345, 40], [110, 92]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.300" fill="#fff" className={`tw tw${i % 3}`} />)}
      <Firework x={274} y={26} r={28} c={Y} k={0} /><Firework x={324} y={66} r={20} c="#ff6b63" k={1} /><Firework x={256} y={76} r={16} c="#5fe39a" k={2} />
      {/* Mamelles et phare */}
      <path d="M0 160C14 126 42 120 60 142C74 118 104 118 124 160z" fill="#123a4c" />
      <path d="M37 129l2.500-22h7l2.500 22z" fill="#f4f0e4" /><rect x="38.500" y="101" width="9" height="6" rx="1" fill={win} /><path d="M37.500 101h11L43 95z" fill={R} />
      <path d="M48 102l74-15v30z" fill="#ffe9a8" opacity=".22" />
      {/* Ville */}
      {b.map(([x, h, w], i) => (
        <g key={i}><rect x={x} y={160 - h} width={w} height={h} fill={dark} />
          {Array.from({ length: Math.floor(h / 10) }, (_, r) => [0, 1].map((c) => (r * 2 + c + i) % 3 ? <rect key={`${r}${c}`} x={x + 4 + c * (w / 2 - 1)} y={160 - h + 5 + r * 9} width="3.500" height="4" fill={win} /> : null))}</g>
      ))}
      {/* Obélisque */}
      <path d="M196 160l3-52 3.500-6 3.500 6 3 52z" fill="#e9e2cf" />
      {/* Mosquée à deux minarets */}
      <g fill={dark}><rect x="286" y="138" width="44" height="22" /><path d="M296 138a12 12 0 0 1 24 0z" /><path d="M280 160v-50l4-8 4 8v50zM328 160v-50l4-8 4 8v50z" /></g>
      <circle cx="284" cy="100" r="1.700" fill={win} /><circle cx="332" cy="100" r="1.700" fill={win} />
      {/* Mer et pirogue */}
      <rect y="160" width="360" height="30" fill="#0d3a50" />
      <path d="M150 170h40M230 178h50M20 180h40M300 169h34" stroke={win} strokeOpacity=".45" strokeWidth="1.500" strokeLinecap="round" />
      <path d="M62 168q34 13 72-3q-7 17-20 17H82q-12 0-20-14z" fill={G} /><path d="M66.500 173q32 9 62-2l-2.500 4q-28 7-56 1z" fill={Y} /><path d="M71 178q26 4 51-1-3 5-8 5H82q-6 0-11-4z" fill={R} />
    </svg>
  )
}

function Baobab() {
  const balls: [number, number, string][] = [[38, 40, R], [58, 26, Y], [82, 18, G], [104, 26, R], [126, 38, Y], [50, 52, G], [72, 40, R], [94, 42, Y], [114, 54, G], [28, 58, Y], [136, 58, R], [82, 58, '#ffffff']]
  return (
    <svg viewBox="0 0 164 160" className="season-svg" aria-hidden="true">
      <ellipse cx="82" cy="148" rx="74" ry="9" fill="#d9b06a" />
      <g fill="none" stroke="#8a5a34" strokeLinecap="round"><path d="M70 100C58 78 44 74 30 60M76 96C68 70 62 56 56 38M88 96C92 70 100 58 108 38M96 100C108 80 122 74 136 60M82 96V34" strokeWidth="8" /><path d="M50 78L34 80M114 78l16 2M64 60L48 54M101 60l16-6" strokeWidth="5" /></g>
      <path d="M62 92q20 14 40 0q-1 30 9 55q-29 8-58 0q10-25 9-55z" fill="#8a5a34" /><path d="M74 106q-1 22-6 38M90 106q1 22 6 38" stroke="#6d4425" strokeWidth="2" fill="none" />
      <g fill="#2e8b4f"><ellipse cx="30" cy="56" rx="22" ry="13" /><ellipse cx="54" cy="36" rx="24" ry="15" /><ellipse cx="82" cy="26" rx="26" ry="15" /><ellipse cx="110" cy="36" rx="24" ry="15" /><ellipse cx="135" cy="56" rx="22" ry="13" /><ellipse cx="82" cy="50" rx="34" ry="14" /></g>
      <path d="M12 60q22 16 44-6t50 6q26 14 46-2" fill="none" stroke={Y} strokeWidth="2" />
      {balls.map(([x, y, c], i) => <g key={i} className={`tw tw${i % 3}`}><circle cx={x} cy={y} r="5" fill={c} /><circle cx={x - 1.600} cy={y - 1.700} r="1.300" fill="#fff" opacity=".85" /></g>)}
      <path d="M82 -1l3.200 7 7.600.8-5.700 5.100 1.600 7.500L82 15.600l-6.700 3.800 1.600-7.500-5.700-5.100 7.600-.8z" fill="#f2b705" />
      <g><rect x="24" y="130" width="24" height="19" rx="2" fill={R} /><path d="M34 130h4v19h-4zM24 137h24v3.500H24z" fill={Y} /><path d="M36 130q-9-9-9-3t9 3q9-9 9-3t-9 3z" fill="none" stroke={Y} strokeWidth="2" /></g>
      <g><rect x="116" y="126" width="28" height="23" rx="2" fill={G} /><path d="M128 126h4v23h-4zM116 135h28v3.500h-28z" fill="#fff" /><path d="M130 126q-9-9-9-3t9 3q9-9 9-3t-9 3z" fill="none" stroke="#fff" strokeWidth="2" /></g>
    </svg>
  )
}

export function SeasonArt({ deco }: { deco: Deco }) {
  return deco === 1 ? <Garland /> : deco === 2 ? <Night /> : <Baobab />
}
