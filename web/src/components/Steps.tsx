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
  // Text buttons, not boxes: Next carries the accent as the way on, Back stays quiet.
  const navButton =
    'py-1 text-sm underline-offset-4 transition-colors enabled:cursor-pointer enabled:hover:underline disabled:text-ink-3 disabled:opacity-50'

  return (
    <div className="mt-4 border-t border-rule">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <ol aria-label={copy.stepper.label} className="tabular flex flex-wrap gap-x-2 md:gap-x-5">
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
                    // A tab hanging from the rule above: the current step gets a bar in the accent.
                    '-mt-px min-w-9 cursor-pointer border-t-2 pt-2 pb-1 text-left text-sm transition-colors md:min-w-0',
                    current ? 'border-accent text-ink' : 'border-transparent text-ink-3 hover:text-ink',
                  ].join(' ')}
                >
                  {index + 1}
                  <span className="ml-2 hidden md:inline">{step.heading}</span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="flex gap-5 pt-2">
          <button type="button" className={`${navButton} text-ink-2`} disabled={active === 0} onClick={() => onSelect(active - 1)}>
            <span aria-hidden="true">&larr; </span>
            {copy.stepper.back}
          </button>
          <button type="button" className={`${navButton} font-semibold text-accent`} disabled={active === last} onClick={() => onSelect(active + 1)}>
            {copy.stepper.next}
            <span aria-hidden="true"> &rarr;</span>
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
