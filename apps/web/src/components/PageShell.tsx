import type { ReactNode } from 'react';
import { AppNav } from './AppNav.js';

export function PageShell({ children, maxWidth = 'max-w-3xl' }: { children: ReactNode; maxWidth?: string }) {
  return (
    <div className="relative min-h-screen bg-paper">
      {/* subtle background blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-300/20 blur-3xl" />
        <div className="absolute right-[-10%] top-24 h-[26rem] w-[26rem] rounded-full bg-brand-400/15 blur-3xl" />
      </div>

      <AppNav variant="default" />

      <main className={`relative z-10 mx-auto w-full ${maxWidth} px-4 py-8 sm:py-12`}>
        {children}
      </main>
    </div>
  );
}
