import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear, scaleLog } from '@visx/scale'
import { voronoi } from '@visx/voronoi'
import { memo, useMemo, useState, type MouseEvent } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner } from '@/lib/encodings'
import { pickLabels, popularitySummary, truncate } from '@/lib/extension'
import { decimal, number } from '@/lib/format'
import { color, type as typeScale } from '@/lib/theme'
import type { ExtensionData, ExtensionFilm } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.extension.views.v08

/** Hover snaps to the nearest film within this many pixels. */
const HOVER_RADIUS = 20
const DOT = { r: 2, opacity: 0.2, topR: 4.5 }
/** At most this many of the most-voted films get a name; the rest are found by hovering. */
const MAX_LABELS = 5
/** Two labels closer than this (pixels, vertically) would touch, so the second is skipped. */
const LABEL_GAP = 15
const LABEL_CHARS = 26
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

/** Every film as a dimmed dot; memoized so hovering does not redraw thousands of circles. */
const FilmDots = memo(function FilmDots({
  films,
  x,
  y,
}: {
  films: readonly ExtensionFilm[]
  x: (v: number) => number
  y: (v: number) => number
}) {
  return (
    <g fill={color.inkMuted} fillOpacity={DOT.opacity}>
      {films.map((f) => (
        <circle key={f.id} data-mark-id={f.id} cx={x(f.vote_count)} cy={y(f.vote_average)} r={DOT.r} />
      ))}
    </g>
  )
})

export function View08Chart({ data, width, height, annotate = false }: ChartProps<ExtensionData>) {
  const margin = { top: 14, right: 20, bottom: 44, left: 52 }
  const size = inner({ width, height }, margin)
  const films = data.films
  const lo = Math.min(...films.map((f) => f.vote_count))
  const hi = Math.max(...films.map((f) => f.vote_count))
  // Log axis with a little room so the least and most voted films do not sit on the frame.
  const x = useMemo(() => scaleLog<number>({ domain: [lo * 0.8, hi * 1.2], range: [0, size.width] }), [lo, hi, size.width])
  const y = useMemo(() => scaleLinear<number>({ domain: [0, 10], range: [size.height, 0] }), [size.height])

  const summary = useMemo(() => popularitySummary(data), [data])
  const rankById = useMemo(() => new Map(data.top_voted.map((f) => [f.id, f.rating_rank])), [data.top_voted])

  const diagram = useMemo(
    () =>
      voronoi<ExtensionFilm>({
        x: (f) => x(f.vote_count),
        y: (f) => y(f.vote_average),
        width: size.width,
        height: size.height,
      })(films),
    [films, x, y, size.width, size.height],
  )
  const [pointer, setPointer] = useState<{ film: ExtensionFilm; left: number; top: number } | null>(null)

  function onMove(event: MouseEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const site = diagram.find(event.clientX - box.left, event.clientY - box.top, HOVER_RADIUS)
    if (!site) return setPointer(null)
    if (pointer?.film.id === site.data.id) return
    setPointer({ film: site.data, left: margin.left + site[0], top: margin.top + site[1] })
  }

  // Names for a handful of the most voted films, chosen so no two labels collide.
  const labelled = useMemo(
    () =>
      pickLabels(
        data.top_voted.map((film) => ({ film, x: x(film.vote_count), y: y(film.vote_average) })),
        MAX_LABELS,
        LABEL_GAP,
      ),
    [data.top_voted, x, y],
  )
  const best = summary.topRated

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <Group left={margin.left} top={margin.top}>
          <FilmDots films={films} x={x} y={y} />

          {annotate && (
            <g pointerEvents="none">
              <g fill={color.ink} stroke={color.surface} strokeWidth={0.75}>
                {data.top_voted.map((f) => (
                  <circle key={f.id} cx={x(f.vote_count)} cy={y(f.vote_average)} r={DOT.topR} />
                ))}
              </g>
              <g fill={color.ink} fontSize={typeScale.tick} {...halo}>
                {labelled.map(({ film, x: px, y: py }) => (
                  <text key={film.id} x={px - 9} y={py} dy="0.32em" textAnchor="end">
                    {truncate(film.title, LABEL_CHARS)}
                  </text>
                ))}
              </g>
              <circle
                cx={x(best.vote_count)}
                cy={y(best.vote_average)}
                r={DOT.topR + 2}
                fill="none"
                stroke={color.accent}
                strokeWidth={2.5}
              />
              <text
                x={x(best.vote_count) + 12}
                y={y(best.vote_average)}
                dy="0.32em"
                fill={color.accent}
                fontSize={typeScale.tick}
                fontWeight={600}
                {...halo}
              >
                {t.topRated(best)}
              </text>
            </g>
          )}

          {pointer && (
            <circle
              cx={x(pointer.film.vote_count)}
              cy={y(pointer.film.vote_average)}
              r={5}
              fill={color.inkSecondary}
              stroke={color.ink}
              strokeWidth={2}
              pointerEvents="none"
            />
          )}

          <AxisLeft scale={y} tickValues={[0, 2, 4, 6, 8, 10]} label={t.yLabel} labelOffset={30} {...axisStyle} />
          <AxisBottom
            top={size.height}
            scale={x}
            tickValues={[100, 1000, 10000].filter((v) => v > lo * 0.8 && v < hi * 1.2)}
            tickFormat={(v) => number(Number(v))}
            label={t.xLabel}
            {...axisStyle}
          />
          <rect
            width={size.width}
            height={size.height}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={() => setPointer(null)}
          />
        </Group>
      </svg>
      {pointer && (
        <Tooltip top={pointer.top} left={pointer.left}>
          {t.tooltip(pointer.film, rankById.get(pointer.film.id), summary.total)}
        </Tooltip>
      )}
    </>
  )
}

export function View08Popularity({ data, mode, annotate = false }: ViewProps<ExtensionData>) {
  const summary = useMemo(() => popularitySummary(data), [data])
  return (
    <div className="flex h-full flex-col gap-1">
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View08Chart data={data} mode={mode} annotate={annotate} {...dims} />}</ChartFrame>
      </div>
      {/* Always laid out, so the chart keeps its height when the note appears. */}
      <p className={`tabular text-sm leading-snug font-medium text-accent ${annotate ? '' : 'invisible'}`}>{t.summary(summary)}</p>
      <DataTable
        caption={t.table}
        rows={data.top_voted}
        rowKey={(f) => f.id}
        columns={[
          { label: t.columns.title, value: (f) => f.title },
          { label: t.columns.year, value: (f) => f.year },
          { label: t.columns.votes, value: (f) => number(f.vote_count) },
          { label: t.columns.rating, value: (f) => decimal(f.vote_average, 1) },
        ]}
      />
    </div>
  )
}
