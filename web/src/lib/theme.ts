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
 * both modes. View 01 mixes every genre in one scatter, so EVERY pair (gray included) must
 * stay apart, not only neighbors. `npm run check:palette` checks that: OKLab distance of at
 * least 15 for normal vision, 8 under simulated protanopia and deuteranopia, 6 under
 * tritanopia. Slots 2, 3 and 4 are below 3:1 contrast on the #faf9f6 surface, and nine
 * colors cannot all differ in grayscale, so color is never the only cue: every chart that
 * uses it also has the legend, tooltips and a data table.
 */
export const GENRE_SLOTS = [
  '#3a92e4',
  '#d86138',
  '#52c675',
  '#d8a101',
  '#c59db8',
  '#416101',
  '#3b55ad',
  '#9e3d5a',
] as const

/** Neutral gray for "Other" and for any genre outside the top list. Low chroma on purpose. */
export const OTHER_GRAY = '#7f7e7a'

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
