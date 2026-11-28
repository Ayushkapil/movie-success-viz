import { TooltipWithBounds } from '@visx/tooltip'
import type { ReactNode } from 'react'

/** Shared chart tooltip. Positioned inside the ChartFrame, which is position: relative. */
export function Tooltip({ top, left, children }: { top: number; left: number; children: ReactNode }) {
  return (
    <TooltipWithBounds
      top={top}
      left={left}
      unstyled
      applyPositionStyle
      className="tabular pointer-events-none z-10 rounded border border-rule bg-surface px-2 py-1 text-sm text-ink shadow-sm"
    >
      {children}
    </TooltipWithBounds>
  )
}
