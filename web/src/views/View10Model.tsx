import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLog } from '@visx/scale'
import { voronoi } from '@visx/voronoi'
import { memo, useEffect, useMemo, useState, type MouseEvent } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner } from '@/lib/encodings'
import { currencyCompact } from '@/lib/format'
import { powerOfTenTicks, revenueDomain } from '@/lib/model'
import { color, type as typeScale } from '@/lib/theme'
import type { HonestPoint, MisleadingPoint, MlRevenueData } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const MARGIN = { top: 12, right: 16, bottom: 44, left: 72 }
/** Hover snaps to the nearest film within this many pixels. */
const HOVER_RADIUS = 24
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

type Point = MisleadingPoint | HonestPoint

function isHonest(p: Point): p is HonestPoint {
  return 'predicted_baseline' in p
}

/** Thousands of dots: memoized on the scales so a hover redraws only the tooltip. */
const Dots = memo(function Dots({
  points,
  x,
  y,
}: {
  points: Point[]
  x: (v: number) => number
  y: (v: number) => number
}) {
  return (
    <g fill={color.inkSecondary} fillOpacity={0.3}>
      {points.map((p) => (
        <circle key={p.id} data-mark-id={p.id} cx={x(p.actual)} cy={y(p.predicted)} r={2} />
      ))}
    </g>
  )
})

/**
 * Predicted against actual revenue on log axes. The toggle changes WHICH films are scored
 * (brief Part F): training films for the vote-count model, unseen films for the honest one.
 */
export function View10Chart({ data, mode, width, height, annotate = false }: ChartProps<MlRevenueData>) {
  const text = copy.extension.views.v10
  const size = inner({ width, height }, MARGIN)
  const [lo, hi] = useMemo(() => revenueDomain(data), [data])
  // Both axes share one domain in both modes, so the diagonal is the same line each time.
  const x = useMemo(() => scaleLog<number>({ domain: [lo, hi], range: [0, size.width] }), [lo, hi, size.width])
  const y = useMemo(() => scaleLog<number>({ domain: [lo, hi], range: [size.height, 0] }), [lo, hi, size.height])
  const points: Point[] = mode === 'honest' ? data.honest_points : data.misleading_points

  const diagram = useMemo(
    () =>
      voronoi<Point>({ x: (p) => x(p.actual), y: (p) => y(p.predicted), width: size.width, height: size.height })(points),
    [points, x, y, size.width, size.height],
  )
  const [pointer, setPointer] = useState<{ point: Point; left: number; top: number } | null>(null)
  // A tooltip pinned to a film from the other mode would point at nothing.
  useEffect(() => setPointer(null), [mode])

  function onMove(event: MouseEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const site = diagram.find(event.clientX - box.left, event.clientY - box.top, HOVER_RADIUS)
    if (!site) return setPointer(null)
    if (pointer?.point.id === site.data.id) return
    setPointer({ point: site.data, left: MARGIN.left + site[0], top: MARGIN.top + site[1] })
  }

  const ticks = powerOfTenTicks(lo, hi)
  const [noteA, noteB] = text.annotation(data)
  const showNote = mode === 'misleading' && annotate
  const hovered = pointer?.point

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={text.title}>
        <Group left={MARGIN.left} top={MARGIN.top}>
          {/* Perfect prediction: predicted equals actual. */}
          <line
            x1={0}
            y1={size.height}
            x2={size.width}
            y2={0}
            stroke={color.inkMuted}
            strokeDasharray="4 4"
            pointerEvents="none"
          />
          <Dots points={points} x={x} y={y} />
          {hovered && (
            <circle
              cx={x(hovered.actual)}
              cy={y(hovered.predicted)}
              r={5}
              fill={color.inkSecondary}
              stroke={color.ink}
              strokeWidth={2}
              pointerEvents="none"
            />
          )}
          <AxisLeft
            scale={y}
            tickValues={ticks}
            tickFormat={(v) => currencyCompact(Number(v))}
            label={size.height < 160 ? undefined : text.yLabel}
            labelOffset={50}
            {...axisStyle}
          />
          <AxisBottom
            top={size.height}
            scale={x}
            tickValues={ticks}
            tickFormat={(v) => currencyCompact(Number(v))}
            label={text.xLabel}
            {...axisStyle}
          />
          {/* Step 2: say what the score above leaves out, bottom right where the dots are sparse. */}
          {showNote && (
            <g pointerEvents="none" fill={color.accent} fontSize={typeScale.tick} fontWeight={600} textAnchor="end">
              <text x={size.width - 6} y={size.height - 26} {...halo}>
                {noteA}
              </text>
              <text x={size.width - 6} y={size.height - 10} {...halo}>
                {noteB}
              </text>
            </g>
          )}
          <rect
            width={size.width}
            height={size.height}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={() => setPointer(null)}
          />
        </Group>
      </svg>
      {pointer && hovered && (
        <Tooltip top={pointer.top} left={pointer.left}>
          <p className="font-semibold">
            {hovered.title} ({hovered.year})
          </p>
          <p className="text-ink-2">{hovered.genre}</p>
          <p>{text.tooltip.revenue(hovered.actual, hovered.predicted)}</p>
          {isHonest(hovered) && (
            <p className="text-ink-2">{text.tooltip.others(hovered.predicted_leaky, hovered.predicted_baseline)}</p>
          )}
        </Tooltip>
      )}
    </>
  )
}

export function View10Model({ data, mode, annotate = false }: ViewProps<MlRevenueData>) {
  const text = copy.extension.views.v10
  const points: Point[] = mode === 'honest' ? data.honest_points : data.misleading_points
  const table = useMemo(
    () => (
      <DataTable
        caption={text.table}
        rows={points}
        rowKey={(p) => p.id}
        columns={[
          { label: text.columns.title, value: (p) => p.title },
          { label: text.columns.year, value: (p) => p.year },
          { label: text.columns.genre, value: (p) => p.genre },
          { label: text.columns.actual, value: (p) => currencyCompact(p.actual) },
          { label: text.columns.predicted, value: (p) => currencyCompact(p.predicted) },
        ]}
      />
    ),
    [points, text],
  )
  return (
    <div className="flex h-full flex-col gap-1.5">
      <dl className="tabular flex flex-wrap items-baseline gap-x-6 gap-y-0.5">
        {text.readout(data, mode).map((item) => (
          <div key={item.label} className="flex items-baseline gap-2">
            <dd className="text-xl font-semibold text-ink sm:text-2xl">{item.value}</dd>
            <dt className="text-xs text-ink-2 sm:text-sm">{item.label}</dt>
          </div>
        ))}
      </dl>
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View10Chart data={data} mode={mode} annotate={annotate} {...dims} />}</ChartFrame>
      </div>
      {table}
    </div>
  )
}
