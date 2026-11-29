import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { copy } from '@/content/copy'
import {
  axisLength,
  defaultSelection,
  predictorCell,
  predictorIndex,
  predictorShapeOk,
  PREDICTOR_AXES,
  powerOfTenTicks,
  withAxis,
} from '@/lib/model'
import { loadFixture } from '@/test/loadFixture'
import { View10Chart } from './View10Model'
import { View11Chart } from './View11Drivers'
import { View12Chart } from './View12Hits'
import { View13Chart } from './View13Try'

const dims = { width: 900, height: 560 }

function markIds(html: string): string[] {
  return [...html.matchAll(/data-mark-id="([^"]*)"/g)].map((m) => m[1] ?? '').sort()
}
const sorted = (values: (string | number)[]) => values.map(String).sort()

describe('view 10: the toggle changes which films are scored', () => {
  const data = loadFixture('mlRevenue')
  it('misleading mode draws the training films, honest mode the unseen films', () => {
    const misleading = markIds(renderToStaticMarkup(<View10Chart data={data} mode="misleading" {...dims} />))
    const honest = markIds(renderToStaticMarkup(<View10Chart data={data} mode="honest" {...dims} />))
    expect(misleading).toEqual(sorted(data.misleading_points.map((p) => p.id)))
    expect(honest).toEqual(sorted(data.honest_points.map((p) => p.id)))
  })

  it('has a score readout per mode with the test R2 and the baseline', () => {
    const honest = copy.extension.views.v10.readout(data, 'honest')
    expect(honest.map((r) => r.label).join(' ')).toContain('budget-only')
    expect(copy.extension.views.v10.readout(data, 'misleading')).toHaveLength(2)
  })
})

describe('view 11: importance bars and partial dependence', () => {
  const data = loadFixture('mlDrivers')
  it('draws one bar per honest fact and the four panels', () => {
    const ids = markIds(renderToStaticMarkup(<View11Chart data={data} mode="honest" {...dims} />))
    const bars = ids.filter((id) => id.startsWith('importance-'))
    expect(bars).toEqual(sorted(data.importance_honest.map((i) => `importance-${i.family}`)))
    const pd = data.partial_dependence
    expect(ids.length - bars.length).toBe(pd.budget.x.length + pd.month.x.length + pd.runtime.x.length + pd.genre.x.length)
  })

  it('draws the same marks with the comparison on and fits a phone width', () => {
    const plain = markIds(renderToStaticMarkup(<View11Chart data={data} mode="honest" {...dims} />))
    const noted = markIds(renderToStaticMarkup(<View11Chart data={data} mode="honest" annotate {...dims} />))
    const phone = markIds(renderToStaticMarkup(<View11Chart data={data} mode="honest" width={375} height={560} />))
    expect(noted).toEqual(plain)
    expect(phone).toEqual(plain)
  })
})

describe('view 12: calibration', () => {
  it('draws one dot per probability group', () => {
    const data = loadFixture('mlHit')
    const ids = markIds(renderToStaticMarkup(<View12Chart data={data} mode="honest" {...dims} />))
    expect(ids).toEqual(sorted(data.calibration.map((_, i) => `bin-${i}`)))
  })
})

describe('view 13: predictor grid', () => {
  const data = loadFixture('mlPredictor')

  it('has the layout the helpers assume', () => {
    expect(data.index_order).toEqual(['budget', 'genre', 'month', 'runtime', 'major_studio'])
    const product = PREDICTOR_AXES.reduce((acc, axis) => acc * axisLength(data, axis), 1)
    expect(product).toBe(data.cells)
    expect(predictorShapeOk(data)).toBe(true)
  })

  it('maps a selection to the flat index like a nested loop', () => {
    const a = data.axes
    const sel = { budget: 3, genre: 2, month: 7, runtime: 1, major_studio: 1 }
    const by = (((sel.budget * a.genre.length + sel.genre) * a.month.length + sel.month) * a.runtime.length + sel.runtime) * 2 + sel.major_studio
    expect(predictorIndex(data, sel)).toBe(by)
    expect(predictorIndex(data, { budget: 0, genre: 0, month: 0, runtime: 0, major_studio: 0 })).toBe(0)
    const last = {
      budget: a.budget.length - 1,
      genre: a.genre.length - 1,
      month: a.month.length - 1,
      runtime: a.runtime.length - 1,
      major_studio: 1,
    }
    expect(predictorIndex(data, last)).toBe(data.cells - 1)
  })

  it('reads dollars and keeps low <= middle <= high in every cell', () => {
    const sel = defaultSelection(data)
    const cell = predictorCell(data, sel)
    expect(cell.median).toBe((data.median[predictorIndex(data, sel)] ?? 0) * data.money_unit)
    for (let i = 0; i < data.cells; i += 1) {
      expect(data.p10[i]).toBeLessThanOrEqual(data.median[i] ?? 0)
      expect(data.median[i]).toBeLessThanOrEqual(data.p90[i] ?? 0)
    }
  })

  it('starts from a typical film read from the axes', () => {
    const sel = defaultSelection(data)
    expect(sel.genre).toBe(0)
    expect(sel.major_studio).toBe(0)
    expect(withAxis(sel, 'budget', 2).budget).toBe(2)
  })

  it('draws one range per budget and marks the chosen budget', () => {
    const html = renderToStaticMarkup(<View13Chart data={data} mode="honest" {...dims} />)
    expect(markIds(html)).toEqual(sorted(data.axes.budget.map((_, i) => `range-${i}`)))
    expect(html).toContain(copy.extension.views.v13.budgetMark(data.axes.budget[defaultSelection(data).budget] ?? 0))
  })
})

describe('log ticks', () => {
  it('returns the powers of ten inside a range', () => {
    expect(powerOfTenTicks(500, 20000)).toEqual([1000, 10000])
  })
})
