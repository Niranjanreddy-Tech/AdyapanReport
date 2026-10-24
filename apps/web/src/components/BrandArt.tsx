/**
 * Decorative, dependency-free brand artwork (pure SVG/CSS).
 * Gives a modern, "AI-generated" gradient-mesh look without shipping heavy
 * raster images. All pieces are aria-hidden (decorative only).
 */

/**
 * Rich, photo/AI-style aurora background. Layers an optional real image, a
 * conic/linear gradient aurora, glow orbs and a fine grid for a premium SaaS
 * feel. Pass `imageUrl` to drop in a real AI-generated / stock image later.
 */
export function AuroraBackground({
  className = '',
  imageUrl,
}: {
  className?: string;
  imageUrl?: string;
}) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {/* optional real image layer (set imageUrl to use) */}
      {imageUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{ backgroundImage: `url(${imageUrl})` }}
        />
      )}

      {/* warm base wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-brand-50 via-paper to-paper" />

      {/* aurora ribbons */}
      <div className="absolute -top-40 left-1/2 h-[42rem] w-[72rem] -translate-x-1/2 rotate-[-8deg] rounded-[50%] bg-[conic-gradient(from_140deg_at_50%_50%,#FFB37A_0deg,#FF7417_90deg,#FFD9B8_200deg,#FF8E3C_320deg,#FFB37A_360deg)] opacity-[0.28] blur-[90px]" />
      <div className="absolute right-[-12%] top-24 h-[30rem] w-[30rem] rounded-full bg-brand-500/30 blur-[90px]" />
      <div className="absolute bottom-[-20%] left-[-8%] h-[32rem] w-[32rem] rounded-full bg-amber-300/30 blur-[90px]" />
      <div className="absolute bottom-[-10%] right-1/4 h-80 w-80 rounded-full bg-rose-300/20 blur-[80px]" />

      {/* fine grid */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.35]">
        <defs>
          <pattern id="grid" width="34" height="34" patternUnits="userSpaceOnUse">
            <path d="M34 0H0V34" fill="none" stroke="#E3D7C6" strokeWidth="0.6" />
          </pattern>
          <radialGradient id="fade" cx="50%" cy="35%" r="75%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="100%" stopColor="#FBF8F4" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        <rect width="100%" height="100%" fill="url(#fade)" />
      </svg>

      {/* soft top sheen */}
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/60 to-transparent" />
    </div>
  );
}

/** Full-bleed soft gradient-mesh background. Place as an absolute layer. */
export function MeshBackground({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {/* warm base */}
      <div className="absolute inset-0 bg-paper" />
      {/* blurred color blobs */}
      <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-300/40 blur-3xl" />
      <div className="absolute right-[-10%] top-10 h-[28rem] w-[28rem] rounded-full bg-brand-500/25 blur-3xl" />
      <div className="absolute bottom-[-15%] left-1/3 h-96 w-96 rounded-full bg-amber-200/40 blur-3xl" />
      {/* subtle dot grid */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.5]">
        <defs>
          <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">
            <circle cx="1.4" cy="1.4" r="1.4" fill="#E3D7C6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots)" />
      </svg>
    </div>
  );
}

