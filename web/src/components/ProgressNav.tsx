import { copy } from '@/content/copy'

export interface NavItem {
  id: string
  /** Full name, used as the link's accessible name and tooltip. */
  label: string
  /** What is shown; the nav sits in the page margin, so it stays a few characters wide. */
  short: string
  /** First item of a new part of the page (the extension, Methods): set off by a gap. */
  groupStart?: boolean
}

/** Small fixed index of sections, highlighting the one the reader is in. */
export function ProgressNav({ items, current }: { items: NavItem[]; current: string | null }) {
  return (
    <nav aria-label={copy.nav.label} className="tabular fixed top-1/2 right-4 z-20 hidden -translate-y-1/2 xl:block">
      <ol className="space-y-2 text-right text-sm">
        {items.map((item) => {
          const isCurrent = item.id === current
          // The accessible name starts with the visible text, so voice control can find the link.
          const name = item.label.startsWith(item.short) ? item.label : `${item.short}: ${item.label}`
          return (
            <li key={item.id} className={item.groupStart ? 'pt-4' : undefined}>
              <a
                href={`#${item.id}`}
                aria-label={name}
                title={item.label}
                aria-current={isCurrent ? 'location' : undefined}
                className={isCurrent ? 'font-semibold text-accent' : 'text-ink-3 hover:text-ink'}
              >
                {item.short}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
