/**
 * Encoding configs, one pure function per view: (mode, dims, summary) -> scale domains,
 * ranges and axis settings. These functions never filter, sort or change data rows.
 * The summaries they take (maxima, quantiles) are computed from the same rows in both
 * modes, so switching mode only switches the encoding.
 */
import { quantile } from 'd3-array'
import { scaleLinear } from 'd3-scale'
import type { View01Film, View02Data, View03Data, View04Data, View04Film, View05Film } from '@/types/data'

export type Mode = 'misleading' | 'honest'

export interface Dims {
  width: number
  height: number
}

export interface Margin {
  top: number
  right: number
  bottom: number
  left: number
}

export interface LinearConfig {
  domain: [number, number]
  range: [number, number]
}

export function inner(dims: Dims, margin: Margin): Dims {
  return {
    width: Math.max(0, dims.width - margin.left - margin.right),
    height: Math.max(0, dims.height - margin.top - margin.bottom),
  }
}

const CHART_MARGIN: Margin = { top: 16, right: 20, bottom: 44, left: 72 }

// View 01: budget vs revenue scatter

/**
 * Misleading window, as percentiles of nominal budget and revenue (brief 3.1: both axes
 * truncated to a sub-range where the trend looks steep). The top cut clips the biggest
 * budgets and hits, so the remaining cloud fills the frame and climbs from the lower left to
 * the upper right; the bottom cut drops the smallest films. Nominal dollars make the trend
 * look stronger than it is (r 0.71 nominal against 0.55 adjusted). No window makes the
 * cloud genuinely tighter: every truncated window tried has a lower correlation than the
 * full range, so this one is chosen for the steep climb, not for a higher r.
 */
export const VIEW01_BUDGET_WINDOW: [number, number] = [0.05, 0.995]
export const VIEW01_REVENUE_WINDOW: [number, number] = [0.05, 0.98]

export type View01Scale = 'linear' | 'log'

export interface View01Summary {
  /** Nominal sub-ranges the misleading mode zooms into. */
  budgetWindow: [number, number]
  revenueWindow: [number, number]
  /** Inflation-adjusted extents, for the honest axes. */
  budgetAdj: [number, number]
  revenueAdj: [number, number]
}

export function summarizeView01(
  films: readonly Pick<View01Film, 'budget' | 'revenue' | 'budget_adj' | 'revenue_adj'>[],
): View01Summary {
  const budgets = films.map((f) => f.budget)
  const revenues = films.map((f) => f.revenue)
  const q = (values: number[], p: number) => quantile(values, p) ?? 0
  const extent = (values: number[]): [number, number] => [Math.min(...values), Math.max(...values)]
  return {
    budgetWindow: [q(budgets, VIEW01_BUDGET_WINDOW[0]), q(budgets, VIEW01_BUDGET_WINDOW[1])],
    revenueWindow: [q(revenues, VIEW01_REVENUE_WINDOW[0]), q(revenues, VIEW01_REVENUE_WINDOW[1])],
    budgetAdj: extent(films.map((f) => f.budget_adj)),
    revenueAdj: extent(films.map((f) => f.revenue_adj)),
  }
}

export interface View01Encoding {
  margin: Margin
  /** Which money columns the axes read: nominal when misleading, adjusted when honest. */
  fields: { x: 'budget' | 'budget_adj'; y: 'revenue' | 'revenue_adj' }
  scale: View01Scale
  x: LinearConfig
  y: LinearConfig
  /** Misleading mode clips points outside the window; they are never removed. */
  clip: boolean
  showBreakEven: boolean
}

/** Widen a positive extent to whole powers of ten, so log ticks land on 1, 10, 100. */
function decades([lo, hi]: [number, number]): [number, number] {
  return [10 ** Math.floor(Math.log10(lo)), 10 ** Math.ceil(Math.log10(hi))]
}

/**
 * Honest mode plots inflation-adjusted dollars because the films span decades (brief
 * criterion 2). `scale` is the reader's linear/log choice inside honest mode; the
 * misleading mode is always linear.
 */
