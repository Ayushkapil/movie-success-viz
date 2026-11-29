import { copy } from '@/content/copy'
import type { Mode } from '@/lib/encodings'

const MODES: Mode[] = ['misleading', 'honest']

/** A small padlock, shown while the scroll drives the mode. */
function Padlock() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 14" className="mx-1.5 h-3.5 w-3 shrink-0 fill-none stroke-current" strokeWidth="1.5">
      <rect x="1" y="6" width="10" height="7" rx="1.5" />
      <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  )
}

/**
 * The shared honest/misleading switch, and the only on-screen label of which version is
 * showing (the pressed button). While `locked`, the scroll position drives the mode: the
 * switch is drawn in gray with a padlock so it does not look clickable. Unlocked, it
 * takes the accent color and the hint says so, so the hand-over is noticed.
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
      <div
        role="group"
        aria-label={copy.toggle.label}
        className={[
          'inline-flex items-center rounded-md border p-0.5 transition-colors',
          locked ? 'border-rule text-ink-3' : 'border-accent',
        ].join(' ')}
      >
        {locked && <Padlock />}
        {MODES.map((m) => {
          const selected = m === mode
          return (
            <button
              key={m}
              type="button"
              aria-pressed={selected}
              aria-disabled={locked}
              onClick={() => {
                if (!locked) onChange(m)
              }}
              className={[
                'rounded px-3 py-1 transition-colors',
                locked
                  ? ['cursor-not-allowed', selected ? 'bg-ink-3 text-surface' : 'text-ink-3'].join(' ')
                  : ['cursor-pointer', selected ? 'bg-accent text-surface' : 'text-accent hover:bg-accent/10'].join(' '),
              ].join(' ')}
            >
              {copy.modes[m]}
            </button>
          )
        })}
      </div>
      <span className={locked ? 'text-ink-3' : 'font-semibold text-accent'}>
        {locked ? copy.toggle.lockedHint : copy.toggle.unlockedHint}
      </span>
    </div>
  )
}
