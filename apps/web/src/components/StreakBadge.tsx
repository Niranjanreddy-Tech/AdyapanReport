import { cn } from '../lib/cn.js';

interface Props {
  streak: number;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Snapchat-style fire streak badge.
 * 0 = grey "no streak yet"
 * 1-2 = warm orange
 * 3-6 = orange + fire
 * 7+ = hot orange-red gradient + pulsing animation
 */
export function StreakBadge({ streak, size = 'sm', className }: Props) {
  if (streak === 0) {
    return (
      <span className={cn('inline-flex items-center gap-1 rounded-full bg-beige-200 px-2 py-0.5 text-xs font-semibold text-ink-muted', className)}>
        <span aria-hidden>○</span> No streak
      </span>
    );
  }

  const hot = streak >= 7;
  const warm = streak >= 3;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold',
        size === 'sm' ? 'text-xs' : 'text-sm',
        hot
          ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-[0_2px_8px_rgba(239,68,68,0.45)]'
          : warm
          ? 'bg-brand-500 text-white shadow-[0_2px_8px_rgba(255,116,23,0.35)]'
          : 'bg-brand-100 text-brand-700',
        hot && 'animate-pulse',
        className,
      )}
      title={`${streak}-day streak`}
    >
      <span aria-hidden>{hot ? '🔥' : warm ? '🔥' : '⚡'}</span>
      {streak}
    </span>
  );
}

/** Late submission warning badge */
export function LateBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-800 shadow-sm',
        className,
      )}
      title="Submitted after 11:45 AM deadline"
    >
      ⚠️ Late
    </span>
  );
}

/** Colorful status badge for submission state: submitted (green), not submitted (red), partial/pending (amber) */
export function StatusPill({
  status,
  label,
  className = '',
}: {
  status: 'submitted' | 'not_submitted' | 'pending' | 'revised';
  label?: string;
  className?: string;
}) {
  switch (status) {
    case 'submitted':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 shadow-xs',
            className
          )}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {label ?? 'Submitted'}
        </span>
      );
    case 'not_submitted':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-800 shadow-xs',
            className
          )}
        >
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          {label ?? 'Not Submitted'}
        </span>
      );
    case 'pending':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 shadow-xs',
            className
          )}
        >
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          {label ?? 'Pending'}
        </span>
      );
    case 'revised':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800 shadow-xs',
            className
          )}
        >
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          {label ?? 'Revised'}
        </span>
      );
  }
}

