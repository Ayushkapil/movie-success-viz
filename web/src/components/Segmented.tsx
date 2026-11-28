/** A small two-or-more option switch, used for in-view choices such as linear or log. */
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
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 rounded-md border border-rule p-0.5 text-xs">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={[
              'cursor-pointer rounded px-2 py-0.5 transition-colors',
              selected ? 'bg-ink text-surface' : 'text-ink-2 hover:bg-rule/50',
            ].join(' ')}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
