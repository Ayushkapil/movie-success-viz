import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleLinear, scaleLog, scalePoint } from '@visx/scale'
import { useState, type MouseEvent } from 'react'
import { ChartFrame } from '@/components/ChartFrame'
import { DataTable } from '@/components/DataTable'
import { Tooltip } from '@/components/Tooltip'
import { copy } from '@/content/copy'
import { currencyCompact, decimal, number } from '@/lib/format'
import { powerOfTenTicks } from '@/lib/model'
import { color, type as typeScale } from '@/lib/theme'
import type { Dependence, MlDriversData } from '@/types/data'
import { axisStyle, type ChartProps, type ViewProps } from './shared'

const t = copy.extension.views.v11

const halo = { paintOrder: 'stroke', stroke: color.surface, strokeWidth: 4 } as const

// Layout constants, in px.
const ROW = 18
const LABEL_W = 92
const BARS_AXIS = 32
const PANEL_TITLE = 16
// leftInner + right is the gap between panels: wide enough that edge tick labels (12 | 80) do not touch.
const PANEL_PAD = { left: 56, leftInner: 16, right: 16, bottom: 24 }
const NARROW = 560
/** Below this many pixels per genre, three-letter names collide. */
const MIN_GENRE_STEP = 24
/** Narrowest gap between budget decades that fits "$10M" beside "$100M"; below it every other decade is named. */
const MIN_DECADE_STEP = 44

/** The four partial-dependence panels, in reading order. Year is left out: see the caption. */
const PANELS = ['budget', 'month', 'runtime', 'genre'] as const
type PanelKey = (typeof PANELS)[number]

interface Hover {
  left: number
  top: number
  lines: string[]
}

/** The families to draw, honest order first, then any that only the vote-count model has. */
function familyRows(data: MlDriversData): string[] {
  const rows = data.importance_honest.map((i) => i.family)
  for (const { family } of data.importance_leaky) if (!rows.includes(family)) rows.push(family)
  return rows
}

/** A panel's x positions as strings for tooltips and tables. */
function xText(key: PanelKey, x: number | string): string {
  if (key === 'budget') return currencyCompact(Number(x))
  return typeof x === 'number' ? decimal(x, 0) : x
}

function panelData(data: MlDriversData, key: PanelKey): Dependence<number | string> {
  return data.partial_dependence[key]
}

/** Power-of-ten budget ticks, thinned to every other decade when the panel is too narrow to name each. */
function budgetTicks(xs: number[], scale: (v: number) => number): number[] {
  const ticks = powerOfTenTicks(Math.min(...xs), Math.max(...xs))
  const step = ticks.length > 1 ? scale(ticks[1] as number) - scale(ticks[0] as number) : Infinity
  return step >= MIN_DECADE_STEP ? ticks : ticks.filter((_, k) => k % 2 === 0)
}

