/**
 * Encoding configs, one pure function per view: (mode, dims, summary) -> scale domains,
 * ranges and axis settings. These functions never filter, sort or change data rows.
 * The summaries they take (maxima, quantiles) are computed from the same rows in both
 * modes, so switching mode only switches the encoding.
 */
import { quantile } from 'd3-array'
import { scaleLinear } from 'd3-scale'
import type { View01Film, View02Data, View03Data, View05Film } from '@/types/data'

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

const CHART_MARGIN: Margin = { top: 16, right: 20, bottom: 44, left: 64 }

// View 01: budget vs revenue scatter

/**
 * Misleading window, as percentiles of nominal budget and revenue. The revenue floor sits
 * at the 75th percentile, so nearly every film that lost money falls below the cut and is
 * clipped. This is the survivorship view of "big budget, big revenue": only hits remain.
 * The data does not support the other reading, a window where the trend looks tighter:
 * every truncated window tried has a lower correlation than the full range.
 */
export const VIEW01_BUDGET_WINDOW: [number, number] = [0.5, 0.99]
export const VIEW01_REVENUE_WINDOW: [number, number] = [0.75, 0.99]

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
}

export function summarizeView03(data: View03Data): View03Summary {
  const totals = new Map<number, number>()
  let maxGenreCount = 0
  for (const row of data.rows) {
    totals.set(row.year, (totals.get(row.year) ?? 0) + row.count)
    maxGenreCount = Math.max(maxGenreCount, row.count)
  }
  return {
    genres: data.genres,
    yearFirst: data.year_first,
    yearLast: data.year_last,
    maxStackTotal: Math.max(...totals.values()),
    maxGenreCount,
  }
}

export interface Panel {
  /** null for the single stacked panel. */
  genre: string | null
  x: number
  y: number
  width: number
  height: number
}

export interface View03Encoding {
  layout: 'stacked' | 'multiples'
  panels: Panel[]
  /** Scales are relative to each panel. */
  x: { domain: [number, number] }
  y: { domain: [number, number] }
}

const PANEL_GAP = { x: 16, y: 28 }
const PANEL_MARGIN: Margin = { top: 20, right: 8, bottom: 24, left: 40 }

export function view03Encoding(mode: Mode, dims: Dims, s: View03Summary): View03Encoding {
  const x = { domain: [s.yearFirst, s.yearLast] as [number, number] }
  if (mode === 'misleading') {
    const size = inner(dims, CHART_MARGIN)
    return {
      layout: 'stacked',
      panels: [{ genre: null, x: CHART_MARGIN.left, y: CHART_MARGIN.top, ...size }],
      x,
      y: { domain: [0, s.maxStackTotal] },
    }
  }
  const columns = dims.width >= 640 ? 3 : 2
  const rows = Math.ceil(s.genres.length / columns)
  const cellWidth = (dims.width - PANEL_GAP.x * (columns - 1)) / columns
  const cellHeight = (dims.height - PANEL_GAP.y * (rows - 1)) / rows
  const panels = s.genres.map((genre, i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    return {
      genre,
      x: col * (cellWidth + PANEL_GAP.x) + PANEL_MARGIN.left,
      y: row * (cellHeight + PANEL_GAP.y) + PANEL_MARGIN.top,
      width: Math.max(0, cellWidth - PANEL_MARGIN.left - PANEL_MARGIN.right),
      height: Math.max(0, cellHeight - PANEL_MARGIN.top - PANEL_MARGIN.bottom),
    }
  })
  // Shared y scale across panels by default (brief 3.3).
  return { layout: 'multiples', panels, x, y: { domain: [0, s.maxGenreCount] } }
}

// View 04: nominal vs adjusted ranking

/** Bars shown at once (brief 3.4). The remaining rows stay rendered, below the fold. */
export const VIEW04_VISIBLE_BARS = 15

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
export function view04Encoding(mode: Mode, maxValue: number): View04Encoding {
  const honest = mode === 'honest'
  return {
    metric: honest ? 'revenue_adj' : 'revenue',
    rankKey: honest ? 'rank_adjusted' : 'rank_nominal',
    x: { domain: [0, maxValue] },
    visibleBars: VIEW04_VISIBLE_BARS,
  }
}

// View 05: user-defined success (no misleading mode)

export interface View05Encoding {
  margin: Margin
  x: LinearConfig
  y: LinearConfig
}

export function view05Encoding(dims: Dims, films: readonly Pick<View05Film, 'budget'>[]): View05Encoding {
  const margin = CHART_MARGIN
  const size = inner(dims, margin)
  return {
    margin,
    x: { domain: [0, Math.max(...films.map((f) => f.budget))], range: [0, size.width] },
    y: { domain: [0, 10], range: [size.height, 0] },
  }
}