export function view01Encoding(
  mode: Mode,
  dims: Dims,
  s: View01Summary,
  scale: View01Scale = 'linear',
): View01Encoding {
  const margin = CHART_MARGIN
  const size = inner(dims, margin)
  const range = { x: [0, size.width] as [number, number], y: [size.height, 0] as [number, number] }
  if (mode === 'misleading') {
    return {
      margin,
      fields: { x: 'budget', y: 'revenue' },
      scale: 'linear',
      x: { domain: s.budgetWindow, range: range.x },
      y: { domain: s.revenueWindow, range: range.y },
      clip: true,
      showBreakEven: false,
    }
  }
  const log = scale === 'log'
  return {
    margin,
    fields: { x: 'budget_adj', y: 'revenue_adj' },
    scale,
    x: { domain: log ? decades(s.budgetAdj) : [0, s.budgetAdj[1]], range: range.x },
    y: { domain: log ? decades(s.revenueAdj) : [0, s.revenueAdj[1]], range: range.y },
    clip: false,
    showBreakEven: true,
  }
}

// View 02: ratings histogram

type View02Input = Pick<View02Data, 'bin_edges' | 'counts' | 'stats'>

/**
 * Misleading x window: the 5th to 95th percentile of ratings, rounded to whole points.
 * Zooming to where most films sit makes ordinary differences look dramatic.
 */
export function view02Window(stats: View02Data['stats']): [number, number] {
  return [Math.round(stats.p5), Math.round(stats.p95)]
}

export interface View02Encoding {
  margin: Margin
  x: LinearConfig
  y: LinearConfig
  clip: boolean
  zeroBaseline: boolean
}

/** Extra room on top for the mean and median label, the same in both modes. */
const VIEW02_MARGIN: Margin = { ...CHART_MARGIN, top: 32 }

/** Counts of the bins that lie wholly inside [lo, hi]. */
function binsWithin(data: View02Input, [lo, hi]: [number, number]): number[] {
  return data.counts.filter((_, i) => {
    const a = data.bin_edges[i]
    const b = data.bin_edges[i + 1]
    return a !== undefined && b !== undefined && a >= lo && b <= hi
  })
}

/**
 * Misleading mode starts the y axis at the shortest bar inside the zoomed window,
 * rounded down to a nice tick, so the shortest visible bar is barely a sliver.
 */
export function view02Encoding(mode: Mode, dims: Dims, data: View02Input): View02Encoding {
  const margin = VIEW02_MARGIN
  const size = inner(dims, margin)
  const maxCount = Math.max(...data.counts)
  if (mode === 'honest') {
    return {
      margin,
      x: { domain: [0, 10], range: [0, size.width] },
      y: { domain: [0, maxCount], range: [size.height, 0] },
      clip: false,
      zeroBaseline: true,
    }
  }
  const window = view02Window(data.stats)
  const visible = binsWithin(data, window)
  const minVisible = visible.length > 0 ? Math.min(...visible) : 0
  const [yLo, yHi] = scaleLinear().domain([minVisible, maxCount]).nice().domain() as [number, number]
  return {
    margin,
    x: { domain: window, range: [0, size.width] },
    y: { domain: [yLo, yHi], range: [size.height, 0] },
    clip: true,
    zeroBaseline: false,
  }
}

/**
 * How much the misleading baseline exaggerates: the tallest visible bar over the
 * shortest, as drawn (heights above the baseline) and as counted.
 */
export function view02Distortion(data: View02Input): { baseline: number; drawn: number; real: number } {
  const enc = view02Encoding('misleading', { width: 1, height: 1 }, data)
  const baseline = enc.y.domain[0]
  const visible = binsWithin(data, enc.x.domain)
  const lo = Math.min(...visible)
  const hi = Math.max(...visible)
  return { baseline, drawn: (hi - baseline) / (lo - baseline), real: hi / lo }
}

// View 03: genres over time

export interface View03Summary {
  genres: readonly string[]
  yearFirst: number
  yearLast: number
  /** Tallest yearly stack (a multi-genre film counts once per genre). */
  maxStackTotal: number
  /** Largest single genre count in any year. */
  maxGenreCount: number
  /** Largest single genre share of a year's genre labels. */
  maxGenreShare: number
}

export function summarizeView03(data: View03Data): View03Summary {
  const totals = new Map<number, number>()
  let maxGenreCount = 0
  let maxGenreShare = 0
  for (const row of data.rows) {
    totals.set(row.year, (totals.get(row.year) ?? 0) + row.count)
    maxGenreCount = Math.max(maxGenreCount, row.count)
    maxGenreShare = Math.max(maxGenreShare, row.share_of_year)
  }
  return {
    genres: data.genres,
    yearFirst: data.year_first,
    yearLast: data.year_last,
    maxStackTotal: Math.max(...totals.values()),
    maxGenreCount,
    maxGenreShare,
  }
}

