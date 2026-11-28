import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear, scaleLog } from '@visx/scale'
import { voronoi } from '@visx/voronoi'
import { memo, useMemo, useState, type MouseEvent } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import {
  decadeTicks,
  inner,
  VIEW05_BUDGET_PERCENTILE_RANGE,
  VIEW05_DEFAULT_BUDGET_PERCENTILE,
  VIEW05_DEFAULT_TOP,
  VIEW05_LIST_LENGTH,
  VIEW05_METRICS,
  VIEW05_TOP_RANGE,
  VIEW05_VOTES_RANGE,
  view05BudgetFloor,
  view05Encoding,
  view05Overlap,
  view05Status,
  view05Success,
  view05TinyBudgets,
  type View05Metric,
  type View05Result,
  type View05Rules,
} from '@/lib/encodings'
import { currency, currencyCompact, decimal, number } from '@/lib/format'
import { color } from '@/lib/theme'
import type { Meta, View05Data, View05Film } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v05

/** Hover snaps to the nearest film within this many pixels. */
const HOVER_RADIUS = 24
const POINT = { r: 2, opacity: 0.22, successR: 2.75, hoverR: 5 }

interface View05ChartProps extends ChartProps<View05Data> {
  rules?: View05Rules
  result?: View05Result
  baseYear?: number
  hoveredId?: number | null
  onHover?: (id: number | null) => void
}

/**
 * Every film as a dimmed point. Memoized on the scales only, so dragging a slider redraws
 * the highlight layer and not thousands of base points.
 */
const BasePoints = memo(function BasePoints({
  films,
  x,
  y,
}: {
  films: readonly View05Film[]
  x: (v: number) => number
  y: (v: number) => number
}) {
  return (
    <g fill={color.inkMuted} fillOpacity={POINT.opacity}>
      {films.map((film) => (
        <circle key={film.id} data-mark-id={film.id} cx={x(film.budget)} cy={y(film.vote_average)} r={POINT.r} />
      ))}
    </g>
  )
})

/** Films that pass, in the accent. Memoized so a hover redraws only the ring, not this layer. */
const SuccessPoints = memo(function SuccessPoints({
  films,
  x,
  y,
}: {
  films: readonly View05Film[]
  x: (v: number) => number
  y: (v: number) => number
}) {
  return (
    <g fill={color.accent} stroke={color.surface} strokeWidth={0.5} aria-hidden>
      {films.map((film) => (
        <circle key={film.id} cx={x(film.budget)} cy={y(film.vote_average)} r={POINT.successR} />
      ))}
    </g>
  )
})

/** Budget against rating; successful films drawn over the rest in the accent. No misleading mode. */
export function View05Chart({
  data,
  width,
  height,
  rules,
  result,
  baseYear = 0,
  hoveredId = null,
  onHover,
}: View05ChartProps) {
  const enc = useMemo(() => view05Encoding({ width, height }, data.films), [width, height, data.films])
  const size = inner({ width, height }, enc.margin)
  const [xLo, xHi] = enc.x.domain
  const [yLo, yHi] = enc.y.domain
  const [x0, x1] = enc.x.range
  const [y0, y1] = enc.y.range
  const x = useMemo(() => scaleLog<number>({ domain: [xLo, xHi], range: [x0, x1] }), [xLo, xHi, x0, x1])
  const y = useMemo(() => scaleLinear<number>({ domain: [yLo, yHi], range: [y0, y1] }), [yLo, yHi, y0, y1])

  const diagram = useMemo(
    () =>
      voronoi<View05Film>({
        x: (f) => x(f.budget),
        y: (f) => y(f.vote_average),
        width: size.width,
        height: size.height,
      })(data.films),
    [data.films, x, y, size.width, size.height],
  )
  const [pointer, setPointer] = useState<{ id: number; left: number; top: number } | null>(null)

  function onMove(event: MouseEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const site = diagram.find(event.clientX - box.left, event.clientY - box.top, HOVER_RADIUS)
    if (!site) {
      setPointer(null)
      onHover?.(null)
      return
    }
    // Moving within one film's cell changes nothing, so skip the re-render.
    if (pointer?.id === site.data.id) return
    setPointer({ id: site.data.id, left: enc.margin.left + site[0], top: enc.margin.top + site[1] })
    onHover?.(site.data.id)
  }
  function onLeave() {
    setPointer(null)
    onHover?.(null)
  }

  const hovered = hoveredId === null ? undefined : data.films.find((f) => f.id === hoveredId)
  // The tooltip belongs to a pointer on the scatter; a hover from the list only rings the point.
  const tipFilm = pointer && pointer.id === hoveredId ? hovered : undefined
  const rating = rules?.metric === 'vote_average' && result && Number.isFinite(result.cutoff)
  const label = rules ? t.metric(rules.metric, baseYear) : ''

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <Group left={enc.margin.left} top={enc.margin.top}>
          <BasePoints films={data.films} x={x} y={y} />
          {rating && (
            <line x1={0} x2={size.width} y1={y(result.cutoff)} y2={y(result.cutoff)} stroke={color.accent} strokeDasharray="3 3" />
          )}
          {result && <SuccessPoints films={result.ranked} x={x} y={y} />}
          {hovered && (
            <circle
              cx={x(hovered.budget)}
              cy={y(hovered.vote_average)}
              r={POINT.hoverR}
              fill={result?.ids.has(hovered.id) ? color.accent : color.inkMuted}
              stroke={color.ink}
              strokeWidth={2}
              pointerEvents="none"
            />
          )}
          <AxisLeft
            scale={y}
            numTicks={size.height < 120 ? 3 : 5}
            label={size.height < 160 ? t.yLabelShort : t.yLabel}
            labelOffset={36}
            {...axisStyle}
          />
          <AxisBottom
            top={size.height}
            scale={x}
            tickValues={decadeTicks(enc.x.domain, size.width)}
            tickFormat={(v) => currencyCompact(Number(v))}
            label={t.xLabel}
            {...axisStyle}
          />
          <rect width={size.width} height={size.height} fill="transparent" onMouseMove={onMove} onMouseLeave={onLeave} />
        </Group>
      </svg>
      {tipFilm && pointer && rules && result && (
        <Tooltip top={pointer.top} left={pointer.left}>
          <p className="font-semibold">
            {tipFilm.title} ({tipFilm.year})
          </p>
          <p>{t.tooltip.budget(tipFilm.budget)}</p>
          <p>{t.tooltip.rating(tipFilm.vote_average, tipFilm.vote_count)}</p>
          <p className="text-ink-2">
            {t.tooltip.status(view05Status(tipFilm, rules, result.cutoff), label, t.value(rules.metric, tipFilm[rules.metric]))}
          </p>
        </Tooltip>
      )}
    </>
  )
}

