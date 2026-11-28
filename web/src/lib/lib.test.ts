import { describe, expect, it } from 'vitest'
import { loadFixture } from '@/test/loadFixture'
import {
  summarizeView01,
  summarizeView03,
  view01Encoding,
  view02Encoding,
  view03Encoding,
  view04Encoding,
  view05Encoding,
  VIEW02_MISLEADING_X,
  type Dims,
} from './encodings'
import { currencyCompact, decimal, number, percent } from './format'
import { GENRE_SLOTS, makeGenreColor, OTHER_GRAY } from './theme'
import { columnsToRows } from './useData'

const dims: Dims = { width: 800, height: 500 }

describe('columnsToRows', () => {
  it('rebuilds row objects in order', () => {
    const rows = columnsToRows({ id: [1, 2], title: ['a', 'b'] }, 2, ['id', 'title'])
    expect(rows).toEqual([{ id: 1, title: 'a' }, { id: 2, title: 'b' }])
  })

  it('throws on a short column', () => {
    expect(() => columnsToRows({ id: [1, 2], title: ['a'] }, 2, ['id', 'title'])).toThrow(/title/)
  })

  it('decodes every film in the real view 01 and 05 files', () => {
    const v1 = loadFixture('view01')
    const v5 = loadFixture('view05')
    expect(v1.films).toHaveLength(v1.count)
    expect(v5.films).toHaveLength(v5.count)
    expect(typeof v1.films[0]?.title).toBe('string')
  })
})

describe('format', () => {
  it('formats compact currency', () => {
    expect(currencyCompact(2_787_965_087)).toBe('$2.8B')
    expect(currencyCompact(450_000_000)).toBe('$450M')
  })
  it('formats numbers and percents', () => {
    expect(number(5285)).toBe('5,285')
    expect(percent(0.2956)).toBe('29.6%')
    expect(decimal(0.5328, 2)).toBe('0.53')
  })
})

describe('genre palette', () => {
  it('assigns slots in list order and gray to Other and unknown genres', () => {
    const color = makeGenreColor(['Drama', 'Comedy', 'Other'])
    expect(color('Drama')).toBe(GENRE_SLOTS[0])
    expect(color('Comedy')).toBe(GENRE_SLOTS[1])
    expect(color('Other')).toBe(OTHER_GRAY)
    expect(color('Western')).toBe(OTHER_GRAY)
  })
})

describe('view 01 encoding', () => {
  const s = summarizeView01(loadFixture('view01').films)

  it('honest mode starts both axes at zero and spans the full range', () => {
    const e = view01Encoding('honest', dims, s)
    expect(e.x.domain).toEqual([0, s.budgetMax])
    expect(e.y.domain).toEqual([0, s.revenueMax])
    expect(e.clip).toBe(false)
    expect(e.showBreakEven).toBe(true)
  })

  it('misleading mode truncates both axes and clips instead of removing', () => {
    const e = view01Encoding('misleading', dims, s)
    expect(e.x.domain[0]).toBeGreaterThan(0)
    expect(e.y.domain[0]).toBeGreaterThan(0)
    expect(e.x.domain[1]).toBeLessThan(s.budgetMax)
    expect(e.clip).toBe(true)
  })

  it('maps the y range bottom to top inside the margins', () => {
    const e = view01Encoding('honest', dims, s)
    expect(e.y.range).toEqual([dims.height - e.margin.top - e.margin.bottom, 0])
    expect(e.x.range).toEqual([0, dims.width - e.margin.left - e.margin.right])
  })
})

describe('view 02 encoding', () => {
  const v2 = loadFixture('view02')

  it('honest mode has a zero baseline and the full 0 to 10 range', () => {
    const e = view02Encoding('honest', dims, v2)
    expect(e.y.domain[0]).toBe(0)
    expect(e.x.domain).toEqual([0, 10])
    expect(e.zeroBaseline).toBe(true)
  })

  it('misleading mode zooms x and lifts the baseline above zero', () => {
    const e = view02Encoding('misleading', dims, v2)
    expect(e.x.domain).toEqual(VIEW02_MISLEADING_X)
    expect(e.y.domain[0]).toBeGreaterThan(0)
    expect(e.y.domain[1]).toBeGreaterThanOrEqual(Math.max(...v2.counts))
  })
})

describe('view 03 encoding', () => {
  const s = summarizeView03(loadFixture('view03'))

  it('misleading mode is one stacked panel', () => {
    const e = view03Encoding('misleading', dims, s)
    expect(e.layout).toBe('stacked')
    expect(e.panels).toHaveLength(1)
    expect(e.y.domain).toEqual([0, s.maxStackTotal])
  })

  it('honest mode is one panel per genre with a shared y scale', () => {
    const e = view03Encoding('honest', dims, s)
    expect(e.layout).toBe('multiples')
    expect(e.panels.map((p) => p.genre)).toEqual([...s.genres])
    expect(e.y.domain).toEqual([0, s.maxGenreCount])
  })

  it('uses the same year range in both modes', () => {
    expect(view03Encoding('honest', dims, s).x).toEqual(view03Encoding('misleading', dims, s).x)
  })
})

describe('view 04 encoding', () => {
  it('switches metric and rank key but keeps one x domain', () => {
    const misleading = view04Encoding('misleading', 100)
    const honest = view04Encoding('honest', 100)
    expect(misleading.metric).toBe('revenue')
    expect(honest.metric).toBe('revenue_adj')
    expect(misleading.rankKey).toBe('rank_nominal')
    expect(honest.rankKey).toBe('rank_adjusted')
    expect(honest.x).toEqual(misleading.x)
  })
})

describe('view 05 encoding', () => {
  it('uses a zero-based budget axis and a 0 to 10 rating axis', () => {
    const e = view05Encoding(dims, [{ budget: 10 }, { budget: 40 }])
    expect(e.x.domain).toEqual([0, 40])
    expect(e.y.domain).toEqual([0, 10])
  })
})
