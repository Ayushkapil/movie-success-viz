import type { StepCopy } from '@/content/copy'
import { copy } from '@/content/copy'

/**
 * The step panel under a chart: numbered step buttons, Back and Next, and the active
 * step's text. Every step's text sits in the same grid cell, so the panel is as tall as
 * the longest step and the page below does not jump when the reader moves between steps.
 */
export function Steps({
  id,
  steps,
  active,
  onSelect,
}: {
  id: string
  steps: StepCopy[]
  active: number
  onSelect: (index: number) => void
}) {
  const last = steps.length - 1
  const navButton =
    'rounded-md border border-rule px-3 py-1 text-sm text-ink-2 transition-colors enabled:cursor-pointer enabled:hover:border-ink-3 enabled:hover:text-ink disabled:text-ink-3 disabled:opacity-60'

  return (
    <div className="mt-4 border-t border-rule pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ol aria-label={copy.stepper.label} className="tabular flex flex-wrap gap-1.5">
          {steps.map((step, index) => {
            const current = index === active
            return (
              <li key={step.heading}>
                <button
                  type="button"
                  aria-current={current ? 'step' : undefined}
                  aria-controls={`${id}-step`}
                  onClick={() => onSelect(index)}
                  className={[
                    'cursor-pointer rounded-md border px-3 py-1 text-sm transition-colors',
                    current ? 'border-ink bg-ink text-surface' : 'border-rule text-ink-2 hover:border-ink-3 hover:text-ink',
                  ].join(' ')}
                >
                  {index + 1}
                  <span className="ml-1.5 hidden md:inline">{step.heading}</span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="flex gap-2">
          <button type="button" className={navButton} disabled={active === 0} onClick={() => onSelect(active - 1)}>
            {copy.stepper.back}
          </button>
          <button type="button" className={navButton} disabled={active === last} onClick={() => onSelect(active + 1)}>
            {copy.stepper.next}
          </button>
        </div>
      </div>

      <div id={`${id}-step`} aria-live="polite" className="mt-3 grid max-w-[72ch]">
        {steps.map((step, index) => (
          <div
            key={step.heading}
            aria-hidden={index !== active}
            className={['col-start-1 row-start-1', index === active ? '' : 'invisible'].join(' ')}
          >
            <h3 className="font-sans text-lg font-semibold text-ink">{step.heading}</h3>
            <p className="mt-1 text-ink-2">{step.body}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
