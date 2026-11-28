import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { useMemo } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { copy } from '@/content/copy'
import { inner, view05Encoding } from '@/lib/encodings'
import { currency, currencyCompact, decimal } from '@/lib/format'
import { useGenreColor } from '@/lib/theme'
import type { View05Data } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v05

/**
 * PLACEHOLDER chart (Phase 2): budget against average rating. View 05 has no misleading
 * mode, so `mode` is accepted for the shared signature and ignored.
 */
export function View05Chart({ data, width, height }: ChartProps<View05Data>) {
  const genreColor = useGenreColor()
  const enc = useMemo(() => view05Encoding({ width, height }, data.films), [width, height, data.films])
  const size = inner({ width, height }, enc.margin)
  const x = scaleLinear<number>({ domain: enc.x.domain, range: enc.x.range })
  const y = scaleLinear<number>({ domain: enc.y.domain, range: enc.y.range })

  return (
    <svg width={width} height={height} role="img" aria-label={t.title}>
      <Group left={enc.margin.left} top={enc.margin.top}>
        {data.films.map((film) => (
          <circle
            key={film.id}
            data-mark-id={film.id}
            cx={x(film.budget)}
            cy={y(film.vote_average)}
            r={2.5}
            fill={genreColor(film.genre)}
            fillOpacity={0.4}
          />
        ))}
        <AxisLeft scale={y} numTicks={5} label={t.yLabel} labelOffset={36} {...axisStyle} />
        <AxisBottom top={size.height} scale={x} numTicks={5} tickFormat={(v) => currencyCompact(Number(v))} label={t.xLabel} {...axisStyle} />
      </Group>
    </svg>
  )
}

export function View05Success({ data, mode }: ViewProps<View05Data>) {
  return (
    <>
      <ChartFrame>{(dims) => <View05Chart data={data} mode={mode} {...dims} />}</ChartFrame>
      <DataTable
        caption={t.table}
        rows={data.films}
        rowKey={(film) => film.id}
        columns={[
          { label: 'Title', value: (f) => f.title },
          { label: 'Year', value: (f) => f.year },
          { label: 'Budget', value: (f) => currency(f.budget) },
          { label: 'Revenue', value: (f) => currency(f.revenue) },
          { label: 'Profit', value: (f) => currency(f.profit) },
          { label: 'ROI (revenue / budget)', value: (f) => decimal(f.roi, 2) },
          { label: 'Average rating', value: (f) => decimal(f.vote_average, 1) },
        ]}
      />
    </>
  )
}
