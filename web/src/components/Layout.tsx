import type { ReactNode } from 'react'

/** Page shell. Prose sits in a ~65ch column; sections widen for charts. */
export function Layout({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface text-ink">
      {nav}
      <main>{children}</main>
    </div>
  )
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[65ch] px-4">{children}</div>
}
