import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { copy } from '@/content/copy'
import { view04Encoding, type View04Encoding } from '@/lib/encodings'
import { currency, currencyCompact } from '@/lib/format'
import { motion as motionTokens } from '@/lib/theme'
import type { View04Data, View04Film } from '@/types/data'
import type { ChartProps, ViewProps } from './shared'

const t = copy.views.v04

/** All films, ordered by the mode's rank. Never drops a row: rows past the visible count are clipped. */
export function orderView04(films: readonly View04Film[], rankKey: View04Encoding['rankKey']): View04Film[] {
  return [...films].sort((a, b) => a[rankKey] - b[rankKey])
}

/** PLACEHOLDER chart (Phase 2): a ranked bar list that reorders when the metric changes. */
export function View04Chart({ data, mode, height }: ChartProps<View04Data>) {
  const maxValue = useMemo(
    () => Math.max(...data.films.map((f) => Math.max(f.revenue, f.revenue_adj))),
    [data.films],
  )
  const enc = view04Encoding(mode, maxValue)
  const rows = orderView04(data.films, enc.rankKey)
  const rowHeight = height / enc.visibleBars
  const barHeight = Math.min(20, Math.round(rowHeight * 0.6))

  return (
    <ol className="tabular relative overflow-hidden text-sm" style={{ height }} aria-label={t.title}>
      {rows.map((film) => {
        const value = film[enc.metric]
        const share = value / enc.x.domain[1]
        return (
          <motion.li
            key={film.id}
            data-mark-id={film.id}
            layout="position"
            transition={motionTokens.modeChange}
            className="grid grid-cols-[2rem_minmax(0,11rem)_minmax(0,1fr)] items-center gap-2"
            style={{ height: rowHeight }}
          >
            <span className="text-right text-ink-3">{film[enc.rankKey]}</span>
            <span className="truncate text-ink">{film.title}</span>
            <span className="flex items-center gap-2">
              <motion.span
                className="block rounded-r-sm bg-ink-2"
                style={{ height: barHeight }}
                initial={false}
                animate={{ width: `${share * 80}%` }}
                transition={motionTokens.modeChange}
              />
              <span className="shrink-0 text-ink-2">{currencyCompact(value)}</span>
            </span>
          </motion.li>
        )
      })}
    </ol>
  )
}

export function View04Ranking({ data, mode }: ViewProps<View04Data>) {
  return (
    <>
      <ChartFrame>{(dims) => <View04Chart data={data} mode={mode} {...dims} />}</ChartFrame>
      <DataTable
        caption={t.table}
        rows={orderView04(data.films, 'rank_nominal')}
        rowKey={(film) => film.id}
        columns={[
          { label: 'Title', value: (f) => f.title },
          { label: 'Year', value: (f) => f.year },
          { label: 'Revenue (nominal)', value: (f) => currency(f.revenue) },
          { label: `Revenue (${data.cpi_base_year} dollars)`, value: (f) => currency(f.revenue_adj) },
          { label: 'Nominal rank', value: (f) => f.rank_nominal },
          { label: 'Adjusted rank', value: (f) => f.rank_adjusted },
        ]}
      />
    </>
  )
}
