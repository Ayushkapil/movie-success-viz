import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear, scaleLog } from '@visx/scale'
import { useTooltip } from '@visx/tooltip'
import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner } from '@/lib/encodings'
import { monthExtremes, ratioDomain, ratioLabel, ratioTicks } from '@/lib/extension'
import { currencyCompact } from '@/lib/format'
import { color, motion as motionTokens, type as typeScale } from '@/lib/theme'
import type { View06Data, View06Month as MonthRow } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.extension.views.v06

/** Below this many pixels per month, tick labels shrink to one letter so 12 of them fit a phone. */
const MIN_BAND_FOR_NAMES = 30
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

export function View06Chart({ data, mode, width, height, annotate = false }: ChartProps<View06Data>) {
  const honest = mode === 'honest'
  const margin = { top: honest ? 26 : 14, right: 12, bottom: 44, left: width < 480 ? 58 : 68 }
  const size = inner({ width, height }, margin)
  const months = data.months
  const extremes = monthExtremes(data)

  const x = scaleBand<number>({ domain: months.map((m) => m.month), range: [0, size.width], padding: 0.22 })
  // Misleading: a linear axis from zero (bars are lengths). Honest: a log ratio axis centered on 1.
  const ratio = ratioDomain(months)
  const yTotal = scaleLinear<number>({
    domain: [0, Math.max(...months.map((m) => m.revenue_sum))],
    range: [size.height, 0],
    nice: true,
  })
  const yRatio = scaleLog<number>({ domain: ratio, range: [size.height, 0] })

  const tooltip = useTooltip<MonthRow>()
  const { hideTooltip } = tooltip
  // Marks change shape with the mode; drop a tooltip pinned to the old shape.
  useEffect(() => hideTooltip(), [hideTooltip, mode])
  const hovered = tooltip.tooltipOpen ? tooltip.tooltipData : undefined

  const narrow = x.step() < MIN_BAND_FOR_NAMES
  const nameOf = (month: number) => t.monthShort[month - 1] ?? ''
  const longName = (month: number) => t.monthLong[month - 1] ?? ''
  const centre = (m: MonthRow) => (x(m.month) ?? 0) + x.bandwidth() / 2
  const topOf = (m: MonthRow) => (honest ? yRatio(m.relative_median) : yTotal(m.revenue_sum))

  const best = months[extremes.best]
  const worst = months[extremes.worst]
  const outlined = [months[extremes.topTotal], months[extremes.mostFilms]]

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <Group left={margin.left} top={margin.top}>
          {honest && (
            <g pointerEvents="none">
              <line
                x1={0}
                x2={size.width}
                y1={yRatio(data.overall_relative_median)}
                y2={yRatio(data.overall_relative_median)}
                stroke={color.inkSecondary}
                strokeWidth={1}
                strokeDasharray="4 3"
              />
              <text x={0} y={-10} fill={color.inkSecondary} fontSize={typeScale.tick}>
                {t.reference(data)}
              </text>
            </g>
          )}

          {/* One mark per month in both modes: a bar of the total, or a dot with its range line. */}
          <motion.g key={mode} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={motionTokens.modeChange}>
            {months.map((m) => {
              const isHover = hovered?.month === m.month
              return (
                <g key={m.month} data-mark-id={m.month}>
                  {honest ? (
                    <>
                      <line
                        x1={centre(m)}
                        x2={centre(m)}
                        y1={yRatio(m.relative_p25)}
                        y2={yRatio(m.relative_p75)}
                        stroke={color.inkSecondary}
                        strokeWidth={isHover ? 3 : 2}
                      />
                      <circle cx={centre(m)} cy={yRatio(m.relative_median)} r={isHover ? 6 : 5} fill={color.ink} />
                    </>
                  ) : (
                    <rect
                      x={x(m.month)}
                      y={yTotal(m.revenue_sum)}
                      width={x.bandwidth()}
                      height={Math.max(0, size.height - yTotal(m.revenue_sum))}
                      fill={isHover ? color.ink : color.inkSecondary}
                    />
                  )}
                </g>
              )
            })}
          </motion.g>

          <AxisLeft
            scale={honest ? yRatio : yTotal}
            {...(honest
              ? { tickValues: ratioTicks(ratio), tickFormat: (v: unknown) => ratioLabel(Number(v)) }
              : { numTicks: 5, tickFormat: (v: unknown) => currencyCompact(Number(v)) })}
            label={t.yLabel(mode)}
            labelOffset={width < 480 ? 36 : 46}
            {...axisStyle}
          />
          <AxisBottom
            top={size.height}
            scale={x}
            tickFormat={(v) => (narrow ? nameOf(Number(v)).slice(0, 1) : nameOf(Number(v)))}
            label={t.xLabel}
            {...axisStyle}
          />

          {/* Step 2: outline the biggest-total month and the busiest month, the two the note compares. */}
          {!honest && annotate && (
            <g pointerEvents="none" fill="none" stroke={color.accent} strokeWidth={2.5}>
              {outlined.map(
                (m) =>
                  m && (
                    <rect
                      key={m.month}
                      x={x(m.month)}
                      y={yTotal(m.revenue_sum)}
                      width={x.bandwidth()}
                      height={Math.max(0, size.height - yTotal(m.revenue_sum))}
                    />
                  ),
              )}
            </g>
          )}

          {/* Honest and annotated: name the highest and lowest typical months. */}
          {honest && annotate && best && worst && (
            <g pointerEvents="none" fill={color.accent} fontSize={typeScale.tick} fontWeight={600} textAnchor="middle" {...halo}>
              <text x={centre(best)} y={yRatio(best.relative_p75) - 8}>
                {t.extreme(nameOf(best.month), best)}
              </text>
              <text x={centre(worst)} y={yRatio(worst.relative_p25) + 18}>
                {t.extreme(nameOf(worst.month), worst)}
              </text>
            </g>
          )}

          {/* Hover targets: the full column of each month. */}
          {months.map((m) => (
            <rect
              key={m.month}
              x={(x(m.month) ?? 0) - (x.step() - x.bandwidth()) / 2}
              width={x.step()}
              height={size.height}
              fill="transparent"
              onMouseMove={() =>
                tooltip.showTooltip({
                  tooltipData: m,
                  tooltipLeft: margin.left + centre(m),
                  tooltipTop: margin.top + Math.max(0, topOf(m)),
                })
              }
              onMouseLeave={tooltip.hideTooltip}
            />
          ))}
        </Group>
      </svg>
      {hovered && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          {t.tooltip(longName(hovered.month), hovered, mode)}
        </Tooltip>
      )}
    </>
  )
}

export function View06Month({ data, mode, annotate = false }: ViewProps<View06Data>) {
  const extremes = monthExtremes(data)
  const showNote = mode === 'misleading' && annotate
  return (
    <div className="flex h-full flex-col gap-1">
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View06Chart data={data} mode={mode} annotate={annotate} {...dims} />}</ChartFrame>
      </div>
      {/* Always laid out, so the chart keeps its height when the note appears. */}
      <p className={`tabular text-sm leading-snug font-medium text-accent ${showNote ? '' : 'invisible'}`}>
        {t.totals(data.months, t.monthLong, extremes)}
      </p>
      <DataTable
        caption={t.table}
        rows={data.months}
        rowKey={(m) => m.month}
        columns={[
          { label: t.columns.month, value: (m) => t.monthLong[m.month - 1] ?? m.month },
          { label: t.columns.films, value: (m) => m.count },
          { label: t.columns.total, value: (m) => currencyCompact(m.revenue_sum) },
          { label: t.columns.median, value: (m) => ratioLabel(m.relative_median) },
          { label: t.columns.low, value: (m) => ratioLabel(m.relative_p25) },
          { label: t.columns.high, value: (m) => ratioLabel(m.relative_p75) },
        ]}
      />
    </div>
  )
}
