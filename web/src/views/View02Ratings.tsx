import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear } from '@visx/scale'
import { useTooltip } from '@visx/tooltip'
import { motion } from 'framer-motion'
import { useId } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { inner, view02Encoding } from '@/lib/encodings'
import { number } from '@/lib/format'
import { color, motion as motionTokens } from '@/lib/theme'
import type { View02Data } from '@/types/data'
import { axisStyle, svgId, type ChartProps, type ViewProps } from './shared'

const t = copy.views.v02

interface Bin {
  index: number
  lo: number
  hi: number
  count: number
}

function bins(data: View02Data): Bin[] {
  return data.counts.map((count, index) => ({
    index,
    lo: data.bin_edges[index] ?? 0,
    hi: data.bin_edges[index + 1] ?? 0,
    count,
  }))
}

/** PLACEHOLDER chart (Phase 2): the rating histogram with a hover tooltip. */
export function View02Chart({ data, mode, width, height }: ChartProps<View02Data>) {
  const enc = view02Encoding(mode, { width, height }, data)
  const size = inner({ width, height }, enc.margin)
  const x = scaleLinear<number>({ domain: enc.x.domain, range: enc.x.range })
  const y = scaleLinear<number>({ domain: enc.y.domain, range: enc.y.range })
  const clipId = svgId(useId(), 'clip')
  const tooltip = useTooltip<Bin>()

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={t.title}>
        <defs>
          <clipPath id={clipId}>
            <rect width={size.width} height={size.height} />
          </clipPath>
        </defs>
        <Group left={enc.margin.left} top={enc.margin.top}>
          <g clipPath={enc.clip ? `url(#${clipId})` : undefined}>
            {bins(data).map((bin) => {
              const top = Math.min(size.height, y(bin.count))
              return (
                <motion.rect
                  key={bin.index}
                  data-mark-id={bin.index}
                  initial={false}
                  animate={{
                    x: x(bin.lo) + 1,
                    y: top,
                    width: Math.max(0, x(bin.hi) - x(bin.lo) - 2),
                    height: Math.max(0, size.height - top),
                  }}
                  transition={motionTokens.modeChange}
                  fill={color.inkSecondary}
                  onMouseMove={() =>
                    tooltip.showTooltip({
                      tooltipData: bin,
                      tooltipLeft: enc.margin.left + x((bin.lo + bin.hi) / 2),
                      tooltipTop: enc.margin.top + top,
                    })
                  }
                  onMouseLeave={tooltip.hideTooltip}
                />
              )
            })}
          </g>
          <AxisLeft scale={y} numTicks={5} tickFormat={(v) => number(Number(v))} label={t.yLabel} labelOffset={44} {...axisStyle} />
          <AxisBottom top={size.height} scale={x} numTicks={6} label={t.xLabel} {...axisStyle} />
        </Group>
      </svg>
      {tooltip.tooltipOpen && tooltip.tooltipData && (
        <Tooltip top={tooltip.tooltipTop ?? 0} left={tooltip.tooltipLeft ?? 0}>
          {t.tooltip(tooltip.tooltipData.lo, tooltip.tooltipData.hi, tooltip.tooltipData.count)}
        </Tooltip>
      )}
    </>
  )
}

export function View02Ratings({ data, mode }: ViewProps<View02Data>) {
  return (
    <>
      <ChartFrame>{(dims) => <View02Chart data={data} mode={mode} {...dims} />}</ChartFrame>
      <DataTable
        caption={t.table}
        rows={bins(data)}
        rowKey={(bin) => bin.index}
        columns={[
          { label: 'Rating from', value: (b) => b.lo },
          { label: 'Rating to', value: (b) => b.hi },
          { label: 'Films', value: (b) => number(b.count) },
        ]}
      />
    </>
  )
}
