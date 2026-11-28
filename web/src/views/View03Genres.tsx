import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { useTooltip } from '@visx/tooltip'
import { area, stack } from 'd3-shape'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { GenreLegend, legendKey } from '@/components/GenreLegend'
import { Segmented } from '@/components/Segmented'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { summarizeView03, view03Encoding, view03Rising, type Panel, type View03Measure } from '@/lib/encodings'
import { number, percent } from '@/lib/format'
import { color, motion as motionTokens, OTHER_GENRE, type as typeScale, useGenreColor, useGenreList } from '@/lib/theme'
import type { View03Data } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v03

/** One row per year with every genre's value; a year with no films in a genre is 0. */
export type YearValues = { year: number } & Record<string, number>

export function denseYears(data: View03Data, field: 'count' | 'share_of_year' = 'count'): YearValues[] {
  const byYear = new Map<number, YearValues>()
  for (let year = data.year_first; year <= data.year_last; year += 1) {
    const row: YearValues = { year } as YearValues
    for (const genre of data.genres) row[genre] = 0
    byYear.set(year, row)
  }
  for (const r of data.rows) {
    const row = byYear.get(r.year)
    if (row) row[r.genre] = r[field]
  }
  return [...byYear.values()]
}

const DIMMED_OPACITY = 0.15

/** Labels drawn over marks get a surface-colored halo so they stay readable. */
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

interface Hover {
  year: number
  /** The panel under the pointer; null for the stack. */
  genre: string | null
}

interface View03ChartProps extends ChartProps<View03Data> {
  measure?: View03Measure
  /** Legend entries to emphasize; empty means all at full weight. */
  emphasis?: ReadonlySet<string>
}

