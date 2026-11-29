import type { MlPredictorData, MlRevenueData } from '@/types/data'

/** Pure helpers for views 10 to 13: no React, no drawing, easy to test. */

// ---------------------------------------------------------------- view 10

/** Powers of ten inside [lo, hi]: the only ticks a log axis needs here. */
export function powerOfTenTicks(lo: number, hi: number): number[] {
  const ticks: number[] = []
  for (let p = Math.ceil(Math.log10(lo)); p <= Math.floor(Math.log10(hi)); p += 1) ticks.push(10 ** p)
  return ticks
}

/**
 * One shared log domain for both axes and both modes, so the toggle never rescales the plot
 * and "predicted equals actual" stays a diagonal. Only positive values can sit on a log axis.
 */
export function revenueDomain(data: MlRevenueData): [number, number] {
  const values: number[] = []
  for (const p of data.misleading_points) values.push(p.actual, p.predicted)
  for (const p of data.honest_points) values.push(p.actual, p.predicted)
  const positive = values.filter((v) => v > 0)
  return [Math.min(...positive), Math.max(...positive)]
}

// ---------------------------------------------------------------- view 13

export type PredictorAxis = keyof MlPredictorData['axes']

/** One chosen position (an index, not a value) on each axis. */
export type Selection = Record<PredictorAxis, number>

export const PREDICTOR_AXES: readonly PredictorAxis[] = ['budget', 'genre', 'month', 'runtime', 'major_studio']

export function axisLength(data: MlPredictorData, axis: PredictorAxis): number {
  return data.axes[axis].length
}

/** True when the file is laid out the way these helpers assume: all five axes, once each, and cells matches. */
export function predictorShapeOk(data: MlPredictorData): boolean {
  const order = [...data.index_order].sort()
  const names = [...PREDICTOR_AXES].sort()
  if (order.length !== names.length || order.some((name, i) => name !== names[i])) return false
  const product = PREDICTOR_AXES.reduce((acc, axis) => acc * axisLength(data, axis), 1)
  const arrays = [data.p10, data.median, data.p90, data.hit_prob]
  return product === data.cells && arrays.every((a) => a.length === data.cells)
}

/**
 * Position of a combination in the flat arrays. index_order runs from the slowest axis to
 * the fastest, so the fastest axis has stride 1 and each slower one strides over all the
 * cells of the axes after it (row-major order, like a nested loop).
 */
export function predictorIndex(data: MlPredictorData, selection: Selection): number {
  let index = 0
  for (const name of data.index_order) {
    const axis = name as PredictorAxis
    index = index * axisLength(data, axis) + selection[axis]
  }
  return index
}

export interface PredictorCell {
  /** Dollars (CPI-adjusted): the stored integers times money_unit. */
  p10: number
  median: number
  p90: number
  hitProb: number
}

export function predictorCell(data: MlPredictorData, selection: Selection): PredictorCell {
  const i = predictorIndex(data, selection)
  return {
    p10: (data.p10[i] ?? 0) * data.money_unit,
    median: (data.median[i] ?? 0) * data.money_unit,
    p90: (data.p90[i] ?? 0) * data.money_unit,
    hitProb: data.hit_prob[i] ?? 0,
  }
}

/**
 * A typical film: the middle of each ordered axis (budget, month, runtime), the first genre
 * (the genre list runs from most to least common), and not a major studio. Read from the
 * axes, so it follows the data if the grid changes.
 */
export function defaultSelection(data: MlPredictorData): Selection {
  const middle = (axis: PredictorAxis) => Math.floor((axisLength(data, axis) - 1) / 2)
  return { budget: middle('budget'), genre: 0, month: middle('month'), runtime: middle('runtime'), major_studio: 0 }
}

/** Log domain wide enough for every cell and every budget, so the axis stays put while the reader changes inputs. */
export function predictorDomain(data: MlPredictorData): [number, number] {
  const lows = data.p10.filter((v) => v > 0).map((v) => v * data.money_unit)
  const lo = Math.min(...lows, ...data.axes.budget)
  const hi = Math.max(...data.p90.map((v) => v * data.money_unit), ...data.axes.budget)
  return [lo, hi]
}

/** A different film that changes only one input: used to read what that input does. */
export function withAxis(selection: Selection, axis: PredictorAxis, value: number): Selection {
  return { ...selection, [axis]: value }
}
