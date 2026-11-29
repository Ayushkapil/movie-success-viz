import { copy } from '@/content/copy'
import type { Mode } from '@/lib/encodings'

/**
 * Announces which version is showing to screen readers when it changes. Visually hidden:
 * the pressed toggle button already shows the version, and a visible badge beside it
 * repeated the same words (brief 2.5 names a badge; see PROGRESS.md, Session 8).
 */
export function ModeBadge({ mode }: { mode: Mode }) {
  return (
    <p className="sr-only" aria-live="polite">
      {copy.modes[mode]}
    </p>
  )
}
