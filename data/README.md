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
| `view02_ratings.json` | `bin_edges`, `counts` (0.5 wide bins), `stats` | < 20 KB |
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

## Validation

`validate.py` reads thresholds back from `meta.json` and asserts:

- no null, NaN, or infinity anywhere;
- budget and revenue above the suspect threshold in views 01, 04, and 05;
- years inside the configured range;
- the step log chains correctly and ends at the stated film-set sizes;
- columnar arrays all have the same length, views 01 and 05 hold the same films;
- view 02 counts sum to its film count and there is one more bin edge than counts;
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
