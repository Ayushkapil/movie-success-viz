import { Fragment } from 'react'

/**
 * A small two-or-more option switch, used for in-view choices such as linear or log. Set
 * like the version switch: words with slashes between them, the chosen one underlined.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex shrink-0 items-center text-xs">
      {options.map((option, i) => {
        const selected = option.value === value
        return (
          <Fragment key={option.value}>
            {i > 0 && (
              <span aria-hidden="true" className="px-1.5 text-ink-3">
                /
              </span>
            )}
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={[
                'cursor-pointer py-0.5 underline-offset-4 transition-colors',
                selected ? 'text-ink underline decoration-accent decoration-2' : 'text-ink-3 hover:text-ink',
              ].join(' ')}
            >
              {option.label}
            </button>
          </Fragment>
        )
      })}
    </div>
  )
}
