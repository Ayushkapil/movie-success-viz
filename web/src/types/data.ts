/**
 * Interfaces matching the JSON files that data/build.py writes to public/data/.
 * Field names mirror the JSON exactly. data/README.md documents each file.
 */

/** A columnar payload: one array per field, all the same length. */
export type Columns<T> = { [K in keyof T]: T[K][] }

// View 01: budget vs revenue scatter (financial set)

export interface View01Stats {
  pearson_r_nominal: number
  r_squared_nominal: number
  pearson_r_loglog: number
  r_squared_loglog: number
  /** Same, on inflation-adjusted budget and revenue (what honest mode plots). */
  pearson_r_adjusted: number
  r_squared_adjusted: number
  pearson_r_loglog_adjusted: number
  r_squared_loglog_adjusted: number
  films_lost_money: number
  share_lost_money: number
}

export interface View01Film {
  id: number
  title: string
  year: number
  budget: number
  revenue: number
  budget_adj: number
  revenue_adj: number
  genre: string
}

export interface View01Raw {
  count: number
  downsampled: boolean
  /** Year the *_adj columns are expressed in. */
  cpi_base_year: number
  stats: View01Stats
  films: Columns<View01Film>
}

export interface View01Data {
  count: number
  downsampled: boolean
  cpi_base_year: number
  stats: View01Stats
  films: View01Film[]
}

// View 02: ratings histogram (catalogue films with enough votes)

export interface View02Stats {
  mean: number
  median: number
  p5: number
  p95: number
  band_low: number
  band_high: number
  films_in_band: number
  share_in_band: number
}

export interface View02Data {
  count: number
  min_vote_count: number
  bin_width: number
  /** One more edge than counts. */
  bin_edges: number[]
  counts: number[]
  stats: View02Stats
}

// View 03: genres over time (catalogue)

export interface View03Row {
  year: number
  genre: string
  count: number
  share_of_year: number
}

export interface View03Data {
  /** Top genres by total count, then "Other" last. */
  genres: string[]
  year_first: number
  year_last: number
  films_per_year: { year: number; films: number }[]
  rows: View03Row[]
}

// View 04: nominal vs inflation-adjusted ranking (financial set)

export interface View04Film {
  id: number
  title: string
  year: number
  revenue: number
  revenue_adj: number
  rank_nominal: number
  rank_adjusted: number
}

export interface View04Data {
  top_n: number
  cpi_base_year: number
  /** Union of the nominal and adjusted top lists. */
  films: View04Film[]
}

// View 05: user-defined success (financial set)

export interface View05Film {
  id: number
  title: string
  year: number
  genre: string
  budget: number
  revenue: number
  revenue_adj: number
  profit: number
  roi: number
  vote_average: number
  vote_count: number
}

export interface View05Raw {
  count: number
  films: Columns<View05Film>
}

export interface View05Data {
  count: number
  films: View05Film[]
}

// meta.json

export interface PipelineStep {
  branch: 'shared' | 'catalogue' | 'financial'
  step: string
  rows_before: number
  rows_after: number
  dropped: number
}

export interface FilmSet {
  films: number
  used_by: string[]
  description: string
}

export interface ExcludedFilm {
  id: number
  title: string
  year: number
  reason: string
}

export interface Meta {
  dataset: { name: string; author: string; source: string; license: string; file: string }
  build_timestamp: string
  latest_release_date: string
  steps: PipelineStep[]
  film_sets: { catalogue: FilmSet; financial: FilmSet }
  excluded_films: ExcludedFilm[]
  thresholds: {
    suspect_money_threshold: number
    min_vote_count: number
    year_min: number
    year_max: number
    rating_bin_width: number
    rating_band: [number, number]
    genre_top_n: number
    genre_min_films_per_year: number
    ranking_top_n: number
  }
  /** Films left at each minimum vote count, keyed by the count as a string. */
  vote_count_survivors: {
    catalogue: Record<string, number>
    financial: Record<string, number>
  }
  rules: {
    primary_genre: string
    duplicates: string
    zero_money: string
    genre_counting: string
    inflation: string
    lifetime_gross: string
  }
  cpi: {
    series: string
    description: string
    publisher: string
    api: string
    loaded_from: string
    base_year: number
    base_value: number
    base_year_reason: string
  }
  view03: {
    partial_year_excluded: number
    partial_year_films: number
    previous_year_films: number
    films_in_range: number
    year_first: number
    year_last: number
  }
  outputs: Record<string, { bytes: number }>
}

/** Everything the page loads, keyed by the name the loader uses. */
export interface DataMap {
  view01: View01Data
  view02: View02Data
  view03: View03Data
  view04: View04Data
  view05: View05Data
  meta: Meta
}
