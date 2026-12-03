import type { ReactElement } from 'react'
import type { ProfileKind } from '../lib/prefs'

/**
 * Illustrations originales des profils (SVG, aucune image externe) : silhouettes sombres
 * sur un ciel rose-violet au crépuscule, avec collines à l'horizon et une terrasse au premier plan.
 */
const INK = '#1d1226'

function Sky({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4c9dc" />
          <stop offset=".62" stopColor="#d7b2dd" />
          <stop offset="1" stopColor="#b79ad1" />
        </linearGradient>
      </defs>
      <rect width="160" height="120" fill={`url(#sky-${id})`} />
      <circle cx="128" cy="92" r="26" fill="#fde6ef" opacity=".55" />
      <path d="M0 98 C18 90 30 93 44 96 S72 88 92 94 128 90 160 96 V104 H0Z" fill="#8f7aa8" opacity=".55" />
      <rect y="102" width="160" height="18" fill={INK} />
    </>
  )
}

/** Personnage debout : tête, corps en robe ou costume, bras paramétrables. */
function Person({ x, robe = false, armL = 'down', armR = 'down', cap = false, scale = 1 }: {
  x: number; robe?: boolean; armL?: 'down' | 'up' | 'out' | 'hold'; armR?: 'down' | 'up' | 'out' | 'hold'; cap?: boolean; scale?: number
}) {
  const arm = (side: -1 | 1, pose: string) => {
    const sx = x + side * 7
    if (pose === 'up') return `M${sx} 62 L${sx + side * 6} 44`
    if (pose === 'out') return `M${sx} 62 L${sx + side * 15} 56`
    if (pose === 'hold') return `M${sx} 62 L${sx + side * 9} 70`
    return `M${sx} 62 L${sx + side * 3} 80`
  }
  return (
    <g transform={`translate(${x} 102) scale(${scale}) translate(${-x} -102)`} fill={INK} stroke={INK} strokeLinecap="round">
      <circle cx={x} cy="50" r="6" stroke="none" />
      {cap && <path d={`M${x - 9} 44 L${x} 40 L${x + 9} 44 L${x} 47Z`} stroke="none" />}
      {robe
        ? <path d={`M${x - 8} 58 Q${x} 55 ${x + 8} 58 L${x + 12} 96 L${x - 12} 96Z`} stroke="none" />
        : <path d={`M${x - 7} 58 Q${x} 55 ${x + 7} 58 L${x + 7} 80 L${x - 7} 80Z`} stroke="none" />}
      {!robe && <path d={`M${x - 4} 80 L${x - 5} 101 M${x + 4} 80 L${x + 5} 101`} strokeWidth="5" fill="none" />}
      {robe && <path d={`M${x - 4} 96 L${x - 4} 101 M${x + 4} 96 L${x + 4} 101`} strokeWidth="4" fill="none" />}
      <path d={arm(-1, armL)} strokeWidth="4.5" fill="none" />
      <path d={arm(1, armR)} strokeWidth="4.5" fill="none" />
    </g>
  )
}

function Native() {
  // Baobab et deux personnes en boubou qui saluent.
  return (
    <g>
      <g fill={INK}>
        <path d="M108 102 C104 90 106 74 112 64 C114 60 122 60 124 64 C130 74 132 90 128 102Z" />
        <path d="M113 64 C104 58 98 54 90 54 M116 62 C112 52 108 46 104 40 M120 62 C122 52 126 46 132 42 M123 64 C132 58 140 56 148 56" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <ellipse cx="90" cy="52" rx="7" ry="4" /><ellipse cx="103" cy="38" rx="7" ry="4" /><ellipse cx="133" cy="40" rx="7" ry="4" /><ellipse cx="148" cy="54" rx="7" ry="4" />
      </g>
      <Person x={42} robe armL="up" armR="out" />
      <Person x={70} robe armL="down" armR="up" scale={0.92} />
    </g>
  )
}

function Student() {
  return (
    <g>
      <Person x={34} robe cap armL="up" armR="down" />
      <Person x={62} robe cap armL="down" armR="down" />
      <Person x={90} robe armL="down" armR="up" />
      <path d="M100 30 L110 26 L120 30 L110 33Z" fill={INK} />
      <Person x={124} robe cap armL="out" armR="up" />
    </g>
  )
}

function Tourist() {
  return (
    <g fill={INK}>
      <Person x={56} armL="out" armR="hold" />
      <rect x="62" y="58" width="9" height="14" rx="2" />{/* sac à dos */}
      <Person x={92} armL="hold" armR="down" />
      <path d="M83 45 Q92 38 101 45Z" />
      <path d="M78 64 L88 60 L88 74 L78 77Z" />{/* carte */}
      <rect x="110" y="80" width="16" height="21" rx="3" />{/* valise */}
      <path d="M114 80 V74 H122 V80" stroke={INK} strokeWidth="2.5" fill="none" />
      <circle cx="114" cy="102" r="1.6" /><circle cx="122" cy="102" r="1.6" />
    </g>
  )
}

function Resident() {
  return (
    <g fill={INK}>
      <path d="M96 102 V66 L120 48 L144 66 V102Z" />{/* maison */}
      <rect x="114" y="80" width="11" height="22" fill="#d7b2dd" />
      <rect x="102" y="72" width="8" height="8" fill="#d7b2dd" />
      <Person x={48} armL="hold" armR="hold" />
      <rect x="38" y="60" width="20" height="14" rx="1.5" />{/* carton */}
      <Person x={76} armL="out" armR="down" scale={0.95} />
    </g>
  )
}

function Entrepreneur() {
  return (
    <g fill={INK}>
      <g opacity=".8">
        <rect x="8" y="40" width="16" height="62" /><rect x="28" y="24" width="14" height="78" />
        <rect x="118" y="34" width="18" height="68" /><rect x="140" y="52" width="14" height="50" />
        <rect x="100" y="58" width="14" height="44" />
      </g>
      <g fill="#d7b2dd" opacity=".55">
        {[30, 40, 50, 60, 70, 80, 90].map((y) => <rect key={y} x="31" y={y} width="8" height="3" />)}
        {[42, 52, 62, 72, 82, 92].map((y) => <rect key={y} x="121" y={y} width="12" height="3" />)}
      </g>
      <Person x={74} armL="up" armR="up" scale={1.08} />
    </g>
  )
}

const ART: Record<ProfileKind, () => ReactElement> = { native: Native, student: Student, tourist: Tourist, resident: Resident, entrepreneur: Entrepreneur }

export function ProfileArt({ kind }: { kind: ProfileKind }) {
  const Art = ART[kind]
  return (
    <svg className="profile-art" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true" focusable="false">
      <Sky id={kind} />
      <Art />
    </svg>
  )
}
