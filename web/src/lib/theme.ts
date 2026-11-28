import { createContext, useContext } from 'react'

/**
 * Design tokens for code that draws SVG. UI colors point at the CSS variables declared
 * in index.css (the single source for them); the genre palette lives only here.
 */

export const color = {
  surface: 'var(--color-surface)',
  ink: 'var(--color-ink)',
  inkSecondary: 'var(--color-ink-2)',
  inkMuted: 'var(--color-ink-3)',
  rule: 'var(--color-rule)',
  accent: 'var(--color-accent)',
} as const

/**
 * Qualitative palette for genres, in fixed slot order. Slot i goes to the i-th genre in
 * view03's `genres` list (top genres by count, decided by the data), in every view, in
 * both modes. Checked with the dataviz palette validator against the #faf9f6 surface:
 * every adjacent pair passes the color-vision-deficiency and normal-vision separation
 * checks. Slots 3, 4 and 5 are below 3:1 contrast on the surface, so charts using them
 * must also carry visible labels or a data table.
 */
export const GENRE_SLOTS = [
  '#2a78d6',
  '#eb6834',
  '#1baf7a',
  '#eda100',
  '#e87ba4',
  '#008300',
  '#6250d6',
  '#e34948',
] as const

/** Neutral gray for "Other" and for any genre outside the top list. Low chroma on purpose. */
export const OTHER_GRAY = '#8c8b86'

export const OTHER_GENRE = 'Other'

export type GenreColor = (genre: string) => string

/** Build the genre to color lookup from the ordered genre list in view03. */
export function makeGenreColor(genres: readonly string[]): GenreColor {
  const lookup = new Map<string, string>()
  coloredGenres(genres).forEach((genre, index) => {
      const slot = GENRE_SLOTS[index]
      if (slot) lookup.set(genre, slot)
    })
  return (genre) => lookup.get(genre) ?? OTHER_GRAY
}

/** Provided once in App from view03's genre list, so every view colors genres alike. */
export const GenreColorContext = createContext<GenreColor>(() => OTHER_GRAY)

export function useGenreColor(): GenreColor {
  return useContext(GenreColorContext)
}

/** The genres that own a color slot, in slot order. Legends list these, then Other. */
export function coloredGenres(genres: readonly string[]): string[] {
  return genres.filter((genre) => genre !== OTHER_GENRE).slice(0, GENRE_SLOTS.length)
}

export const GenreListContext = createContext<readonly string[]>([])

export function useGenreList(): readonly string[] {
  return useContext(GenreListContext)
}

export const type = {
  /** Axis and tick labels, in px. */
  tick: 12,
  label: 13,
} as const

export const motion = {
  /** Mode transitions stay under the brief's ~800 ms. */
  modeChange: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
} as const
