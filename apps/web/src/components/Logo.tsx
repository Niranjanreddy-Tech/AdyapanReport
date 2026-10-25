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

/** Adyapan brand mark: the official glossy golden sphere icon. */
export function LogoMark({ size = 'sm', className = '' }: { size?: Props['size']; className?: string }) {
  return (
    <img
      src="/icon-512x512.png"
      alt="Adyapan"
      className={`shrink-0 rounded-full object-contain transition-transform duration-200 hover:scale-105 drop-shadow-[0_4px_14px_rgba(255,168,0,0.35)] ${MARK_SIZE[size ?? 'sm']} ${className}`}
      width={size === 'lg' ? 56 : size === 'md' ? 44 : 36}
      height={size === 'lg' ? 56 : size === 'md' ? 44 : 36}
    />
  );
}

export function Logo({ className = '', variant = 'full', size = 'sm', light = false }: Props) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {variant === 'full' && (
        <div className="leading-tight">
          <div className={`font-black tracking-tight ${TITLE_SIZE[size]} ${light ? 'text-white' : 'text-ink'}`}>
            Adyapan
          </div>
          <div className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider ${light ? 'text-[#ffa800]' : 'text-brand-600'}`}>
            Daily Reports
          </div>
        </div>
      )}
    </div>
  );
}
