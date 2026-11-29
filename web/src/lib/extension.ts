/**
 * Pure helpers for views 06 to 09 (the "beyond the proposal" questions about the same films).
 * No React here, so every function can be tested on its own.
 */
import type { ExtensionData, ExtensionFilm, RuntimeBin, TopVotedFilm, View06Data, View06Month, View09Data } from '@/types/data'

// ---------------------------------------------------------------- view 06: release month

/**
 * Symmetric y range for the "relative to the budget fit" ratio, as powers of two around 1
 * (so 1/4 to 4, say). A ratio is about multiplying, so 2x and half sit equally far from 1.
 */
export function ratioDomain(months: readonly View06Month[]): [number, number] {
  const high = Math.max(...months.map((m) => m.relative_p75))
  const low = Math.min(...months.map((m) => m.relative_p25))
  const reach = Math.max(high, 1 / low)
  const power = Math.max(1, Math.ceil(Math.log2(reach)))
  return [2 ** -power, 2 ** power]
}

/** Log-axis ticks: every power of two inside the domain (0.25, 0.5, 1, 2, 4). */
export function ratioTicks([low, high]: [number, number]): number[] {
  const ticks: number[] = []
  for (let v = low; v <= high * 1.0001; v *= 2) ticks.push(v)
  return ticks
}

/** 0.5 gives "0.5x", 1 gives "1x", 0.25 gives "0.25x". */
export function ratioLabel(value: number): string {
  return `${Number(value.toFixed(2))}x`
}

export interface MonthExtremes {
  /** Index into months of the biggest nominal total. */
  topTotal: number
  /** Index of the month with the most films. */
  mostFilms: number
  /** Index of the highest and lowest typical (median) relative revenue. */
  best: number
  worst: number
}

function indexOfBest(values: readonly number[], better: (a: number, b: number) => boolean): number {
  let best = 0
  values.forEach((v, i) => {
    if (better(v, values[best] ?? v)) best = i
  })
  return best
}

export function monthExtremes(data: View06Data): MonthExtremes {
  const m = data.months
  return {
    topTotal: indexOfBest(m.map((x) => x.revenue_sum), (a, b) => a > b),
    mostFilms: indexOfBest(m.map((x) => x.count), (a, b) => a > b),
    best: indexOfBest(m.map((x) => x.relative_median), (a, b) => a > b),
    worst: indexOfBest(m.map((x) => x.relative_median), (a, b) => a < b),
  }
}

// ---------------------------------------------------------------- view 07: runtime

/**
 * The x range of the runtime chart. The first and last bins are open-ended (they also hold
 * every shorter and longer film), so the axis pads them by a fixed margin of minutes and
 * those two bins are drawn across that padding.
 */
export function runtimeDomain(bins: readonly RuntimeBin[]): [number, number] {
  const first = bins[0]
  const last = bins[bins.length - 1]
  if (!first || !last) return [0, 1]
  return [first.lo - 20, last.hi + 10]
}

/** Where a bin sits on the x axis: its drawn start and end, clipped to the axis for open bins. */
export function runtimeSpan(bin: RuntimeBin, domain: [number, number]): [number, number] {
  return [bin.open_low ? domain[0] : bin.lo, bin.open_high ? domain[1] : bin.hi]
}

/** Bin edges to label on the axis: every `stride`-th edge between the open ends. */
export function runtimeTicks(bins: readonly RuntimeBin[], stride: number): number[] {
  const edges = bins.slice(0, -1).map((b) => b.hi)
  return edges.filter((_, i) => i % stride === 0)
}

/** Films whose running time falls off the drawn axis; the caption says so. */
export function filmsOutsideRuntime(films: readonly ExtensionFilm[], domain: [number, number]): number {
  return films.filter((f) => f.runtime < domain[0] || f.runtime > domain[1]).length
}

/** Share of the variation in rating a straight-line link to running time could explain (r squared). */
export function sharedVariation(pearson: number): number {
  return pearson * pearson
}

// ---------------------------------------------------------------- view 08: popularity

/** Median of a list; 0 for an empty one. */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

export interface PopularitySummary {
  /** Films in the set, which is also the worst possible rating rank. */
  total: number
  /** How many of the most-voted films rate above the median film. */
  aboveMedian: number
  topCount: number
  /** Best and median rating_rank among the most-voted films (1 = highest rated of all). */
  bestRank: number
  medianRank: number
  /** The single highest-rated film and how many votes it has. */
  topRated: ExtensionFilm
}

export function popularitySummary(data: ExtensionData): PopularitySummary {
  const mid = median(data.films.map((f) => f.vote_average))
  let topRated = data.films[0] as ExtensionFilm
  for (const f of data.films) if (f.vote_average > topRated.vote_average) topRated = f
  const ranks = data.top_voted.map((f) => f.rating_rank)
  return {
    total: data.films.length,
    aboveMedian: data.top_voted.filter((f) => f.vote_average > mid).length,
    topCount: data.top_voted.length,
    bestRank: Math.min(...ranks),
    medianRank: median(ranks),
    topRated,
  }
}

export interface LabelSpot {
  film: TopVotedFilm
  x: number
  y: number
}

/**
 * Pick at most `max` films to label, walking the list in order and skipping any whose label
 * would sit within `minGap` pixels (vertically) of one already chosen. Labels stay readable
 * because we label few and never two on top of each other.
 */
export function pickLabels(spots: readonly LabelSpot[], max: number, minGap: number): LabelSpot[] {
  const chosen: LabelSpot[] = []
  for (const spot of spots) {
    if (chosen.length >= max) break
    if (chosen.every((c) => Math.abs(c.y - spot.y) >= minGap)) chosen.push(spot)
  }
  return chosen
}

// ---------------------------------------------------------------- view 09: studios

/** Share of all revenue held by the listed studios together. */
export function listedShare(data: View09Data): number {
  return data.studios.reduce((sum, s) => sum + s.share_of_total_adj, 0)
}

/** Cut a long name to fit a label column, ending in "..." (full name stays in the tooltip). */
export function truncate(text: string, maxChars: number): string {
  return text.length <= maxChars ? text : `${text.slice(0, Math.max(1, maxChars - 3)).trimEnd()}...`
}

/** The studio with the highest median revenue per film, to show share and per-film pull apart. */
export function bestPerFilm(data: View09Data) {
  return data.studios.reduce((best, s) => (s.median_revenue_adj_per_film > best.median_revenue_adj_per_film ? s : best))
}
