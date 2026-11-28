import { useTooltip } from '@visx/tooltip'
import { motion } from 'framer-motion'
import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { VIEW04_VISIBLE_BARS, view04Encoding, view04Summary, type View04Encoding } from '@/lib/encodings'
import { currency, currencyCompact } from '@/lib/format'
import { motion as motionTokens } from '@/lib/theme'
import type { Meta, View04Data, View04Film } from '@/types/data'
import type { ChartProps, ViewProps } from './shared'

const t = copy.views.v04

/** All films, ordered by the mode's rank. Never drops a row: rows past the visible count are clipped. */
export function orderView04(films: readonly View04Film[], rankKey: View04Encoding['rankKey']): View04Film[] {
  return [...films].sort((a, b) => a[rankKey] - b[rankKey])
}

/** Places climbed going from the nominal to the adjusted ranking (negative means it fell). */
function rankChange(film: View04Film): number {
  return film.rank_nominal - film.rank_adjusted
}

/** Room kept right of the track for the value at the end of the longest bar. */
const VALUE_ROOM = '2.75rem'

const rowGrid =
  'grid grid-cols-[1.5rem_2.5rem_minmax(0,8.5rem)_minmax(0,1fr)] sm:grid-cols-[1.75rem_3rem_minmax(0,14rem)_minmax(0,1fr)] items-center gap-x-2'

export function View04Chart({
  data,
  mode,
  height,
  annotate = false,
  onVisibleBars,
}: ChartProps<View04Data> & { onVisibleBars?: (count: number) => void }) {
  const maxValue = useMemo(
    () => Math.max(...data.films.map((f) => Math.max(f.revenue, f.revenue_adj))),
    [data.films],
  )
  const enc = view04Encoding(mode, maxValue, height)
  // The notes under the chart quote the visible list, so tell the view how long it is.
  useEffect(() => onVisibleBars?.(enc.visibleBars), [onVisibleBars, enc.visibleBars])
  const rows = orderView04(data.films, enc.rankKey)
  const rowHeight = height / enc.visibleBars
  const barHeight = Math.max(4, Math.min(18, Math.round(rowHeight * 0.55)))
  const honest = mode === 'honest'
  // Step 2: point at the release years, which the nominal list keeps recent.
  const markYears = !honest && annotate

  const tooltip = useTooltip<View04Film>()
  const { hideTooltip } = tooltip
  // Rows move when the mode changes; drop a tooltip pinned to the old spot.
  useEffect(() => hideTooltip(), [hideTooltip, mode])
  const hovered = tooltip.tooltipOpen ? tooltip.tooltipData : undefined

  const onHover = (film: View04Film) => (event: MouseEvent<HTMLLIElement>) => {
    const box = event.currentTarget.parentElement?.getBoundingClientRect()
    if (!box) return
    tooltip.showTooltip({
      tooltipData: film,
      tooltipLeft: event.clientX - box.left,
      tooltipTop: event.currentTarget.offsetTop,
    })
  }

  return (
    <>
      <ol className="tabular relative overflow-hidden text-xs sm:text-sm" style={{ height }} aria-label={t.title}>
        {rows.map((film) => {
          const value = film[enc.metric]
          const share = value / enc.x.domain[1]
          const delta = rankChange(film)
          const active = hovered?.id === film.id
          return (
            <motion.li
              key={film.id}
              data-mark-id={film.id}
              layout="position"
              transition={motionTokens.modeChange}
              className={rowGrid}
              style={{ height: rowHeight }}
              onMouseMove={onHover(film)}
              onMouseLeave={hideTooltip}
            >
              <span className="text-right text-ink-3">{film[enc.rankKey]}</span>
              <motion.span
                className={`sm:text-xs ${delta > 0 ? 'text-ink' : 'text-ink-3'}`}
                initial={false}
                animate={{ opacity: honest ? 1 : 0 }}
                transition={motionTokens.modeChange}
                aria-hidden={!honest}
              >
                <span aria-hidden>{t.changeShort(delta)}</span>
                <span className="sr-only">{t.change(delta)}</span>
              </motion.span>
              <span className="flex min-w-0 items-baseline gap-1.5">
                <span className={`truncate ${active ? 'font-medium text-ink' : 'text-ink'}`}>{film.title}</span>
                <span
                  className={`shrink-0 transition-colors sm:text-xs ${markYears ? 'font-semibold text-accent' : 'text-ink-3'}`}
                >
                  {film.year}
                </span>
              </span>
              {/* The track stops short of the cell by the widest value label, so the longest bar's value still fits. */}
              <span className="flex items-center gap-1.5" style={{ width: `calc(100% - ${VALUE_ROOM})` }}>
                <motion.span
                  className={`block shrink-0 rounded-r-sm ${active ? 'bg-ink' : 'bg-ink-2'}`}
                  style={{ height: barHeight }}
                  initial={false}
                  animate={{ width: `${share * 100}%` }}
                  transition={motionTokens.modeChange}
                />
                <span className="shrink-0 text-ink-2 sm:text-xs">{currencyCompact(value)}</span>
              </span>
            </motion.li>
          )
        })}
      </ol>
      {hovered && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          <div className="font-medium">
            {hovered.title} ({hovered.year})
          </div>
          <div>{t.tooltip.nominal(currencyCompact(hovered.revenue), hovered.rank_nominal)}</div>
          <div>{t.tooltip.adjusted(currencyCompact(hovered.revenue_adj), hovered.rank_adjusted, data.cpi_base_year)}</div>
        </Tooltip>
      )}
    </>
  )
}

export function View04Ranking({ data, meta, mode, annotate = false }: ViewProps<View04Data> & { meta: Meta }) {
  const [visible, setVisible] = useState(VIEW04_VISIBLE_BARS)
  const summary = view04Summary(data, visible)
  const honest = mode === 'honest'
  return (
    <div className="flex h-full flex-col gap-1">
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View04Chart data={data} mode={mode} annotate={annotate} onVisibleBars={setVisible} {...dims} />}</ChartFrame>
      </div>
      {/* Both notes share one cell, so the chart keeps its height when the mode flips. */}
      <div className="grid text-xs leading-snug sm:text-sm">
        <p
          className={`[grid-area:1/1] font-medium text-accent ${!honest && annotate ? '' : 'invisible'}`}
          aria-hidden={honest || !annotate}
        >
          {t.recent(summary, data.cpi_base_year)}
        </p>
        <p className={`[grid-area:1/1] text-ink ${honest ? '' : 'invisible'}`} aria-hidden={!honest}>
          {t.leaders(summary, data.cpi_base_year)}
        </p>
      </div>
      {/* Both forms carry all three caveats; the short one leaves a phone room for the bars. */}
      <p className="hidden text-xs leading-snug text-ink-2 lg:block">{t.caveats(meta)}</p>
      <p className="text-[11px] leading-snug text-ink-2 lg:hidden">{t.caveatsShort(meta)}</p>
      <DataTable
        caption={t.table}
        rows={orderView04(data.films, 'rank_nominal')}
        rowKey={(film) => film.id}
        columns={[
          { label: t.columns.title, value: (f) => f.title },
          { label: t.columns.year, value: (f) => f.year },
          { label: t.columns.revenue, value: (f) => currency(f.revenue) },
          { label: t.columns.revenueAdj(data.cpi_base_year), value: (f) => currency(f.revenue_adj) },
          { label: t.columns.rankNominal, value: (f) => f.rank_nominal },
          { label: t.columns.rankAdjusted, value: (f) => f.rank_adjusted },
        ]}
      />
    </div>
  )
}