/** Years averaged at each end of the range when comparing a genre's early and late share. */
export const VIEW03_TREND_YEARS = 10

export interface View03Rising {
  genre: string
  early: { from: number; to: number; share: number }
  late: { from: number; to: number; share: number }
}

/**
 * The annotated genre, chosen by rule: the largest rise in mean share of genre labels
 * between the first and last VIEW03_TREND_YEARS years. "Other" is a bucket, not a
 * genre, so it never qualifies. A year missing for a genre counts as a share of 0.
 */
export function view03Rising(data: View03Data, otherGenre: string): View03Rising {
  const early = { from: data.year_first, to: data.year_first + VIEW03_TREND_YEARS - 1 }
  const late = { from: data.year_last - VIEW03_TREND_YEARS + 1, to: data.year_last }
  const meanShare = (genre: string, { from, to }: { from: number; to: number }) =>
    data.rows
      .filter((r) => r.genre === genre && r.year >= from && r.year <= to)
      .reduce((sum, r) => sum + r.share_of_year, 0) /
    (to - from + 1)
  let best: View03Rising | undefined
  for (const genre of data.genres) {
    if (genre === otherGenre) continue
    const candidate = {
      genre,
      early: { ...early, share: meanShare(genre, early) },
      late: { ...late, share: meanShare(genre, late) },
    }
    const rise = (c: View03Rising) => c.late.share - c.early.share
    if (!best || rise(candidate) > rise(best)) best = candidate
  }
  if (!best) throw new Error('view03Rising needs at least one genre besides Other')
  return best
}

/** What honest mode's panels plot. Misleading mode always stacks raw counts. */
export type View03Measure = 'count' | 'share'

export interface Panel {
  /** null for the single stacked panel. */
  genre: string | null
  x: number
  y: number
  width: number
  height: number
  /** The panel draws y tick labels (first column) and x tick labels (nothing below it). */
  leftEdge: boolean
  bottomEdge: boolean
}

export interface View03Encoding {
  layout: 'stacked' | 'multiples'
  measure: View03Measure
  panels: Panel[]
  /** Scales are relative to each panel. */
  x: { domain: [number, number] }
  y: { domain: [number, number] }
}

/** Small multiples: one gutter for the shared axes, small gaps between panels. */
export const VIEW03_COLUMNS = 3
const MULTIPLES_GUTTER: Margin = { top: 18, right: 8, bottom: 22, left: 44 }
const PANEL_GAP = { x: 12, y: 26 }

export function view03Encoding(
  mode: Mode,
  dims: Dims,
  s: View03Summary,
  measure: View03Measure = 'count',
): View03Encoding {
  const x = { domain: [s.yearFirst, s.yearLast] as [number, number] }
  if (mode === 'misleading') {
    const size = inner(dims, CHART_MARGIN)
    return {
      layout: 'stacked',
      measure: 'count',
      panels: [
        { genre: null, x: CHART_MARGIN.left, y: CHART_MARGIN.top, ...size, leftEdge: true, bottomEdge: true },
      ],
      x,
      y: { domain: [0, s.maxStackTotal] },
    }
  }
  const columns = VIEW03_COLUMNS
  const rows = Math.ceil(s.genres.length / columns)
  const area = inner(dims, MULTIPLES_GUTTER)
  const width = Math.max(0, (area.width - PANEL_GAP.x * (columns - 1)) / columns)
  const height = Math.max(0, (area.height - PANEL_GAP.y * (rows - 1)) / rows)
  const panels = s.genres.map((genre, i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    return {
      genre,
      x: MULTIPLES_GUTTER.left + col * (width + PANEL_GAP.x),
      y: MULTIPLES_GUTTER.top + row * (height + PANEL_GAP.y),
      width,
      height,
      leftEdge: col === 0,
      bottomEdge: i + columns >= s.genres.length,
    }
  })
  // One y scale shared by every panel (brief 3.3).
  const yMax = measure === 'share' ? s.maxGenreShare : s.maxGenreCount
  return { layout: 'multiples', measure, panels, x, y: { domain: [0, yMax] } }
}

// View 04: nominal vs adjusted ranking

/** Bars shown at once (brief 3.4). The remaining rows stay rendered, below the fold. */
export const VIEW04_VISIBLE_BARS = 15
/** Shortest readable row. A phone's sticky chart is too short for 15 such rows, so it shows fewer. */
export const VIEW04_MIN_ROW = 20
const VIEW04_FEWEST_BARS = 5

