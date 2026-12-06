import { useEffect, useState } from 'react'
import type {
  Columns,
  DataMap,
  ExtensionData,
  ExtensionFilm,
  ExtensionRaw,
  HonestPoint,
  MisleadingPoint,
  MlRevenueData,
  MlRevenueRaw,
  View01Data,
  View01Film,
  View01Raw,
  View05Data,
  View05Film,
  View05Raw,
} from '@/types/data'

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'ready'; data: T }

/**
 * Turn a columnar payload back into row objects. A column listed in `codes` holds
 * indexes into that list, and each row gets the text instead. Throws if a column is missing or
 * the columns have different lengths, so a broken file fails loudly instead of
 * rendering half a chart.
 */
export function columnsToRows<T extends object>(
  columns: Columns<T> | { [K in keyof T]: unknown[] },
  count: number,
  keys: readonly (keyof T & string)[],
  codes: Partial<Record<keyof T & string, string[]>> = {},
): T[] {
  const cols = columns as Record<string, unknown[]>
  for (const key of keys) {
    const column = cols[key]
    if (!Array.isArray(column)) throw new Error(`column "${key}" is missing`)
    if (column.length !== count) {
      throw new Error(`column "${key}" has ${column.length} values, expected ${count}`)
    }
    const names = codes[key]
    if (names && column.some((v) => typeof v !== 'number' || names[v] === undefined)) {
      throw new Error(`column "${key}" has an index outside its ${names.length} codes`)
    }
  }
  const rows: T[] = []
  for (let i = 0; i < count; i += 1) {
    const row = {} as T
    for (const key of keys) {
      const value = (cols[key] as unknown[])[i]
      const names = codes[key]
      row[key] = (names ? names[value as number] : value) as T[typeof key]
    }
    rows.push(row)
  }
  return rows
}

function expectKeys(raw: unknown, keys: readonly string[], file: string): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error(`${file} is not a JSON object`)
  }
  const record = raw as Record<string, unknown>
  const missing = keys.filter((key) => !(key in record))
  if (missing.length > 0) throw new Error(`${file} is missing ${missing.join(', ')}`)
  return record
}

const VIEW01_COLUMNS = [
  'id', 'title', 'year', 'budget', 'revenue', 'budget_adj', 'revenue_adj', 'genre',
] as const satisfies readonly (keyof View01Film)[]

const VIEW05_COLUMNS = [
  'id', 'title', 'year', 'genre', 'budget', 'revenue', 'revenue_adj', 'profit', 'roi',
  'vote_average', 'vote_count',
] as const satisfies readonly (keyof View05Film)[]

export function decodeView01(raw: unknown): View01Data {
  const { codes, ...r } = expectKeys(raw, ['count', 'downsampled', 'cpi_base_year', 'stats', 'films', 'codes'], 'view01') as unknown as View01Raw
  return { ...r, films: columnsToRows<View01Film>(r.films, r.count, VIEW01_COLUMNS, codes) }
}

export function decodeView05(raw: unknown): View05Data {
  const r = expectKeys(raw, ['count', 'films'], 'view05') as unknown as View05Raw
  return { ...r, films: columnsToRows(r.films, r.count, VIEW05_COLUMNS) }
}

const EXTENSION_COLUMNS = [
  'id', 'title', 'year', 'genre', 'runtime', 'vote_average', 'vote_count',
] as const satisfies readonly (keyof ExtensionFilm)[]

const MISLEADING_COLUMNS = [
  'id', 'title', 'year', 'genre', 'actual', 'predicted',
] as const satisfies readonly (keyof MisleadingPoint)[]

const HONEST_COLUMNS = [
  ...MISLEADING_COLUMNS, 'predicted_leaky', 'predicted_baseline',
] as const satisfies readonly (keyof HonestPoint)[]

export function decodeExtension(raw: unknown): ExtensionData {
  const { codes, ...r } = expectKeys(
    raw,
    ['count', 'min_vote_count', 'runtime_min_bin_n', 'pearson_runtime_rating', 'spearman_logvotes_rating', 'runtime_bins', 'top_voted', 'films', 'codes'],
    'extension',
  ) as unknown as ExtensionRaw
  return { ...r, films: columnsToRows<ExtensionFilm>(r.films, r.count, EXTENSION_COLUMNS, codes) }
}

