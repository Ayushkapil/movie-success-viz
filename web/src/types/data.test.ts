/**
 * Data contract: each JSON file in public/data matches its TypeScript interface.
 *
 * Each schema below is typed as Schema<Interface>, so the compiler rejects a schema that
 * misses a field or adds one the interface does not have. The test then walks the real
 * JSON against it, so a pipeline change that renames, drops, adds or retypes a field
 * fails here instead of rendering a broken chart.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SOURCES } from '@/lib/useData'
import type {
  DataMap,
  ExtensionRaw,
  Meta,
  MlDriversData,
  MlHitData,
  MlPredictorData,
  MlRevenueRaw,
  View01Raw,
  View02Data,
  View03Data,
  View04Data,
  View05Raw,
  View06Data,
  View09Data,
} from './data'

type Leaf = 'number' | 'string' | 'boolean'

/** The runtime shape of T. Tuples in brackets stop unions of string literals distributing. */
type Schema<T> = [T] extends [number]
  ? 'number'
  : [T] extends [string]
    ? 'string'
    : [T] extends [boolean]
      ? 'boolean'
      : T extends readonly (infer U)[]
        ? { array: Schema<U> }
        : string extends keyof T
          ? { record: Schema<T[keyof T]> }
          : { [K in keyof T]-?: Schema<T[K]> }

type AnySchema = Leaf | { array: AnySchema } | { record: AnySchema } | { [key: string]: AnySchema }

function isWrapper(schema: object, key: 'array' | 'record'): boolean {
  return Object.keys(schema).length === 1 && key in schema
}

