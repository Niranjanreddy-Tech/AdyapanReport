import type { ReactNode } from 'react';
import { cn } from '../lib/cn.js';

interface Props {
  tone: 'success' | 'error' | 'info';
  children: ReactNode;
  className?: string;
}

export function Alert({ tone, children, className }: Props) {
  const tones: Record<string, string> = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-brand-50 border-brand-200 text-brand-800',
  };
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('rounded-xl border px-4 py-3 text-sm', tones[tone], className)}
    >
      {children}
    </div>
  );
}
