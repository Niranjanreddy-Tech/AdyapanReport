interface Props {
  className?: string;
  /** mark + wordmark (default), or just the mark */
  variant?: 'full' | 'mark';
  /** tweak sizing: sm (header), md, lg (hero) */
  size?: 'sm' | 'md' | 'lg';
  /** render wordmark in white (for dark/colored backgrounds) */
  light?: boolean;
}

const MARK_SIZE: Record<NonNullable<Props['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};
const TITLE_SIZE: Record<NonNullable<Props['size']>, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
};

/** Adyapan brand mark: an upward chevron (growth) inside a rounded gradient tile. */
export function LogoMark({ size = 'sm', className = '' }: { size?: Props['size']; className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[0_6px_18px_rgba(255,116,23,0.35)] ${MARK_SIZE[size ?? 'sm']} ${className}`}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" className="h-[62%] w-[62%]" fill="none">
        <path
          d="M6 24 L16 7 L26 24"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 20 L21 20"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="16" cy="7" r="1.9" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Logo({ className = '', variant = 'full', size = 'sm', light = false }: Props) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {variant === 'full' && (
        <div className="leading-tight">
          <div className={`font-extrabold tracking-tight ${TITLE_SIZE[size]} ${light ? 'text-white' : 'text-ink'}`}>
            Adyapan
          </div>
          <div className={`text-[11px] font-semibold uppercase tracking-wider ${light ? 'text-white/70' : 'text-brand-500'}`}>
            Daily Reports
          </div>
        </div>
      )}
    </div>
  );
}
