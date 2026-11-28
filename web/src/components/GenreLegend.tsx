import { copy } from '@/content/copy'
import { OTHER_GENRE, useGenreColor, useGenreList } from '@/lib/theme'

/** The legend's entries: the genres that own a color slot, then Other. */
export function legendGenres(list: readonly string[]): string[] {
  return [...list, OTHER_GENRE]
}

/** Map a film's genre to its legend entry (anything outside the colored list is Other). */
export function legendKey(list: readonly string[], genre: string): string {
  return list.includes(genre) ? genre : OTHER_GENRE
}

/**
 * Genre legend whose entries are buttons. Pressing one emphasizes that genre and dims
 * the rest; nothing is ever hidden. An empty selection means every genre is at full weight.
 */
export function GenreLegend({
  selected,
  onChange,
}: {
  selected: ReadonlySet<string>
  onChange: (next: Set<string>) => void
}) {
  const genreColor = useGenreColor()
  const list = useGenreList()
  return (
    <div role="group" aria-label={copy.legend.label} className="flex min-w-0 flex-1 items-center gap-x-1 gap-y-0.5 overflow-x-auto text-xs text-ink-2 sm:flex-wrap sm:overflow-visible">
      {legendGenres(list).map((genre) => {
        const pressed = selected.has(genre)
        const dimmed = selected.size > 0 && !pressed
        return (
          <button
            key={genre}
            type="button"
            aria-pressed={pressed}
            onClick={() => {
              const next = new Set(selected)
              if (pressed) next.delete(genre)
              else next.add(genre)
              onChange(next)
            }}
            className={[
              'inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 transition-opacity hover:bg-rule/50',
              pressed ? 'bg-rule/60 text-ink' : '',
              dimmed ? 'opacity-50' : '',
            ].join(' ')}
          >
            <span aria-hidden className="inline-block size-2 rounded-full" style={{ background: genreColor(genre) }} />
            {genre}
          </button>
        )
      })}
      {selected.size > 0 && (
        <button type="button" onClick={() => onChange(new Set())} className="shrink-0 cursor-pointer whitespace-nowrap rounded px-1.5 py-0.5 text-accent underline hover:bg-accent/10">
          {copy.legend.reset}
        </button>
      )}
    </div>
  )
}