export function View03Chart({
  data,
  mode,
  width,
  height,
  annotate = false,
  measure = 'count',
  emphasis = new Set<string>(),
}: View03ChartProps) {
  const genreColor = useGenreColor()
  const genreList = useGenreList()
  const summary = useMemo(() => summarizeView03(data), [data])
  const counts = useMemo(() => denseYears(data), [data])
  const shares = useMemo(() => denseYears(data, 'share_of_year'), [data])
  const rising = useMemo(() => view03Rising(data, OTHER_GENRE), [data])
  const enc = view03Encoding(mode, { width, height }, summary, measure)
  const values = enc.measure === 'share' ? shares : counts
  const stacked = enc.layout === 'stacked'

  const tooltip = useTooltip<Hover>()
  const { hideTooltip } = tooltip
  // Panels move when the mode or measure changes; drop a tooltip pinned to the old spot.
  useEffect(() => hideTooltip(), [hideTooltip, mode, measure])
  const hover = tooltip.tooltipOpen ? tooltip.tooltipData : undefined

  const dimmed = (genre: string) => emphasis.size > 0 && !emphasis.has(legendKey(genreList, genre))
  const formatY = (v: number) => (enc.measure === 'share' ? percent(v, 0) : number(v))
  const yearIndex = (year: number) => year - data.year_first

  function onMove(panel: Panel, event: MouseEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = scaleLinear<number>({ domain: enc.x.domain, range: [0, panel.width] })
    const [first, last] = enc.x.domain
    const year = Math.min(last, Math.max(first, Math.round(x.invert(event.clientX - box.left))))
    tooltip.showTooltip({
      tooltipData: { year, genre: panel.genre },
      tooltipLeft: panel.x + x(year),
      tooltipTop: panel.y + (event.clientY - box.top),
    })
  }

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.g
            key={enc.layout}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ ...motionTokens.modeChange, duration: motionTokens.modeChange.duration / 2 }}
          >
            {enc.panels.map((panel) => {
              const x = scaleLinear<number>({ domain: enc.x.domain, range: [0, panel.width] })
              const y = scaleLinear<number>({ domain: enc.y.domain, range: [panel.height, 0] })
              const genre = panel.genre
              const flagged = annotate && !stacked && genre === rising.genre
              return (
                <Group key={genre ?? 'stack'} left={panel.x} top={panel.y}>
                  {genre === null ? (
                    <StackedAreas
                      years={counts}
                      genres={summary.genres}
                      x={x}
                      y={y}
                      fill={genreColor}
                      dimmed={dimmed}
                      outline={annotate ? rising.genre : null}
                    />
                  ) : (
                    <>
                      {flagged && (
                        <rect
                          x={-6}
                          y={-17}
                          width={panel.width + 12}
                          height={panel.height + 21}
                          fill="none"
                          stroke={color.accent}
                          strokeWidth={2}
                          rx={4}
                        />
                      )}
                      <motion.path
                        data-mark-id={genre}
                        initial={false}
                        animate={{
                          d:
                            area<YearValues>()
                              .x((d) => x(d.year))
                              .y0(y(0))
                              .y1((d) => y(d[genre] ?? 0))(values) ?? '',
                        }}
                        transition={motionTokens.modeChange}
                        fill={genreColor(genre)}
                        fillOpacity={dimmed(genre) ? DIMMED_OPACITY : 1}
                      />
                      <text y={-5} fill={color.ink} fontSize={typeScale.tick} fontWeight={600}>
                        {genre}
                      </text>
                    </>
                  )}

                  {hover && (
                    <line
                      x1={x(hover.year)}
                      x2={x(hover.year)}
                      y1={0}
                      y2={panel.height}
                      stroke={color.ink}
                      strokeWidth={1}
                      pointerEvents="none"
                    />
                  )}

                  {panel.leftEdge ? (
                    <AxisLeft
                      scale={y}
                      numTicks={stacked ? 5 : 2}
                      tickFormat={(v) => formatY(Number(v))}
                      label={stacked ? t.yLabel : undefined}
                      labelOffset={44}
                      {...axisStyle}
                    />
                  ) : (
                    <line y2={panel.height} stroke={color.rule} />
                  )}
                  {panel.bottomEdge ? (
                    <AxisBottom
                      top={panel.height}
                      scale={x}
                      numTicks={stacked ? 6 : 2}
                      tickFormat={(v) => String(v)}
                      {...axisStyle}
                    />
                  ) : (
                    <line y1={panel.height} y2={panel.height} x2={panel.width} stroke={color.rule} />
                  )}

                  <rect
                    width={panel.width}
                    height={panel.height}
                    fill="transparent"
                    onMouseMove={(event) => onMove(panel, event)}
                    onMouseLeave={tooltip.hideTooltip}
                  />
                </Group>
              )
            })}

            {stacked && annotate && <RisingLabel enc={enc} years={counts} genres={summary.genres} genre={rising.genre} />}
          </motion.g>
        </AnimatePresence>
      </svg>
      {hover && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          {hover.genre === null ? (
            <>
              <p className="font-semibold">{t.stackTooltip(hover.year)}</p>
              {[...summary.genres].reverse().map((genre) => (
                <p key={genre} className="tabular flex items-center gap-1.5">
                  <span className="inline-block size-2 rounded-sm" style={{ background: genreColor(genre) }} />
                  {genre}: {number(counts[yearIndex(hover.year)]?.[genre] ?? 0)}
                </p>
              ))}
            </>
          ) : (
            t.tooltip(
              hover.genre,
              hover.year,
              counts[yearIndex(hover.year)]?.[hover.genre] ?? 0,
              shares[yearIndex(hover.year)]?.[hover.genre] ?? 0,
            )
          )}
        </Tooltip>
      )}
    </>
  )
}

