import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { useTooltip } from '@visx/tooltip'
import { memo } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner } from '@/lib/encodings'
import { runtimeDomain, runtimeSpan, runtimeTicks } from '@/lib/extension'
import { decimal, number } from '@/lib/format'
import { color, type as typeScale } from '@/lib/theme'
import type { ExtensionData, ExtensionFilm, RuntimeBin } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.extension.views.v07

/** Faint context dots: small and see-through so thousands of them read as density. */
const DOT = { r: 1.6, opacity: 0.14 }
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

/**
 * Every film as a faint dot. Memoized on the scales so hovering a group does not redraw
 * thousands of circles.
 */
const FilmDots = memo(function FilmDots({
  films,
  domain,
  x,
  y,
}: {
  films: readonly ExtensionFilm[]
  domain: [number, number]
  x: (v: number) => number
  y: (v: number) => number
}) {
  return (
    <g fill={color.inkMuted} fillOpacity={DOT.opacity}>
      {films
        .filter((f) => f.runtime >= domain[0] && f.runtime <= domain[1])
        .map((f) => (
          <circle key={f.id} data-mark-id={f.id} cx={x(f.runtime)} cy={y(f.vote_average)} r={DOT.r} />
        ))}
    </g>
  )
})

export function View07Chart({ data, width, height, annotate = false }: ChartProps<ExtensionData>) {
  const narrow = width < 520
  const margin = { top: 14, right: 16, bottom: 44, left: 52 }
  const size = inner({ width, height }, margin)
  const bins = data.runtime_bins
  const domain = runtimeDomain(bins)
  const x = scaleLinear<number>({ domain, range: [0, size.width] })
  // The full 0 to 10 rating scale, so the climb in medians is shown at its true size.
  const y = scaleLinear<number>({ domain: [0, 10], range: [size.height, 0] })

  const tooltip = useTooltip<RuntimeBin>()
  const hovered = tooltip.tooltipOpen ? tooltip.tooltipData : undefined
  const mid = size.width / 2

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <Group left={margin.left} top={margin.top}>
          <FilmDots films={data.films} domain={domain} x={x} y={y} />

          {bins.map((bin, i) => {
            const [from, to] = runtimeSpan(bin, domain)
            const cx = x((from + to) / 2)
            const isHover = hovered === bin
            const stroke = bin.thin ? color.inkSecondary : color.ink
            return (
              <g key={i} data-mark-id={`bin-${i}`} pointerEvents="none">
                {/* The line is the middle half of the group; thin groups are dashed and hollow. */}
                <line
                  x1={cx}
                  x2={cx}
                  y1={y(bin.p25)}
                  y2={y(bin.p75)}
                  stroke={stroke}
                  strokeWidth={isHover ? 3 : 2}
                  strokeDasharray={bin.thin ? '3 2' : undefined}
                />
                <circle
                  cx={cx}
                  cy={y(bin.median)}
                  r={isHover ? 5 : 4}
                  fill={bin.thin ? color.surface : color.ink}
                  stroke={stroke}
                  strokeWidth={bin.thin ? 1.5 : 0}
                />
              </g>
            )
          })}

          {/* Open-ended groups say so: the first also holds shorter films, the last longer ones. */}
          <g pointerEvents="none" fill={color.inkSecondary} fontSize={typeScale.tick} {...halo}>
            {bins.map((bin, i) => {
              if (!bin.open_low && !bin.open_high) return null
              const [from, to] = runtimeSpan(bin, domain)
              return (
                <text
                  key={i}
                  x={bin.open_low ? x(from) : x(to)}
                  y={size.height - 6}
                  textAnchor={bin.open_low ? 'start' : 'end'}
                >
                  {t.group(bin)}
                </text>
              )
            })}
          </g>

          {/* Annotation: flag groups too thin to trust, with how many films they hold. */}
          {annotate && (
            <g pointerEvents="none" fill={color.accent} fontSize={typeScale.tick} fontWeight={600} {...halo}>
              {bins.map((bin, i) => {
                if (!bin.thin) return null
                const [from, to] = runtimeSpan(bin, domain)
                const cx = x((from + to) / 2)
                return (
                  <g key={i}>
                    <circle cx={cx} cy={y(bin.median)} r={8} fill="none" stroke={color.accent} strokeWidth={2} />
                    <text x={cx} y={y(bin.p75) - 14} textAnchor={cx > mid ? 'end' : 'start'}>
                      {t.thin(bin)}
                    </text>
                  </g>
                )
              })}
            </g>
          )}

          <AxisLeft scale={y} tickValues={[0, 2, 4, 6, 8, 10]} label={t.yLabel} labelOffset={30} {...axisStyle} />
          <AxisBottom
            top={size.height}
            scale={x}
            tickValues={runtimeTicks(bins, narrow ? 4 : 2)}
            label={t.xLabel}
            {...axisStyle}
          />

          {/* Hover targets: the full column of each group. */}
          {bins.map((bin, i) => {
            const [from, to] = runtimeSpan(bin, domain)
            return (
              <rect
                key={i}
                x={x(from)}
                width={Math.max(0, x(to) - x(from))}
                height={size.height}
                fill="transparent"
                onMouseMove={() =>
                  tooltip.showTooltip({
                    tooltipData: bin,
                    tooltipLeft: margin.left + x((from + to) / 2),
                    tooltipTop: margin.top + y(bin.median),
                  })
                }
                onMouseLeave={tooltip.hideTooltip}
              />
            )
          })}
        </Group>
      </svg>
      {hovered && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          {t.tooltip(t.group(hovered), hovered)}
        </Tooltip>
      )}
    </>
  )
}

export function View07Runtime({ data, mode, annotate = false }: ViewProps<ExtensionData>) {
  return (
    <div className="flex h-full flex-col gap-1">
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View07Chart data={data} mode={mode} annotate={annotate} {...dims} />}</ChartFrame>
      </div>
      <DataTable
        caption={t.table}
        rows={data.runtime_bins}
        rowKey={(_, i) => i}
        columns={[
          { label: t.columns.group, value: (b) => t.group(b) },
          { label: t.columns.films, value: (b) => number(b.n) },
          { label: t.columns.median, value: (b) => decimal(b.median, 1) },
          { label: t.columns.low, value: (b) => decimal(b.p25, 1) },
          { label: t.columns.high, value: (b) => decimal(b.p75, 1) },
        ]}
      />
    </div>
  )
}