/** A labeled native range input with its value printed beside it. */
function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  note,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  /** Extra context after the value, shown from the sm breakpoint up. */
  note?: string
  onChange: (value: number) => void
}) {
  return (
    <label className="flex min-w-0 items-center gap-2">
      <span className="shrink-0 text-ink-2">{label}</span>
      <input
        type="range"
        className="w-20 accent-[var(--color-ink)] sm:w-28"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={note ? `${display} ${note}` : display}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
      />
      {/* The input's valuetext already speaks the value; a live output would say it twice. */}
      <output className="tabular shrink-0 text-ink" aria-live="off">
        {display}
        {note && <span className="hidden text-ink-3 sm:inline"> {note}</span>}
      </output>
    </label>
  )
}

export function View05Success({ data, meta }: ViewProps<View05Data> & { meta: Meta }) {
  const baseYear = meta.cpi.base_year
  const [metric, setMetric] = useState<View05Metric>('revenue')
  const [top, setTop] = useState(VIEW05_DEFAULT_TOP)
  const [budgetPct, setBudgetPct] = useState(VIEW05_DEFAULT_BUDGET_PERCENTILE)
  const [minVotes, setMinVotes] = useState(meta.thresholds.min_vote_count)
  const [hoveredId, setHoveredId] = useState<number | null>(null)

  const minBudget = useMemo(() => view05BudgetFloor(data.films, budgetPct), [data.films, budgetPct])
  const rules: View05Rules = { metric, top, minBudget, minVotes }
  const result = useMemo(() => view05Success(data.films, { metric, top, minBudget, minVotes }), [data.films, metric, top, minBudget, minVotes])
  const overlap = useMemo(() => view05Overlap(data.films, meta.thresholds.min_vote_count), [data.films, meta])
  const defaultFloor = useMemo(() => view05BudgetFloor(data.films, VIEW05_DEFAULT_BUDGET_PERCENTILE), [data.films])
  const tiny = useMemo(
    () => view05TinyBudgets(data.films, defaultFloor, meta.thresholds.min_vote_count),
    [data.films, defaultFloor, meta],
  )
  const label = t.metric(metric, baseYear)
  const list = result.ranked.slice(0, VIEW05_LIST_LENGTH)
  const pct = (share: number) => Math.round(share * 100)
  // Thousands of hidden rows: build them once, not on every slider tick or hover.
  const table = useMemo(
    () => (
      <DataTable
        caption={t.table}
        rows={data.films}
        rowKey={(film) => film.id}
        columns={[
          { label: t.columns.title, value: (f) => f.title },
          { label: t.columns.year, value: (f) => f.year },
          { label: t.columns.budget, value: (f) => currency(f.budget) },
          { label: t.columns.revenue, value: (f) => currency(f.revenue) },
          { label: t.columns.revenueAdj(baseYear), value: (f) => currency(f.revenue_adj) },
          { label: t.columns.profit, value: (f) => currency(f.profit) },
          { label: t.columns.roi, value: (f) => decimal(f.roi, 2) },
          { label: t.columns.rating, value: (f) => decimal(f.vote_average, 1) },
          { label: t.columns.votes, value: (f) => number(f.vote_count) },
        ]}
      />
    ),
    [data.films, baseYear],
  )

  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <label className="flex items-center gap-2">
          <span className="text-ink-2">{t.controls.metric}</span>
          <select
            className="cursor-pointer rounded-md border border-rule bg-surface px-1.5 py-0.5 text-ink"
            value={metric}
            onChange={(e) => setMetric(e.currentTarget.value as View05Metric)}
          >
            {VIEW05_METRICS.map((m) => (
              <option key={m} value={m}>
                {t.metric(m, baseYear)}
              </option>
            ))}
          </select>
        </label>
        <Slider
          label={t.controls.top}
          value={pct(top)}
          min={pct(VIEW05_TOP_RANGE[0])}
          max={pct(VIEW05_TOP_RANGE[1])}
          step={1}
          display={t.controls.topValue(top)}
          onChange={(v) => setTop(v / 100)}
        />
        {/* Both floors share one cell, so the row keeps its height when the metric changes. */}
        <div className="grid">
          <div className={`[grid-area:1/1] ${metric === 'roi' ? '' : 'invisible'}`}>
            <Slider
              label={t.controls.minBudget}
              value={pct(budgetPct)}
              min={pct(VIEW05_BUDGET_PERCENTILE_RANGE[0])}
              max={pct(VIEW05_BUDGET_PERCENTILE_RANGE[1])}
              step={1}
              display={t.controls.minBudgetValue(minBudget)}
              note={t.controls.minBudgetNote(budgetPct)}
              onChange={(v) => setBudgetPct(v / 100)}
            />
          </div>
          <div className={`[grid-area:1/1] ${metric === 'vote_average' ? '' : 'invisible'}`}>
            <Slider
              label={t.controls.minVotes}
              value={minVotes}
              min={VIEW05_VOTES_RANGE[0]}
              max={VIEW05_VOTES_RANGE[1]}
              step={10}
              display={t.controls.minVotesValue(minVotes)}
              onChange={setMinVotes}
            />
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-x-4">
        <div className="relative min-h-0 flex-1">
          <ChartFrame>
            {(dims) => (
              <View05Chart
                data={data}
                mode="honest"
                rules={rules}
                result={result}
                baseYear={baseYear}
                hoveredId={hoveredId}
                onHover={setHoveredId}
                {...dims}
              />
            )}
          </ChartFrame>
        </div>
        <div className="min-w-0">
          <p className="mb-0.5 hidden text-xs font-medium text-ink-2 lg:block">{t.listTitle(label)}</p>
          {list.length === 0 ? (
            <p className="text-xs text-ink-3">{t.empty}</p>
          ) : (
            <ol
              className="tabular grid grid-flow-col grid-cols-2 grid-rows-5 gap-x-3 text-[11px] leading-tight sm:text-xs lg:grid-flow-row lg:grid-cols-1 lg:grid-rows-none lg:leading-snug"
              aria-label={t.listTitle(label)}
              onMouseLeave={() => setHoveredId(null)}
            >
              {list.map((film, i) => {
                const active = film.id === hoveredId
                return (
                  <li
                    key={film.id}
                    tabIndex={0}
                    className={`flex min-w-0 cursor-default items-baseline gap-1.5 rounded-sm px-1 outline-offset-1 lg:py-0.5 ${active ? 'bg-rule/60' : ''}`}
                    onMouseEnter={() => setHoveredId(film.id)}
                    onFocus={() => setHoveredId(film.id)}
                    onBlur={() => setHoveredId(null)}
                  >
                    <span className="w-4 shrink-0 text-right text-ink-3">{i + 1}</span>
                    <span className={`min-w-0 flex-1 truncate ${active ? 'font-medium text-ink' : 'text-ink'}`}>{film.title}</span>
                    <span className="shrink-0 text-ink-2">{t.value(metric, film[metric])}</span>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </div>

      <div className="text-xs leading-snug sm:text-sm" aria-live="polite">
        <p className="text-ink">
          {Number.isFinite(result.cutoff) ? t.current(result.ids.size, result.eligible, t.value(metric, result.cutoff)) : t.empty}
        </p>
        <p className="font-medium text-accent">{t.overlap(overlap)}</p>
      </div>
      {/* The caveat keeps its lines when hidden, so the chart does not jump; a phone gets the short form. */}
      <div className={`text-[11px] leading-snug text-ink-2 sm:text-xs ${metric === 'roi' ? '' : 'invisible'}`} aria-hidden={metric !== 'roi'}>
        <p className="hidden lg:block">{t.tinyBudgets(tiny, defaultFloor, VIEW05_DEFAULT_BUDGET_PERCENTILE)}</p>
        <p className="lg:hidden">{t.tinyBudgetsShort(tiny, defaultFloor, VIEW05_DEFAULT_BUDGET_PERCENTILE)}</p>
      </div>

      {table}
    </div>
  )
}
