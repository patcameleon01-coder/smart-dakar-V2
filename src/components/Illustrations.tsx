// Illustrations originales (SVG, sans image externe) pour l'accueil et les écrans d'introduction.
// Volumes simulés par dégradés pour l'effet « 3D doux » du design.

export function CityIllustration({ size = 260 }: { size?: number }) {
  return (
    <svg viewBox="0 0 260 220" width={size} height={(size * 220) / 260} aria-hidden="true" className="illu">
      <defs>
        <linearGradient id="ci-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0e5d5" /><stop offset="1" stopColor="#f5ede1" /></linearGradient>
        <linearGradient id="ci-b1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a8461f" /><stop offset="1" stopColor="#6e2a14" /></linearGradient>
        <linearGradient id="ci-b2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f6e27a" /><stop offset="1" stopColor="#e0c44a" /></linearGradient>
        <linearGradient id="ci-b3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#e9dccb" /></linearGradient>
        <linearGradient id="ci-pin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ef4b52" /><stop offset="1" stopColor="#b8141b" /></linearGradient>
        <linearGradient id="ci-pin2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9a91f" /><stop offset="1" stopColor="#123e55" /></linearGradient>
      </defs>
      <circle cx="130" cy="112" r="100" fill="url(#ci-sky)" />
      <circle cx="198" cy="52" r="14" fill="#fdef42" opacity=".9" />
      <ellipse cx="130" cy="196" rx="104" ry="12" fill="#6e2a14" opacity=".12" />
      <path d="M26 186c30-8 70-10 104-10s74 2 104 10v8H26z" fill="#9fd4f0" opacity=".7" />
      <rect x="44" y="112" width="34" height="74" rx="5" fill="url(#ci-b3)" />
      <rect x="82" y="78" width="30" height="108" rx="5" fill="url(#ci-b1)" />
      <rect x="116" y="96" width="40" height="90" rx="5" fill="url(#ci-b2)" />
      <rect x="160" y="70" width="28" height="116" rx="5" fill="url(#ci-b3)" />
      <rect x="192" y="120" width="26" height="66" rx="5" fill="url(#ci-b1)" />
      <g fill="#ffffff" opacity=".85">
        {[88, 100, 112, 124, 136, 148].map((y) => <rect key={y} x="89" y={y} width="16" height="5" rx="1.5" />)}
      </g>
      <g fill="#6e2a14" opacity=".35">
        {[106, 120, 134, 148, 162].map((y) => <rect key={y} x="124" y={y} width="24" height="6" rx="1.5" />)}
        {[80, 94, 108, 122, 136, 150].map((y) => <rect key={y} x="166" y={y} width="16" height="5" rx="1.5" />)}
        {[124, 140, 156].map((y) => <rect key={y} x="51" y={y} width="20" height="6" rx="1.5" />)}
      </g>
      <g transform="translate(50 56)"><path d="M14 0a14 14 0 0 1 14 14c0 10-14 26-14 26S0 24 0 14A14 14 0 0 1 14 0Z" fill="url(#ci-pin)" /><circle cx="14" cy="14" r="5.5" fill="#fff" /></g>
      <g transform="translate(140 30)"><path d="M17 0a17 17 0 0 1 17 17c0 12-17 31-17 31S0 29 0 17A17 17 0 0 1 17 0Z" fill="url(#ci-pin2)" /><path d="m17 9 2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" fill="#fdef42" /></g>
      <g transform="translate(206 84)"><path d="M11 0a11 11 0 0 1 11 11c0 8-11 20-11 20S0 19 0 11A11 11 0 0 1 11 0Z" fill="#e0c44a" /><circle cx="11" cy="11" r="4.2" fill="#fff" /></g>
    </svg>
  )
}

export function BusIllustration({ size = 260 }: { size?: number }) {
  return (
    <svg viewBox="0 0 260 220" width={size} height={(size * 220) / 260} aria-hidden="true" className="illu">
      <defs>
        <linearGradient id="bi-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0e5d5" /><stop offset="1" stopColor="#f5ede1" /></linearGradient>
        <linearGradient id="bi-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9822b" /><stop offset="1" stopColor="#6e2a14" /></linearGradient>
        <linearGradient id="bi-roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6a8" /><stop offset="1" stopColor="#e9cf47" /></linearGradient>
        <linearGradient id="bi-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d9f0ff" /><stop offset="1" stopColor="#8cc3e6" /></linearGradient>
      </defs>
      <circle cx="130" cy="110" r="100" fill="url(#bi-sky)" />
      <path d="M20 170h220" stroke="#6e2a14" strokeOpacity=".15" strokeWidth="18" strokeLinecap="round" />
      <path d="M40 170h28M96 170h28M152 170h28M208 170h20" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="132" cy="166" rx="86" ry="8" fill="#000" opacity=".12" />
      <rect x="48" y="70" width="168" height="86" rx="16" fill="url(#bi-body)" />
      <rect x="48" y="70" width="168" height="16" rx="8" fill="url(#bi-roof)" />
      <rect x="48" y="132" width="168" height="5" fill="#e31b23" opacity=".9" />
      {[60, 96, 132].map((x) => <rect key={x} x={x} y="94" width="30" height="28" rx="5" fill="url(#bi-glass)" />)}
      <rect x="168" y="94" width="38" height="52" rx="6" fill="url(#bi-glass)" />
      <rect x="186" y="98" width="2" height="44" fill="#6e2a14" opacity=".25" />
      <circle cx="204" cy="146" r="4" fill="#fdef42" />
      <g><circle cx="84" cy="158" r="14" fill="#1f2a24" /><circle cx="84" cy="158" r="6" fill="#c9d2cb" /></g>
      <g><circle cx="180" cy="158" r="14" fill="#1f2a24" /><circle cx="180" cy="158" r="6" fill="#c9d2cb" /></g>
      <path d="M22 100h18M14 116h24M24 132h14" stroke="#6e2a14" strokeOpacity=".3" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(116 22)"><rect width="56" height="30" rx="10" fill="#fff" stroke="#e4d6c3" /><path d="M14 15h28m-6-6 6 6-6 6" stroke="#1d5876" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  )
}

/** Barre tricolore fine (vert · jaune · rouge). */
export function TriStripe({ width = 120 }: { width?: number }) {
  return <span className="tri-stripe" style={{ width }} aria-hidden="true"><i /><i /><i /></span>
}
