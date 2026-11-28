import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear, scaleLog } from '@visx/scale'
import { useTooltip } from '@visx/tooltip'
import { voronoi } from '@visx/voronoi'
import { useEffect, useId, useMemo, useState, type MouseEvent } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { GenreLegend, legendKey } from '@/components/GenreLegend'
import { Segmented } from '@/components/Segmented'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner, summarizeView01, view01Encoding, type View01Scale } from '@/lib/encodings'
import { currency, currencyCompact, percent } from '@/lib/format'
import { color, type as typeScale, useGenreColor, useGenreList } from '@/lib/theme'
import type { View01Data, View01Film } from '@/types/data'
import { axisStyle, pointTransition, svgId, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v01

/** Hover snaps to the nearest visible film within this many pixels. */
const HOVER_RADIUS = 24

const POINT = { r: 2.5, opacity: 0.45, dimmedOpacity: 0.07 }

/** Return on budget as a share: 1.5 means revenue was 2.5 times the budget. */
function roi(film: Pick<View01Film, 'budget' | 'revenue'>): number {
  return (film.revenue - film.budget) / film.budget
}

/** Powers of ten inside a log domain; every other one when space is tight. */
function decadeTicks([lo, hi]: [number, number], pixels: number): number[] {
  const ticks: number[] = []
  for (let e = Math.round(Math.log10(lo)); e <= Math.round(Math.log10(hi)); e += 1) ticks.push(10 ** e)
  return pixels / ticks.length < 48 ? ticks.filter((_, i) => i % 2 === 0) : ticks
}

interface View01ChartProps extends ChartProps<View01Data> {
  scale?: View01Scale
  /** Legend entries to emphasize; empty means all at full weight. */
  emphasis?: ReadonlySet<string>
}

export function View01Chart({
  data,
  mode,
  width,
  height,
  annotate = false,
  scale = 'linear',
  emphasis = new Set<string>(),
}: View01ChartProps) {
  const genreColor = useGenreColor()
  const genreList = useGenreList()
  const summary = useMemo(() => summarizeView01(data.films), [data.films])
  const enc = view01Encoding(mode, { width, height }, summary, scale)
  const size = inner({ width, height }, enc.margin)
  const log = enc.scale === 'log'
  const x = log
    ? scaleLog<number>({ domain: enc.x.domain, range: enc.x.range })
    : scaleLinear<number>({ domain: enc.x.domain, range: enc.x.range })
  const y = log
    ? scaleLog<number>({ domain: enc.y.domain, range: enc.y.range })
    : scaleLinear<number>({ domain: enc.y.domain, range: enc.y.range })
  const fx = enc.fields.x
  const fy = enc.fields.y
  const clipId = svgId(useId(), 'clip')
  const tooltip = useTooltip<View01Film>()
  const { hideTooltip } = tooltip
  // Points move when the mode or scale changes; drop a tooltip pinned to the old spot.
  useEffect(() => hideTooltip(), [hideTooltip, mode, scale])

  // Hover targets: only films inside the plotted window, so hidden points never answer.
  const [xLo, xHi] = enc.x.domain
  const [yLo, yHi] = enc.y.domain
  const visible = useMemo(
    () => data.films.filter((f) => f[fx] >= xLo && f[fx] <= xHi && f[fy] >= yLo && f[fy] <= yHi),
    [data.films, fx, fy, xLo, xHi, yLo, yHi],
  )
  const diagram = useMemo(
    () =>
      voronoi<View01Film>({
        x: (f) => x(f[fx]),
        y: (f) => y(f[fy]),
        width: size.width,
        height: size.height,
      })(visible),
    // x and y are rebuilt each render from these same inputs.
    [visible, fx, fy, log, xLo, xHi, yLo, yHi, size.width, size.height],
  )

  function onMove(event: MouseEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const site = diagram.find(event.clientX - box.left, event.clientY - box.top, HOVER_RADIUS)
    if (!site) {
      tooltip.hideTooltip()
      return
    }
    tooltip.showTooltip({
      tooltipData: site.data,
      tooltipLeft: enc.margin.left + site[0],
      tooltipTop: enc.margin.top + site[1],
    })
  }

  // Step 2 annotation, counted live from the rows the window leaves out.
  const outside = data.films.length - visible.length
  const lostTotal = data.stats.films_lost_money
  const lostHidden = useMemo(() => {
    const shown = new Set(visible)
    return data.films.filter((f) => f.revenue < f.budget && !shown.has(f)).length
  }, [data.films, visible])
  const showClipNote = mode === 'misleading' && annotate
  const noteWidth = Math.min(size.width - 16, 320)

  // Break-even (revenue = budget) across the part of the diagonal that is on screen.
  const beLo = Math.max(xLo, yLo)
  const beHi = Math.min(xHi, yHi)

  const hovered = tooltip.tooltipOpen ? tooltip.tooltipData : undefined
  const xTicks = log ? decadeTicks(enc.x.domain, size.width) : undefined
  const yTicks = log ? decadeTicks(enc.y.domain, size.height) : undefined
  const linearTicks = Math.max(2, Math.min(5, Math.floor(size.width / 90)))

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <defs>
          <clipPath id={clipId}>
            <rect width={size.width} height={size.height} />
          </clipPath>
        </defs>
        <Group left={enc.margin.left} top={enc.margin.top}>
          <g clipPath={enc.clip ? `url(#${clipId})` : undefined}>
            {data.films.map((film) => {
              const dimmed = emphasis.size > 0 && !emphasis.has(legendKey(genreList, film.genre))
              return (
                <circle
                  key={film.id}
                  data-mark-id={film.id}
                  r={POINT.r}
                  fill={genreColor(film.genre)}
                  fillOpacity={dimmed ? POINT.dimmedOpacity : POINT.opacity}
                  style={{
                    transform: `translate(${x(film[fx])}px, ${y(film[fy])}px)`,
                    transition: pointTransition,
                  }}
                />
              )
            })}
          </g>

          {enc.showBreakEven && beHi > beLo && (
            <g>
              <line
                x1={x(beLo)}
                y1={y(beLo)}
                x2={x(beHi)}
                y2={y(beHi)}
                stroke={color.ink}
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <text
                x={x(beHi) - 4}
                y={y(beHi)}
                // Above the line, unless the line ends at the top edge (log scale).
                dy={y(beHi) < 24 ? 18 : -8}
                textAnchor="end"
                fill={color.ink}
                fontSize={typeScale.tick}
                paintOrder="stroke"
                stroke={color.surface}
                strokeWidth={4}
              >
                {t.breakEven(data)}
              </text>
            </g>
          )}

          {showClipNote && (
            <g>
              <line x1={0} x2={size.width} y1={size.height} y2={size.height} stroke={color.accent} strokeWidth={2} />
              <foreignObject x={Math.max(0, size.width - noteWidth - 8)} y={size.height - 64} width={noteWidth} height={56}>
                <p className="tabular rounded bg-surface/90 px-1.5 py-1 text-sm leading-snug font-medium text-accent">
                  {t.clipped(outside, lostHidden, lostTotal)}
                </p>
              </foreignObject>
            </g>
          )}

          {hovered && (
            <circle
              cx={x(hovered[fx])}
              cy={y(hovered[fy])}
              r={5}
              fill={genreColor(hovered.genre)}
              stroke={color.ink}
              strokeWidth={1.5}
              pointerEvents="none"
            />
          )}

          <AxisLeft
            scale={y}
            tickValues={yTicks}
            numTicks={5}
            tickFormat={(v) => currencyCompact(Number(v))}
            label={t.yLabel(mode, data.cpi_base_year)}
            labelOffset={44}
            {...axisStyle}
          />
          <AxisBottom
            top={size.height}
            scale={x}
            tickValues={xTicks}
            numTicks={linearTicks}
            tickFormat={(v) => currencyCompact(Number(v))}
            label={t.xLabel(mode, data.cpi_base_year)}
            {...axisStyle}
          />
          <rect
            width={size.width}
            height={size.height}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={tooltip.hideTooltip}
          />
        </Group>
      </svg>
      {hovered && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          <p className="font-semibold">
            {hovered.title} ({hovered.year})
          </p>
          <p className="text-ink-3">{t.tooltip.dollars(mode, data.cpi_base_year)}</p>
          <p>
            {t.tooltip.budget}: {currencyCompact(hovered[fx])}
          </p>
          <p>
            {t.tooltip.revenue}: {currencyCompact(hovered[fy])}
          </p>
          <p>
            {t.tooltip.roi}: {percent(roi(hovered), 0)}
          </p>
        </Tooltip>
      )}
    </>
  )
}

