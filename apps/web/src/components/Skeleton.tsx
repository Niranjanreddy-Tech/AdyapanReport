import { cn } from '../lib/cn.js';

/** Base skeleton shimmer block */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-gradient-to-r from-beige-200 via-beige-300 to-beige-200',
        'bg-[length:200%_100%]',
        className,
      )}
      aria-hidden
    />
  );
}

/** Skeleton for a team card (SelectTeamPage) */
export function TeamCardSkeleton() {
  return (
    <div className="rounded-2xl border border-beige-200 bg-card px-5 py-5 shadow-card">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-4 w-12" />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-7 w-7 rounded-full" />
      </div>
    </div>
  );
}

/** Skeleton for a dashboard metric tile */
export function MetricTileSkeleton() {
  return (
    <div className="card p-4">
      <Skeleton className="h-3 w-24 mb-2" />
      <Skeleton className="h-8 w-16" />
      <Skeleton className="h-3 w-20 mt-1" />
    </div>
  );
}

/** Skeleton for a report form field */
export function FieldSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-28 mb-2" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

/** Skeleton for a table row */
export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className="h-4 w-full" />
        </td>
      ))}
    </tr>
  );
}

/** Skeleton for the dark hero header stats */
export function HeroStatSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <Skeleton className="h-8 w-8 rounded-lg bg-white/10" />
      <div className="flex-1">
        <Skeleton className="h-3 w-16 bg-white/10 mb-1.5" />
        <Skeleton className="h-5 w-12 bg-white/10" />
      </div>
    </div>
  );
}

/** Skeleton for a notification item */
export function NotificationSkeleton() {
  return (
    <li className="flex gap-3 px-4 py-3">
      <Skeleton className="mt-0.5 h-5 w-5 shrink-0 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </li>
  );
}
