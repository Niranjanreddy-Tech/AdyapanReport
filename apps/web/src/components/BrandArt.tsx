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
      viewBox="0 0 520 380"
      className={className}
      role="img"
      aria-label="Illustration of the Adyapan reporting dashboard"
    >
      <defs>
        <linearGradient id="card-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFF7F0" />
        </linearGradient>
        <linearGradient id="orange-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8E3C" />
          <stop offset="1" stopColor="#E85F08" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="18" stdDeviation="22" floodColor="#B2500A" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* main window */}
      <g filter="url(#soft)">
        <rect x="40" y="30" width="440" height="300" rx="22" fill="url(#card-g)" stroke="#EFE7DC" />
      </g>
      {/* top bar */}
      <rect x="40" y="30" width="440" height="46" rx="22" fill="#1A1A1A" />
      <rect x="40" y="54" width="440" height="22" fill="#1A1A1A" />
      <circle cx="66" cy="53" r="5" fill="#FF7417" />
      <circle cx="84" cy="53" r="5" fill="#E3D7C6" />
      <circle cx="102" cy="53" r="5" fill="#E3D7C6" />
      <rect x="300" y="47" width="150" height="12" rx="6" fill="#3A3A3A" />

      {/* KPI tiles */}
      <rect x="62" y="96" width="120" height="70" rx="12" fill="#1A1A1A" />
      <rect x="74" y="110" width="52" height="8" rx="4" fill="#6B6B6B" />
      <rect x="74" y="126" width="74" height="18" rx="6" fill="#FFFFFF" />
      <rect x="194" y="96" width="120" height="70" rx="12" fill="url(#orange-g)" />
      <rect x="206" y="110" width="52" height="8" rx="4" fill="#FFE4CF" />
      <rect x="206" y="126" width="74" height="18" rx="6" fill="#FFFFFF" />
      <rect x="326" y="96" width="132" height="70" rx="12" fill="#FFFFFF" stroke="#EFE7DC" />
      <rect x="338" y="110" width="52" height="8" rx="4" fill="#C9BCA9" />
      <rect x="338" y="126" width="74" height="18" rx="6" fill="#1A1A1A" />

      {/* bar chart */}
      <rect x="62" y="186" width="230" height="126" rx="14" fill="#FFFFFF" stroke="#EFE7DC" />
      <rect x="78" y="206" width="80" height="8" rx="4" fill="#C9BCA9" />
      <g>
        <rect x="80" y="276" width="20" height="24" rx="4" fill="#FFC89E" />
        <rect x="112" y="256" width="20" height="44" rx="4" fill="#FF7417" />
        <rect x="144" y="240" width="20" height="60" rx="4" fill="#FFC89E" />
        <rect x="176" y="224" width="20" height="76" rx="4" fill="#FF7417" />
        <rect x="208" y="252" width="20" height="48" rx="4" fill="#FFC89E" />
        <rect x="240" y="236" width="20" height="64" rx="4" fill="#FF7417" />
      </g>

      {/* line chart */}
      <rect x="304" y="186" width="154" height="126" rx="14" fill="#FFFFFF" stroke="#EFE7DC" />
      <polyline
        points="320,286 345,262 370,272 395,238 420,250 445,214"
        fill="none"
        stroke="#1A1A1A"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="320,296 345,288 370,278 395,284 420,268 445,258"
        fill="none"
        stroke="#FF7417"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* floating status chip */}
      <g filter="url(#soft)">
        <rect x="372" y="300" width="128" height="52" rx="14" fill="#FFFFFF" stroke="#EFE7DC" />
      </g>
      <circle cx="394" cy="326" r="10" fill="#DCFCE7" />
      <path d="M389 326 l4 4 l7 -8" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="412" y="318" width="70" height="7" rx="3.5" fill="#1A1A1A" />
      <rect x="412" y="331" width="46" height="6" rx="3" fill="#C9BCA9" />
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
