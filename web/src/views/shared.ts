import type { Dims, Mode } from '@/lib/encodings'
import { color, type as typeScale } from '@/lib/theme'

/** The signature every view component has (brief 2.4). */
export interface ViewProps<T> {
  data: T
  mode: Mode
  /** True on the "What's wrong" step and while exploring: draw the view's annotation. */
  annotate?: boolean
}

/** The sized, pure chart inside a view. Tests render this directly. */
export type ChartProps<T> = ViewProps<T> & Dims

/** Recessive axes: thin rule-colored lines, secondary ink labels. */
export const axisStyle = {
  stroke: color.rule,
  tickStroke: color.rule,
  tickLabelProps: { fill: color.inkSecondary, fontSize: typeScale.tick },
  labelProps: { fill: color.inkSecondary, fontSize: typeScale.label },
} as const

/** useId output is not always a valid url(#id) fragment; keep letters and digits only. */
export function svgId(reactId: string, suffix: string): string {
  return `${reactId.replace(/[^a-zA-Z0-9]/g, '')}-${suffix}`
}

/** CSS transition for point positions; index.css zeroes it under reduced motion. */
export const pointTransition = 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)'
