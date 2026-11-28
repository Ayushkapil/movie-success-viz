import type { ReactNode } from 'react'
import { copy } from '@/content/copy'

/** Page shell. Prose sits in a ~65ch column; sections widen for charts. */
export function Layout({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <a
        href="#main"
        className="tabular sr-only rounded bg-accent px-3 py-2 text-sm text-surface focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        {copy.nav.skip}
      </a>
      {nav}
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
    </div>
  )
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[65ch] px-4">{children}</div>
}