export function View01BudgetRevenue({ data, mode, annotate = false }: ViewProps<View01Data>) {
  const [scale, setScale] = useState<View01Scale>('linear')
  const [emphasis, setEmphasis] = useState<Set<string>>(() => new Set())
  const honest = mode === 'honest'

  return (
    <div className="flex h-full flex-col gap-1">
      <div className="flex items-center justify-between gap-x-3">
        <GenreLegend selected={emphasis} onChange={setEmphasis} />
        {honest && (
          <Segmented
            label={t.scale.label}
            value={scale}
            onChange={setScale}
            options={[
              { value: 'linear', label: t.scale.linear },
              { value: 'log', label: t.scale.log },
            ]}
          />
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        <ChartFrame>
          {(dims) => (
            <View01Chart data={data} mode={mode} annotate={annotate} scale={scale} emphasis={emphasis} {...dims} />
          )}
        </ChartFrame>
      </div>
      {honest && <p className="text-xs text-ink-2">{scale === 'log' ? t.scale.logNote(data) : t.scale.linearNote}</p>}
      <DataTable
        caption={t.table}
        rows={data.films}
        rowKey={(film) => film.id}
        columns={[
          { label: t.columns.title, value: (f) => f.title },
          { label: t.columns.year, value: (f) => f.year },
          { label: t.columns.genre, value: (f) => f.genre },
          { label: t.columns.budget, value: (f) => currency(f.budget) },
          { label: t.columns.revenue, value: (f) => currency(f.revenue) },
          { label: t.columns.budgetAdj(data.cpi_base_year), value: (f) => currency(f.budget_adj) },
          { label: t.columns.revenueAdj(data.cpi_base_year), value: (f) => currency(f.revenue_adj) },
          { label: t.columns.roi, value: (f) => percent(roi(f), 0) },
        ]}
      />
    </div>
  )
}
