import { copy } from '@/content/copy'
import type { Mode } from '@/lib/encodings'

/** Label on the chart naming which version is showing. Same colors in both modes. */
export function ModeBadge({ mode }: { mode: Mode }) {
  return (
    <p
      className="tabular inline-block rounded-sm border border-ink/70 px-2 py-0.5 text-xs font-semibold tracking-wide text-ink uppercase"
      aria-live="polite"
    >
      {copy.modes[mode]}
    </p>
  )
}
