import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { pickLabels, popularitySummary, ratioDomain, ratioLabel, ratioTicks, runtimeDomain, runtimeSpan, truncate } from '@/lib/extension'
import { loadFixture } from '@/test/loadFixture'
import { View06Chart } from './View06Month'
import { View07Chart } from './View07Runtime'
import { View08Chart } from './View08Popularity'
import { View09Chart } from './View09Studios'

const wide = { width: 900, height: 420 }
const phone = { width: 340, height: 360 }

function markIds(html: string): string[] {
  return [...html.matchAll(/data-mark-id="([^"]*)"/g)].map((m) => m[1] ?? '').sort()
}

describe('view 06 (month)', () => {
  const data = loadFixture('view06')

  it('C3: draws one mark per month in both modes', () => {
    const [a, b] = (['misleading', 'honest'] as const).map((mode) =>
      markIds(renderToStaticMarkup(<View06Chart data={data} mode={mode} {...wide} />)),
    )
    expect(a).toEqual(b)
    expect(a).toEqual(data.months.map((m) => String(m.month)).sort())
  })

  it('renders annotated and on a phone without throwing', () => {
    for (const mode of ['misleading', 'honest'] as const) {
      expect(renderToStaticMarkup(<View06Chart data={data} mode={mode} annotate {...phone} />)).toContain('<svg')
    }
  })

  it('the ratio axis is symmetric around 1 and holds every range', () => {
    const [lo, hi] = ratioDomain(data.months)
    expect(lo * hi).toBeCloseTo(1)
    expect(hi).toBeGreaterThanOrEqual(Math.max(...data.months.map((m) => m.relative_p75)))
    expect(lo).toBeLessThanOrEqual(Math.min(...data.months.map((m) => m.relative_p25)))
    expect(ratioTicks([lo, hi])).toContain(1)
    expect(ratioLabel(0.5)).toBe('0.5x')
  })
})

describe('view 07 (runtime)', () => {
  const data = loadFixture('extension')

  it('draws every group and every film inside the axis', () => {
    const ids = markIds(renderToStaticMarkup(<View07Chart data={data} mode="honest" {...wide} />))
    expect(ids.filter((id) => id.startsWith('bin-'))).toHaveLength(data.runtime_bins.length)
    const [lo, hi] = runtimeDomain(data.runtime_bins)
    const inside = data.films.filter((f) => f.runtime >= lo && f.runtime <= hi).length
    expect(ids.filter((id) => !id.startsWith('bin-'))).toHaveLength(inside)
  })

  it('open-ended groups are drawn across the axis padding', () => {
    const domain = runtimeDomain(data.runtime_bins)
    const first = data.runtime_bins[0]
    const last = data.runtime_bins[data.runtime_bins.length - 1]
    if (!first || !last) throw new Error('no bins')
    expect(runtimeSpan(first, domain)[0]).toBe(domain[0])
    expect(runtimeSpan(last, domain)[1]).toBe(domain[1])
  })

  it('annotation adds a note for each thin group and renders on a phone', () => {
    const html = renderToStaticMarkup(<View07Chart data={data} mode="honest" annotate {...phone} />)
    const thin = data.runtime_bins.filter((bin) => bin.thin).length
    expect(html.split('Only ').length - 1).toBe(thin)
  })
})

describe('view 08 (popularity)', () => {
  const data = loadFixture('extension')

  it('draws every film once', () => {
    const ids = markIds(renderToStaticMarkup(<View08Chart data={data} mode="honest" annotate {...wide} />))
    expect(ids).toHaveLength(data.films.length)
  })

  it('summary reads the rank facts from the data', () => {
    const s = popularitySummary(data)
    expect(s.bestRank).toBe(Math.min(...data.top_voted.map((f) => f.rating_rank)))
    expect(s.topRated.vote_average).toBe(Math.max(...data.films.map((f) => f.vote_average)))
    expect(s.aboveMedian).toBeLessThanOrEqual(s.topCount)
  })

  it('label picking never puts two labels closer than the gap', () => {
    const spots = [10, 12, 30, 31, 60].map((y, i) => ({ film: data.top_voted[i] ?? data.top_voted[0]!, x: 0, y }))
    const chosen = pickLabels(spots, 5, 15)
    expect(chosen.map((c) => c.y)).toEqual([10, 30, 60])
    expect(pickLabels(spots, 2, 15)).toHaveLength(2)
  })
})

describe('view 09 (studios)', () => {
  const data = loadFixture('view09')

  it('draws a bar per studio and two points per decade, wide and stacked', () => {
    for (const dims of [wide, phone]) {
      const ids = markIds(renderToStaticMarkup(<View09Chart data={data} mode="honest" annotate {...dims} />))
      expect(ids).toHaveLength(data.studios.length + data.concentration.length * 2)
    }
  })

  it('truncates long names with ascii dots', () => {
    expect(truncate('Twentieth Century Fox Film Corporation', 16)).toHaveLength(16)
    expect(truncate('Lucasfilm', 16)).toBe('Lucasfilm')
  })
})