function StackedAreas({
  years,
  genres,
  x,
  y,
  fill,
  dimmed,
  outline,
}: {
  years: YearValues[]
  genres: readonly string[]
  x: (year: number) => number
  y: (value: number) => number
  fill: (genre: string) => string
  dimmed: (genre: string) => boolean
  /** Genre to trace in the accent color (the step 2 annotation), or null. */
  outline: string | null
}) {
  const series = stack<YearValues>().keys(genres)(years)
  const path = (s: (typeof series)[number]) =>
    area<(typeof s)[number]>()
      .x((d) => x(d.data.year))
      .y0((d) => y(d[0]))
      .y1((d) => y(d[1]))(s) ?? ''
  const traced = series.find((s) => s.key === outline)
  return (
    <>
      {series.map((s) => (
        <path
          key={s.key}
          data-mark-id={s.key}
          d={path(s)}
          fill={fill(s.key)}
          fillOpacity={dimmed(s.key) ? DIMMED_OPACITY : 1}
          stroke={color.surface}
          strokeWidth={1}
        />
      ))}
      {traced && <path d={path(traced)} fill="none" stroke={color.accent} strokeWidth={2} pointerEvents="none" />}
    </>
  )
}

/** Names the traced band at the right edge of the stack, beside its last year. */
function RisingLabel({
  enc,
  years,
  genres,
  genre,
}: {
  enc: ReturnType<typeof view03Encoding>
  years: YearValues[]
  genres: readonly string[]
  genre: string
}) {
  const panel = enc.panels[0]
  const last = years.at(-1)
  if (!panel || !last) return null
  const y = scaleLinear<number>({ domain: enc.y.domain, range: [panel.height, 0] })
  const below = genres.slice(0, genres.indexOf(genre)).reduce((sum, g) => sum + (last[g] ?? 0), 0)
  const middle = below + (last[genre] ?? 0) / 2
  return (
    <text
      x={panel.x + panel.width - 4}
      y={panel.y + y(middle)}
      dy="0.32em"
      textAnchor="end"
      fill={color.accent}
      fontSize={typeScale.tick}
      fontWeight={600}
      pointerEvents="none"
      {...halo}
    >
      {genre}
    </text>
  )
}

export function View03Genres({ data, mode, annotate = false }: ViewProps<View03Data>) {
  const [measure, setMeasure] = useState<View03Measure>('count')
  const [emphasis, setEmphasis] = useState<Set<string>>(() => new Set())
  const rising = useMemo(() => view03Rising(data, OTHER_GENRE), [data])
  const honest = mode === 'honest'

  return (
    <div className="flex h-full flex-col gap-1">
      <div className="flex items-center justify-between gap-x-3">
        <GenreLegend selected={emphasis} onChange={setEmphasis} />
        {honest && (
          <Segmented
            label={t.measure.label}
            value={measure}
            onChange={setMeasure}
            options={[
              { value: 'count', label: t.measure.count },
              { value: 'share', label: t.measure.share },
            ]}
          />
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        <ChartFrame>
          {(dims) => (
            <View03Chart data={data} mode={mode} annotate={annotate} measure={measure} emphasis={emphasis} {...dims} />
          )}
        </ChartFrame>
      </div>
      {honest && <p className="text-xs text-ink-2">{measure === 'share' ? t.measure.shareNote : t.measure.countNote}</p>}
      {/* Always laid out, so the chart keeps its height when the note appears. */}
      <p className={`text-sm leading-snug ${annotate ? '' : 'invisible'}`}>
        <span className="tabular font-medium text-accent">{t.rising(rising)}</span>{' '}
        <span className="text-ink-2">{t.risingHedge}</span>
      </p>
      <DataTable
        caption={t.table}
        rows={data.rows}
        rowKey={(row) => `${row.year}-${row.genre}`}
        columns={[
          { label: t.columns.year, value: (r) => r.year },
          { label: t.columns.genre, value: (r) => r.genre },
          { label: t.columns.films, value: (r) => number(r.count) },
          { label: t.columns.share, value: (r) => percent(r.share_of_year) },
        ]}
      />
    </div>
  )
}