export function decodeMlRevenue(raw: unknown): MlRevenueData {
  const r = expectKeys(raw, ['train_count', 'test_count', 'metrics', 'misleading_points', 'honest_points'], 'mlRevenue') as unknown as MlRevenueRaw
  return {
    ...r,
    misleading_points: columnsToRows(r.misleading_points, r.train_count, MISLEADING_COLUMNS),
    honest_points: columnsToRows(r.honest_points, r.test_count, HONEST_COLUMNS),
  }
}

function decodeAs<K extends keyof DataMap>(keys: readonly string[], file: string) {
  return (raw: unknown) => expectKeys(raw, keys, file) as unknown as DataMap[K]
}

type Source<K extends keyof DataMap> = { file: string; decode: (raw: unknown) => DataMap[K] }

export const SOURCES: { [K in keyof DataMap]: Source<K> } = {
  view01: { file: 'view01_scatter.json', decode: decodeView01 },
  view02: {
    file: 'view02_ratings.json',
    decode: decodeAs<'view02'>(['count', 'min_vote_count', 'bin_width', 'bin_edges', 'counts', 'bin_rule', 'stats'], 'view02'),
  },
  view03: {
    file: 'view03_genres.json',
    decode: decodeAs<'view03'>(['genres', 'year_first', 'year_last', 'films_per_year', 'rows'], 'view03'),
  },
  view04: {
    file: 'view04_ranking.json',
    decode: decodeAs<'view04'>(['top_n', 'cpi_base_year', 'films'], 'view04'),
  },
  view05: { file: 'view05_films.json', decode: decodeView05 },
  view06: {
    file: 'view06_month.json',
    decode: decodeAs<'view06'>(['count', 'slope', 'intercept', 'r2', 'months'], 'view06'),
  },
  extension: { file: 'extension_films.json', decode: decodeExtension },
  view09: {
    file: 'view09_studios.json',
    decode: decodeAs<'view09'>(['count', 'unknown_films', 'total_revenue_adj', 'studios', 'concentration'], 'view09'),
  },
  mlRevenue: { file: 'ml_revenue.json', decode: decodeMlRevenue },
  mlDrivers: {
    file: 'ml_drivers.json',
    decode: decodeAs<'mlDrivers'>(['importance_honest', 'importance_leaky', 'partial_dependence'], 'mlDrivers'),
  },
  mlHit: {
    file: 'ml_hit.json',
    decode: decodeAs<'mlHit'>(['hit_roi', 'calibration', 'surprises', 'roc_auc_test'], 'mlHit'),
  },
  mlPredictor: {
    file: 'ml_predictor.json',
    decode: decodeAs<'mlPredictor'>(['index_order', 'axes', 'money_unit', 'cells', 'p10', 'median', 'p90', 'hit_prob'], 'mlPredictor'),
  },
  meta: {
    file: 'meta.json',
    decode: decodeAs<'meta'>(['dataset', 'steps', 'film_sets', 'thresholds', 'cpi'], 'meta'),
  },
}

// One request per file for the life of the page, even under StrictMode double effects.
const cache = new Map<keyof DataMap, Promise<unknown>>()

export function loadData<K extends keyof DataMap>(key: K): Promise<DataMap[K]> {
  let pending = cache.get(key) as Promise<DataMap[K]> | undefined
  if (!pending) {
    const source: Source<K> = SOURCES[key]
    pending = fetch(`${import.meta.env.BASE_URL}data/${source.file}`)
      .then((response) => {
        if (!response.ok) throw new Error(`${source.file}: HTTP ${response.status}`)
        return response.json() as Promise<unknown>
      })
      .then(source.decode)
    cache.set(key, pending)
    // Let a failed load be retried on the next mount instead of caching the error.
    pending.catch(() => cache.delete(key))
  }
  return pending
}

/**
 * Typed JSON loader with loading and error states. Nothing is requested until `enabled`
 * turns true, so a section's file loads only as the reader approaches it.
 */
export function useData<K extends keyof DataMap>(key: K, enabled = true): LoadState<DataMap[K]> {
  const [state, setState] = useState<LoadState<DataMap[K]>>({ status: 'loading' })
  useEffect(() => {
    if (!enabled) return
    let live = true
    loadData(key).then(
      (data) => {
        if (live) setState({ status: 'ready', data })
      },
      (error: unknown) => {
        if (live) setState({ status: 'error', error: error instanceof Error ? error.message : String(error) })
      },
    )
    return () => {
      live = false
    }
  }, [key, enabled])
  return state
}