/** As many bars as fit at the minimum row height, capped at the brief's 15. */
export function view04VisibleBars(height: number): number {
  const fit = Math.floor(height / VIEW04_MIN_ROW)
  return Math.max(VIEW04_FEWEST_BARS, Math.min(VIEW04_VISIBLE_BARS, fit))
}

export interface View04Encoding {
  metric: 'revenue' | 'revenue_adj'
  rankKey: 'rank_nominal' | 'rank_adjusted'
  /** Bar length as a share of the track, so bar widths are layout independent. */
  x: { domain: [number, number] }
  visibleBars: number
}

/**
 * Both modes share one x domain (the largest value of either metric), so bars keep a
 * common scale and the switch shows real growth rather than a rescaled axis.
 */
export function view04Encoding(mode: Mode, maxValue: number, height = Infinity): View04Encoding {
  const honest = mode === 'honest'
  return {
    metric: honest ? 'revenue_adj' : 'revenue',
    rankKey: honest ? 'rank_adjusted' : 'rank_nominal',
    x: { domain: [0, maxValue] },
    visibleBars: view04VisibleBars(height),
  }
}

export interface View04Summary {
  nominalLeader: View04Film
  adjustedLeader: View04Film
  /** Release years spanned by the nominal top list the misleading chart shows. */
  nominalYears: { from: number; to: number; films: number }
  /** The oldest film in the data and how many base-year dollars one of its dollars is worth. */
  oldest: { year: number; factor: number }
}

/** Everything the view 04 notes quote, read from the data so no film or year is typed into copy. */
export function view04Summary(data: View04Data, visible = VIEW04_VISIBLE_BARS): View04Summary {
  const byRank = (key: View04Encoding['rankKey']) => [...data.films].sort((a, b) => a[key] - b[key])
  const nominal = byRank('rank_nominal')
  const adjusted = byRank('rank_adjusted')
  const shown = nominal.slice(0, visible)
  const years = shown.map((f) => f.year)
  // The CPI factor is the same for every film of one year, so any film with revenue gives it.
  const oldest = [...data.films].filter((f) => f.revenue > 0).sort((a, b) => a.year - b.year)[0]
  if (!nominal[0] || !adjusted[0] || !oldest) throw new Error('view 04 needs at least one film with revenue')
  return {
    nominalLeader: nominal[0],
    adjustedLeader: adjusted[0],
    nominalYears: { from: Math.min(...years), to: Math.max(...years), films: shown.length },
    oldest: { year: oldest.year, factor: oldest.revenue_adj / oldest.revenue },
  }
}

// View 05: user-defined success (no misleading mode)

/** The five definitions of success the reader can pick from (brief 3.5). */
export type View05Metric = 'revenue' | 'revenue_adj' | 'profit' | 'roi' | 'vote_average'
export const VIEW05_METRICS: readonly View05Metric[] = ['revenue', 'revenue_adj', 'profit', 'roi', 'vote_average']

/** Default bar: the top 10% of eligible films under the chosen metric. */
export const VIEW05_DEFAULT_TOP = 0.1
/** Default ROI floor: the 10th percentile budget, so ROI on tiny budgets cannot dominate. */
export const VIEW05_DEFAULT_BUDGET_PERCENTILE = 0.1
/** Slider bounds. Control ranges only; every default comes from data or meta. */
export const VIEW05_TOP_RANGE: [number, number] = [0.01, 0.5]
export const VIEW05_BUDGET_PERCENTILE_RANGE: [number, number] = [0, 0.5]
export const VIEW05_VOTES_RANGE: [number, number] = [0, 1000]
/** Length of the ranked list beside the scatter. */
export const VIEW05_LIST_LENGTH = 10

export interface View05Rules {
  metric: View05Metric
  /** Share of eligible films that count as successful, 0 to 1. */
  top: number
  /** ROI only: films below this budget are not eligible. */
  minBudget: number
  /** Rating only: films with fewer votes are not eligible. */
  minVotes: number
}

/** Budget at a percentile of all films' budgets: the disclosed ROI floor. */
export function view05BudgetFloor(films: readonly Pick<View05Film, 'budget'>[], percentile: number): number {
  return quantile(films, percentile, (f) => f.budget) ?? 0
}

export type View05Status = 'successful' | 'below' | 'budget' | 'votes'

