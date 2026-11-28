import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { area, stack } from 'd3-shape'
import { AnimatePresence, motion } from 'framer-motion'
import { useMemo } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { copy } from '@/content/copy'
import { summarizeView03, view03Encoding } from '@/lib/encodings'
import { number } from '@/lib/format'
import { color, motion as motionTokens, type as typeScale, useGenreColor } from '@/lib/theme'
import type { View03Data } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v03

/** One row per year with every genre's count; a year with no films in a genre counts 0. */
export type YearCounts = { year: number } & Record<string, number>

export function denseYears(data: View03Data): YearCounts[] {
  const byYear = new Map<number, YearCounts>()
  for (let year = data.year_first; year <= data.year_last; year += 1) {
    const row: YearCounts = { year } as YearCounts
    for (const genre of data.genres) row[genre] = 0
    byYear.set(year, row)
  }
  for (const r of data.rows) {
    const row = byYear.get(r.year)
    if (row) row[r.genre] = r.count
  }
  return [...byYear.values()]
}

/** PLACEHOLDER chart (Phase 2): stacked areas (misleading) or one panel per genre (honest). */
export function View03Chart({ data, mode, width, height }: ChartProps<View03Data>) {
  const genreColor = useGenreColor()
  const summary = useMemo(() => summarizeView03(data), [data])
  const years = useMemo(() => denseYears(data), [data])
  const enc = view03Encoding(mode, { width, height }, summary)

  return (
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
            const ticks = enc.layout === 'stacked' ? 5 : 2
            return (
              <Group key={panel.genre ?? 'stack'} left={panel.x} top={panel.y}>
                {panel.genre === null
                  ? stack<YearCounts>()
                      .keys(summary.genres)(years)
                      .map((series) => (
                        <path
                          key={series.key}
                          data-mark-id={series.key}
                          d={
                            area<(typeof series)[number]>()
                              .x((d) => x(d.data.year))
                              .y0((d) => y(d[0]))
                              .y1((d) => y(d[1]))(series) ?? ''
                          }
                          fill={genreColor(series.key)}
                          stroke={color.surface}
                          strokeWidth={1}
                        />
                      ))
                  : (() => {
                      const genre = panel.genre
                      return (
                        <>
                          <path
                            data-mark-id={genre}
                            d={
                              area<YearCounts>()
                                .x((d) => x(d.year))
                                .y0(y(0))
                                .y1((d) => y(d[genre] ?? 0))(years) ?? ''
                            }
                            fill={genreColor(genre)}
                          />
                          <text y={-6} fill={color.ink} fontSize={typeScale.label} fontWeight={600}>
                            {genre}
                          </text>
                        </>
                      )
                    })()}
                <AxisLeft scale={y} numTicks={ticks} tickFormat={(v) => number(Number(v))} {...axisStyle} />
                <AxisBottom
                  top={panel.height}
                  scale={x}
                  numTicks={ticks}
                  tickFormat={(v) => String(v)}
                  {...axisStyle}
                />
              </Group>
            )
          })}
        </motion.g>
      </AnimatePresence>
    </svg>
  )
}

export function View03Genres({ data, mode }: ViewProps<View03Data>) {
  return (
    <>
      <ChartFrame>{(dims) => <View03Chart data={data} mode={mode} {...dims} />}</ChartFrame>
      <DataTable
        caption={t.table}
        rows={data.rows}
        rowKey={(row) => `${row.year}-${row.genre}`}
        columns={[
          { label: 'Year', value: (r) => r.year },
          { label: 'Genre', value: (r) => r.genre },
          { label: 'Films', value: (r) => number(r.count) },
        ]}
      />
    </>
  )
}
