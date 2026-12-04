import { Fragment } from 'react'
import { copy } from '@/content/copy'
import type { Mode } from '@/lib/encodings'

const MODES: Mode[] = ['misleading', 'honest']

/** A small padlock, shown while the steps drive the mode. */
function Padlock() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 14" className="mr-2 h-3.5 w-3 shrink-0 fill-none stroke-current" strokeWidth="1.5">
      <rect x="1" y="6" width="10" height="7" rx="1.5" />
      <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  )
}

/**
 * The shared honest/misleading switch, and the only on-screen label of which version is
 * showing (the underlined option). It is set as two words with a slash between them, not
 * a boxed control. While `locked`, the active step drives the mode: the switch is gray
 * with a padlock so it does not look clickable. Unlocked, the chosen option is underlined
 * in the accent color and the hint says so, so the hand-over is noticed.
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
        className={['inline-flex items-center', locked ? 'text-ink-3' : ''].join(' ')}
      >
        {locked && <Padlock />}
        {MODES.map((m, i) => {
          const selected = m === mode
          return (
            <Fragment key={m}>
              {i > 0 && (
                <span aria-hidden="true" className="px-2 text-ink-3">
                  /
                </span>
              )}
              <button
                type="button"
                aria-pressed={selected}
                aria-disabled={locked}
                onClick={() => {
                  if (!locked) onChange(m)
                }}
                className={[
                  'py-1 underline-offset-[6px] transition-colors',
                  selected ? 'underline decoration-2' : '',
                  locked
                    ? ['cursor-not-allowed', selected ? 'text-ink-2 decoration-ink-3' : 'text-ink-3'].join(' ')
                    : ['cursor-pointer', selected ? 'text-ink decoration-accent' : 'text-ink-3 hover:text-ink'].join(' '),
                ].join(' ')}
              >
                {copy.modes[m]}
              </button>
            </Fragment>
          )
        })}
      </div>
      <span className={locked ? 'text-ink-3' : 'font-semibold text-accent'}>
        {locked ? copy.toggle.lockedHint : copy.toggle.unlockedHint}
      </span>
    </div>
  )
}
