import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { useId, useMemo } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { copy } from '@/content/copy'
import { inner, summarizeView01, view01Encoding } from '@/lib/encodings'
import { currency, currencyCompact } from '@/lib/format'
import { color, useGenreColor } from '@/lib/theme'
import type { View01Data } from '@/types/data'
import { axisStyle, pointTransition, svgId, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v01

/** PLACEHOLDER chart (Phase 2): every film as a dot, budget against revenue. */
export function View01Chart({ data, mode, width, height }: ChartProps<View01Data>) {
  const genreColor = useGenreColor()
  const summary = useMemo(() => summarizeView01(data.films), [data.films])
  const enc = view01Encoding(mode, { width, height }, summary)
  const size = inner({ width, height }, enc.margin)
  const x = scaleLinear<number>({ domain: enc.x.domain, range: enc.x.range })
  const y = scaleLinear<number>({ domain: enc.y.domain, range: enc.y.range })
  const clipId = svgId(useId(), 'clip')
  const breakEvenMax = Math.min(enc.x.domain[1], enc.y.domain[1])

  return (
    <svg width={width} height={height} role="img" aria-label={t.title}>
      <defs>
        <clipPath id={clipId}>
          <rect width={size.width} height={size.height} />
        </clipPath>
      </defs>
      <Group left={enc.margin.left} top={enc.margin.top}>
        <g clipPath={enc.clip ? `url(#${clipId})` : undefined}>
          {data.films.map((film) => (
            <circle
              key={film.id}
              data-mark-id={film.id}
              r={2.5}
              fill={genreColor(film.genre)}
              fillOpacity={0.4}
              style={{
                transform: `translate(${x(film.budget)}px, ${y(film.revenue)}px)`,
                transition: pointTransition,
              }}
            />
          ))}
        </g>
        {enc.showBreakEven && (
          <line
            x1={x(0)}
            y1={y(0)}
            x2={x(breakEvenMax)}
            y2={y(breakEvenMax)}
            stroke={color.ink}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
        )}
        <AxisLeft scale={y} numTicks={5} tickFormat={(v) => currencyCompact(Number(v))} label={t.yLabel} labelOffset={44} {...axisStyle} />
        <AxisBottom top={size.height} scale={x} numTicks={5} tickFormat={(v) => currencyCompact(Number(v))} label={t.xLabel} {...axisStyle} />
      </Group>
    </svg>
  )
}

export function View01BudgetRevenue({ data, mode }: ViewProps<View01Data>) {
  return (
    <>
      <ChartFrame>{(dims) => <View01Chart data={data} mode={mode} {...dims} />}</ChartFrame>
      <DataTable
        caption={t.table}
        rows={data.films}
        rowKey={(film) => film.id}
        columns={[
          { label: 'Title', value: (f) => f.title },
          { label: 'Year', value: (f) => f.year },
          { label: 'Primary genre', value: (f) => f.genre },
          { label: 'Budget', value: (f) => currency(f.budget) },
          { label: 'Revenue', value: (f) => currency(f.revenue) },
        ]}
      />
    </>
  )
}
