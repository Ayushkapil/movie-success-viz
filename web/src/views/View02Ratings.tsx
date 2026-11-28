import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { useTooltip } from '@visx/tooltip'
import { motion } from 'framer-motion'
import { useEffect, useId } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner, view02Distortion, view02Encoding } from '@/lib/encodings'
import { decimal, number } from '@/lib/format'
import { color, motion as motionTokens, type as typeScale } from '@/lib/theme'
import type { View02Data } from '@/types/data'
import { axisStyle, svgId, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v02

interface Bin {
  index: number
  lo: number
  hi: number
  count: number
}

function bins(data: View02Data): Bin[] {
  return data.counts.map((count, index) => ({
    index,
    lo: data.bin_edges[index] ?? 0,
    hi: data.bin_edges[index + 1] ?? 0,
    count,
  }))
}

/** Labels drawn over bars get a surface-colored halo so they stay readable. */
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

export function View02Chart({ data, mode, width, height, annotate = false }: ChartProps<View02Data>) {
  const enc = view02Encoding(mode, { width, height }, data)
  const size = inner({ width, height }, enc.margin)
  const x = scaleLinear<number>({ domain: enc.x.domain, range: enc.x.range })
  const y = scaleLinear<number>({ domain: enc.y.domain, range: enc.y.range })
  const clipId = svgId(useId(), 'clip')
  const tooltip = useTooltip<Bin>()
  const { hideTooltip } = tooltip
  // Bars move when the mode changes; drop a tooltip pinned to the old spot.
  useEffect(() => hideTooltip(), [hideTooltip, mode])

  const honest = mode === 'honest'
  const { stats } = data
  const hovered = tooltip.tooltipOpen ? tooltip.tooltipData : undefined
  const [bandLine1, bandLine2] = t.band(data)

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <defs>
          <clipPath id={clipId}>
            <rect width={size.width} height={size.height} />
          </clipPath>
        </defs>
        <Group left={enc.margin.left} top={enc.margin.top}>
          {honest && (
            <rect
              x={x(stats.band_low)}
              width={x(stats.band_high) - x(stats.band_low)}
              height={size.height}
              fill={color.ink}
              fillOpacity={0.06}
            />
          )}

          <g clipPath={enc.clip ? `url(#${clipId})` : undefined}>
            {bins(data).map((bin) => {
              const top = Math.min(size.height, y(bin.count))
              return (
                <motion.rect
                  key={bin.index}
                  data-mark-id={bin.index}
                  initial={false}
                  animate={{
                    x: x(bin.lo) + 1,
                    y: top,
                    width: Math.max(0, x(bin.hi) - x(bin.lo) - 2),
                    height: Math.max(0, size.height - top),
                  }}
                  transition={motionTokens.modeChange}
                  fill={hovered?.index === bin.index ? color.ink : color.inkSecondary}
                />
              )
            })}
          </g>

          {honest && (
            <g pointerEvents="none">
              {/* A surface-colored casing keeps the rules visible where they cross a bar. */}
              {[stats.mean, stats.median].map((value, i) => (
                <line key={i} x1={x(value)} x2={x(value)} y1={-6} y2={size.height} stroke={color.surface} strokeWidth={4} />
              ))}
              <line x1={x(stats.mean)} x2={x(stats.mean)} y1={-6} y2={size.height} stroke={color.ink} strokeWidth={1.5} />
              <line
                x1={x(stats.median)}
                x2={x(stats.median)}
                y1={-6}
                y2={size.height}
                stroke={color.ink}
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <text
                x={x(stats.mean)}
                y={-12}
                textAnchor="middle"
                fill={color.ink}
                fontSize={typeScale.tick}
                fontWeight={600}
              >
                {t.centre(data)}
              </text>
              <text x={x(stats.band_low) - 6} y={12} textAnchor="end" fill={color.inkSecondary} fontSize={typeScale.tick} {...halo}>
                <tspan x={x(stats.band_low) - 6}>{bandLine1}</tspan>
                <tspan x={x(stats.band_low) - 6} dy="1.3em">
                  {bandLine2}
                </tspan>
              </text>
            </g>
          )}

          <AxisLeft scale={y} numTicks={5} tickFormat={(v) => number(Number(v))} label={t.yLabel} labelOffset={44} {...axisStyle} />
          <AxisBottom
            top={size.height}
            scale={x}
            numTicks={honest ? 10 : 6}
            tickFormat={(v) => decimal(Number(v), Number.isInteger(Number(v)) ? 0 : 1)}
            label={t.xLabel}
            {...axisStyle}
          />

          {/* Step 2: mark the lifted baseline, drawn over the axis line, and label it. */}
          {!honest && annotate && (
            <g pointerEvents="none">
              <line x1={0} x2={size.width} y1={size.height} y2={size.height} stroke={color.accent} strokeWidth={2} />
              <text
                x={-8}
                y={size.height}
                dy="0.32em"
                textAnchor="end"
                fill={color.accent}
                fontSize={typeScale.tick}
                fontWeight={600}
                {...halo}
              >
                {number(enc.y.domain[0])}
              </text>
            </g>
          )}

          {/* Hover targets: the full column of each bin, wider and taller than the bar. */}
          <g clipPath={enc.clip ? `url(#${clipId})` : undefined}>
            {bins(data).map((bin) => (
              <rect
                key={bin.index}
                x={x(bin.lo)}
                width={Math.max(0, x(bin.hi) - x(bin.lo))}
                height={size.height}
                fill="transparent"
                onMouseMove={() =>
                  tooltip.showTooltip({
                    tooltipData: bin,
                    tooltipLeft: enc.margin.left + x((bin.lo + bin.hi) / 2),
                    tooltipTop: enc.margin.top + Math.max(0, Math.min(size.height, y(bin.count))),
                  })
                }
                onMouseLeave={tooltip.hideTooltip}
              />
            ))}
          </g>
        </Group>
      </svg>
      {hovered && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          {t.tooltip(hovered.lo, hovered.hi, hovered.count, data.count)}
        </Tooltip>
      )}
    </>
  )
}

export function View02Ratings({ data, mode, annotate = false }: ViewProps<View02Data>) {
  const distortion = view02Distortion(data)
  const showNote = mode === 'misleading' && annotate
  return (
    <div className="flex h-full flex-col gap-1">
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View02Chart data={data} mode={mode} annotate={annotate} {...dims} />}</ChartFrame>
      </div>
      {/* Laid out through both misleading steps, so the chart keeps its height when the note appears. */}
      {mode === 'misleading' && (
        <p className={`tabular text-sm leading-snug font-medium text-accent ${showNote ? '' : 'invisible'}`}>
          {t.baseline(distortion.baseline, distortion.drawn, distortion.real)}
        </p>
      )}
      <DataTable
        caption={t.table}
        rows={bins(data)}
        rowKey={(bin) => bin.index}
        columns={[
          { label: t.columns.from, value: (b) => decimal(b.lo, 1) },
          { label: t.columns.to, value: (b) => decimal(b.hi, 1) },
          { label: t.columns.films, value: (b) => number(b.count) },
        ]}
      />
    </div>
  )
}