/** The floor a film falls under for this metric, if any. */
function view05Excluded(film: View05Film, rules: View05Rules): 'budget' | 'votes' | null {
  if (rules.metric === 'roi' && film.budget < rules.minBudget) return 'budget'
  if (rules.metric === 'vote_average' && film.vote_count < rules.minVotes) return 'votes'
  return null
}

/** Why a film does or does not count under the rules. */
export function view05Status(film: View05Film, rules: View05Rules, cutoff: number): View05Status {
  return view05Excluded(film, rules) ?? (film[rules.metric] >= cutoff ? 'successful' : 'below')
}

export interface View05Result {
  /** Films the metric applies to under the floors. */
  eligible: number
  /** Value of the last film inside the top share; ties at the cutoff all count. */
  cutoff: number
  ids: Set<number>
  /** Successful films, best first (ties by title). */
  ranked: View05Film[]
}

/**
 * The successful set: rank eligible films by the metric and keep the top share, rounded
 * up so at least one film passes. Never changes or drops rows; it only selects ids.
 */
export function view05Success(films: readonly View05Film[], rules: View05Rules): View05Result {
  const eligible = films.filter((f) => view05Excluded(f, rules) === null)
  const sorted = [...eligible].sort((a, b) => b[rules.metric] - a[rules.metric] || a.title.localeCompare(b.title))
  const k = Math.ceil(rules.top * sorted.length)
  const cutoff = k > 0 ? (sorted[k - 1]?.[rules.metric] ?? Infinity) : Infinity
  const ranked = sorted.filter((f) => f[rules.metric] >= cutoff)
  return { eligible: eligible.length, cutoff, ids: new Set(ranked.map((f) => f.id)), ranked }
}

/** Every metric at its default bar and floors. */
export function view05DefaultRules(films: readonly View05Film[], minVotes: number): View05Rules[] {
  const minBudget = view05BudgetFloor(films, VIEW05_DEFAULT_BUDGET_PERCENTILE)
  return VIEW05_METRICS.map((metric) => ({ metric, top: VIEW05_DEFAULT_TOP, minBudget, minVotes }))
}

export interface View05Overlap {
  /** Films successful under every definition at its defaults. */
  all: number
  /** Films successful under at least one. */
  any: number
}

/** The section's punchline (brief 3.5): how little the five definitions agree. */
export function view05Overlap(films: readonly View05Film[], minVotes: number): View05Overlap {
  const sets = view05DefaultRules(films, minVotes).map((rules) => view05Success(films, rules).ids)
  const any = new Set(sets.flatMap((s) => [...s]))
  const all = [...any].filter((id) => sets.every((s) => s.has(id)))
  return { all: all.length, any: any.size }
}

export interface View05TinyBudgets {
  /** Films the default ROI floor leaves out. */
  excluded: number
  /** The highest ROI under the floor. */
  leader?: View05Film
  /** The highest ROI under the floor among films with too few votes to trust. */
  doubtful?: View05Film
}

/** What the default ROI floor removes, for the caveat beside the ROI control. */
export function view05TinyBudgets(films: readonly View05Film[], minBudget: number, minVotes: number): View05TinyBudgets {
  const under = films.filter((f) => f.budget < minBudget).sort((a, b) => b.roi - a.roi)
  return { excluded: under.length, leader: under[0], doubtful: under.find((f) => f.vote_count < minVotes) }
}

export interface View05Encoding {
  margin: Margin
  x: LinearConfig
  y: LinearConfig
}

/**
 * Budget on a log axis: budgets run from thousands to hundreds of millions, and the tiny
 * budgets that make ROI explode are the ones a linear axis would crush against zero.
 */
export function view05Encoding(dims: Dims, films: readonly Pick<View05Film, 'budget'>[]): View05Encoding {
  const margin = CHART_MARGIN
  const size = inner(dims, margin)
  const budgets = films.map((f) => f.budget)
  return {
    margin,
    x: { domain: decades([Math.min(...budgets), Math.max(...budgets)]), range: [0, size.width] },
    y: { domain: [0, 10], range: [size.height, 0] },
  }
}

/** Ticks on whole powers of ten, every other one when space is short. */
export function decadeTicks([lo, hi]: [number, number], pixels: number): number[] {
  const ticks: number[] = []
  for (let e = Math.round(Math.log10(lo)); e <= Math.round(Math.log10(hi)); e += 1) ticks.push(10 ** e)
  return pixels / ticks.length < 48 ? ticks.filter((_, i) => i % 2 === 0) : ticks
}
