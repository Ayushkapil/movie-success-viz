/**
 * Interfaces matching the JSON files that data/build.py writes to public/data/.
 * Field names mirror the JSON exactly. data/README.md documents each file.
 */

/** A columnar payload: one array per field, all the same length. */
export type Columns<T> = { [K in keyof T]: T[K][] }

/** Columns where the K columns hold indexes into `codes[K]` instead of the text itself. */
export type Coded<T, K extends keyof T & string> = Omit<Columns<T>, K> & { [P in K]: number[] }

/** For each coded column, its values sorted; a film's index points into this list. */
export type Codes<K extends string> = { [P in K]: string[] }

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
  films: Coded<View01Film, 'genre'>
  codes: Codes<'genre'>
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

/** How the bin width was chosen: Freedman-Diaconis, rounded up to a multiple of `step`. */
export interface View02BinRule {
  freedman_diaconis: number
  step: number
}

export interface View02Data {
  count: number
  min_vote_count: number
  bin_width: number
  /** One more edge than counts. */
  bin_edges: number[]
  counts: number[]
  bin_rule: View02BinRule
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

// Beyond the proposal (brief Part F). Views 06 to 09 have no model.

// View 06: release month (financial set)

export interface View06Month {
  month: number
  count: number
  /** Nominal total, the figure as often published. */
  revenue_sum: number
  revenue_adj_sum: number
  median_revenue_adj: number
  share_profitable: number
  /** Revenue relative to what the budget fit predicts, 1 = as expected. */
  relative_median: number
  relative_p25: number
  relative_p75: number
}

export interface View06Data {
  count: number
  /** Least squares of ln(revenue_adj) on ln(budget_adj). */
  slope: number
  intercept: number
  r2: number
  /** Median relative revenue over all films; the fit line sits below the typical film. */
  overall_relative_median: number
  months: View06Month[]
}

// Views 07 and 08: runtime and popularity vs rating (catalogue films with enough votes)

export interface RuntimeBin {
  lo: number
  hi: number
  /** The first bin also holds every shorter film, the last every longer one. */
  open_low: boolean
  open_high: boolean
  n: number
  mean: number
  median: number
  p25: number
  p75: number
  /** Fewer films than runtime_min_bin_n. */
  thin: boolean
}

export interface TopVotedFilm {
  id: number
  title: string
  year: number
  vote_count: number
  vote_average: number
  /** Rank by rating within the extension film set, 1 = highest. */
  rating_rank: number
}

export interface ExtensionFilm {
  id: number
  title: string
  year: number
  genre: string
  runtime: number
  vote_average: number
  vote_count: number
}

export interface ExtensionRaw {
  count: number
  min_vote_count: number
  runtime_min_bin_n: number
  pearson_runtime_rating: number
  spearman_logvotes_rating: number
  runtime_bins: RuntimeBin[]
  top_voted: TopVotedFilm[]
  films: Coded<ExtensionFilm, 'genre'>
  codes: Codes<'genre'>
}

export type ExtensionData = Omit<ExtensionRaw, 'films' | 'codes'> & { films: ExtensionFilm[] }

// View 09: studios (financial set)

export interface Studio {
  name: string
  films: number
  /** Revenue split equally among each film's companies. */
  revenue_credited: number
  revenue_adj_credited: number
  share_of_total_adj: number
  median_revenue_adj_per_film: number
}

export interface StudioDecade {
  decade: number
  films: number
  /** The decade is not complete in the data. */
  partial: boolean
  top5_share: number
  top10_share: number
}

export interface View09Data {
  count: number
  unknown_films: number
  unknown_share_of_total_adj: number
  total_revenue_adj: number
  studios: Studio[]
  concentration: StudioDecade[]
}

// Views 10 to 13: model outputs from data/ml.py. Train on films up to 2010, test after.

export interface ModelScore {
  r2: number
  /** Mean absolute error of ln(revenue_adj). */
  mae_log: number
  median_abs_pct_error: number
}

export interface MisleadingPoint {
  id: number
  title: string
  year: number
  genre: string
  actual: number
  predicted: number
}

export interface HonestPoint extends MisleadingPoint {
  predicted_leaky: number
  predicted_baseline: number
}

export interface MlRevenueRaw {
  train_count: number
  test_count: number
  metrics: {
    leaky_train: ModelScore
    leaky_test: ModelScore
    honest_train: ModelScore
    honest_test: ModelScore
    baseline_test: ModelScore
  }
  /** Training films, scored by the leaky model that saw them. */
  misleading_points: Columns<MisleadingPoint>
  /** Test films, scored by the honest model that never saw them. */
  honest_points: Columns<HonestPoint>
}

export type MlRevenueData = Omit<MlRevenueRaw, 'misleading_points' | 'honest_points'> & {
  misleading_points: MisleadingPoint[]
  honest_points: HonestPoint[]
}

export interface Importance {
  family: string
  mean: number
  std: number
}

export interface Dependence<X> {
  x: X[]
  /** Predicted revenue in CPI-adjusted dollars. */
  y: number[]
}

export interface MlDriversData {
  importance_honest: Importance[]
  importance_leaky: Importance[]
  partial_dependence: {
    budget: Dependence<number>
    month: Dependence<number>
    runtime: Dependence<number>
    year: Dependence<number>
    genre: Dependence<string>
  }
}

export interface CalibrationBin {
  bin_lo: number
  bin_hi: number
  mean_predicted: number
  observed_rate: number
  n: number
}

export interface SurpriseFilm {
  id: number
  title: string
  year: number
  genre: string
  prob_hit: number
  roi: number
  budget_adj: number
  revenue_adj: number
}

export interface MlHitData {
  train_count: number
  test_count: number
  /** A hit earns at least this multiple of its budget. */
  hit_roi: number
  base_rate_train: number
  base_rate_test: number
  accuracy_test: number
  /** Accuracy of always guessing the more common outcome. */
  majority_accuracy_test: number
  roc_auc_test: number
  brier_test: number
  calibration: CalibrationBin[]
  surprises: {
    predicted_hit_but_flopped: SurpriseFilm[]
    predicted_flop_but_hit: SurpriseFilm[]
  }
}

export interface MlPredictorData {
  /** Axis names from slowest to fastest varying in the flat arrays. */
  index_order: string[]
  axes: {
    budget: number[]
    genre: string[]
    month: number[]
    runtime: number[]
    major_studio: number[]
  }
  fixed: { year: number; n_companies: number }
  /** p10, median and p90 are in units of this many CPI-adjusted dollars. */
  money_unit: number
  cells: number
  p10: number[]
  median: number[]
  p90: number[]
  hit_prob: number[]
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

/** Rows or films per source: the Kaggle snapshot and the TMDB API. */
export interface SourceCounts {
  kaggle: number
  tmdb_api: number
}

export interface Meta {
  dataset: { name: string; author: string; source: string; license: string; file: string }
  /** Films from sources.switch_year on, fetched from the TMDB API by data/fetch_tmdb.py. */
  dataset_recent: {
    name: string
    publisher: string
    source: string
    api: string
    file: string
    /** Attribution wording the TMDB API terms require. */
    notice: string
    fetched_at: string
    year_first: number
    year_last: number
    min_vote_count: number
  }
  sources: {
    switch_year: number
    rule: string
    raw_rows: SourceCounts
    films: { catalogue: SourceCounts; financial: SourceCounts }
    /** The Kaggle films' votes, read again from the TMDB API by data/fetch_votes.py. */
    votes_refresh: {
      kaggle_films: number
      refreshed: number
      not_on_tmdb: number
      not_fetched: number
      fetched_first: string
      fetched_last: string
      rule: string
    }
  }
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
    recent_revenue: string
    lifetime_gross: string
    rating_bins: string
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
    /** Years after base_year: the mean of the months published so far. */
    recent_years: { year: number; cpi: number; months: number }[]
    recent_years_rule: string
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
  extension: ExtensionMeta
  ml: MlMeta
}

/** A filter step of the extension or the model split. */
export interface ExtraStep {
  step: string
  rows_before: number
  rows_after: number
  dropped: number
}

export interface ExtensionMeta {
  steps: ExtraStep[]
  thresholds: {
    extension_films_min_vote_count: number
    runtime_bin_start: number
    runtime_bin_end: number
    runtime_bin_width: number
    runtime_min_bin_n: number
    top_voted_n: number
    studio_top_n: number
    concentration_decades: number[]
    concentration_tops: number[]
  }
  rules: {
    month_fit: string
    month_revenue_sum: string
    runtime_bins: string
    spearman: string
    top_voted_rank: string
    studio_split: string
  }
  outputs: Record<string, { bytes: number }>
}

export interface MlMeta {
  steps: ExtraStep[]
  split: {
    train_last_year: number
    train_count: number
    test_count: number
    test_first_year: number
    test_last_year: number
    rule: string
  }
  seed: number
  target: string
  models: {
    regressor: { type: string; max_iter: number; learning_rate: number; random_state: number }
    classifier: { type: string; random_state: number; label: string }
    quantiles: { type: string; loss: string; quantiles: number[]; max_iter: number; learning_rate: number; random_state: number }
    baseline: { type: string; features: string[] }
  }
  features: {
    honest: string[]
    leaky: string[]
    top_genres: string[]
    major_companies: string[]
    definition: string
    major_studio: string
    genre: string
  }
  importance: { method: string }
  partial_dependence: string
  hit: {
    threshold_roi: number
    flop_roi: number
    probability_threshold: number
    calibration_bins: number
    surprises_n: number
  }
  predictor: {
    fixed_year: number
    year_note: string
    genre_rule: string
    company_count: string
    money_unit: number
    money_note: string
    quantiles: string
    quantile_crossings_fixed: number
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
  view06: View06Data
  extension: ExtensionData
  view09: View09Data
  mlRevenue: MlRevenueData
  mlDrivers: MlDriversData
  mlHit: MlHitData
  mlPredictor: MlPredictorData
  meta: Meta
}
