import { copy } from '@/content/copy'
import type { Mode } from '@/lib/encodings'

const MODES: Mode[] = ['misleading', 'honest']

/**
 * The shared honest/misleading switch. While `locked`, the scroll position drives the
 * mode and the buttons only show it.
 */
export function ModeToggle({
  mode,
  locked,
  onChange,
}: {
  mode: Mode
  locked: boolean
  onChange: (mode: Mode) => void
}) {
  return (
    <div className="tabular flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <div role="radiogroup" aria-label={copy.toggle.label} className="inline-flex rounded-md border border-accent p-0.5">
        {MODES.map((m) => {
          const selected = m === mode
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={locked}
              onClick={() => {
                if (!locked) onChange(m)
              }}
              className={[
                'rounded px-3 py-1 transition-colors',
                selected ? 'bg-accent text-surface' : 'text-accent',
                locked ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-accent/10',
                selected && !locked ? 'hover:bg-accent' : '',
              ].join(' ')}
            >
              {copy.modes[m]}
            </button>
          )
        })}
      </div>
      {locked && <span className="text-ink-3">{copy.toggle.lockedHint}</span>}
    </div>
  )
}
