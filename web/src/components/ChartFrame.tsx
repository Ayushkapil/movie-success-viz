import { ParentSize } from '@visx/responsive'
import type { ReactNode } from 'react'
import type { Dims } from '@/lib/encodings'

/** Responsive wrapper: measures its box and passes width and height to the chart. */
export function ChartFrame({ children }: { children: (dims: Dims) => ReactNode }) {
  return (
    <ParentSize className="h-full w-full" debounceTime={50}>
      {({ width, height }) => (width > 0 && height > 0 ? children({ width, height }) : null)}
    </ParentSize>
  )
}
