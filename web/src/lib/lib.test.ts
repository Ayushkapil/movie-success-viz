import { describe, expect, it } from 'vitest'
import { loadFixture } from '@/test/loadFixture'
import {
  summarizeView01,
  summarizeView03,
  VIEW03_COLUMNS,
  VIEW03_TREND_YEARS,
  view03Rising,
  view01Encoding,
  view02Distortion,
  view02Encoding,
  view03Encoding,
  view04Encoding,
  view04Summary,
  view04VisibleBars,
  VIEW04_MIN_ROW,
  VIEW04_VISIBLE_BARS,
  decadeTicks,
  VIEW05_DEFAULT_TOP,
  view05BudgetFloor,
  view05DefaultRules,
  view05Encoding,
  view05Overlap,
  view05Status,
  view05Success,
  view05TinyBudgets,
  type Dims,
} from './encodings'
import { currencyCompact, decimal, multiple, number, percent } from './format'
import { GENRE_SLOTS, makeGenreColor, OTHER_GENRE, OTHER_GRAY } from './theme'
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

  it('maps coded columns back to their names', () => {
    const rows = columnsToRows<{ id: number; genre: string }>({ id: [1, 2, 3], genre: [1, 0, 1] }, 3, ['id', 'genre'], {
      genre: ['Comedy', 'Drama'],
    })
    expect(rows.map((r) => r.genre)).toEqual(['Drama', 'Comedy', 'Drama'])
  })

  it('throws on an index outside the codes', () => {
    expect(() =>
      columnsToRows<{ id: number; genre: string }>({ id: [1], genre: [2] }, 1, ['id', 'genre'], { genre: ['Comedy', 'Drama'] }),
    ).toThrow(/genre/)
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
    expect(multiple(3.24)).toBe('3.2x')
    expect(multiple(12890.4, 0)).toBe('12,890x')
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
  const films = loadFixture('view01').films
  const s = summarizeView01(films)

  it('honest mode starts both axes at zero, in inflation-adjusted dollars', () => {
    const e = view01Encoding('honest', dims, s)
    expect(e.fields).toEqual({ x: 'budget_adj', y: 'revenue_adj' })
    expect(e.x.domain).toEqual([0, Math.max(...films.map((f) => f.budget_adj))])
    expect(e.y.domain).toEqual([0, Math.max(...films.map((f) => f.revenue_adj))])
    expect(e.clip).toBe(false)
    expect(e.showBreakEven).toBe(true)
  })

  it('honest log scale covers every film on whole powers of ten', () => {
    const e = view01Encoding('honest', dims, s, 'log')
    expect(e.scale).toBe('log')
    for (const [lo, hi] of [e.x.domain, e.y.domain]) {
      expect(Number.isInteger(Math.log10(lo))).toBe(true)
      expect(Number.isInteger(Math.log10(hi))).toBe(true)
    }
    expect(e.x.domain[0]).toBeLessThanOrEqual(s.budgetAdj[0])
    expect(e.y.domain[1]).toBeGreaterThanOrEqual(s.revenueAdj[1])
  })

  it('misleading mode is a nominal, linear window that clips instead of removing', () => {
    const e = view01Encoding('misleading', dims, s, 'log')
    expect(e.fields).toEqual({ x: 'budget', y: 'revenue' })
    expect(e.scale).toBe('linear')
    expect(e.x.domain).toEqual(s.budgetWindow)
    expect(e.y.domain).toEqual(s.revenueWindow)
    expect(e.clip).toBe(true)
  })

  it('the misleading window truncates both axes at both ends and keeps most films', () => {
    const budgets = films.map((f) => f.budget)
    const revenues = films.map((f) => f.revenue)
    expect(s.budgetWindow[0]).toBeGreaterThan(Math.min(...budgets))
    expect(s.budgetWindow[1]).toBeLessThan(Math.max(...budgets))
    expect(s.revenueWindow[0]).toBeGreaterThan(Math.min(...revenues))
    expect(s.revenueWindow[1]).toBeLessThan(Math.max(...revenues))
    const [[xLo, xHi], [yLo, yHi]] = [s.budgetWindow, s.revenueWindow]
    const inside = films.filter((f) => f.budget >= xLo && f.budget <= xHi && f.revenue >= yLo && f.revenue <= yHi)
    expect(inside.length / films.length).toBeGreaterThan(0.8)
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
    expect(e.x.domain).toEqual([Math.round(v2.stats.p5), Math.round(v2.stats.p95)])
    expect(e.y.domain[0]).toBeGreaterThan(0)
    expect(e.y.domain[1]).toBeGreaterThanOrEqual(Math.max(...v2.counts))
  })

  it('reports how much the lifted baseline exaggerates the visible bars', () => {
    const d = view02Distortion(v2)
    expect(d.baseline).toBeGreaterThan(0)
    expect(d.drawn).toBeGreaterThan(d.real)
    expect(d.real).toBeGreaterThan(1)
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

  it('share measure shares one y scale up to the largest share', () => {
    const e = view03Encoding('honest', dims, s, 'share')
    expect(e.y.domain).toEqual([0, s.maxGenreShare])
    expect(s.maxGenreShare).toBeLessThanOrEqual(1)
  })

  it('keeps every panel inside the chart, with axis labels only on the outer edges', () => {
    const e = view03Encoding('honest', dims, s)
    for (const p of e.panels) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x + p.width).toBeLessThanOrEqual(dims.width)
      expect(p.y + p.height).toBeLessThanOrEqual(dims.height)
    }
    expect(e.panels.filter((p) => p.leftEdge)).toHaveLength(Math.ceil(s.genres.length / VIEW03_COLUMNS))
    expect(e.panels.filter((p) => p.bottomEdge)).toHaveLength(VIEW03_COLUMNS)
  })

  it('picks the annotated genre by the largest rise in share, never Other', () => {
    const data = loadFixture('view03')
    const r = view03Rising(data, OTHER_GENRE)
    expect(r.genre).not.toBe(OTHER_GENRE)
    expect(r.late.share).toBeGreaterThan(r.early.share)
    expect(r.early.from).toBe(data.year_first)
    expect(r.late.to).toBe(data.year_last)
    expect(r.late.from - r.early.from).toBe(data.year_last - data.year_first - VIEW03_TREND_YEARS + 1)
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

describe('view 04 visible bars', () => {
  it('shows the full list when there is room and fewer, never under five, when there is not', () => {
    expect(view04VisibleBars(Infinity)).toBe(VIEW04_VISIBLE_BARS)
    expect(view04VisibleBars(VIEW04_VISIBLE_BARS * VIEW04_MIN_ROW)).toBe(VIEW04_VISIBLE_BARS)
    expect(view04VisibleBars(10 * VIEW04_MIN_ROW + 5)).toBe(10)
    expect(view04VisibleBars(1)).toBe(5)
  })
})

describe('view 04 summary', () => {
  const data = loadFixture('view04')
  const s = view04Summary(data)

  it('reads both leaders from the ranks', () => {
    expect(s.nominalLeader.rank_nominal).toBe(1)
    expect(s.adjustedLeader.rank_adjusted).toBe(1)
  })

  it('spans the years of the visible nominal list', () => {
    const shown = data.films.filter((f) => f.rank_nominal <= VIEW04_VISIBLE_BARS)
    expect(s.nominalYears.films).toBe(shown.length)
    for (const f of shown) {
      expect(f.year).toBeGreaterThanOrEqual(s.nominalYears.from)
      expect(f.year).toBeLessThanOrEqual(s.nominalYears.to)
    }
  })

  it('takes the CPI factor from the oldest film', () => {
    expect(s.oldest.year).toBe(Math.min(...data.films.map((f) => f.year)))
    expect(s.oldest.factor).toBeGreaterThan(1)
  })
})

describe('view 05 encoding', () => {
  it('puts budget on whole decades and rating on 0 to 10', () => {
    const e = view05Encoding(dims, [{ budget: 2_500 }, { budget: 380_000_000 }])
    expect(e.x.domain).toEqual([1_000, 1_000_000_000])
    expect(e.y.domain).toEqual([0, 10])
  })

  it('thins decade ticks when space is short', () => {
    expect(decadeTicks([1_000, 1_000_000_000], 600)).toHaveLength(7)
    expect(decadeTicks([1_000, 1_000_000_000], 200)).toEqual([1_000, 100_000, 10_000_000, 1_000_000_000])
  })
})

describe('view 05 success rules', () => {
  const { films } = loadFixture('view05')
  const minVotes = loadFixture('meta').thresholds.min_vote_count
  const defaults = view05DefaultRules(films, minVotes)

  it('takes the ROI floor from the budget percentile', () => {
    const floor = view05BudgetFloor(films, 0.1)
    const under = films.filter((f) => f.budget < floor).length
    expect(under / films.length).toBeLessThanOrEqual(0.1)
    expect(view05BudgetFloor(films, 0)).toBe(Math.min(...films.map((f) => f.budget)))
  })

  it('keeps the top share of eligible films, ties included', () => {
    for (const rules of defaults) {
      const r = view05Success(films, rules)
      expect(r.ids.size).toBeGreaterThanOrEqual(Math.ceil(VIEW05_DEFAULT_TOP * r.eligible))
      expect(r.ranked.every((f) => f[rules.metric] >= r.cutoff)).toBe(true)
      for (let i = 1; i < r.ranked.length; i += 1) {
        expect(r.ranked[i - 1]![rules.metric]).toBeGreaterThanOrEqual(r.ranked[i]![rules.metric])
      }
    }
  })

  it('applies the budget floor to ROI and the vote floor to rating only', () => {
    const [revenue, , , roi, rating] = defaults
    expect(view05Success(films, revenue!).eligible).toBe(films.length)
    expect(view05Success(films, roi!).eligible).toBe(films.filter((f) => f.budget >= roi!.minBudget).length)
    expect(view05Success(films, rating!).eligible).toBe(films.filter((f) => f.vote_count >= minVotes).length)
    const tiny = films.find((f) => f.budget < roi!.minBudget)!
    expect(view05Status(tiny, roi!, 0)).toBe('budget')
    expect(view05Status(tiny, revenue!, 0)).toBe('successful')
  })

  it('counts far fewer films under all five definitions than under any one', () => {
    const o = view05Overlap(films, minVotes)
    const sets = defaults.map((rules) => view05Success(films, rules).ids)
    expect(o.any).toBe(new Set(sets.flatMap((s) => [...s])).size)
    expect(o.all).toBe([...sets[0]!].filter((id) => sets.every((s) => s.has(id))).length)
    expect(o.all).toBeLessThan(o.any)
  })

  it('names what the ROI floor leaves out', () => {
    const floor = defaults[3]!.minBudget
    const tiny = view05TinyBudgets(films, floor, minVotes)
    const under = films.filter((f) => f.budget < floor)
    expect(tiny.excluded).toBe(under.length)
    expect(tiny.leader?.roi).toBe(Math.max(...under.map((f) => f.roi)))
    expect(tiny.doubtful?.vote_count).toBeLessThan(minVotes)
    expect(view05TinyBudgets(films, 0, minVotes)).toEqual({ excluded: 0, leader: undefined, doubtful: undefined })
  })
})
