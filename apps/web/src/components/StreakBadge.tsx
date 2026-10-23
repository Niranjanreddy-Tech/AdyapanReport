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
        'inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700',
        className,
      )}
      title="Submitted after 11:45 AM IST"
    >
      ⚠️ Late
    </span>
  );
}
