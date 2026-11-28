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

export interface View01Summary {
  budgetMax: number
  revenueMax: number
  /** Sub-range the misleading mode zooms into. */
  budgetWindow: [number, number]
  revenueWindow: [number, number]
}

/**
 * PLACEHOLDER window for the misleading zoom: the middle half (25th to 75th
 * percentile) of each axis. Phase 3 picks the final window and documents why.
 */
export const VIEW01_WINDOW_QUANTILES: [number, number] = [0.25, 0.75]

export function summarizeView01(films: readonly View01Film[]): View01Summary {
  const budgets = films.map((f) => f.budget)
  const revenues = films.map((f) => f.revenue)
  const [lo, hi] = VIEW01_WINDOW_QUANTILES
  const q = (values: number[], p: number) => quantile(values, p) ?? 0
  return {
    budgetMax: Math.max(...budgets),
    revenueMax: Math.max(...revenues),
    budgetWindow: [q(budgets, lo), q(budgets, hi)],
    revenueWindow: [q(revenues, lo), q(revenues, hi)],
  }
}

export interface View01Encoding {
  margin: Margin
  x: LinearConfig
  y: LinearConfig
  /** Misleading mode clips points outside the window; they are never removed. */
  clip: boolean
  showBreakEven: boolean
}

export function view01Encoding(mode: Mode, dims: Dims, s: View01Summary): View01Encoding {
  const margin = CHART_MARGIN
  const size = inner(dims, margin)
  const honest = mode === 'honest'
  return {
    margin,
    x: { domain: honest ? [0, s.budgetMax] : s.budgetWindow, range: [0, size.width] },
    y: { domain: honest ? [0, s.revenueMax] : s.revenueWindow, range: [size.height, 0] },
    clip: !honest,
    showBreakEven: honest,
  }
}

// View 02: ratings histogram

/** Misleading x window, from the brief: "zooms to roughly 5 to 8". */
export const VIEW02_MISLEADING_X: [number, number] = [5, 8]

export interface View02Encoding {
  margin: Margin
  x: LinearConfig
  y: LinearConfig
  clip: boolean
  zeroBaseline: boolean
}

/**
 * Misleading mode starts the y axis at the shortest bar inside the zoomed window,
 * rounded down to a nice tick (PLACEHOLDER rule, final choice in Phase 3).
 */
export function view02Encoding(
  mode: Mode,
  dims: Dims,
  data: Pick<View02Data, 'bin_edges' | 'counts'>,
): View02Encoding {
  const margin = CHART_MARGIN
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
  const [xLo, xHi] = VIEW02_MISLEADING_X
  const visible = data.counts.filter((_, i) => {
    const lo = data.bin_edges[i]
    const hi = data.bin_edges[i + 1]
    return lo !== undefined && hi !== undefined && lo >= xLo && hi <= xHi
  })
  const minVisible = visible.length > 0 ? Math.min(...visible) : 0
  const [yLo, yHi] = scaleLinear().domain([minVisible, maxCount]).nice().domain() as [number, number]
  return {
    margin,
    x: { domain: [xLo, xHi], range: [0, size.width] },
    y: { domain: [yLo, yHi], range: [size.height, 0] },
    clip: true,
    zeroBaseline: false,
  }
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
