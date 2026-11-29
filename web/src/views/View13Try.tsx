import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleBand, scaleLog } from '@visx/scale'
import { useMemo, useState } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Segmented } from '@/components/Segmented'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner } from '@/lib/encodings'
import { currencyCompact, percent } from '@/lib/format'
import {
  defaultSelection,
  powerOfTenTicks,
  predictorCell,
  predictorDomain,
  predictorShapeOk,
  withAxis,
  type PredictorAxis,
  type Selection,
} from '@/lib/model'
import { color, type as typeScale } from '@/lib/theme'
import type { MlPredictorData } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.extension.views.v13

const MARGIN = { top: 22, right: 14, bottom: 42, left: 84 }
const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

interface View13ChartProps extends ChartProps<MlPredictorData> {
  /** The chosen film, as an index on each axis. Defaults to the typical film. */
  selection?: Selection
  /** Click a row to pick its budget. */
  onPickBudget?: (index: number) => void
}

/**
 * One horizontal range per budget, for the film chosen in the controls. The chosen budget's
 * row is the readout: a dot at the middle guess, a line from the low to the high guess, and
 * a dashed line at the budget. The other rows show what changing only the budget would do.
 */
export function View13Chart({ data, width, height, selection, onPickBudget }: View13ChartProps) {
  const chosen = selection ?? defaultSelection(data)
  const size = inner({ width, height }, MARGIN)
  const [lo, hi] = useMemo(() => predictorDomain(data), [data])
  const x = useMemo(() => scaleLog<number>({ domain: [lo, hi], range: [0, size.width] }), [lo, hi, size.width])
  const budgets = data.axes.budget
  // Biggest budget on top, like a value axis.
  const y = scaleBand<number>({ domain: budgets.map((_, i) => i).reverse(), range: [0, size.height], padding: 0.35 })
  const [hover, setHover] = useState<{ index: number; left: number; top: number } | null>(null)
  const ticks = powerOfTenTicks(lo, hi)
  const chosenBudget = budgets[chosen.budget] ?? 0

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <Group left={MARGIN.left} top={MARGIN.top}>
          {budgets.map((budget, i) => {
            const cell = predictorCell(data, withAxis(chosen, 'budget', i))
            const picked = i === chosen.budget
            const cy = (y(i) ?? 0) + y.bandwidth() / 2
            return (
              <g key={i}>
                <line
                  data-mark-id={`range-${i}`}
                  x1={x(cell.p10)}
                  x2={x(cell.p90)}
                  y1={cy}
                  y2={cy}
                  stroke={picked ? color.ink : color.inkMuted}
                  strokeWidth={picked ? 3.5 : 1.5}
                  strokeLinecap="round"
                  strokeOpacity={picked ? 1 : 0.6}
                />
                <circle cx={x(cell.median)} cy={cy} r={picked ? 5 : 2.5} fill={picked ? color.ink : color.inkMuted} />
                {/* Where revenue would equal this row's budget. */}
                {!picked && (
                  <line x1={x(budget)} x2={x(budget)} y1={cy - 4} y2={cy + 4} stroke={color.inkMuted} strokeOpacity={0.6} />
                )}
              </g>
            )
          })}
          {/* The chosen budget, drawn through every row so the ranges can be read against it. */}
          <line
            x1={x(chosenBudget)}
            x2={x(chosenBudget)}
            y1={-6}
            y2={size.height}
            stroke={color.accent}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            pointerEvents="none"
          />
          <text
            x={x(chosenBudget)}
            y={-10}
            textAnchor={x(chosenBudget) > size.width - 70 ? 'end' : 'middle'}
            fill={color.accent}
            fontSize={typeScale.tick}
            fontWeight={600}
            {...halo}
          >
            {t.budgetMark(chosenBudget)}
          </text>
          <AxisLeft
            scale={y}
            tickValues={budgets.map((_, i) => i)}
            tickFormat={(i) => currencyCompact(budgets[Number(i)] ?? 0)}
            label={size.height < 200 ? undefined : t.yLabel}
            labelOffset={62}
            {...axisStyle}
          />
          <AxisBottom
            top={size.height}
            scale={x}
            tickValues={ticks}
            tickFormat={(v) => currencyCompact(Number(v))}
            label={t.xLabel}
            {...axisStyle}
          />
          {/* One full-width hover and click strip per row. */}
          {budgets.map((_, i) => (
            <rect
              key={i}
              x={0}
              y={(y(i) ?? 0) - y.step() * y.padding() * 0.5}
              width={size.width}
              height={y.step()}
              fill="transparent"
              className={onPickBudget ? 'cursor-pointer' : undefined}
              onMouseMove={(e) => {
                const box = e.currentTarget.ownerSVGElement?.getBoundingClientRect()
                if (!box) return
                setHover({ index: i, left: Math.min(e.clientX - box.left, width - 160), top: MARGIN.top + (y(i) ?? 0) })
              }}
              onMouseLeave={() => setHover(null)}
              onClick={() => onPickBudget?.(i)}
            />
          ))}
        </Group>
      </svg>
      {hover && (
        <Tooltip top={hover.top} left={hover.left}>
          {t.tooltip(budgets[hover.index] ?? 0, predictorCell(data, withAxis(chosen, 'budget', hover.index)))}
        </Tooltip>
      )}
    </>
  )
}

