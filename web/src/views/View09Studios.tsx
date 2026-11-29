import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear, scalePoint } from '@visx/scale'
import { useTooltip } from '@visx/tooltip'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { bestPerFilm, truncate } from '@/lib/extension'
import { currencyCompact, number, percent } from '@/lib/format'
import { color, type as typeScale } from '@/lib/theme'
import type { Studio, StudioDecade, View09Data } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.extension.views.v09

/** Side by side from this width up; stacked (bars above, lines below) on phones. */
const WIDE_FROM = 720
/** Room above each panel for its title. */
const TITLE_H = 22
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

type Hover = { kind: 'studio'; studio: Studio } | { kind: 'decade'; decade: StudioDecade; n: number; share: number }

/** The two concentration lines: which field they read and the n shown in the label. */
const LINES = [
  { n: 5, read: (d: StudioDecade) => d.top5_share, stroke: color.ink },
  { n: 10, read: (d: StudioDecade) => d.top10_share, stroke: color.inkSecondary },
] as const

export function View09Chart({ data, width, height, annotate = false }: ChartProps<View09Data>) {
  const wide = width >= WIDE_FROM
  // Panel boxes: [left, top, width, height] in the svg.
  const split = wide ? Math.round(width * 0.54) : width
  const barsBox = { x: 0, y: 0, w: split, h: wide ? height : Math.round(height * 0.62) }
  const linesBox = wide
    ? { x: split, y: 0, w: width - split, h: height }
    : { x: 0, y: barsBox.h, w: width, h: height - barsBox.h }

  const tooltip = useTooltip<Hover>()
  const hovered = tooltip.tooltipOpen ? tooltip.tooltipData : undefined

  // ---- bars: share of total revenue per studio, sorted, from zero
  const studios = [...data.studios].sort((a, b) => b.share_of_total_adj - a.share_of_total_adj)
  const labelWidth = wide ? 176 : 112
  const bm = { top: TITLE_H, right: 44, bottom: 24, left: labelWidth }
  const bw = Math.max(0, barsBox.w - bm.left - bm.right)
  const bh = Math.max(0, barsBox.h - bm.top - bm.bottom)
  const xShare = scaleLinear<number>({ domain: [0, Math.max(...studios.map((s) => s.share_of_total_adj))], range: [0, bw] })
  const yStudio = scaleBand<string>({ domain: studios.map((s) => s.name), range: [0, bh], padding: 0.25 })
  const pull = bestPerFilm(data)

  // ---- lines: concentration by decade
  const lm = { top: TITLE_H + 6, right: 54, bottom: 28, left: 44 }
  const lw = Math.max(0, linesBox.w - lm.left - lm.right - (wide ? 8 : 0))
  const lh = Math.max(0, linesBox.h - lm.top - lm.bottom)
  const decades = data.concentration
  const xDecade = scalePoint<number>({ domain: decades.map((d) => d.decade), range: [0, lw], padding: 0.3 })
  const yShare = scaleLinear<number>({
    domain: [0, Math.max(...decades.map((d) => d.top10_share))],
    range: [lh, 0],
    nice: true,
  })
  const pointX = (d: StudioDecade) => xDecade(d.decade) ?? 0

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        {/* Panel 1: horizontal bars. */}
        <Group left={barsBox.x} top={barsBox.y}>
          <text x={0} y={14} fill={color.inkSecondary} fontSize={typeScale.label} fontWeight={600}>
            {t.barsTitle}
          </text>
          <Group left={bm.left} top={bm.top}>
            {studios.map((s) => {
              const top = yStudio(s.name) ?? 0
              const isPull = annotate && s.name === pull.name
              return (
                <g key={s.name} data-mark-id={`studio-${s.name}`}>
                  <rect
                    x={0}
                    y={top}
                    width={Math.max(0, xShare(s.share_of_total_adj))}
                    height={yStudio.bandwidth()}
                    fill={hovered?.kind === 'studio' && hovered.studio === s ? color.ink : color.inkSecondary}
                    stroke={isPull ? color.accent : 'none'}
                    strokeWidth={isPull ? 2.5 : 0}
                  />
                  <text
                    x={xShare(s.share_of_total_adj) + 6}
                    y={top + yStudio.bandwidth() / 2}
                    dy="0.32em"
                    fill={isPull ? color.accent : color.inkSecondary}
                    fontSize={typeScale.tick}
                    fontWeight={isPull ? 600 : 400}
                  >
                    {percent(s.share_of_total_adj)}
                  </text>
                </g>
              )
            })}
            <AxisLeft
              scale={yStudio}
              tickFormat={(name) => truncate(String(name), Math.floor((labelWidth - 12) / 7.2))}
              hideTicks
              {...axisStyle}
            />
            <AxisBottom
              top={bh}
              scale={xShare}
              numTicks={wide ? 4 : 3}
              tickFormat={(v) => percent(Number(v), 0)}
              {...axisStyle}
            />
            {studios.map((s) => (
              <rect
                key={s.name}
                x={-bm.left}
                y={(yStudio(s.name) ?? 0) - 1}
                width={bm.left + bw + bm.right}
                height={yStudio.step()}
                fill="transparent"
                onMouseMove={() =>
                  tooltip.showTooltip({
                    tooltipData: { kind: 'studio', studio: s },
                    tooltipLeft: barsBox.x + bm.left + xShare(s.share_of_total_adj),
                    tooltipTop: barsBox.y + bm.top + (yStudio(s.name) ?? 0),
                  })
                }
                onMouseLeave={tooltip.hideTooltip}
              />
            ))}
          </Group>
        </Group>

        {/* Panel 2: share held by the biggest five and ten studios, per decade. */}
        <Group left={linesBox.x} top={linesBox.y}>
          <text x={wide ? 8 : 0} y={14} fill={color.inkSecondary} fontSize={typeScale.label} fontWeight={600}>
            {t.linesTitle}
          </text>
          <Group left={lm.left + (wide ? 8 : 0)} top={lm.top}>
            {LINES.map((line) => {
              const complete = decades.filter((d) => !d.partial)
              const open = decades.filter((d) => d.partial)
              const last = complete[complete.length - 1]
              const path = (points: StudioDecade[]) =>
                points.map((d, i) => `${i === 0 ? 'M' : 'L'}${pointX(d)},${yShare(line.read(d))}`).join(' ')
              return (
                <g key={line.n} fill="none" stroke={line.stroke} strokeWidth={2}>
                  <path d={path(complete)} />
                  {/* The step into an incomplete decade is dashed: a partial count, not a trend. */}
                  {last && open.length > 0 && <path d={path([last, ...open])} strokeDasharray="4 3" />}
                  {decades.map((d) => (
                    <circle
                      key={d.decade}
                      data-mark-id={`top${line.n}-${d.decade}`}
                      cx={pointX(d)}
                      cy={yShare(line.read(d))}
                      r={4}
                      fill={d.partial ? color.surface : line.stroke}
                      stroke={line.stroke}
                      strokeWidth={d.partial ? 2 : 0}
                    />
                  ))}
                  {/* Direct label at the right end instead of a legend. */}
                  {decades.length > 0 && (
                    <text
                      x={pointX(decades[decades.length - 1] as StudioDecade) + 10}
                      y={yShare(line.read(decades[decades.length - 1] as StudioDecade))}
                      dy="0.32em"
                      fill={line.stroke}
                      stroke="none"
                      fontSize={typeScale.tick}
                      fontWeight={600}
                    >
                      {t.topN(line.n)}
                    </text>
                  )}
                </g>
              )
            })}
            <AxisLeft
              scale={yShare}
              numTicks={wide ? 4 : 3}
              tickFormat={(v) => percent(Number(v), 0)}
              {...axisStyle}
            />
            <AxisBottom
              top={lh}
              scale={xDecade}
              tickFormat={(v) => t.decade(decades.find((d) => d.decade === Number(v)) as StudioDecade)}
              {...axisStyle}
            />
            {decades.map((d) => (
              <g key={d.decade}>
                <rect
                  x={pointX(d) - xDecade.step() / 2}
                  width={xDecade.step()}
                  height={lh}
                  fill="transparent"
                  onMouseMove={() =>
                    tooltip.showTooltip({
                      tooltipData: { kind: 'decade', decade: d, n: LINES[1].n, share: LINES[1].read(d) },
                      tooltipLeft: linesBox.x + lm.left + (wide ? 8 : 0) + pointX(d),
                      tooltipTop: linesBox.y + lm.top + yShare(LINES[1].read(d)),
                    })
                  }
                  onMouseLeave={tooltip.hideTooltip}
                />
              </g>
            ))}
            {decades
              .filter((d) => d.partial)
              .map((d) => (
                <text
                  key={d.decade}
                  x={pointX(d)}
                  y={yShare(d.top10_share) - 10}
                  textAnchor="middle"
                  fill={color.inkSecondary}
                  fontSize={typeScale.tick}
                  pointerEvents="none"
                  {...halo}
                >
                  {t.soFar}
                </text>
              ))}
          </Group>
        </Group>
      </svg>
      {hovered && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          {hovered.kind === 'studio'
            ? t.tooltipStudio(hovered.studio)
            : t.tooltipDecade(hovered.decade, hovered.n, hovered.share)}
        </Tooltip>
      )}
    </>
  )
}