/** Every mismatch between value and schema, as "path: problem". */
function mismatches(value: unknown, schema: AnySchema, path = '$'): string[] {
  if (typeof schema === 'string') {
    return typeof value === schema ? [] : [`${path}: expected ${schema}, got ${JSON.stringify(value)}`]
  }
  if (isWrapper(schema, 'array')) {
    if (!Array.isArray(value)) return [`${path}: expected an array`]
    const item = (schema as { array: AnySchema }).array
    return value.flatMap((v, i) => mismatches(v, item, `${path}[${i}]`))
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [`${path}: expected an object`]
  const record = value as Record<string, unknown>
  if (isWrapper(schema, 'record')) {
    const item = (schema as { record: AnySchema }).record
    return Object.entries(record).flatMap(([k, v]) => mismatches(v, item, `${path}.${k}`))
  }
  const fields = schema as Record<string, AnySchema>
  const missing = Object.keys(fields)
    .filter((k) => !(k in record))
    .map((k) => `${path}.${k}: missing`)
  const extra = Object.keys(record)
    .filter((k) => !(k in fields))
    .map((k) => `${path}.${k}: not in the interface`)
  const wrong = Object.keys(fields)
    .filter((k) => k in record)
    .flatMap((k) => mismatches(record[k], fields[k] as AnySchema, `${path}.${k}`))
  return [...missing, ...extra, ...wrong]
}

const N = 'number' as const
const S = 'string' as const
const nums = { array: N }
const strs = { array: S }

const view01: Schema<View01Raw> = {
  count: N,
  downsampled: 'boolean',
  cpi_base_year: N,
  stats: {
    pearson_r_nominal: N,
    r_squared_nominal: N,
    pearson_r_loglog: N,
    r_squared_loglog: N,
    pearson_r_adjusted: N,
    r_squared_adjusted: N,
    pearson_r_loglog_adjusted: N,
    r_squared_loglog_adjusted: N,
    films_lost_money: N,
    share_lost_money: N,
  },
  films: {
    id: nums,
    title: strs,
    year: nums,
    budget: nums,
    revenue: nums,
    budget_adj: nums,
    revenue_adj: nums,
    genre: nums,
  },
  codes: { genre: strs },
}

const view02: Schema<View02Data> = {
  count: N,
  min_vote_count: N,
  bin_width: N,
  bin_edges: nums,
  counts: nums,
  bin_rule: { freedman_diaconis: N, step: N },
  stats: {
    mean: N,
    median: N,
    p5: N,
    p95: N,
    band_low: N,
    band_high: N,
    films_in_band: N,
    share_in_band: N,
  },
}

const view03: Schema<View03Data> = {
  genres: strs,
  year_first: N,
  year_last: N,
  films_per_year: { array: { year: N, films: N } },
  rows: { array: { year: N, genre: S, count: N, share_of_year: N } },
}

const view04: Schema<View04Data> = {
  top_n: N,
  cpi_base_year: N,
  films: {
    array: { id: N, title: S, year: N, revenue: N, revenue_adj: N, rank_nominal: N, rank_adjusted: N },
  },
}

const view05: Schema<View05Raw> = {
  count: N,
  films: {
    id: nums,
    title: strs,
    year: nums,
    genre: strs,
    budget: nums,
    revenue: nums,
    revenue_adj: nums,
    profit: nums,
    roi: nums,
    vote_average: nums,
    vote_count: nums,
  },
}

const B = 'boolean' as const

const view06: Schema<View06Data> = {
  count: N,
  slope: N,
  intercept: N,
  r2: N,
  overall_relative_median: N,
  months: {
    array: {
      month: N,
      count: N,
      revenue_sum: N,
      revenue_adj_sum: N,
      median_revenue_adj: N,
      share_profitable: N,
      relative_median: N,
      relative_p25: N,
      relative_p75: N,
    },
  },
}

const extension: Schema<ExtensionRaw> = {
  count: N,
  min_vote_count: N,
  runtime_min_bin_n: N,
  pearson_runtime_rating: N,
  spearman_logvotes_rating: N,
  runtime_bins: {
    array: { lo: N, hi: N, open_low: B, open_high: B, n: N, mean: N, median: N, p25: N, p75: N, thin: B },
  },
  top_voted: { array: { id: N, title: S, year: N, vote_count: N, vote_average: N, rating_rank: N } },
  films: { id: nums, title: strs, year: nums, genre: nums, runtime: nums, vote_average: nums, vote_count: nums },
  codes: { genre: strs },
}

const view09: Schema<View09Data> = {
  count: N,
  unknown_films: N,
  unknown_share_of_total_adj: N,
  total_revenue_adj: N,
  studios: {
    array: {
      name: S,
      films: N,
      revenue_credited: N,
      revenue_adj_credited: N,
      share_of_total_adj: N,
      median_revenue_adj_per_film: N,
    },
  },
  concentration: { array: { decade: N, films: N, partial: B, top5_share: N, top10_share: N } },
}

const score = { r2: N, mae_log: N, median_abs_pct_error: N }
const pointColumns = { id: nums, title: strs, year: nums, genre: strs, actual: nums, predicted: nums }

const mlRevenue: Schema<MlRevenueRaw> = {
  train_count: N,
  test_count: N,
  metrics: { leaky_train: score, leaky_test: score, honest_train: score, honest_test: score, baseline_test: score },
  misleading_points: pointColumns,
  honest_points: { ...pointColumns, predicted_leaky: nums, predicted_baseline: nums },
}

const importance = { array: { family: S, mean: N, std: N } }

const mlDrivers: Schema<MlDriversData> = {
  importance_honest: importance,
  importance_leaky: importance,
  partial_dependence: {
    budget: { x: nums, y: nums },
    month: { x: nums, y: nums },
    runtime: { x: nums, y: nums },
    year: { x: nums, y: nums },
    genre: { x: strs, y: nums },
  },
}

const surprise = { array: { id: N, title: S, year: N, genre: S, prob_hit: N, roi: N, budget_adj: N, revenue_adj: N } }

const mlHit: Schema<MlHitData> = {
  train_count: N,
  test_count: N,
  hit_roi: N,
  base_rate_train: N,
  base_rate_test: N,
  accuracy_test: N,
  majority_accuracy_test: N,
  roc_auc_test: N,
  brier_test: N,
  calibration: { array: { bin_lo: N, bin_hi: N, mean_predicted: N, observed_rate: N, n: N } },
  surprises: { predicted_hit_but_flopped: surprise, predicted_flop_but_hit: surprise },
}

const mlPredictor: Schema<MlPredictorData> = {
  index_order: strs,
  axes: { budget: nums, genre: strs, month: nums, runtime: nums, major_studio: nums },
  fixed: { year: N, n_companies: N },
  money_unit: N,
  cells: N,
  p10: nums,
  median: nums,
  p90: nums,
  hit_prob: nums,
}

const filmSet = { films: N, used_by: strs, description: S }
const extraStep = { step: S, rows_before: N, rows_after: N, dropped: N }

const meta: Schema<Meta> = {
  dataset: { name: S, author: S, source: S, license: S, file: S },
  dataset_recent: {
    name: S, publisher: S, source: S, api: S, file: S, notice: S, fetched_at: S,
    year_first: N, year_last: N, min_vote_count: N,
  },
  sources: {
    switch_year: N,
    rule: S,
    raw_rows: { kaggle: N, tmdb_api: N },
    films: {
      catalogue: { kaggle: N, tmdb_api: N },
      financial: { kaggle: N, tmdb_api: N },
    },
    votes_refresh: {
      kaggle_films: N, refreshed: N, not_on_tmdb: N, not_fetched: N,
      fetched_first: S, fetched_last: S, rule: S,
    },
  },
  build_timestamp: S,
  latest_release_date: S,
  steps: { array: { branch: S, step: S, rows_before: N, rows_after: N, dropped: N } },
  film_sets: { catalogue: filmSet, financial: filmSet },
  excluded_films: { array: { id: N, title: S, year: N, reason: S } },
  thresholds: {
    suspect_money_threshold: N,
    min_vote_count: N,
    year_min: N,
    year_max: N,
    rating_bin_width: N,
    rating_band: nums,
    genre_top_n: N,
    genre_min_films_per_year: N,
    ranking_top_n: N,
  },
  vote_count_survivors: { catalogue: { record: N }, financial: { record: N } },
  rules: {
    primary_genre: S,
    duplicates: S,
    zero_money: S,
    genre_counting: S,
    inflation: S,
    recent_revenue: S,
    lifetime_gross: S,
    rating_bins: S,
  },
  cpi: {
    series: S,
    description: S,
    publisher: S,
    api: S,
    loaded_from: S,
    base_year: N,
    base_value: N,
    base_year_reason: S,
    recent_years: { array: { year: N, cpi: N, months: N } },
    recent_years_rule: S,
  },
  view03: {
    partial_year_excluded: N,
    partial_year_films: N,
    previous_year_films: N,
    films_in_range: N,
    year_first: N,
    year_last: N,
  },
  outputs: { record: { bytes: N } },
  extension: {
    steps: { array: extraStep },
    thresholds: {
      extension_films_min_vote_count: N,
      runtime_bin_start: N,
      runtime_bin_end: N,
      runtime_bin_width: N,
      runtime_min_bin_n: N,
      top_voted_n: N,
      studio_top_n: N,
      concentration_decades: nums,
      concentration_tops: nums,
    },
    rules: { month_fit: S, month_revenue_sum: S, runtime_bins: S, spearman: S, top_voted_rank: S, studio_split: S },
    outputs: { record: { bytes: N } },
  },
  ml: {
    steps: { array: extraStep },
    split: { train_last_year: N, train_count: N, test_count: N, test_first_year: N, test_last_year: N, rule: S },
    seed: N,
    target: S,
    models: {
      regressor: { type: S, max_iter: N, learning_rate: N, random_state: N },
      classifier: { type: S, random_state: N, label: S },
      quantiles: { type: S, loss: S, quantiles: nums, max_iter: N, learning_rate: N, random_state: N },
      baseline: { type: S, features: strs },
    },
    features: { honest: strs, leaky: strs, top_genres: strs, major_companies: strs, definition: S, major_studio: S, genre: S },
    importance: { method: S },
    partial_dependence: S,
    hit: { threshold_roi: N, flop_roi: N, probability_threshold: N, calibration_bins: N, surprises_n: N },
    predictor: {
      fixed_year: N,
      year_note: S,
      genre_rule: S,
      company_count: S,
      money_unit: N,
      money_note: S,
      quantiles: S,
      quantile_crossings_fixed: N,
    },
    outputs: { record: { bytes: N } },
  },
}

const schemas: { [K in keyof DataMap]: AnySchema } = {
  view01,
  view02,
  view03,
  view04,
  view05,
  view06,
  extension,
  view09,
  mlRevenue,
  mlDrivers,
  mlHit,
  mlPredictor,
  meta,
}

function readRaw(key: keyof DataMap): unknown {
  const path = fileURLToPath(new URL(`../../public/data/${SOURCES[key].file}`, import.meta.url))
  return JSON.parse(readFileSync(path, 'utf-8'))
}

describe('data contract: each JSON file matches its interface', () => {
  for (const key of Object.keys(schemas) as (keyof DataMap)[]) {
    it(`${SOURCES[key].file} has every field, no others, with the right types`, () => {
      expect(mismatches(readRaw(key), schemas[key]).slice(0, 10)).toEqual([])
    })
  }

  it('columnar files have one value per film in every column', () => {
    for (const key of ['view01', 'view05'] as const) {
      const raw = readRaw(key) as { count: number; films: Record<string, unknown[]> }
      for (const [name, column] of Object.entries(raw.films)) {
        expect(column.length, `${key}.films.${name}`).toBe(raw.count)
      }
    }
    const ml = readRaw('mlRevenue') as MlRevenueRaw
    for (const [name, column] of Object.entries(ml.misleading_points)) {
      expect(column.length, `misleading_points.${name}`).toBe(ml.train_count)
    }
    for (const [name, column] of Object.entries(ml.honest_points)) {
      expect(column.length, `honest_points.${name}`).toBe(ml.test_count)
    }
  })

  it('keeps the invariants the interfaces document', () => {
    const v02 = readRaw('view02') as View02Data
    expect(v02.bin_edges.length).toBe(v02.counts.length + 1)
    const v03 = readRaw('view03') as View03Data
    expect(v03.genres.at(-1)).toBe('Other')
    const known = new Set(v03.genres)
    expect(v03.rows.filter((row) => !known.has(row.genre))).toEqual([])
    const m = readRaw('meta') as Meta
    expect(m.thresholds.rating_band).toHaveLength(2)
  })

  it('the schema check catches a missing, extra or retyped field', () => {
    const schema: AnySchema = { a: N, b: { array: S } }
    expect(mismatches({ a: 1, b: ['x'] }, schema)).toEqual([])
    expect(mismatches({ b: ['x'] }, schema)).toEqual(['$.a: missing'])
    expect(mismatches({ a: 1, b: ['x'], c: 2 }, schema)).toEqual(['$.c: not in the interface'])
    expect(mismatches({ a: '1', b: [2] }, schema)).toEqual(['$.a: expected number, got "1"', '$.b[0]: expected string, got 2'])
  })
})