/** A native select with a visible label. */
function Pick({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: number
  options: string[]
  onChange: (index: number) => void
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-ink-2">{label}</span>
      <select
        className="cursor-pointer rounded-md border border-rule bg-surface px-1.5 py-0.5 text-ink"
        value={value}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
      >
        {options.map((option, i) => (
          <option key={i} value={i}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

export function View13Try({ data, mode: _mode, annotate = false }: ViewProps<MlPredictorData>) {
  const [selection, setSelection] = useState<Selection>(() => defaultSelection(data))
  if (!predictorShapeOk(data)) return <div className="h-full" />

  const set = (axis: PredictorAxis) => (index: number) => setSelection((s) => withAxis(s, axis, index))
  const cell = predictorCell(data, selection)
  // The same film at a given budget value, for the table.
  const cellAt = (budget: number) => predictorCell(data, withAxis(selection, 'budget', data.axes.budget.indexOf(budget)))
  const studioOptions = [
    { value: 'no', label: t.controls.no },
    { value: 'yes', label: t.controls.yes },
  ] as const
  // The studio axis is [0, 1]; its index is the flag because the values are in ascending order.
  const studioIndex = selection.major_studio

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm">
        <Pick
          label={t.controls.budget}
          value={selection.budget}
          options={data.axes.budget.map((b) => currencyCompact(b))}
          onChange={set('budget')}
        />
        <Pick label={t.controls.genre} value={selection.genre} options={data.axes.genre} onChange={set('genre')} />
        <Pick
          label={t.controls.month}
          value={selection.month}
          options={data.axes.month.map((m) => t.controls.months[m - 1] ?? String(m))}
          onChange={set('month')}
        />
        <Pick
          label={t.controls.runtime}
          value={selection.runtime}
          options={data.axes.runtime.map((r) => t.controls.runtimeValue(r))}
          onChange={set('runtime')}
        />
        <div className="flex items-center gap-2">
          <span className="text-ink-2">{t.controls.studio}</span>
          <Segmented
            label={t.controls.studio}
            options={studioOptions}
            value={studioIndex === 1 ? 'yes' : 'no'}
            onChange={(v) => set('major_studio')(v === 'yes' ? 1 : 0)}
          />
        </div>
      </div>

      <div className="tabular flex flex-wrap items-baseline gap-x-6 gap-y-0.5" aria-live="polite">
        <p className="text-lg font-semibold text-ink sm:text-xl">{t.readout.middle(cell)}</p>
        <p className="text-sm text-ink-2">{t.readout.range(cell)}</p>
        <p className="text-sm text-ink-2">{t.readout.hit(cell)}</p>
      </div>

      <div className="relative min-h-0 flex-1">
        <ChartFrame>
          {(dims) => <View13Chart data={data} mode="honest" selection={selection} onPickBudget={set('budget')} {...dims} />}
        </ChartFrame>
      </div>

      {/* Always laid out, so the chart keeps its height when the note appears. */}
      <p className={`tabular text-sm font-medium text-accent ${annotate ? '' : 'invisible'}`} aria-hidden={!annotate}>
        {t.spread(cell) || ' '}
      </p>

      <DataTable
        caption={t.table}
        rows={data.axes.budget}
        rowKey={(_b, i) => i}
        columns={[
          { label: t.columns.budget, value: (b) => currencyCompact(b) },
          { label: t.columns.low, value: (b) => currencyCompact(cellAt(b).p10) },
          { label: t.columns.middle, value: (b) => currencyCompact(cellAt(b).median) },
          { label: t.columns.high, value: (b) => currencyCompact(cellAt(b).p90) },
          { label: t.columns.hit, value: (b) => percent(cellAt(b).hitProb, 0) },
        ]}
      />
    </div>
  )
}