export function View09Studios({ data, mode, annotate = false }: ViewProps<View09Data>) {
  const sorted = [...data.studios].sort((a, b) => b.share_of_total_adj - a.share_of_total_adj)
  const pull = bestPerFilm(data)
  const rank = sorted.findIndex((s) => s.name === pull.name) + 1
  return (
    <div className="flex h-full flex-col gap-1">
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View09Chart data={data} mode={mode} annotate={annotate} {...dims} />}</ChartFrame>
      </div>
      {/* Always laid out, so the chart keeps its height when the note appears. */}
      <p className={`tabular text-sm leading-snug font-medium text-accent ${annotate ? '' : 'invisible'}`}>{t.pull(pull, rank)}</p>
      <DataTable
        caption={t.table}
        rows={sorted}
        rowKey={(s) => s.name}
        columns={[
          { label: t.columns.studio, value: (s) => s.name },
          { label: t.columns.films, value: (s) => number(s.films) },
          { label: t.columns.share, value: (s) => percent(s.share_of_total_adj) },
          { label: t.columns.median, value: (s) => currencyCompact(s.median_revenue_adj_per_film) },
        ]}
      />
      <DataTable
        caption={t.decadeTable}
        rows={data.concentration}
        rowKey={(d) => d.decade}
        columns={[
          { label: t.decadeColumns.decade, value: (d) => t.decade(d) },
          { label: t.decadeColumns.films, value: (d) => number(d.films) },
          { label: t.decadeColumns.top5, value: (d) => percent(d.top5_share) },
          { label: t.decadeColumns.top10, value: (d) => percent(d.top10_share) },
        ]}
      />
    </div>
  )
}
