import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Mode } from '@/lib/encodings'
import { loadFixture } from '@/test/loadFixture'
import { View01Chart } from './View01BudgetRevenue'
import { View02Chart } from './View02Ratings'
import { View03Chart } from './View03Genres'
import { orderView04, View04Chart } from './View04Ranking'
import { View05Chart } from './View05Success'

/**
 * C3, "same data, different encoding": switching mode must never add or drop a mark.
 * Each chart is rendered in both modes and its set of data-mark-id values compared.
 */
const dims = { width: 900, height: 560 }
const modes: Mode[] = ['misleading', 'honest']

function markIds(html: string): string[] {
  return [...html.matchAll(/data-mark-id="([^"]*)"/g)].map((m) => m[1] ?? '').sort()
}

function idsByMode(render: (mode: Mode) => React.ReactElement): [string[], string[]] {
  const [a, b] = modes.map((mode) => markIds(renderToStaticMarkup(render(mode))))
  return [a ?? [], b ?? []]
}

const sorted = (values: (string | number)[]) => values.map(String).sort()

describe('C3: identical marks in both modes', () => {
  it('view 01 draws every film in both modes', () => {
    const data = loadFixture('view01')
    const [misleading, honest] = idsByMode((mode) => <View01Chart data={data} mode={mode} {...dims} />)
    expect(misleading).toEqual(honest)
    expect(misleading).toEqual(sorted(data.films.map((f) => f.id)))
  })

  it('view 01 keeps every film on the log scale and with the annotation on', () => {
    const data = loadFixture('view01')
    const [misleading, honestLog] = idsByMode((mode) => (
      <View01Chart data={data} mode={mode} annotate scale={mode === 'honest' ? 'log' : 'linear'} {...dims} />
    ))
    expect(honestLog).toEqual(misleading)
    expect(honestLog).toEqual(sorted(data.films.map((f) => f.id)))
  })

  it('view 02 draws every bin in both modes', () => {
    const data = loadFixture('view02')
    const [misleading, honest] = idsByMode((mode) => <View02Chart data={data} mode={mode} {...dims} />)
    expect(misleading).toEqual(honest)
    expect(misleading).toEqual(sorted(data.counts.map((_, i) => i)))
  })

  it('view 03 draws every genre in both modes', () => {
    const data = loadFixture('view03')
    const [misleading, honest] = idsByMode((mode) => <View03Chart data={data} mode={mode} {...dims} />)
    expect(misleading).toEqual(honest)
    expect(misleading).toEqual(sorted(data.genres))
  })

  it('view 04 keeps every film in both modes', () => {
    const data = loadFixture('view04')
    const [misleading, honest] = idsByMode((mode) => <View04Chart data={data} mode={mode} {...dims} />)
    expect(misleading).toEqual(honest)
    expect(misleading).toEqual(sorted(data.films.map((f) => f.id)))
  })

  it('view 05 draws every film', () => {
    const data = loadFixture('view05')
    const [a, b] = idsByMode((mode) => <View05Chart data={data} mode={mode} {...dims} />)
    expect(a).toEqual(b)
    expect(a).toEqual(sorted(data.films.map((f) => f.id)))
  })
})

describe('orderView04', () => {
  it('reorders by rank without changing the set of films', () => {
    const { films } = loadFixture('view04')
    const nominal = orderView04(films, 'rank_nominal')
    const adjusted = orderView04(films, 'rank_adjusted')
    expect(nominal.map((f) => f.rank_nominal)).toEqual([...films.map((f) => f.rank_nominal)].sort((a, b) => a - b))
    expect(sorted(adjusted.map((f) => f.id))).toEqual(sorted(films.map((f) => f.id)))
    expect(adjusted[0]?.rank_adjusted).toBe(1)
  })
})