/** A stylized product/dashboard mockup for the hero section. */
export function DashboardMockup({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 400"
      className={className}
      role="img"
      aria-label="Illustration of the Adyapan reporting dashboard"
    >
      <defs>
        <linearGradient id="dm-orange" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF8E3C" />
          <stop offset="100%" stopColor="#E85F08" />
        </linearGradient>
        <linearGradient id="dm-bar-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF7417" />
          <stop offset="100%" stopColor="#FFC89E" />
        </linearGradient>
        <linearGradient id="dm-bar-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFC89E" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FFE4CF" stopOpacity="0.5" />
        </linearGradient>
        <filter id="dm-win-shadow" x="-6%" y="-6%" width="112%" height="118%">
          <feDropShadow dx="0" dy="12" stdDeviation="18" floodColor="#7C3A0A" floodOpacity="0.14" />
        </filter>
        <filter id="dm-chip-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#1A1A1A" floodOpacity="0.10" />
        </filter>
        <clipPath id="dm-clip">
          <rect x="20" y="18" width="520" height="348" rx="20" />
        </clipPath>
      </defs>

      {/* ── Main window shell ── */}
      <g filter="url(#dm-win-shadow)">
        <rect x="20" y="18" width="520" height="348" rx="20" fill="#F9F5F1" stroke="#EFE7DC" strokeWidth="1" />
      </g>

      {/* ── Top bar (dark) ── */}
      <rect x="20" y="18" width="520" height="52" rx="20" fill="#1A1A1A" clipPath="url(#dm-clip)" />
      {/* square off bottom corners of top bar */}
      <rect x="20" y="46" width="520" height="24" fill="#1A1A1A" />
      {/* window controls */}
      <circle cx="50" cy="44" r="5.5" fill="#FF7417" />
      <circle cx="70" cy="44" r="5.5" fill="#3A3A3A" />
      <circle cx="90" cy="44" r="5.5" fill="#3A3A3A" />
      {/* nav tabs placeholder */}
      <rect x="130" y="37" width="52" height="14" rx="7" fill="#2E2E2E" />
      <rect x="192" y="37" width="40" height="14" rx="7" fill="#FF7417" opacity="0.9" />
      <rect x="242" y="37" width="52" height="14" rx="7" fill="#2E2E2E" />
      {/* right side url bar */}
      <rect x="360" y="36" width="158" height="16" rx="8" fill="#2C2C2C" />

      {/* ── KPI tiles row ── */}
      {/* Tile 1 — dark */}
      <rect x="44" y="88" width="148" height="76" rx="14" fill="#1A1A1A" />
      <rect x="58" y="102" width="62" height="9" rx="4.5" fill="#4A4A4A" />
      <rect x="58" y="118" width="90" height="20" rx="6" fill="#FFFFFF" opacity="0.9" />
      <rect x="58" y="144" width="44" height="8" rx="4" fill="#FF7417" opacity="0.7" />

      {/* Tile 2 — orange (highlighted / active) */}
      <rect x="204" y="88" width="148" height="76" rx="14" fill="url(#dm-orange)" />
      <rect x="218" y="102" width="62" height="9" rx="4.5" fill="#FFE4CF" opacity="0.6" />
      <rect x="218" y="118" width="90" height="20" rx="6" fill="#FFFFFF" opacity="0.95" />
      <rect x="218" y="144" width="44" height="8" rx="4" fill="#FFE4CF" opacity="0.5" />

      {/* Tile 3 — white */}
      <rect x="364" y="88" width="152" height="76" rx="14" fill="#FFFFFF" stroke="#EFE7DC" strokeWidth="1" />
      <rect x="378" y="102" width="62" height="9" rx="4.5" fill="#C9BCA9" />
      <rect x="378" y="118" width="90" height="20" rx="6" fill="#1A1A1A" opacity="0.85" />
      <rect x="378" y="144" width="44" height="8" rx="4" fill="#E3D7C6" />

      {/* ── Bar chart card ── */}
      <rect x="44" y="180" width="276" height="168" rx="16" fill="#FFFFFF" stroke="#EFE7DC" strokeWidth="1" />
      {/* card label */}
      <rect x="60" y="198" width="88" height="10" rx="5" fill="#C9BCA9" />
      <rect x="60" y="213" width="52" height="7" rx="3.5" fill="#E3D7C6" />
      {/* bars — alternating orange / light */}
      <rect x="62" y="306" width="22" height="30" rx="5" fill="url(#dm-bar-b)" />
      <rect x="96" y="282" width="22" height="54" rx="5" fill="url(#dm-bar-a)" />
      <rect x="130" y="264" width="22" height="72" rx="5" fill="url(#dm-bar-b)" />
      <rect x="164" y="244" width="22" height="92" rx="5" fill="url(#dm-bar-a)" />
      <rect x="198" y="270" width="22" height="66" rx="5" fill="url(#dm-bar-b)" />
      <rect x="232" y="252" width="22" height="84" rx="5" fill="url(#dm-bar-a)" />
      <rect x="266" y="286" width="22" height="50" rx="5" fill="url(#dm-bar-b)" />
      {/* x-axis line */}
      <line x1="56" y1="337" x2="308" y2="337" stroke="#EFE7DC" strokeWidth="1" />

      {/* ── Line chart card ── */}
      <rect x="336" y="180" width="180" height="168" rx="16" fill="#FFFFFF" stroke="#EFE7DC" strokeWidth="1" />
      {/* card label */}
      <rect x="352" y="198" width="72" height="10" rx="5" fill="#C9BCA9" />
      {/* line 1 — dark (uptrend) */}
      <polyline
        points="352,318 375,295 398,300 421,268 444,278 467,245 490,230"
        fill="none"
        stroke="#1A1A1A"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* line 2 — orange */}
      <polyline
        points="352,328 375,316 398,308 421,318 444,298 467,290 490,275"
        fill="none"
        stroke="#FF7417"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* dot on orange line peak */}
      <circle cx="467" cy="290" r="4" fill="#FF7417" />
      <circle cx="467" cy="290" r="7" fill="#FF7417" fillOpacity="0.2" />

      {/* ── Floating status chip (bottom-right) ── */}
      <g filter="url(#dm-chip-shadow)">
        <rect x="356" y="330" width="160" height="56" rx="16" fill="#FFFFFF" stroke="#EFE7DC" strokeWidth="1" />
      </g>
      {/* green check circle */}
      <circle cx="381" cy="358" r="13" fill="#DCFCE7" />
      <path
        d="M375 358 l5 5 l8 -9"
        fill="none"
        stroke="#16A34A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* text lines */}
      <rect x="402" y="349" width="98" height="9" rx="4.5" fill="#1A1A1A" />
      <rect x="402" y="364" width="64" height="7" rx="3.5" fill="#C9BCA9" />
    </svg>
  );
}

/** Small feature glyphs used on the landing page. */
export function FeatureIcon({ name, className = '' }: { name: 'shield' | 'bolt' | 'chart' | 'layers'; className?: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {name === 'shield' && <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" {...common} />}
      {name === 'bolt' && <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" {...common} />}
      {name === 'chart' && (
        <>
          <path d="M4 20V4" {...common} />
          <path d="M4 20h16" {...common} />
          <path d="M8 16v-4M12 16V8M16 16v-6" {...common} />
        </>
      )}
      {name === 'layers' && (
        <>
          <path d="M12 3l9 5-9 5-9-5 9-5z" {...common} />
          <path d="M3 13l9 5 9-5" {...common} />
        </>
      )}
    </svg>
  );
}
