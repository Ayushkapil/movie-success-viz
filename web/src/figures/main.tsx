/**
 * Static figure export (figures.html?view=view01&mode=honest), used by scripts/export-figures.mjs.
 *
 * Draws one view at a fixed poster size with the site's own chart components, data and CSS:
 * a header (kicker, title, mode, legend), the chart, and a source line. For views drawn in
 * SVG it also composes the three parts into one standalone SVG, with every CSS variable
 * replaced by its value, and leaves it in <script id="svg-out"> for the export script.
 */
import { StrictMode, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { legendGenres } from '@/components/GenreLegend'
import { copy } from '@/content/copy'
import { VIEW05_DEFAULT_BUDGET_PERCENTILE, VIEW05_DEFAULT_TOP, view05BudgetFloor, view05Success, type Mode, type View05Rules } from '@/lib/encodings'
import { color, coloredGenres, GenreColorContext, GenreListContext, makeGenreColor } from '@/lib/theme'
import { loadData } from '@/lib/useData'
import type { Meta, View03Data } from '@/types/data'
import { View01Chart } from '@/views/View01BudgetRevenue'
import { View02Chart } from '@/views/View02Ratings'
import { View03Chart } from '@/views/View03Genres'
import { View04Chart } from '@/views/View04Ranking'
import { View05Chart } from '@/views/View05Success'
import { View06Chart } from '@/views/View06Month'
import { View07Chart } from '@/views/View07Runtime'
import { View08Chart } from '@/views/View08Popularity'
import { View09Chart } from '@/views/View09Studios'
import { View10Chart } from '@/views/View10Model'
import { View11Chart } from '@/views/View11Drivers'
import { View12Chart } from '@/views/View12Hits'
import { View13Chart } from '@/views/View13Try'
import '../index.css'

const FIG = { width: 1200, height: 760, pad: 24, header: 112, footer: 48 } as const
const CHART = { width: FIG.width - 2 * FIG.pad, height: FIG.height - FIG.header - FIG.footer }
const LEGEND = { size: 13, swatch: 5, gap: 6, spacing: 18 } as const

/** Kicker and title for the header: views 06 to 13 keep their copy under copy.extension. */
const HEADINGS = {
  view01: copy.views.v01,
  view02: copy.views.v02,
  view03: copy.views.v03,
  view04: copy.views.v04,
  view05: copy.views.v05,
  view06: copy.extension.views.v06,
  view07: copy.extension.views.v07,
  view08: copy.extension.views.v08,
  view09: copy.extension.views.v09,
  view10: copy.extension.views.v10,
  view11: copy.extension.views.v11,
  view12: copy.extension.views.v12,
  view13: copy.extension.views.v13,
} as const satisfies Record<string, { kicker: string; title: string }>
type ViewKey = keyof typeof HEADINGS

interface LegendItem {
  label: string
  fill: string
}

interface Parts {
  meta: Meta
  v03: View03Data
  /** Null for the views with a single honest design (05, 07, 08, 09, 11, 12, 13). */
  modeLabel: string | null
  legend: LegendItem[]
  chart: ReactNode
  /** View 04 is drawn in HTML, so it exports as PNG only. */
  svg: boolean
}

function genreLegend(v03: View03Data): LegendItem[] {
  const colorOf = makeGenreColor(v03.genres)
  return legendGenres(coloredGenres(v03.genres)).map((genre) => ({ label: genre, fill: colorOf(genre) }))
}

async function loadParts(view: ViewKey, mode: Mode): Promise<Parts> {
  const [meta, v03] = await Promise.all([loadData('meta'), loadData('view03')])
  const base = { meta, v03, modeLabel: copy.modes[mode], legend: [] as LegendItem[], svg: true }
  switch (view) {
    case 'view01': {
      const data = await loadData('view01')
      return { ...base, legend: genreLegend(v03), chart: <View01Chart data={data} mode={mode} {...CHART} /> }
    }
    case 'view02': {
      const data = await loadData('view02')
      return { ...base, chart: <View02Chart data={data} mode={mode} {...CHART} /> }
    }
    case 'view03':
      return { ...base, legend: genreLegend(v03), chart: <View03Chart data={v03} mode={mode} {...CHART} /> }
    case 'view04': {
      const data = await loadData('view04')
      return { ...base, svg: false, chart: <View04Chart data={data} mode={mode} {...CHART} /> }
    }
    case 'view05': {
      // The section's defaults: top share by revenue, budget floor and vote threshold.
      const data = await loadData('view05')
      const t = copy.views.v05
      const baseYear = meta.cpi.base_year
      const rules: View05Rules = {
        metric: 'revenue',
        top: VIEW05_DEFAULT_TOP,
        minBudget: view05BudgetFloor(data.films, VIEW05_DEFAULT_BUDGET_PERCENTILE),
        minVotes: meta.thresholds.min_vote_count,
      }
      const result = view05Success(data.films, rules)
      return {
        ...base,
        modeLabel: null,
        legend: [
          { label: copy.figures.v05Passes(t.controls.topValue(rules.top), t.metric(rules.metric, baseYear)), fill: color.accent },
          { label: copy.figures.v05Rest, fill: color.inkMuted },
        ],
        chart: <View05Chart data={data} mode="honest" rules={rules} result={result} baseYear={baseYear} {...CHART} />,
      }
    }
    // Views 06 to 13 label their own marks, so they need no legend. 06 and 10 have two modes.
    case 'view06': {
      const data = await loadData('view06')
      return { ...base, chart: <View06Chart data={data} mode={mode} {...CHART} /> }
    }
    case 'view07': {
      const data = await loadData('extension')
      return { ...base, modeLabel: null, chart: <View07Chart data={data} mode="honest" {...CHART} /> }
    }
    case 'view08': {
      const data = await loadData('extension')
      return { ...base, modeLabel: null, chart: <View08Chart data={data} mode="honest" {...CHART} /> }
    }
    case 'view09': {
      const data = await loadData('view09')
      return { ...base, modeLabel: null, chart: <View09Chart data={data} mode="honest" {...CHART} /> }
    }
    case 'view10': {
      const data = await loadData('mlRevenue')
      return { ...base, chart: <View10Chart data={data} mode={mode} {...CHART} /> }
    }
    case 'view11': {
      const data = await loadData('mlDrivers')
      return { ...base, modeLabel: null, chart: <View11Chart data={data} mode="honest" {...CHART} /> }
    }
    case 'view12': {
      const data = await loadData('mlHit')
      return { ...base, modeLabel: null, chart: <View12Chart data={data} mode="honest" {...CHART} /> }
    }
    case 'view13': {
      // The typical film, as the section opens.
      const data = await loadData('mlPredictor')
      return { ...base, modeLabel: null, chart: <View13Chart data={data} mode="honest" {...CHART} /> }
    }
  }
}

function cssVar(name: string): string {
  // Quotes in font stacks become single quotes so they sit inside double-quoted attributes.
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim().replaceAll('"', "'")
}

/** Header, chart and footer as one standalone SVG with CSS variables resolved. */
function composeSvg(parts: SVGSVGElement[]): string {
  const ns = 'http://www.w3.org/2000/svg'
  const root = document.createElementNS(ns, 'svg')
  root.setAttribute('xmlns', ns)
  root.setAttribute('width', String(FIG.width))
  root.setAttribute('height', String(FIG.height))
  root.setAttribute('viewBox', `0 0 ${FIG.width} ${FIG.height}`)
  const style = document.createElementNS(ns, 'style')
  style.textContent = 'text { font-family: var(--font-sans); font-variant-numeric: tabular-nums; }'
  const background = document.createElementNS(ns, 'rect')
  background.setAttribute('width', '100%')
  background.setAttribute('height', '100%')
  background.setAttribute('fill', 'var(--color-surface)')
  root.append(style, background)
  for (const part of parts) {
    const clone = part.cloneNode(true) as SVGSVGElement
    const box = part.getBoundingClientRect()
    clone.setAttribute('x', String(box.left))
    clone.setAttribute('y', String(box.top))
    clone.removeAttribute('id')
    clone.removeAttribute('class')
    root.append(clone)
  }
  return new XMLSerializer().serializeToString(root).replace(/var\(--([\w-]+)\)/g, (_, name: string) => cssVar(name))
}

function Legend({ items, y }: { items: LegendItem[]; y: number }) {
  // Lay the entries out in one row by measuring each label in the chart font.
  const [widths, setWidths] = useState<number[] | null>(null)
  useLayoutEffect(() => {
    const ctx = document.createElement('canvas').getContext('2d')
    if (!ctx) return
    ctx.font = `${LEGEND.size}px ${cssVar('font-sans')}`
    setWidths(items.map((item) => ctx.measureText(item.label).width))
  }, [items])
  if (!widths) return null
  let x = FIG.pad
  return (
    <g fontSize={LEGEND.size} fill={color.inkSecondary}>
      {items.map((item, i) => {
        const left = x
        x += LEGEND.swatch * 2 + LEGEND.gap + (widths[i] ?? 0) + LEGEND.spacing
        return (
          <g key={item.label} transform={`translate(${left}, ${y})`}>
            <circle cx={LEGEND.swatch} cy={-LEGEND.size / 3} r={LEGEND.swatch} fill={item.fill} />
            <text x={LEGEND.swatch * 2 + LEGEND.gap}>{item.label}</text>
          </g>
        )
      })}
    </g>
  )
}

function Figure({ view, mode }: { view: ViewKey; mode: Mode }) {
  const [parts, setParts] = useState<Parts | null>(null)
  const [error, setError] = useState<string | null>(null)
  const header = useRef<SVGSVGElement>(null)
  const chart = useRef<HTMLDivElement>(null)
  const footer = useRef<SVGSVGElement>(null)

  useEffect(() => {
    loadParts(view, mode).then(setParts, (e: unknown) => setError(String(e)))
  }, [view, mode])

  useEffect(() => {
    if (!parts || !parts.svg) return
    // One frame after the legend has measured itself and the chart has drawn.
    const frame = requestAnimationFrame(() => {
      const chartSvg = chart.current?.querySelector<SVGSVGElement>('svg[role="img"]')
      if (!header.current || !chartSvg || !footer.current) return
      let out = document.getElementById('svg-out')
      if (!out) {
        out = document.createElement('script')
        out.setAttribute('type', 'text/plain')
        out.id = 'svg-out'
        document.body.append(out)
      }
      out.textContent = composeSvg([header.current, chartSvg, footer.current])
    })
    return () => cancelAnimationFrame(frame)
  })

  if (error) return <p>{error}</p>
  if (!parts) return null
  const t = HEADINGS[view]
  return (
    <GenreColorContext.Provider value={makeGenreColor(parts.v03.genres)}>
      <GenreListContext.Provider value={coloredGenres(parts.v03.genres)}>
        <div className="relative overflow-hidden bg-surface" style={{ width: FIG.width, height: FIG.height }}>
          <svg ref={header} width={FIG.width} height={FIG.header} className="absolute top-0 left-0">
            <text x={FIG.pad} y={32} fontSize={14}>
              {/* The view number as on the page: the heading face, muted, not the accent. */}
              <tspan fill={color.inkMuted} fontSize={18} style={{ fontFamily: 'var(--font-serif)' }}>
                {t.kicker}
              </tspan>
              {parts.modeLabel && <tspan dx={10} fill={color.inkSecondary}>{parts.modeLabel}</tspan>}
            </text>
            <text x={FIG.pad} y={68} fontSize={30} fill={color.ink} style={{ fontFamily: 'var(--font-serif)' }}>
              {t.title}
            </text>
            <Legend items={parts.legend} y={100} />
          </svg>
          <div ref={chart} className="absolute" style={{ left: FIG.pad, top: FIG.header, ...CHART }}>
            {parts.chart}
          </div>
          <svg ref={footer} width={FIG.width} height={FIG.footer} className="absolute bottom-0 left-0">
            <text x={FIG.pad} y={20} fontSize={12} fill={color.inkMuted}>
              {copy.figures.source(copy.site.title, parts.meta)}
            </text>
            <text x={FIG.pad} y={38} fontSize={12} fill={color.inkMuted}>
              {parts.meta.dataset_recent.notice}
            </text>
          </svg>
        </div>
      </GenreListContext.Provider>
    </GenreColorContext.Provider>
  )
}

const params = new URLSearchParams(window.location.search)
const view = (params.get('view') ?? 'view01') as ViewKey
const mode = (params.get('mode') ?? 'honest') as Mode
const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <Figure view={view} mode={mode} />
  </StrictMode>,
)