export function View11Chart({ data, width, height, annotate = false }: ChartProps<MlDriversData>) {
  const [hover, setHover] = useState<Hover | null>(null)
  const label = (family: string) => t.families[family] ?? family

  // ---- top: importance bars ----
  const rows = familyRows(data)
  const honest = new Map(data.importance_honest.map((i) => [i.family, i]))
  const leaky = new Map(data.importance_leaky.map((i) => [i.family, i]))
  const barsH = rows.length * ROW
  const barMax = Math.max(...data.importance_honest.map((i) => i.mean + i.std), ...data.importance_leaky.map((i) => i.mean))
  const barX = scaleLinear<number>({ domain: [0, barMax], range: [LABEL_W, Math.max(LABEL_W + 40, width - 44)] })

  // ---- bottom: small multiples ----
  const narrow = width < NARROW
  const cols = narrow ? 2 : PANELS.length
  const gridTop = barsH + BARS_AXIS + 22
  const gridRows = Math.ceil(PANELS.length / cols)
  const cellW = width / cols
  const cellH = Math.max(80, (height - gridTop) / gridRows)
  // One y scale for all four panels, from zero, so panel heights compare honestly.
  const yMax = Math.max(...PANELS.flatMap((k) => data.partial_dependence[k].y))
  const plotH = cellH - PANEL_TITLE - PANEL_PAD.bottom - 4
  const y = scaleLinear<number>({ domain: [0, yMax], range: [plotH, 0], nice: true })

  function panelScale(key: PanelKey, w: number) {
    const xs = data.partial_dependence[key].x
    if (key === 'genre') return scalePoint<string>({ domain: xs as string[], range: [0, w], padding: 0.5 })
    const nums = xs as number[]
    const domain: [number, number] = [Math.min(...nums), Math.max(...nums)]
    return key === 'budget'
      ? scaleLog<number>({ domain, range: [0, w] })
      : scaleLinear<number>({ domain, range: [0, w] })
  }

  function onPanelMove(key: PanelKey, event: MouseEvent<SVGRectElement>, originX: number, originY: number) {
    const box = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - box.left
    const sc = panelScale(key, box.width)
    const dep = panelData(data, key)
    // Nearest point by horizontal distance.
    let best = 0
    let bestDist = Infinity
    dep.x.forEach((xv, i) => {
      const pos = key === 'genre' ? (sc as ReturnType<typeof scalePoint<string>>)(xv as string) ?? 0 : (sc as (v: number) => number)(xv as number)
      const dist = Math.abs(pos - px)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    const xv = dep.x[best] as number | string
    const pos = key === 'genre' ? (sc as ReturnType<typeof scalePoint<string>>)(xv as string) ?? 0 : (sc as (v: number) => number)(xv as number)
    setHover({
      left: originX + pos,
      top: originY + y(dep.y[best] ?? 0),
      lines: [t.tooltip.point(t.panel[key], xText(key, xv), dep.y[best] ?? 0)],
    })
  }

  return (
    <>
      <svg width={width} height={height} role="img" aria-label={copy.extension.views.v11.title}>
        {/* ---------- importance bars ---------- */}
        <g>
          {rows.map((family, i) => {
            const h = honest.get(family)
            const l = leaky.get(family)
            const top = i * ROW
            const mid = top + ROW / 2
            const onlyLeaky = !h
            // The vote-count-only row exists only for the comparison, so it stays blank until then.
            const visible = !onlyLeaky || annotate
            return (
              <g
                key={family}
                onMouseMove={(e) => {
                  const box = e.currentTarget.ownerSVGElement?.getBoundingClientRect()
                  if (!box || !visible) return
                  const lines = [h ? t.tooltip.importance(label(family), h.mean, h.std) : label(family)]
                  if (annotate && l) lines.push(t.tooltip.leaky(l.mean))
                  setHover({ left: Math.min(e.clientX - box.left + 12, width - 140), top: top + ROW, lines })
                }}
                onMouseLeave={() => setHover(null)}
              >
                {/* Full-width row so the hover target is easy to hit. */}
                <rect x={0} y={top} width={width} height={ROW} fill="transparent" />
                {visible && (
                  <text x={LABEL_W - 8} y={mid} dy="0.32em" textAnchor="end" fill={color.inkSecondary} fontSize={typeScale.tick}>
                    {label(family)}
                  </text>
                )}
                {h && (
                  <>
                    <rect
                      data-mark-id={`importance-${family}`}
                      x={barX(0)}
                      y={top + 3}
                      width={Math.max(0, barX(h.mean) - barX(0))}
                      height={ROW - 6}
                      fill={color.inkSecondary}
                    />
                    {/* Whisker: one standard deviation either side of the mean (not below zero). */}
                    <line x1={barX(Math.max(0, h.mean - h.std))} x2={barX(h.mean + h.std)} y1={mid} y2={mid} stroke={color.ink} strokeWidth={1.5} />
                    <text x={barX(h.mean + h.std) + 5} y={mid} dy="0.32em" fill={color.inkSecondary} fontSize={typeScale.tick}>
                      {decimal(h.mean, 2)}
                    </text>
                  </>
                )}
                {annotate && l && (
                  <rect
                    x={barX(0)}
                    y={top + 1.5}
                    width={Math.max(0, barX(l.mean) - barX(0))}
                    height={ROW - 3}
                    fill="none"
                    stroke={color.accent}
                    strokeWidth={1.5}
                    pointerEvents="none"
                  />
                )}
              </g>
            )
          })}
          <line x1={barX(0)} x2={barX(0)} y1={0} y2={barsH} stroke={color.rule} />
          <Group top={barsH}>
            <AxisBottom
              scale={barX}
              numTicks={4}
              tickFormat={(v) => decimal(Number(v), 1)}
              label={t.barsLabel}
              labelOffset={8}
              {...axisStyle}
            />
          </Group>
          {annotate && (
            <text x={width - 6} y={barsH - 4} textAnchor="end" fill={color.accent} fontSize={typeScale.tick} fontWeight={600} {...halo} pointerEvents="none">
              {t.leakyKey}
            </text>
          )}
        </g>

        {/* ---------- partial dependence panels ---------- */}
        {PANELS.map((key, i) => {
          const col = i % cols
          const row = Math.floor(i / cols)
          const first = col === 0
          const left = first ? PANEL_PAD.left : PANEL_PAD.leftInner
          const originX = col * cellW + left
          const originY = gridTop + row * cellH + PANEL_TITLE
          const w = Math.max(40, cellW - left - PANEL_PAD.right)
          const sc = panelScale(key, w)
          const dep = panelData(data, key)
          const px = (xv: number | string) =>
            key === 'genre' ? (sc as ReturnType<typeof scalePoint<string>>)(xv as string) ?? 0 : (sc as (v: number) => number)(xv as number)
          const pts = dep.x.map((xv, k) => [px(xv), y(dep.y[k] ?? 0)] as const)
          return (
            <Group key={key} left={originX} top={originY}>
              <text x={0} y={-5} fill={color.ink} fontSize={typeScale.tick} fontWeight={600}>
                {t.panel[key]}
              </text>
              {key !== 'genre' && (
                <path d={pts.map(([a, b], k) => `${k === 0 ? 'M' : 'L'}${a},${b}`).join('')} fill="none" stroke={color.inkSecondary} strokeWidth={1.5} />
              )}
              <g fill={color.inkSecondary}>
                {pts.map(([a, b], k) => (
                  <circle key={k} data-mark-id={`${key}-${k}`} cx={a} cy={b} r={key === 'genre' ? 3.5 : 1.8} />
                ))}
              </g>
              {first && (
                <AxisLeft scale={y} numTicks={3} tickFormat={(v) => currencyCompact(Number(v))} {...axisStyle} />
              )}
              {!first && <line x1={0} x2={0} y1={0} y2={plotH} stroke={color.rule} />}
              {key === 'genre' ? (
                <AxisBottom
                  top={plotH}
                  scale={sc as ReturnType<typeof scalePoint<string>>}
                  // Three letters so nine names fit; the tooltip and the table carry the full name.
                  // On a phone the panel is too narrow for all nine, so every other one is named.
                  tickValues={(sc as ReturnType<typeof scalePoint<string>>)
                    .domain()
                    .filter((_, k) => (sc as ReturnType<typeof scalePoint<string>>).step() >= MIN_GENRE_STEP || k % 2 === 0)}
                  tickFormat={(v) => String(v).slice(0, 3)}
                  tickLabelProps={{ ...axisStyle.tickLabelProps, fontSize: 10, textAnchor: 'middle' }}
                  stroke={color.rule}
                  tickStroke={color.rule}
                />
              ) : (
                <AxisBottom
                  top={plotH}
                  scale={sc as ReturnType<typeof scaleLinear<number>>}
                  tickValues={key === 'budget' ? budgetTicks(dep.x as number[], sc as (v: number) => number) : undefined}
                  numTicks={4}
                  tickFormat={(v) => (key === 'budget' ? currencyCompact(Number(v)) : decimal(Number(v), 0))}
                  tickLabelProps={{ ...axisStyle.tickLabelProps, textAnchor: 'middle' }}
                  stroke={color.rule}
                  tickStroke={color.rule}
                />
              )}
              <rect
                width={w}
                height={plotH}
                fill="transparent"
                onMouseMove={(e) => onPanelMove(key, e, originX, originY)}
                onMouseLeave={() => setHover(null)}
              />
            </Group>
          )
        })}
      </svg>
      {hover && (
        <Tooltip top={hover.top} left={hover.left}>
          {hover.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </Tooltip>
      )}
    </>
  )
}

export function View11Drivers({ data, mode, annotate = false }: ViewProps<MlDriversData>) {
  const leaky = new Map(data.importance_leaky.map((i) => [i.family, i.mean]))
  const curves = PANELS.flatMap((key) => {
    const dep = panelData(data, key)
    return dep.x.map((x, i) => ({ key, x, y: dep.y[i] ?? 0 }))
  })
  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <ChartFrame>{(dims) => <View11Chart data={data} mode={mode} annotate={annotate} {...dims} />}</ChartFrame>
      </div>
      <DataTable
        caption={t.table}
        rows={familyRows(data)}
        rowKey={(family) => family}
        columns={[
          { label: t.columns.fact, value: (family) => t.families[family] ?? family },
          {
            label: t.columns.honest,
            value: (family) => decimal(data.importance_honest.find((i) => i.family === family)?.mean ?? 0, 3),
          },
          { label: t.columns.leaky, value: (family) => decimal(leaky.get(family) ?? 0, 3) },
        ]}
      />
      <DataTable
        caption={t.panelsTable}
        rows={curves}
        rowKey={(row, i) => `${row.key}-${i}`}
        columns={[
          { label: t.columns.fact, value: (row) => t.panel[row.key] },
          { label: t.columns.x, value: (row) => (typeof row.x === 'number' && row.key !== 'budget' ? number(row.x) : xText(row.key, row.x)) },
          { label: t.columns.y, value: (row) => currencyCompact(row.y) },
        ]}
      />
    </div>
  )
}
