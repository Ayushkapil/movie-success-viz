import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear, scaleSqrt } from '@visx/scale'
import { useState } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner } from '@/lib/encodings'
import { decimal, number, percent } from '@/lib/format'
import { color } from '@/lib/theme'
import type { CalibrationBin, MlHitData, SurpriseFilm } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.extension.views.v12

const MARGIN = { top: 10, right: 20, bottom: 44, left: 70 }
/** Groups with fewer films than this are drawn hollow: their observed rate is mostly noise. */
const SMALL_BIN = 30
const MAX_R = 11
const MIN_R = 3

/** Predicted chance of a hit against the share that really were hits, one dot per probability group. */
export function View12Chart({ data, width, height }: ChartProps<MlHitData>) {
  const size = inner({ width, height }, MARGIN)
  // Both axes run 0 to 1 and share a scale, so the diagonal means "the odds were right".
  const x = scaleLinear<number>({ domain: [0, 1], range: [0, size.width] })
  const y = scaleLinear<number>({ domain: [0, 1], range: [size.height, 0] })
  const maxN = Math.max(...data.calibration.map((b) => b.n))
  // Area, not radius, carries the film count.
  const r = scaleSqrt<number>({ domain: [0, maxN], range: [0, MAX_R] })
  const [hover, setHover] = useState<{ bin: CalibrationBin; left: number; top: number } | null>(null)
  const line = data.calibration.map((b, i) => `${i === 0 ? 'M' : 'L'}${x(b.mean_predicted)},${y(b.observed_rate)}`).join('')

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={copy.extension.views.v12.title}>
        <Group left={MARGIN.left} top={MARGIN.top}>
          <line x1={0} y1={size.height} x2={size.width} y2={0} stroke={color.inkMuted} strokeDasharray="4 4" />
          <path d={line} fill="none" stroke={color.inkMuted} strokeWidth={1} />
          {data.calibration.map((b, i) => {
            const small = b.n < SMALL_BIN
            return (
              <circle
                key={i}
                data-mark-id={`bin-${i}`}
                cx={x(b.mean_predicted)}
                cy={y(b.observed_rate)}
                r={Math.max(MIN_R, r(b.n))}
                fill={small ? color.surface : color.inkSecondary}
                stroke={color.ink}
                strokeWidth={small ? 1.5 : 0.75}
                onMouseEnter={() => setHover({ bin: b, left: MARGIN.left + x(b.mean_predicted), top: MARGIN.top + y(b.observed_rate) })}
                onMouseLeave={() => setHover(null)}
              />
            )
          })}
          <AxisLeft
            scale={y}
            numTicks={5}
            tickFormat={(v) => percent(Number(v), 0)}
            label={size.height < 160 ? undefined : t.yLabel}
            labelOffset={44}
            {...axisStyle}
          />
          <AxisBottom
            top={size.height}
            scale={x}
            numTicks={5}
            tickFormat={(v) => percent(Number(v), 0)}
            label={t.xLabel}
            {...axisStyle}
          />
        </Group>
      </svg>
      {hover && (
        <Tooltip top={hover.top} left={hover.left}>
          {t.bin(hover.bin)}
        </Tooltip>
      )}
    </>
  )
}

function SurpriseList({ title, films }: { title: string; films: SurpriseFilm[] }) {
  return (
    <div className="min-w-0">
      <h3 className="text-xs font-semibold text-ink sm:text-sm">{title}</h3>
      <ol className="tabular text-[11px] leading-snug sm:text-xs">
        {films.map((film) => (
          <li key={film.id} className="flex flex-wrap items-baseline gap-x-2 py-px">
            <span className="text-ink">{t.surprises.film(film)}</span>
            <span className="text-ink-3">{t.surprises.detail(film)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function View12Hits({ data, mode: _mode }: ViewProps<MlHitData>) {
  return (
    <div className="flex h-full flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-6">
      <dl className="tabular flex flex-wrap items-baseline gap-x-6 gap-y-0.5 lg:col-span-2">
        {t.readout(data).map((item) => (
          <div key={item.label} className="flex items-baseline gap-2">
            <dd className="text-xl font-semibold text-ink sm:text-2xl">{item.value}</dd>
            <dt className="text-xs text-ink-2 sm:text-sm">{item.label}</dt>
          </div>
        ))}
      </dl>
      <div className="relative min-h-[11rem] flex-1 lg:min-h-0">
        <ChartFrame>{(dims) => <View12Chart data={data} mode="honest" {...dims} />}</ChartFrame>
      </div>
      {/* On a phone the lists sit under the chart and scroll inside the box rather than push the page. */}
      <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-2 overflow-y-auto sm:grid-cols-2 sm:gap-x-4 lg:grid-cols-1">
        <SurpriseList title={t.surprises.flopped} films={data.surprises.predicted_hit_but_flopped} />
        <SurpriseList title={t.surprises.hit} films={data.surprises.predicted_flop_but_hit} />
      </div>
      <DataTable
        caption={t.table}
        rows={data.calibration}
        rowKey={(_b, i) => i}
        columns={[
          { label: t.columns.from, value: (b) => percent(b.bin_lo, 0) },
          { label: t.columns.to, value: (b) => percent(b.bin_hi, 0) },
          { label: t.columns.predicted, value: (b) => decimal(b.mean_predicted, 2) },
          { label: t.columns.observed, value: (b) => decimal(b.observed_rate, 2) },
          { label: t.columns.films, value: (b) => number(b.n) },
        ]}
      />
    </div>
  )
}
