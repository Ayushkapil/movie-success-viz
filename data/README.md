# Data pipeline

Offline Python pipeline that turns the raw Kaggle and TMDB API files into small, validated JSON files
in `web/public/data/`. The browser never loads the raw dataset.

## Requirements

- Python 3.11 or newer (developed on 3.11.5)
- pandas and scikit-learn, pinned in `requirements.txt` (numpy and scipy come with them)
- Network access on the first run only, to download CPI-U from the BLS API

## Setup

From the repo root:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r data/requirements.txt
```

Run the scripts with this `.venv`. `build.py` stops at the start if an installed library differs
from the version pinned in `requirements.txt`, because other scikit-learn versions give different
model numbers from the same films.

## Inputs (not committed)

| File | Source | How it gets there |
|---|---|---|
| `data/raw/movies_metadata.csv` | The Movies Dataset by Rounak Banik, Kaggle (CC0) | Download by hand |
| `data/raw/tmdb_2017_2026.csv` | TMDB API, films first released 2017 to 2026 | Written by `fetch_tmdb.py` (below) |
| `data/raw/tmdb/fetch_log.json` | When and how the TMDB file was fetched | Written by `fetch_tmdb.py` |
| `data/raw/tmdb_votes.csv` | TMDB API, today's `vote_count` and `vote_average` for every Kaggle film id | Written by `fetch_votes.py` (below) |
| `data/raw/cpi_u.csv` | US BLS CPI-U annual averages, series `CUUR0000SA0` | Written by `build.py` on the first run |
| `data/raw/cpi_u_recent.csv` | US BLS CPI-U monthly values for years after 2024, averaged | Written by `build.py` on the first run |

`build.py` fetches CPI-U from the BLS Public Data API v2 (no key needed, 12 requests of
10 years each) and caches it as `cpi_u.csv` with columns `year,cpi`. Later runs read the
cache and work offline. Unregistered API use is limited to about 25 requests per day, so
avoid deleting the cache repeatedly. If the download fails, the build stops and asks for
the file to be supplied by hand in the same format. Delete the file to force a re-download.
Years after the 2024 base year have no complete annual average, so `build.py` also fetches
their monthly values and caches the mean of each year as `cpi_u_recent.csv` with columns
`year,cpi,months` (2025 has 11 months: October 2025 was never collected).

## Run

```bash
python data/build.py && python data/validate.py
```

`build.py` prints the row count after every cleaning step, the output sizes, and the top 5
films by nominal and adjusted revenue. `validate.py` asserts the checks below and prints the
step table.

## Films from 2017 on: the TMDB API

`fetch_tmdb.py` downloads films first released 2017 to 2026 from the TMDB API into
`data/raw/tmdb_2017_2026.csv`, in the same columns and format as `movies_metadata.csv`.
It needs a TMDB API Read Access Token in the `TMDB_API_KEY` environment variable; the
token is sent as a header and never written to disk.

```bash
python data/fetch_tmdb.py --limit-per-year 20   # quick sample
python data/fetch_tmdb.py                       # full run: about 19,000 films, about 20 minutes
```

Every API response is cached in `data/raw/tmdb/` with its fetch time and refetched after
30 days (`--max-age-days`). TMDB's terms allow caching for at most 6 months and forbid
redistribution, so the data stays in the git-ignored `data/raw/`. `--min-votes` (default
20) sets the cutoff; vote counts have grown since the Kaggle snapshot, so the same cutoff
keeps about three times as many films a year. Refetch before the cache turns 6 months old,
then rebuild.

### How the two sources merge

`build.py` reads both CSVs, tags each row with `source` (`kaggle` or `tmdb_api`), and
concatenates them into one "Raw rows" step, so every later step only drops rows. Films
released before 2017 (`SOURCE_SWITCH_YEAR`) come from Kaggle, films from 2017 on from the
API: duplicate ids keep the API copy (else the most-voted copy), then Kaggle films dated
2017 or later are dropped. The rule and the films per set per source are written to
`meta.json` under `sources`, and the TMDB citation and required notice under
`dataset_recent`. The seam shows: Kaggle years include films with any vote count, API years
only films with 20 or more, so film counts per year step up at 2017 and the genre mix shifts
a little (Documentary most).

### Vote counts for the Kaggle films

Kaggle votes were counted in 2017 and API votes when fetched, so without a fix recent films
lead any ranking by votes only because they were counted later. `fetch_votes.py` reads
today's `vote_count` and `vote_average` for every Kaggle film id from `/movie/{id}` into
`data/raw/tmdb_votes.csv` (`id, vote_count, vote_average, found, fetched_at`):

```bash
python data/fetch_votes.py --limit 200   # quick sample
python data/fetch_votes.py               # full run: about 45,000 ids, about 45 minutes
```

Progress is appended to `data/raw/tmdb/votes.jsonl`, so a stopped run resumes; rows older
than 30 days (`--max-age-days`) are fetched again. `build.py` stops if the CSV is missing.
It replaces both fields for every Kaggle film TMDB still lists, right after the late Kaggle
films are dropped and before any filter, so the vote floors of views 02, 07 and 08 apply to
today's counts. Films TMDB no longer lists (`found` false) keep their 2017 values. The
counts go to `meta.json` under `sources.votes_refresh`, and `validate.py` checks that no
Kaggle film was left unfetched. Same terms as above: refresh within 6 months.

## Two film sets

| Set | Rule | Used by |
|---|---|---|
| Catalogue | Valid release date, year 1915 to 2026, runtime above 0, at least one genre, a title | View 02 (ratings), View 03 (genres) |
| Financial | Catalogue films with budget and revenue both above $1,000, minus the exclusion list | View 01 (scatter), View 04 (ranking), View 05 (success) |

Views 02 and 03 do not need money data, so restricting them to the ~7,600 films that report
a budget and revenue would throw away most of the dataset for no reason.

## Cleaning steps

In order, each logged into `meta.json` with rows before, rows after, and rows dropped:

1. Drop rows whose `id` is not numeric (shifted-column rows).
2. Deduplicate on `id`, keeping the TMDB API copy, else the copy with the most votes.
3. Drop Kaggle films released 2017 or later (the API has them). Then the remaining Kaggle
   films get today's votes from `tmdb_votes.csv` (no rows dropped, so not a logged step).
4. Catalogue: drop missing or invalid `release_date`, years outside 1915 to 2026,
   runtime missing or at most 0, no genre, no title. Each is a separate step.
5. Financial: drop budget or revenue of 0 or missing (unreported, not real zeros), then
   drop budget or revenue at or below $1,000 (suspect entries such as `113` for $113M),
   then drop the films on the documented exclusion list (below).
6. Derived fields: `profit`, `roi`, and inflation-adjusted `budget_adj`, `revenue_adj`.

Rules worth knowing:

- **Primary genre** is the first genre TMDB lists for the film.
- **Inflation:** `adjusted = nominal * (CPI base year / CPI release year)`. Base year 2024,
  the latest full annual average. The 2025 average is missing October 2025, which BLS did
  not collect during the 2025 lapse in appropriations. 2025 and 2026 use the mean of their
  published monthly values.
- **Recent revenue** is what TMDB listed on the fetch day; films still in cinemas can earn
  more.
- **Lifetime gross** includes re-releases, so adjusting it by the original release year
  overstates older films. View 04 must show this caveat.
- **Rating outputs** (View 02) use films with at least 50 votes.
- **View 03** counts a multi-genre film once in each of its genres, keeps the top 8 genres
  plus Other, and covers only the run of years ending in 2025 where every year has at
  least 100 catalogue films. 2026 is excluded as a partial year (checked in the data, not
  assumed: the build stops unless the latest release date falls in 2026 before December 31).

All thresholds live as constants at the top of `build.py` and are copied into `meta.json`.

## Exclusion list

`EXCLUDED_FILMS` in `build.py` removes films whose TMDB money values are clearly wrong
from the financial set. No outside value is ever substituted. Each entry records id, title,
year, and reason, is copied into `meta.json` under `excluded_films`, and must match the data
exactly or the build stops. Excluded films stay in the catalogue, since their ratings and
genres are not in question. Only add an entry after a team decision, logged in `PROGRESS.md`.

| id | Film | Reason |
|---|---|---|
| 12092 | Alice in Wonderland (1951) | Revenue listed as $572,000,000; would rank 2nd adjusted on that value alone |

## Outputs (`web/public/data/`)

| File | Shape | Budget |
|---|---|---|
| `view01_scatter.json` | `count`, `downsampled`, `stats`, `films` as columns (one array per field) | < 500 KB |
| `view02_ratings.json` | `bin_width`, `bin_edges`, `counts`, `bin_rule`, `stats`; bin width from the Freedman-Diaconis rule (see the data dictionary) | < 20 KB |
| `view03_genres.json` | `genres`, year range, `films_per_year`, long `rows` of year, genre, count, share_of_year | < 200 KB |
| `view04_ranking.json` | `top_n`, `cpi_base_year`, `films` as row objects (union of both top 25 lists) | < 20 KB |
| `view05_films.json` | `count`, `films` as columns | < 1 MB |
| `meta.json` | steps, film sets, thresholds, rules, CPI source, citation, output sizes | tiny |

Views 01 and 05 use a columnar layout because repeating every key for ~7,600 films would
push them over budget (row objects measured 774 KB and 1,002 KB for ~5,300 films). The web
loader turns the columns back into row objects. `view01_scatter.json` and
`extension_films.json` also store `genre` as indexes into a sorted name list,
`codes.genre`, which the loader maps back; without that, view 01 measured 562 KB. View 01
now sits at about 496 KB, close to its budget.

## Data dictionary

What each field in `web/public/data/` means, its type, and its unit. The exact contract the
site checks at load time is `web/src/types/data.ts` (with the schema test in
`web/src/types/data.test.ts`); `meta.json` carries the thresholds, rules and step log, so
this section does not repeat their values.

### Source columns kept from the inputs

| Column | Meaning | Type, unit |
|---|---|---|
| `id` | TMDB film id, unique after the duplicates step | integer |
| `title` | Title as TMDB lists it | text |
| `release_date` | First release date; the pipeline keeps only its `year` | date, then integer year |
| `budget` | Production budget as reported to TMDB | integer, US$ of the release year (nominal) |
| `revenue` | Worldwide box office as reported to TMDB | integer, US$ nominal |
| `runtime` | Running time | minutes |
| `genres` | Every genre TMDB lists, in TMDB's order | list of names |
| `vote_average` | Mean TMDB user rating, refreshed from the API (see above) | 0 to 10, one decimal |
| `vote_count` | Number of TMDB user votes behind `vote_average` | integer |
| `production_companies` | Companies credited on the film (views 09 and the models) | list of names |

### Fields the pipeline derives

| Field | Meaning | Type, unit |
|---|---|---|
| `year` | Release year | integer |
| `genre` | Primary genre: the first genre TMDB lists. Stored as a name, or in views 01 and the extension file as an index into `codes.genre` | text or integer code |
| `budget_adj`, `revenue_adj` | `budget` and `revenue` in dollars of the CPI base year (`cpi.base_year` in `meta.json`), using BLS CPI-U | integer, US$ of the base year |
| `profit` | `revenue - budget` | integer, US$ nominal |
| `roi` | `revenue / budget`; 1 means break-even, 2 means twice the budget back | ratio, 3 decimals |
| `share_of_year` | Films tagged with a genre in a year, over all genre tags that year (a film counts once in each of its genres) | share, 0 to 1 |

### `view01_scatter.json` (view 01, financial set)

| Field | Meaning |
|---|---|
| `count` | Films drawn |
| `downsampled` | Whether films were thinned to fit the size budget (false: every film is drawn) |
| `cpi_base_year` | Base year of the `_adj` columns |
| `stats.pearson_r_*`, `stats.r_squared_*` | Pearson r and r² of revenue on budget: `nominal` and `adjusted` dollars, each on linear axes or as `loglog` (base 10 logs of both) |
| `stats.films_lost_money`, `stats.share_lost_money` | Films with revenue below budget, as a count and a share |
| `films` | Columns `id`, `title`, `year`, `budget`, `revenue`, `budget_adj`, `revenue_adj`, `genre` (coded) |
| `codes.genre` | Sorted genre names that the `genre` codes point into |

### `view02_ratings.json` (view 02, catalogue films with enough votes)

| Field | Meaning |
|---|---|
| `count` | Films in the histogram |
| `min_vote_count` | Vote floor a film must meet to be counted |
| `bin_width` | Width of every bin, in rating points |
| `bin_edges` | Bin edges from 0 to 10; one more edge than `counts`. A bin holds ratings from its lower edge up to, not including, its upper edge (the last bin includes 10) |
| `counts` | Films in each bin |
| `bin_rule.freedman_diaconis` | Freedman-Diaconis width for these ratings, 2 x IQR x n^(-1/3), in rating points |
| `bin_rule.step` | Step the width is rounded up to, so edges stay readable |
| `stats.mean`, `stats.median`, `stats.p5`, `stats.p95` | Rating mean, median and 5th and 95th percentiles |
| `stats.band_low`, `stats.band_high` | The rating band the honest view shades |
| `stats.films_in_band`, `stats.share_in_band` | Films inside that band, as a count and a share |

### `view03_genres.json` (view 03, catalogue)

| Field | Meaning |
|---|---|
| `genres` | Top genres by film count, then `Other`. This order sets the color slots in every view |
| `year_first`, `year_last` | Years drawn |
| `films_per_year[]` | `year`, `films`: catalogue films released that year |
| `rows[]` | `year`, `genre`, `count` (films tagged with the genre), `share_of_year` |

### `view04_ranking.json` (view 04, financial set)

| Field | Meaning |
|---|---|
| `top_n` | Length of each ranking |
| `cpi_base_year` | Base year of `revenue_adj` |
| `films[]` | `id`, `title`, `year`, `revenue`, `revenue_adj`, `rank_nominal`, `rank_adjusted` (1 = highest; a film in only one top list has a rank past `top_n` in the other) |

### `view05_films.json` (view 05, financial set)

`count`, then `films` as columns: `id`, `title`, `year`, `genre`, `budget`, `revenue`,
`revenue_adj`, `profit`, `roi`, `vote_average`, `vote_count`. The page scores success from
these columns in the browser, so the file holds no success score of its own.

### Extension and model files

| File | Fields |
|---|---|
| `view06_month.json` | `slope`, `intercept`, `r2`: least squares of ln(`revenue_adj`) on ln(`budget_adj`). `months[]`: `month` (1 to 12), `count`, `revenue_sum`, `revenue_adj_sum`, `median_revenue_adj`, `share_profitable`, and `relative_median`, `relative_p25`, `relative_p75`: revenue over what the budget fit predicts, 1 = as expected. `overall_relative_median`: the same over all films |
| `extension_films.json` | `films` columns `id`, `title`, `year`, `genre` (coded), `runtime` (minutes), `vote_average`, `vote_count`. `runtime_bins[]`: `lo`, `hi` (minutes), `open_low`, `open_high` (the end bins also hold every shorter or longer film), `n`, rating `mean`, `median`, `p25`, `p75`, and `thin` (fewer than `runtime_min_bin_n` films). `top_voted[]` adds `rating_rank` (1 = highest rated in the set). `pearson_runtime_rating`, `spearman_logvotes_rating`: the correlations quoted in views 07 and 08 |
| `view09_studios.json` | `studios[]`: `name`, `films`, `revenue_credited` and `revenue_adj_credited` (each film's revenue split equally among its companies), `share_of_total_adj`, `median_revenue_adj_per_film`. `concentration[]`: `decade`, `films`, `partial` (decade not complete in the data), `top5_share`, `top10_share`. `unknown_films`: films with no company listed |
| `ml_revenue.json` | `metrics` for the leaky and honest models on training and test films, and the budget only `baseline_test`. `misleading_points` and `honest_points` as columns: `actual` and `predicted` revenue (US$ of the base year), plus `predicted_leaky` and `predicted_baseline` for the honest points |
| `ml_hit.json` | A hit earns at least `hit_roi` times its budget. `base_rate_*`, `accuracy_test`, `majority_accuracy_test`, `roc_auc_test`, `brier_test`; `calibration[]` (`bin_lo`, `bin_hi`, `mean_predicted`, `observed_rate`, `n`); `surprises` lists films the model got most wrong, with `prob_hit` and `roi` |
| `ml_drivers.json` | `importance_honest[]`, `importance_leaky[]`: permutation importance per feature `family` (`mean`, `std`). `partial_dependence`: model output as one feature varies |
| `ml_predictor.json` | A precomputed grid for the what-if tool. `axes` lists each input's values, `index_order` says how they flatten into the arrays. `p10`, `median`, `p90` are revenue in units of `money_unit` US$ of the base year; `hit_prob` is the chance of a hit. `fixed` holds the inputs kept constant |

## Validation

`validate.py` reads thresholds back from `meta.json` and asserts:

- no null, NaN, or infinity anywhere;
- budget and revenue above the suspect threshold in views 01, 04, and 05;
- years inside the configured range;
- the step log chains correctly and ends at the stated film-set sizes;
- columnar arrays all have the same length, views 01 and 05 hold the same films;
- view 02 counts sum to its film count, there is one more bin edge than counts, all bins
  are equally wide, and the width is the Freedman-Diaconis width rounded up to the next step;
- view 03 has 9 unique genres ending in Other, a complete year by genre grid, every year
  above the minimum, and shares summing to 1 per year;
- view 04's nominal and adjusted top 25 orderings differ, and every view 04 id is in view 05;
- no excluded film appears in views 04 or 05, and every exclusion has a reason;
- coded columns use every index of a sorted, unique `codes` list;
- every file is within its size budget.

## Extension views and machine learning

`build.py` calls `extension.py` (non-ML views) and `ml.py` (scikit-learn, offline only).
Their thresholds and rules are saved in `meta.json` under `extension` and `ml`, and the
existing five view files are unchanged.

| File | Contents | Budget |
|---|---|---|
| `view06_month.json` | Per release month: count, revenue sums, median, share profitable, revenue relative to the budget-only fit (median, p25, p75); fit slope, intercept, r2; `overall_relative_median`, the same ratio for all films together (above 1 because flops pull the fit line down), drawn as the reference line | < 20 KB |
| `extension_films.json` | Catalogue films with at least 50 votes as columns, runtime bins, Pearson and Spearman r, 25 most-voted films (serves views 07 and 08) | < 2 MB |
| `view09_studios.json` | Top 12 studios by adjusted revenue split equally among a film's companies, top 5 and top 10 share by decade | < 20 KB |
| `ml_revenue.json` | Metrics, in-sample (leaky) points on the training films, honest points on the test films | < 600 KB |
| `ml_drivers.json` | Grouped permutation importance (honest and leaky) and partial dependence | < 50 KB |
| `ml_hit.json` | Hit classifier (roi of 2 or more) metrics, calibration, biggest surprises | < 100 KB |
| `ml_predictor.json` | Precomputed grid for the "try a film" widget (flat arrays, index order in the file) | < 300 KB |

ML setup (financial set, target `ln(revenue_adj)`):

- **Split:** train on films released up to 2010, test on 2011 and later. Genre and studio
  lists are taken from the training set only.
- **Honest features** (known before release): log budget, year, release month, runtime,
  primary genre one-hot, flags for the top 8 genres, number of companies, and
  `major_studio` (any of the 10 companies with the most training films).
- **Leaky features** add `log1p(vote_count)` and `vote_average`, which only exist after
  release.
- **Models:** `HistGradientBoostingRegressor` (300 iterations, learning rate 0.05), a
  `LinearRegression` on log budget as baseline, `HistGradientBoostingClassifier` for hits,
  and two quantile regressors (0.1, 0.9) for the predictor grid. All use `random_state=0`,
  and permutation importance uses `RandomState(0)`, so rebuilds are identical.
- **Predictor grid:** year is fixed at 2010 because tree models cannot extrapolate past
  their training years. Money in that file is stored in multiples of $10,000.

`validate.py` also checks that each new file exists, fits its size budget, has the
required keys and equal column lengths, has no NaN, keeps probabilities in 0 to 1, and
that train and test counts match `meta.json`.
