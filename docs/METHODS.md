# Methods

A factual description of how the data was prepared and how each chart is encoded. It
describes what the code does. It makes no judgement about the charts. The critique and
reflection are written by the team in the report.

Numbers below come from `web/public/data/meta.json` (cited as `meta.<field>`), the other
JSON files in `web/public/data/`, or constants in the code (cited by file and name). They
reflect the build stamped `meta.build_timestamp` (2026-11-29T17:55:27+00:00). If the data is
rebuilt, `meta.json` is the source of truth, and the on-page methods section reads from it.

## 1. Data source and license

| Item | Value | Where it comes from |
|---|---|---|
| Film data, released before 2017 | The Movies Dataset by Rounak Banik, Kaggle, file `movies_metadata.csv` (a 2017 snapshot of TMDB). Its `vote_count` and `vote_average` are replaced by values read from the TMDB API on 2026-11-30 (44,345 of 44,862 films; the 517 that TMDB no longer lists keep their 2017 values) | `meta.dataset`, `meta.sources.votes_refresh` |
| URL | https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset | `meta.dataset.source` |
| License | CC0: Public Domain | `meta.dataset.license` |
| Film data, released 2017 to 2026 | TMDB API (TMDB, The Movie Database), fetched by `data/fetch_tmdb.py` into `data/raw/tmdb_2017_2026.csv`. The fetch asked only for films with at least 20 votes (`meta.dataset_recent.min_vote_count`). Fetched at 2026-11-29T17:10:28+00:00 | `meta.dataset_recent` |
| TMDB URL, API docs | https://www.themoviedb.org/, https://developer.themoviedb.org/docs | `meta.dataset_recent.source`, `api` |
| TMDB notice | "This product uses the TMDB API but is not endorsed or certified by TMDB." | `meta.dataset_recent.notice` |
| Latest release date in the data | 2026-11-27 | `meta.latest_release_date` |
| Inflation data | US Bureau of Labor Statistics, CPI for All Urban Consumers (CPI-U), U.S. city average, all items, not seasonally adjusted, series `CUUR0000SA0`. Annual average up to 2024; for 2025 and 2026, the mean of the monthly values (section 4) | `meta.cpi` |
| CPI API | https://api.bls.gov/publicAPI/v2/timeseries/data/ (BLS Public Data API v2, annual average is period `M13`) | `meta.cpi.api`, `data/build.py` (`fetch_cpi_from_bls`, `fetch_recent_cpi_from_bls`) |

The raw files live in `data/raw/` and are not committed (the folder is git ignored). The CPI file
`data/raw/cpi_u.csv` (columns `year,cpi`) is downloaded on the first run and cached. The monthly
CPI for the years after 2024 is cached in `data/raw/cpi_u_recent.csv` (columns `year,cpi,months`).
`meta.cpi.loaded_from` records which source a given build used (here, the cached files).

Two sources feed the build (`meta.sources`). Films released before 2017 (`SOURCE_SWITCH_YEAR`
in `data/build.py`) come from the Kaggle file. Films released from 2017 on come from the TMDB
API. Both are TMDB data. The vote count and rating of every Kaggle film were read again from the
TMDB API (`data/fetch_votes.py` into `data/raw/tmdb_votes.csv`, applied in `data/build.py` by
`refresh_kaggle_votes`), so vote counts and ratings compare across 2017. The mix of films can
still shift at the seam (section 8). Terms of the TMDB API that the project follows: cached data is kept at most
6 months, the raw API data is not redistributed (`data/raw` is not committed), and the notice
above is shown on the site (the Methods "Other sources" list) and in the figure footers.

## 2. Pipeline

### 2.1 Run it

From the repo root, with the pinned requirement (`data/requirements.txt`: `pandas==3.1.1`,
numpy comes with it):

```
python data/build.py
python data/validate.py
```

`build.py` prints the row count after each step, writes the JSON files to
`web/public/data/`, and prints the top 5 films by nominal and by adjusted revenue.
`validate.py` reads the JSON back and runs plain asserts (section 2.4). Setup details are in
`data/README.md`.

### 2.2 Steps, in order

The build keeps two film sets. Steps 0 to 3 are shared. Steps 4 to 8 build the catalogue.
Steps 9 to 11 build the financial set from the catalogue. Counts are `meta.steps`.

| # | Branch | Step | Rows before | Rows after | Dropped |
|---|---|---|---|---|---|
| 0 | shared | Raw rows (Kaggle 45,466 + TMDB API 19,105) | 64,571 | 64,571 | 0 |
| 1 | shared | Drop rows with a non-numeric id | 64,571 | 64,568 | 3 |
| 2 | shared | Drop duplicate ids (TMDB API copy, else most-voted) | 64,568 | 64,074 | 494 |
| 3 | shared | Drop Kaggle films from 2017 on (TMDB API has them) | 64,074 | 63,967 | 107 |
| 4 | catalogue | Drop missing or invalid release_date | 63,967 | 63,882 | 85 |
| 5 | catalogue | Drop years outside 1915 to 2026 | 63,882 | 63,655 | 227 |
| 6 | catalogue | Drop runtime missing or <= 0 | 63,655 | 61,756 | 1,899 |
| 7 | catalogue | Drop films with no genre | 61,756 | 59,916 | 1,840 |
| 8 | catalogue | Drop films with no title | 59,916 | 59,915 | 1 |
| 9 | financial | Drop budget or revenue of 0 or missing | 59,915 | 7,704 | 52,211 |
| 10 | financial | Drop budget or revenue <= $1,000 (suspect) | 7,704 | 7,618 | 86 |
| 11 | financial | Drop films on the documented exclusion list | 7,618 | 7,617 | 1 |

Between the steps the code also does the following (`data/build.py`, `load_and_parse`,
`build_financial`):

- Reads both CSVs and concatenates them into one table with a `source` column (`kaggle` or
  `tmdb_api`), so every later step only removes rows. The build stops if the two files do not
  have the same columns.
- Coerces `budget`, `revenue`, `vote_average`, `vote_count` and `runtime` to numbers
  (unparseable values become missing).
- Parses `genres` and `production_companies` with `ast.literal_eval`. Anything that fails to
  parse becomes an empty list. A film's primary genre is the first genre listed (`meta.rules.primary_genre`).
- Derives `year` from `release_date`.
- On the financial set, derives `profit = revenue - budget`, `roi = revenue / budget`, and the
  adjusted money columns (section 4). Money is rounded to whole dollars, `roi` to 3 decimals,
  `vote_average` to 1 decimal.
- Dedupes on `id`: a film in both files keeps its TMDB API copy (newer), otherwise the copy with
  the most votes. Copies inside the Kaggle file differ only in `popularity` and `vote_count`
  (`meta.rules.duplicates`). Because the API copy wins, some Kaggle films dated 2016 or earlier
  that TMDB now dates 2017 or later are removed here.
- Then drops Kaggle films dated 2017 or later (step 3), because the API has those years. Kaggle
  rows with no usable date stay until the catalogue step drops them.

Resulting film sets (`meta.film_sets`):

| Set | Films | Used by | Rule |
|---|---|---|---|
| Catalogue | 59,915 | Views 02 and 03 | Valid release date, year 1915 to 2026, runtime above 0, at least one genre, a title |
| Financial | 7,617 | Views 01, 04 and 05 | Catalogue films with budget and revenue both above $1,000, minus the excluded films |

Views 02 and 03 use the catalogue because they need no money data.

Films per source (`meta.sources.films`): the catalogue holds 40,993 Kaggle and 18,922 TMDB API
films, and the financial set holds 5,211 Kaggle and 2,406 TMDB API films.

### 2.3 Outputs

One file per view plus `meta.json` (`meta.outputs` gives the byte sizes of the five view files). The extension's files (views 06 to 13) are listed in section 10.4.
Views 01 and 05 store one array per field (columnar). The web loader (`columnsToRows` in
`web/src/lib/useData.ts`) turns the arrays back into row objects. It throws if a column is
missing or has the wrong length. In `view01_scatter.json` (and `extension_films.json`) the `genre`
column is dictionary coded to stay inside the size budgets: it holds integer indexes, and the file
has `codes: {genre: [sorted names]}`. `useData.ts` decodes the indexes back to names, and throws
on an index outside the list. Without the coding view 01 was about 562 KB, over its 500 KB budget.

| File | Contents | Bytes (`meta.outputs`) | Budget in `validate.py` |
|---|---|---|---|
| `view01_scatter.json` | 7,617 films (columns `id, title, year, budget, revenue, budget_adj, revenue_adj, genre`, with `genre` as indexes into `codes`), `codes`, `stats`, `downsampled: false`, `cpi_base_year` | 507,647 | 500 KB |
| `view02_ratings.json` | `bin_edges`, `counts`, `stats`, `min_vote_count`, `bin_width`, `count` | 364 | 20 KB |
| `view03_genres.json` | `genres`, `year_first`, `year_last`, `films_per_year`, long `rows` (`year, genre, count, share_of_year`) | 58,234 | 200 KB |
| `view04_ranking.json` | `top_n`, `cpi_base_year`, `films` (row objects; the union of the nominal and adjusted top 25) | 5,050 | 20 KB |
| `view05_films.json` | `count`, 7,617 films (columns `id, title, year, genre, budget, revenue, revenue_adj, profit, roi, vote_average, vote_count`) | 672,714 | 1 MB |
| `meta.json` | Steps, film sets, thresholds, rules, CPI source, citation, exclusions, output sizes | not listed | 20 KB |

View 01 is tight: 507,647 bytes is about 495.7 KB of its 500 KB (512,000 byte) budget, so a
larger financial set would need another cut.

The page loads each view's file lazily as its section approaches (`web/src/App.tsx`,
`useData`). View 03's file is also loaded for view 01, because view 01 needs the genre list
for colors.

### 2.4 What `validate.py` checks

It reads thresholds back from `meta.json`, so it uses the same values as the build. It stops
at the first failed assert. The checks below cover views 01 to 05 and `meta.json`. The checks for the extension files are in section 10.4. They are:

- No null, NaN or infinity anywhere in any output file.
- Each file is under its size budget (table above).
- The step log chains: each step's `rows_before` equals the previous step's `rows_after` in its
  branch, `dropped = rows_before - rows_after`, and the last steps equal the stated film-set sizes.
- Coded columns (`assert_codes`, views 01 and the extension films): the codes are sorted and
  unique, every index is valid, and every code is used.
- View 01: row count equals the financial set; exact column list and equal column lengths;
  budget and revenue above the suspect threshold; years inside the year range; ids unique;
  `cpi_base_year` matches `meta.cpi.base_year`; all four Pearson r values are within -1 to 1;
  the number of films with adjusted revenue below adjusted budget equals `films_lost_money`.
- View 02: `bin_edges` has one more entry than `counts`; counts sum to `count`; edges run from 0
  to 10; `min_vote_count` equals the threshold; `count` equals
  `meta.vote_count_survivors.catalogue` at that threshold; `p5 <= median <= p95`; the in-band
  share is within 0 to 1.
- View 03: 9 genres (top N plus `Other`, `Other` last), unique and trimmed; the year list is
  continuous and ends before the excluded partial year (2026); every year has at least the minimum
  film count; the year by genre grid is complete; shares in each year sum to 1 within 0.002.
- View 04: the nominal and adjusted top 25 lists are different orderings; ranks 1 to 25 are
  present in both rankings; revenue values are above the suspect threshold; years are in range.
- View 05: row count, exact columns, equal column lengths, money above the threshold, years in
  range, ratings within 0 to 10; every view 04 id exists in view 05; views 01 and 05 hold the
  same film ids.
- Every excluded film has a reason and appears in neither view 04 nor view 05.

## 3. Filters and thresholds

Values are `meta.thresholds` unless noted. They are constants at the top of `data/build.py`.

| Threshold | Value | Applied where | Reason given in code or meta |
|---|---|---|---|
| `suspect_money_threshold` | $1,000 | Financial set: budget and revenue must both be above it | Entries at or below it are treated as data-entry errors. The code comment gives an example of a budget "in millions" typed as a tiny number (113 for $113M) |
| Zero money | 0 or missing | Financial set: dropped | "A budget or revenue of 0 means unreported" (`meta.rules.zero_money`), so those films are dropped, not treated as real zeros |
| `year_min`, `year_max` | 1915, 2026 | Catalogue | The TMDB API fetch runs to late 2026, so 2026 is a partial year (comment on `YEAR_MAX`) |
| `SOURCE_SWITCH_YEAR` | 2017 | Source split | Kaggle films dated 2017 or later are dropped, API films fill those years (`meta.sources.switch_year`). The API was asked only for films with at least 20 votes (`meta.dataset_recent.min_vote_count`) |
| Runtime | above 0 | Catalogue | Missing or 0 runtime dropped |
| `min_vote_count` | 50 | View 02 only (rating histogram) | Ratings from a handful of votes are noise |
| `vote_count_survivors` | Catalogue: 50,536 at 20 votes, 33,099 at 50, 22,589 at 100. Financial: 7,553, 7,183, 6,731 | Reported in meta for the choice of threshold | Candidates are `VOTE_COUNT_CANDIDATES = [20, 50, 100]` |
| `rating_bin_width` | 0.5 | View 02 | 20 bins from 0 to 10 |
| `rating_band` | 5.5 to 7.5 | View 02, honest mode shading and share | `stats.films_in_band` 25,671 of 33,099 (`stats.share_in_band` 0.7756) |
| `genre_top_n` | 8 | View 03 | Top 8 genres by tag count in the view's year range, plus `Other` |
| `genre_min_films_per_year` | 100 | View 03 | Shares from a few dozen films swing from year to year (comment on the constant) |
| `ranking_top_n` | 25 | View 04 | The file holds the union of the nominal and adjusted top 25 (37 films, `view04_ranking.json`) |
| Excluded film | Alice in Wonderland (1951), id 12092 | Removed from the financial set | `meta.excluded_films[0].reason`: TMDB lists revenue as $572,000,000, far beyond what a 1951 release earned; it would rank 2nd in the inflation-adjusted ranking on that value alone |

Notes on how some thresholds work:

- **View 03 year range.** `view03_year_range` starts at the last full year (2025) and walks
  back while each year has at least 100 catalogue films. It stops at the first year below 100.
  The result is 1932 to 2025 (`meta.view03.year_first`, `year_last`), covering 58,506 catalogue
  films (`meta.view03.films_in_range`). The smallest year in range is 1938 with 122 films
  (`view03_genres.json`, `films_per_year`).
- **Partial final year.** `YEAR_MAX` (2026) is a partial year and is excluded from view 03. The
  check is date based: the build stops unless the latest release date (2026-11-27) falls in
  `YEAR_MAX` and is not December 31. The year has 731 films against 1,328 in 2025
  (`meta.view03.partial_year_films`, `previous_year_films`).
- **Exclusion list.** `EXCLUDED_FILMS` in `build.py`. The build stops if an entry no longer
  matches the data (id, title and year). No outside value is substituted. The film stays in the
  catalogue, so views 02 and 03 still count it.
- **Genre counting in view 03.** A film with several genres counts once in each (one row per
  film and genre). A film with several genres outside the top 8 counts once in `Other`.
  `share_of_year` is a genre's count divided by all genre tags that year, so shares in a year
  sum to 1 (`meta.rules.genre_counting`). The top 8 are chosen by tag count over the year range.
  The current list, in order, is Drama, Comedy, Thriller, Romance, Action, Horror, Crime,
  Documentary, then Other (`view03_genres.json`, `genres`).
- **View 02 bins.** Bins are half open, `[a, b)`, except the last, which is `[9.5, 10]`
  (comment in `build_view02`). The histogram uses the catalogue films with at least 50 votes:
  33,099 films, mean 6.38, median 6.44, 5th percentile 4.85, 95th percentile 7.69
  (`view02_ratings.json`, `stats`).
- **View 04 ranks.** Rank is computed over the whole financial set, by revenue and by adjusted
  revenue. Ties are broken by id (`rank(method="first")` after sorting by id), so builds repeat.

## 4. Inflation adjustment

```
adjusted = nominal * (CPI in base year / CPI in release year)
```

It is applied to `budget` and `revenue` (`meta.rules.inflation`, `build_financial` in
`build.py`). The release year is the year of `release_date`. Both columns use the same factor
for a given film.

- Base year: 2024 (`meta.cpi.base_year`, `CPI_BASE_YEAR`). Base CPI value: 313.689
  (`meta.cpi.base_value`).
- Years after 2024 have no full annual average (`meta.cpi.recent_years_rule`), so each uses the
  mean of the monthly BLS values published so far (`fetch_recent_cpi_from_bls`; months BLS did not
  collect are skipped). 2025 is 321.943 from 11 months (October 2025 was never collected). 2026
  is 332.769 from 10 months. They are cached in `data/raw/cpi_u_recent.csv` and listed in
  `meta.cpi.recent_years`. The 2026 value will change if the data is rebuilt after more months
  are published.
- Reason for 2024 (`meta.cpi.base_year_reason`): it is the latest year whose annual average
  covers all 12 months. October 2025 was not collected because of the 2025 lapse in
  appropriations (comment on `CPI_BASE_YEAR`).
- The build stops if the CPI data lacks any year from 1915 to 2026 or the base year, or holds a
  non-positive value.
- Lifetime gross includes re-releases, so adjusting by the original release year's CPI overstates
  older films that earned money in later re-releases (`meta.rules.lifetime_gross`).
- Adjusting does not change which films lost money, because budget and revenue share one factor.
  `validate.py` asserts this against `stats.films_lost_money`.

## 5. Views

Every view in this section has a "Misleading" encoding and an "Honest" encoding of the same rows, except view 05
(no misleading mode). Views 06 to 13 are in section 10. The two modes differ only in the functions in `web/src/lib/encodings.ts`.
Those functions take a mode and summary values and return scale domains, ranges and axis
settings. They never filter, sort or change data rows (file header comment). The summary
values they use are computed from the same rows in both modes. Section 7 covers the tests.

Chart sizes: `CHART_MARGIN` is top 16, right 20, bottom 44, left 64 (px) for the SVG charts.
Axis tick labels are 12 px and axis labels 13 px (`web/src/lib/theme.ts`, `type`).
Mode transitions last 0.6 s (`motion.modeChange.duration`). Framer Motion is set to
`reducedMotion="user"` (`web/src/App.tsx`).

Each chart also renders a hidden `DataTable` of its underlying rows, and exposes each mark with
a `data-mark-id` attribute (used by the test in section 7).

### 5.1 View 01: Does a bigger budget mean bigger revenue?

- **Data file:** `view01_scatter.json` (financial set, 7,617 films, not downsampled).
- **Marks:** one circle per film. Radius 2.5 px, fill opacity 0.45, filled with the genre color of
  the film's primary genre (section 6). Dimmed marks use opacity 0.07.
- **Axes:** x is budget, y is revenue. Compact currency tick labels.

| Encoding | Misleading | Honest |
|---|---|---|
| Money columns plotted | Nominal `budget`, `revenue` | Inflation-adjusted `budget_adj`, `revenue_adj` (base year 2024) |
| Scale type | Linear only | Linear by default; reader can switch to log |
| X domain | 5th to 99.5th percentile of nominal budget: about $752,240 to $250,000,000 | Linear: 0 to the largest adjusted budget ($1,669,762,941). Log: whole powers of ten around the adjusted extent |
| Y domain | 5th to 98th percentile of nominal revenue: about $205,916 to about $713,936,263 | Linear: 0 to the largest adjusted revenue ($9,031,003,831). Log: whole powers of ten around the adjusted extent |
| Baseline | Non-zero on both axes | Zero on both axes (linear); decades on log |
| Clipping | Yes. An SVG clip path hides points outside the window. They stay in the DOM and the data | No clipping. All points are inside the domain |
| Break-even line | Not drawn | Dashed line where revenue equals budget, with a label giving the share of films below it (`stats.share_lost_money`, 0.3382) |
| Dollars | Nominal | Adjusted to 2024 dollars (axis labels and tooltip say which) |
| Ordering | Not applicable | Not applicable |

The window percentiles are `VIEW01_BUDGET_WINDOW = [0.05, 0.995]` and
`VIEW01_REVENUE_WINDOW = [0.05, 0.98]` in `encodings.ts`. The percentile is computed with
d3-array `quantile` on all nominal values. With this build, 6,769 films fall inside both
windows and 848 fall outside. Of those 848, 168 are above the window (budget or revenue past
the top cut): the biggest budgets and hits. The page computes these two counts live for its
step 2 annotation, which also draws the top edge of the plot in the accent color.

Why this window (brief 3.1 asks for a sub-range where the trend looks tight and steep): the
top cut clips the films that stretch the axes, so the remaining cloud fills the frame and
climbs from the lower left to the upper right, and the bottom cut drops the smallest films.
The data does not allow a window that is genuinely tighter. Every truncated window tried
(a grid of percentile windows on both axes) has a lower Pearson r than the full nominal range,
because cutting a range lowers the correlation. The window was chosen by rendering
candidates and keeping the one with the clearest steep climb. Inside it, r is about 0.67 in
nominal dollars, against 0.55 for the honest chart's adjusted dollars, so the misleading
version still reads as the stronger link. Most of that gap comes from nominal dollars, not
from the cut.

Statistics in the JSON (`stats`): Pearson r and r squared for nominal (0.7136, 0.5093), nominal
log-log (0.6322, 0.3997), adjusted (0.5522, 0.305) and adjusted log-log (0.6507, 0.4234), plus
`films_lost_money` 2,576. The honest caption shows r squared for adjusted dollars with the
nominal value in brackets. The log note shows r squared of the adjusted logs.

Interactions:

- **Mode toggle** between Misleading and Honest.
- **Linear or Log** switch, shown in honest mode only. Log domains widen to whole powers of ten
  (`decades` in `encodings.ts`).
- **Legend emphasis.** The genre legend items are buttons (`aria-pressed`). Pressing one dims
  the other genres to opacity 0.07. Nothing is hidden. Several can be pressed. Empty means all
  at full weight. A reset button appears when any is pressed.
- **Tooltip.** Hover snaps to the nearest visible film within 24 px (Voronoi). Hidden (clipped)
  films do not answer. It shows title, year, a line naming the dollars (nominal or 2024),
  budget, revenue, and return on budget, `revenue / budget` as a multiple (for example 3.2x), as in
  view 05.
- **Data table** with title, year, genre, nominal and adjusted budget and revenue, and return.

### 5.2 View 02: How inflated are ratings?

- **Data file:** `view02_ratings.json` (catalogue films with at least 50 votes, 33,099 films, 20
  bins of width 0.5).
- **Marks:** one bar per bin, 20 in both modes. Gray fill. The hovered bar is darker.

| Encoding | Misleading | Honest |
|---|---|---|
| X domain | `[round(p5), round(p95)]` of ratings: 5 to 8 (p5 = 4.85, p95 = 7.69) | 0 to 10 |
| Y baseline | Starts at the shortest bar fully inside the x window, rounded down to a nice tick: 2,000 (shortest visible bar is 2,255 films, tallest is 7,565) | 0 |
| Y top | The tallest bar of all bins, rounded up to a nice tick: 8,000 | The tallest bar of all bins (7,565) |
| Clipping | Yes (clip path). Bins outside 5 to 8 stay in the DOM | No |
| Reference marks | None | Mean (6.38, solid line) and median (6.44, dashed line), one label; the 5.5 to 7.5 band shaded with its share of films (77.6%) |
| Dollars, ordering | Not applicable | Not applicable |

The y domain in misleading mode is `scaleLinear().domain([minVisible, maxCount]).nice()`
(`view02Encoding`). "Visible" bins are those lying wholly inside the x window. Bins 5.0 to 7.5
(six bins) qualify at the current window. The top margin is 32 px in both modes, for the label.

The misleading mode, when annotated, shows the baseline value and a sentence giving the ratio of
the tallest to the shortest visible bar as drawn (height above the baseline) and as counted
(`view02Distortion`).

Interactions: the mode toggle; hover on a bin's full column (wider and taller than the bar)
shows a tooltip with the bin range, count and total; a data table of bin edges and counts.

### 5.3 View 03: Which genres are actually growing?

- **Data file:** `view03_genres.json` (catalogue films, 1932 to 2025, 9 genres, 846 rows of
  year by genre).
- **Marks:** one area per genre, 9 in both modes (8 genres plus `Other`).

| Encoding | Misleading | Honest |
|---|---|---|
| Layout | One stacked area chart | Small multiples: one panel per genre, 3 columns by 3 rows (`VIEW03_COLUMNS = 3`) |
| Measure | Film count (tag count) | Film count by default; reader can switch to share of the year's genre tags |
| Baseline | Only the bottom band has a flat zero baseline; every other band sits on the ones below | Every panel has a zero baseline |
| Y domain | 0 to the tallest yearly stack: 4,819 | One y scale shared by all panels. Count: 0 to 1,057 (largest single genre count in any year). Share: 0 to 0.3299 (largest single share) |
| X domain | 1932 to 2025 | 1932 to 2025 (same) |
| Ordering | Stack order is the `genres` list order, `Other` on top | Panel order is the `genres` list order (Drama first, `Other` last) |
| Dollars, clipping | Not applicable | Not applicable |

Genre order is the order in `view03_genres.json` `genres`: the top 8 by tag count, then `Other`.
A year with no rows for a genre is drawn as 0 (`denseYears`).

The annotated genre is chosen by rule (`view03Rising`): the genre, excluding `Other`, with the
largest rise in mean share between the first 10 and last 10 years of the range
(`VIEW03_TREND_YEARS = 10`). When the annotation is on, the stack traces that band and the small
multiples frame its panel.

Interactions:

- **Mode toggle.** The transition cross-fades between layouts (each half takes 0.3 s), and the
  area shapes animate within the panel layout.
- **Count or Share** switch, shown in honest mode only.
- **Legend emphasis** (same behavior as view 01, dim to opacity 0.15, nothing hidden).
- **Tooltip.** A vertical rule and tooltip at the nearest year. In the stack it lists each
  genre's count for the year. In a panel it gives that genre's count and share.
- **Data table** of every year by genre row (year, genre, films, share).

### 5.4 View 04: Is Avatar really the biggest movie ever?

- **Data file:** `view04_ranking.json` (37 films: the union of the top 25 by nominal revenue and
  the top 25 by adjusted revenue, ranked across the whole 7,617 film financial set).
- **Marks:** one horizontal bar per film, rendered as a list. All 37 rows are always in the DOM.
  Only the first N rows are inside the visible height. The rest are clipped by overflow.

| Encoding | Misleading | Honest |
|---|---|---|
| Metric | Nominal `revenue` | Adjusted `revenue_adj` (2024 dollars) |
| Ordering | By `rank_nominal` | By `rank_adjusted` |
| Bar length | Revenue divided by the shared maximum | Adjusted revenue divided by the same shared maximum |
| X domain | 0 to the largest value of either metric: $9,031,003,831 | Same domain |
| Rank change column | Hidden (opacity 0) | Shown: places moved from nominal to adjusted rank (`rank_nominal - rank_adjusted`) |
| Baseline, clipping | Zero baseline, bars not clipped | Same |
| Visible rows | `visibleBars` rows, at most 15 (`VIEW04_VISIBLE_BARS`), fewer on short charts | Same |

At the current build, rank 1 nominal is Avengers: Endgame (2019, $2,942,661,253) and rank 1
adjusted is Gone with the Wind (1939, $9,031,003,831). Endgame is 6th adjusted. Avatar (2009,
$2,787,965,087) is 2nd nominal and 3rd adjusted. Both are read from the data by the
page, not typed. Row order changes with a layout animation (Framer Motion `layout="position"`,
0.6 s), so each row moves from its nominal position to its adjusted position.

The number of visible bars is `floor(height / 20)` capped at 15 and floored at 5
(`VIEW04_MIN_ROW = 20`, `VIEW04_FEWEST_BARS = 5`). A short, sticky phone chart therefore shows
fewer than 15 rows.

When annotated in misleading mode, release years are highlighted in the accent color. The page
also states the span of release years in the visible nominal list. Honest mode states the adjusted
leader and the rank the nominal leader falls to. View 04 shows its caveats (the data ends 2026-11-27 and recent revenue can still grow, so it
is a ranking in this dataset, lifetime gross includes re-releases, and the CPI source and base
year) in both modes.

Interactions: the mode toggle; hover on a row shows a tooltip with the title, year, nominal
revenue and rank, and adjusted revenue and rank; a data table of all 37 films in nominal order.

### 5.5 View 05: What even counts as success?

- **Data file:** `view05_films.json` (financial set, 7,617 films).
- **Mode:** none. The chart is always drawn in the honest encoding (`mode="honest"`).
- **Marks:** one circle per film. Gray (dimmed, opacity 0.22, radius 2) for all films; films that
  count as successful are redrawn in the accent color (radius 2.75). Hover adds a ring.
- **Axes:** x is budget, on a log scale spanning whole powers of ten around the data
  (`decades`); y is `vote_average`, linear from 0 to 10 (`view05Encoding`).

Controls (defaults and bounds are constants in `encodings.ts`):

| Control | Default | Range |
|---|---|---|
| Success metric | Revenue | Revenue, inflation-adjusted revenue, profit, ROI, rating (`VIEW05_METRICS`) |
| Top share | 10% (`VIEW05_DEFAULT_TOP = 0.1`) | 1% to 50%, step 1 |
| Minimum budget, ROI only | 10th percentile of all films' budgets (`VIEW05_DEFAULT_BUDGET_PERCENTILE = 0.1`), currently $1,800,000 | 0 to 50th percentile, step 1 |
| Minimum votes, rating only | 50 (`meta.thresholds.min_vote_count`) | 0 to 1,000, step 10 |

How "successful" is computed (`view05Success`): films below the floor for the chosen metric are
not eligible (budget floor for ROI, vote floor for rating, none for the other three). Eligible
films are sorted by the metric, descending, with ties broken by title. The top share is kept,
`k = ceil(top * eligible)`, so at least one film passes. The cutoff is the metric value of the
k-th film. Every film at or above the cutoff counts, so ties at the cutoff all count. The
function only selects ids. It never changes or removes rows.

Linked outputs:

- A ranked list of the first 10 successful films (`VIEW05_LIST_LENGTH`) with their metric value.
- A readout of how many films are successful under the current rules, out of the eligible films.
- An overlap readout (`view05Overlap`): the number of films successful under all five
  definitions, each at its default top share and floors, against the number successful under at
  least one.
- For ROI, a note naming what the default floor leaves out (`view05TinyBudgets`).
- For rating, a dashed horizontal line at the cutoff.

Interactions: hovering a film in the list rings it on the scatter, and hovering a point on the
scatter highlights it in the list (also on keyboard focus). Hover on the scatter snaps to the
nearest film within 24 px (Voronoi) and shows a tooltip with budget, rating, vote count and
status (successful, below the cutoff, under the budget floor, or under the vote floor). Controls
are native inputs with visible values. A data table lists all films.

## 6. Color

Source: `web/src/lib/theme.ts`.

- **Palette.** `GENRE_SLOTS` holds 8 fixed colors, in order: `#3a92e4`, `#d86138`, `#52c675`,
  `#d8a101`, `#c59db8`, `#416101`, `#3b55ad`, `#9e3d5a`.
- **Assignment rule.** `makeGenreColor(genres)` takes the `genres` list from `view03_genres.json`,
  removes `Other`, and gives slot i to the i-th remaining genre. The list is ordered by the data
  (top genres by tag count), so the assignment is decided by the data, not typed. With the
  current list: Drama `#3a92e4`, Comedy `#d86138`, Thriller `#52c675`, Romance `#d8a101`,
  Action `#c59db8`, Horror `#416101`, Crime `#3b55ad`, Documentary `#9e3d5a`.
- **Other.** `Other` and any genre not in the colored list (for example, a film whose primary
  genre is Adventure) use the neutral gray `OTHER_GRAY = #7f7e7a`.
- **One lookup for the whole page.** `App.tsx` builds the lookup once from view 03's genre list
  and provides it through context (`GenreColorContext`, `GenreListContext`). Every view and the
  legend read colors from it. This is why view 01 loads view 03's data.
- **Mode.** Color is not an input to any function in `encodings.ts`, so it cannot change
  between modes. The mode only changes positions, scales and ordering.
- **Color-blindness check.** `npm run check:palette` (in `web/`, script
  `web/scripts/check-palette.mjs`) reads the palette from `theme.ts` and checks every pair of
  the nine colors, gray included, not only neighbors, because view 01 mixes all genres in one
  scatter. It simulates protanopia, deuteranopia and tritanopia with the Machado, Oliveira and
  Fernandes (2009) matrices and measures OKLab distance (x 100). A pair fails below 15 for
  normal vision, below 8 under protanopia or deuteranopia, or below 6 under tritanopia. The
  current palette passes all 36 pairs. The palette before session 15 passed its neighbors
  but failed 12 pairs overall (Comedy and Documentary were 7 apart even for normal vision;
  Comedy and Horror merged under protanopia), so it was replaced by a palette searched for
  close to the old hues.
- **Grayscale and contrast.** Nine colors cannot all differ in lightness, and slots 2, 3 and 4
  are below 3:1 contrast on the `#faf9f6` surface. So color is never the only cue: every chart
  that uses genre color also has the legend, tooltips and a data table.
- **Where genre color is used.** Views 01 and 03 (marks, legend, tooltip swatches). Views 02, 04
  and 05 use gray and the accent color only, as do views 06 to 13 (section 10.5).
- **UI colors** (ink, surface, rule, accent) come from CSS variables in `index.css`.

## 7. Guarantees and how they are enforced

| Guarantee | How it is enforced |
|---|---|
| Both modes draw the same rows (nothing added or dropped by the toggle) | `web/src/views/views.test.tsx` ("C3: identical marks in both modes"). It renders each chart to static markup in both modes and compares the sorted set of `data-mark-id` values. It also checks that set equals the ids in the fixture (every film, every bin, every genre). It includes view 01 on the log scale with annotation on, and view 04's `orderView04` check that reordering keeps the same films. |
| Encodings are pure functions of mode and summary values | `encodings.ts` header: the functions never filter, sort or change data rows. Misleading view 01 clips through an SVG clip path (`enc.clip`). Rows are never removed. |
| Encoding facts hold (zero baselines, shared scales, windows) | `web/src/lib/lib.test.ts`. It tests, per view: honest view 01 starts both axes at zero in adjusted dollars; honest log covers every film on whole powers of ten; the misleading window is nominal, linear and clips; the window hides almost every film that lost money; view 02 baseline and zoom; view 03 panel counts, shared y scale, same year range in both modes, and that the annotated genre is never `Other`; view 04 shares one x domain across modes; view 04 visible bar counts; view 05 domains and success rules. It also tests the genre palette (slot order, gray for `Other` and unknown genres), `columnsToRows`, and number formatting. |
| No hardcoded numbers in text | A rule in the header of `web/src/content/copy.ts`: every number in the copy comes from data or `meta.json` through function arguments. This is a convention. No automated test checks it. Some static prose contains scale constants such as "0 to 10". The current rising genre, the leaders, the overlap counts, the window counts and the methods figures are computed at render time. |
| Colors never change between modes | Section 6. `makeGenreColor` takes only the genre list. No color argument exists in any encoding function. |
| Data files are consistent with the build | `data/validate.py` (section 2.4; extension files in section 10.4). |
| Tests for views 06 to 13 | Section 10.6. |
| The excluded-film list cannot go stale | `build.py` stops if an entry in `EXCLUDED_FILMS` does not match the data. `validate.py` checks that no excluded film appears in views 04 or 05. |
| Reduced motion | `MotionConfig reducedMotion="user"` in `web/src/App.tsx`. |

## 8. Caveats

From `meta.rules`, `meta.json` and the code:

- **Dataset end.** The data ends at 2026-11-27 (`meta.latest_release_date`). Later films are
  absent, and every ranking is a ranking within this dataset. 2026 is a partial year (731 films
  against 1,328 in 2025) and is left out of view 03.
- **Two sources and the seam at 2017.** Films before 2017 come from the Kaggle snapshot, which
  holds films with any vote count. Films from 2017 on come from the TMDB API, which was asked
  only for films with at least 20 votes. Both are TMDB data. The film mix still shifts at 2017
  for this reason: Documentary is 7.9% of the genre labels of all Kaggle films from 2010 to
  2016, 4.8% of those of films with at least 20 votes (counted on the refreshed votes), and 4.1%
  of those of TMDB API films from 2017 to 2019. Film counts per year jump at 2017 (1,471 in
  2016, 2,442 in 2017). Film counts and genre shares can therefore step at 2017 in views 02 and
  03 because of the source change and not because of the films. Vote counts and ratings do
  compare across 2017: the votes of the older films were read again from the TMDB API on
  2026-11-30, for 44,345 of 44,862 Kaggle films (`meta.sources.votes_refresh`: `refreshed`,
  `kaggle_films`, `fetched_first`, `fetched_last`). The 517 films that TMDB no longer lists
  (`not_on_tmdb`) keep the votes counted when the snapshot was taken, and none was left unfetched
  (`not_fetched` 0). Before this refresh the Kaggle films carried votes counted in 2017, so
  recent films led any list ranked by votes; now the 25 most voted films in view 08 come from
  many years (Interstellar, Inception, The Avengers, The Dark Knight, Avatar).
- **Recent revenue.** Revenue is what TMDB lists on the day the data was fetched. Films released
  in the last months of the data may still be in cinemas, so their revenue can still grow
  (`meta.rules.recent_revenue`).
- **CPI after 2024.** 2025 and 2026 use the mean of the monthly values, not an annual average
  (section 4).
- **Lifetime gross.** Revenue includes re-releases. Adjusting it by the original release year's
  CPI overstates older films that earned money in later re-releases (`meta.rules.lifetime_gross`).
- **Reported figures.** Budgets and revenues are the figures reported to TMDB, not audited
  accounts. Most films do not report both. 7,617 of 59,915 catalogue films (12.7%) are in the
  financial set, so it is a small subset of the catalogue. The step "Drop budget or revenue of 0
  or missing" removes 52,211 films.
- **US prices only.** Worldwide revenue is adjusted with US consumer prices. Exchange rates and
  price changes in other countries are not considered.
- **Catalogue coverage over time.** TMDB may list recent films more completely than old ones,
  so part of any growth over time can reflect the catalogue and not the films.
- **Multi-genre counting.** In view 03 a film with several genres counts once in each, so the
  stacked total is a count of genre tags and is larger than the count of films. The total of
  the tallest stack year is 4,819 tags (`maxStackTotal`).
- **Primary genre.** View 01 colors by the first genre TMDB lists. This is an order TMDB gives,
  not a judgement about the film's main genre.
- **Rating filter.** View 02 keeps 33,099 of 59,915 catalogue films (55.2%) because of the
  50-vote minimum.
- **Excluded film.** Alice in Wonderland (1951) is removed from views 01, 04 and 05 only.
  Other films with wrong money values may remain, because the filters catch only zero values,
  values at or below $1,000, and the one documented exclusion.
- **Small budgets and ROI.** ROI on very small budgets can be extreme. View 05 applies a budget
  floor (10th percentile by default) to the ROI metric only, and says so on the page.
- **Missing values after filters.** The CPI data has to cover 1915 to 2026 and 2024, or the build
  stops. Fields with null or non-finite values fail validation.

## 9. Decisions on the project brief

The code is the source of truth. These are the places where the code and
`PROJECT_BRIEF_FULL.md` differed when the build was checked against the brief, and what the
team decided for each.

- **View 01 misleading window** (brief 3.1): changed to match the brief. It used to be a
  survivorship window (budget 50th to 99th percentile, revenue 75th to 99th) that hid nearly
  every film that lost money. It is now a window that trims the extremes so the trend climbs
  steeply (section 5.1). The data cannot make the trend genuinely tighter; section 5.1 says
  why.
- **View 03 panel order** (brief 3.3): accepted by the team. The brief says panels are sorted by
  recent growth or total count. The code uses the `genres` list order (tag count, with `Other`
  last), which is a count order.
- **View 05 ROI floor default** (brief 3.5): accepted by the team. The brief says the default
  comes from the suspect threshold. The code defaults to the 10th percentile of budgets
  ($1,800,000). The $1,000 suspect threshold is a separate filter in the build.
- **View 04 bars** (brief 3.4: top 15): accepted by the team. The code shows at most 15 and as
  few as 5 on a short chart. All 41 rows stay in the DOM.
- **View 01 stats** (brief 1.3): accepted by the team. The brief lists Pearson r and r squared
  for nominal and log-log. The JSON also has adjusted and adjusted log-log variants, which
  honest mode uses.

## 10. Extension: views 06 to 13

Views 06 to 13 sit after the conclusion, under a heading that says they go beyond the
approved proposal (`PROJECT_BRIEF_FULL.md`, Part F). Views 01 to 05, the steps in section 2.2,
`meta.steps` and the five original output files are unchanged. The extension adds files and
checks, listed here. Extension figures are in `meta.extension` and `meta.ml`, the new files in
`web/public/data/`, and constants in `data/extension.py` and `data/ml.py`.

### 10.1 Film sets and filters

| View | Film set | Extra filter |
|---|---|---|
| 06 Release month | Financial set, 7,617 films | None (`view06_month.json`, `count`) |
| 07 Runtime and rating | Catalogue films with at least 50 votes, 33,099 films | `extension_films_min_vote_count` 50, the same threshold as view 02 (`meta.extension.steps`: 59,915 to 33,099, dropped 26,816) |
| 08 Votes and rating | Same 33,099 films as view 07 (`extension_films.json`) | None |
| 09 Studios | Financial set, 7,617 films | None |
| 10 to 13 | Financial set, split by release year (section 10.3) | Train 3,900 films, test 3,717 (`meta.ml.split`) |

Views 07 and 08 round `vote_average` to 1 decimal and sort by `id` (`build_extension_films`).
The release month in view 06 comes from `release_date`. The step log for the extension is kept
in `meta.extension.steps` and `meta.ml.steps`, separate from `meta.steps`.

### 10.2 What `extension.py` computes

| Output | Contents |
|---|---|
| `view06_month.json` | `slope` 0.9872, `intercept` 0.5378, `r2` 0.4234: least squares of `ln(revenue_adj)` on `ln(budget_adj)` over all 7,617 films (`np.polyfit`, r2 as 1 minus residual over total sum of squares). `overall_relative_median` 1.345. `months`: 12 rows with `count`, `revenue_sum` (nominal), `revenue_adj_sum`, `median_revenue_adj`, `share_profitable` (revenue above budget), and `relative_median`, `relative_p25`, `relative_p75` |
| `extension_films.json` | `pearson_runtime_rating` 0.1744; `spearman_logvotes_rating` 0.2367 (Pearson on ranks of `log10(vote_count)` and `vote_average`); `runtime_bins`; `top_voted`; `films` (columns `id, title, year, genre, runtime, vote_average, vote_count`, with `genre` as indexes into `codes`); `codes` |
| `view09_studios.json` | `studios` (top 12), `concentration` by decade, `unknown_films` 156, `unknown_share_of_total_adj` 0.0014, `total_revenue_adj` 1,150,687,372,021 |

How they are computed:

- **Relative revenue (view 06).** `relative = exp(residual)` of the fit above: a film's revenue
  divided by the revenue its budget predicts, 1.0 on the fit line. Each month's
  `relative_median`, `relative_p25` and `relative_p75` are quantiles of that ratio for the
  month's films. The all-films median is `overall_relative_median` (`meta.extension.rules.month_fit`).
- **Runtime bins (view 07).** 10-minute bins from 60 to 210 (`RUNTIME_BIN_START`,
  `RUNTIME_BIN_END`, `RUNTIME_BIN_WIDTH`), 15 bins. The first (60 to 70) holds every film under 70
  minutes, the last (200 to 210) every film of 200 minutes or more (`open_low`, `open_high`).
  Each bin has `n`, `mean`, `median`, `p25`, `p75` of `vote_average`. A bin with fewer than 30 films
  is flagged `thin` (`RUNTIME_MIN_BIN_N`). With the current data no bin is thin: the smallest, 190 to 200 minutes, holds 40 films.
- **Top voted (view 08).** The 25 films with the most votes (`TOP_VOTED_N`, ties by id), each with
  `rating_rank`: rank by `vote_average` among the 33,099 films, 1 = highest, ties share the lowest
  rank. Examples: Interstellar 56, Avengers: Infinity War 214, Avatar 1,820.
- **Studio split (view 09).** Each film's nominal and adjusted revenue is divided equally among
  its listed production companies. A company repeated within one film counts once. A film with
  no company is credited to `Unknown` (`credit_table`). `Unknown` is left out of the top 12 and
  the concentration shares, and its share is reported separately. The 12 studios are the
  largest by credited adjusted revenue (`STUDIO_TOP_N`, ties by name). `share_of_total_adj`
  divides by all adjusted revenue including `Unknown`. `median_revenue_adj_per_film` is the
  median of the full, unsplit adjusted revenue of the company's films.
- **Concentration (view 09).** For the decades 1970, 1980, 1990, 2000, 2010, 2020 (`DECADES`), the
  share of that decade's adjusted revenue credited to the top 5 and top 10 companies of the
  decade (`CONCENTRATION_TOPS`). The 2020 decade is marked `partial`: the data ends in 2026
  (`studio_split` in `meta.extension.rules` says the last decade is partial). Top 5 runs from
  0.4736 (1970s) to 0.1503 (2000s), 0.1826 (2010s) and 0.1794 (2020s so far); top 10 from 0.6137 to
  0.2561, 0.2652 and 0.2876 (`concentration`).

### 10.3 Machine learning (`data/ml.py`)

Models are fitted only in `data/ml.py` with scikit-learn, a pipeline-only dependency. The site
loads the resulting JSON and contains no model code. Every model uses `random_state` 0 (`SEED`).

| Item | Value (`meta.ml`, constant) |
|---|---|
| Target | `ln(revenue_adj)` (`meta.ml.target`) |
| Split | Time based. Train: release year up to 2010 (`TRAIN_LAST_YEAR`), 3,900 films. Test: 2011 to 2026, 3,717 films. The test set is not used for fitting, the genre list or the studio list (`meta.ml.split.rule`) |
| Regressor | `HistGradientBoostingRegressor`, `max_iter` 300, `learning_rate` 0.05 (`REG_PARAMS`), other settings at the library default |
| Baseline | `LinearRegression` on `log_budget` alone |
| Classifier | `HistGradientBoostingClassifier`, library defaults, `random_state` 0 |
| Quantile models | Two `HistGradientBoostingRegressor` with `loss="quantile"`, quantiles 0.1 and 0.9, same `REG_PARAMS` |

Features (`meta.ml.features`, `feature_names`, `make_features`):

- **Honest set, 23 columns, known before release:** `log_budget` (log of `budget_adj`), `year`,
  `month`, `runtime`, `primary_*` (one-hot of the first listed genre among the training set's top 8
  genres, else `primary_Other`), `has_*` (flag for each of the top 8 genres the film lists),
  `n_companies` (distinct companies), `major_studio` (1 if the film lists any of the 10 companies
  on the most training films, else 0). The top 8 genres are Drama, Comedy, Thriller, Action,
  Romance, Adventure, Crime, Science Fiction. Both lists are computed on the training set only
  (`GENRE_TOP_N`, `MAJOR_STUDIO_N`, `meta.ml.features.top_genres`, `major_companies`).
- **Leaky set, 25 columns:** the honest set plus `log1p_votes` (log of one plus `vote_count`) and
  `vote_average`, which only exist after release.
- **Names used on the site:** "as often published" for the leaky model scored on its own
  training films, and "honest redesign" for the honest model scored on the test films.

Metrics (`regression_metrics`, `ml_revenue.json` `metrics`), all on log revenue:

| Model, films | R2 (`r2_score`) | `mae_log` | `median_abs_pct_error` |
|---|---|---|---|
| Leaky, train | 0.8913 | 0.4903 | 0.3444 |
| Leaky, test | 0.5759 | 1.1524 | 0.6702 |
| Honest, train | 0.7781 | 0.7217 | 0.5015 |
| Honest, test | 0.4183 | 1.3703 | 0.7621 |
| Baseline (budget only), test | 0.3688 | 1.4068 | 0.7454 |

`mae_log` is the mean absolute error of the log prediction. `median_abs_pct_error` is the median
of `abs(exp(predicted - actual) - 1)`, so it is a share of the actual revenue.

- **Importance.** Permutation importance by feature family, with an own implementation
  (`grouped_importance`): all columns of a family are shuffled together with one row order, and
  the value is the drop in R2 on the test set. It is the mean and standard deviation over 10
  repeats (`IMPORTANCE_REPEATS`), `RandomState(0)`. Families: budget, year, month, runtime, genre
  (`primary_*` and `has_*`), studios (`n_companies`, `major_studio`), and, for the leaky model,
  votes (`log1p_votes`, `vote_average`). Honest model, mean: budget 0.6578, studios 0.0503, runtime
  0.0462, genre 0.0175, year 0, month -0.0015. Leaky model: votes 0.4716, budget 0.2517
  (`ml_drivers.json`).
- **Partial dependence.** Computed by hand for the honest model (`partial_dependence`): one
  setting is applied to every training film, the log predictions are averaged and
  exponentiated to dollars. Grids: budget 30 points, geometric, from the 2nd to the 98th
  percentile of training `budget_adj` (`PD_BUDGET_POINTS`, `PD_LOW_PCT`, `PD_HIGH_PCT`); month 1 to
  12; runtime 25 points, linear, 2nd to 98th percentile (80.0 to 170.0 minutes); year 25 points
  from 1915 to 2010; genre the 8 genres plus `Other` (9). For genre, the primary one-hot and that
  genre's `has_*` flag are set and other flags stay as observed.
- **Hit classifier.** A film is a hit if `roi >= 2` (`HIT_ROI`, return as revenue divided by
  budget, nominal). Honest features, same split. The 0.5 probability threshold turns a probability
  into "predicted hit". Reported in `ml_hit.json`: `base_rate_train` 0.5126, `base_rate_test`
  0.4391, `accuracy_test` 0.5959, `majority_accuracy_test` 0.5609 (the larger of the hit and
  non-hit shares in the test films), `roc_auc_test` 0.6271, `brier_test` 0.2398. `calibration`
  has 10 equal-width probability bins (`CALIBRATION_BINS`; empty bins omitted, 10 are present):
  mean predicted probability, observed hit rate and `n`. `surprises` lists 10 films each
  (`SURPRISES_N`): predicted hit with `roi < 1` (`FLOP_ROI`), most confident first; and predicted
  flop with `roi >= 2`, least confident first. Ties are broken by id.
- **Predictor grid (view 13).** `ml_predictor.json` holds the honest regressor's median, the two
  quantile models' 10th and 90th percentiles, and the classifier's probability for every
  combination of 12 budgets, 9 genres, 12 months, 5 runtimes (90, 105, 120, 135, 150, from
  `PRED_RUNTIMES`) and 2 studio settings: 12 x 9 x 12 x 5 x 2 = 12,960 cells. The 12 budgets are
  geometric from the 5th to the 95th percentile of training `budget_adj` ($1,845,053 to
  $173,202,515). `year` is fixed at 2010 and `n_companies` at the training median (2.0), and genre
  flags are set to the primary genre only (`meta.ml.predictor`). Dollars are stored as multiples
  of $10,000 (`PRED_MONEY_UNIT`). The three separate models can cross, so each cell is sorted so
  that p10 <= median <= p90 (133 cells were re-ordered, `quantile_crossings_fixed`). The grid is
  flat, ordered budget, genre, month, runtime, major studio, the last varying fastest
  (`index_order`).
- **At runtime.** The browser does not run a model. View 13 turns the five selections into an
  index (`predictorIndex` in `web/src/lib/model.ts`) and reads the stored cell. The chart row for
  each budget changes only the budget index.

### 10.4 Outputs and checks

| File | Contents | Bytes (`meta.extension.outputs`, `meta.ml.outputs`) | Budget in `validate.py` |
|---|---|---|---|
| `view06_month.json` | View 06 (above) | 2,529 | 20 KB |
| `extension_films.json` | Views 07 and 08 (`genre` coded, as in view 01) | 1,532,583 | 2 MB |
| `view09_studios.json` | View 09 | 2,767 | 20 KB |
| `ml_revenue.json` | `metrics`, `misleading_points` (3,900 training films, columns `id, title, year, genre, actual, predicted`), `honest_points` (3,717 test films, same columns plus `predicted_leaky`, `predicted_baseline`), in dollars | 497,564 | 600 KB |
| `ml_drivers.json` | `importance_honest`, `importance_leaky`, `partial_dependence` | 2,382 | 50 KB |
| `ml_hit.json` | Classifier metrics, `calibration`, `surprises` | 3,909 | 100 KB |
| `ml_predictor.json` | Grid (above) | 272,143 | 300 KB |

`extension_films.json` is now 1,532,583 bytes (33,099 films), so its budget in `validate.py` was raised from 1 MB to 2 MB. The file grew because the vote refresh lifted the number of catalogue films with at least 50 votes from 19,974 to 33,099.

`validate.py` (`check_extension`) adds these checks: no null or non-finite value in the new files;
each file under its budget; the new files equal the outputs listed in `meta.extension` and
`meta.ml`. View 06: 12 months in order, counts sum to 7,617, shares within 0 to 1, `0 < p25 <=
median <= p75`, and adjusted totals above nominal totals. Extension films: exact columns and
equal lengths, vote counts at or above 50, `count` equal to the catalogue survivors at 50 votes,
unique ids, correlations within -1 to 1, bin counts sum to `count`, `thin` agrees with `n`,
`p25 <= median <= p75`, 25 top voted films in descending vote order. View 09: 12 studios in
descending credited revenue, no `Unknown`, shares sum to at most 1, `top5 <= top10`, decades as
listed. ML: train plus test equals 7,617; the metric sets are complete; the point columns are
exact and every point id is in view 05; training years are not above 2010 and test years are
above it; predictions are positive; importance families are the expected sets; partial
dependence curves are positive with 30 budget points and 12 month points; hit metrics are within 0
to 1, calibration counts sum to the test count, and each surprise respects its probability and
`roi` condition; the predictor has 12,960 cells, every array has that length, `hit_prob` is within 0
to 1, p10 <= median <= p90 in every cell, and `fixed.year` equals the last training year.

### 10.5 Views

All extension views use gray and the accent color only. Genre color (section 6) is not used.
Section 5's rule that every view has a Misleading and an Honest encoding of the same rows holds
only for views 06 and 10 (see the view 10 note). Views 07, 08, 09, 11, 12 and 13 have no toggle
(`withToggle={false}` in `web/src/App.tsx`). The `mode` they receive is not used for drawing.
Each chart has a hidden `DataTable` of its rows and, where marks exist, `data-mark-id`
attributes. Numbers in the copy come from the data, as in section 7. Argumentative lines in
`copy.extension` carry `// TEAM REVIEW` markers.

**View 06: Does release month matter once budget is accounted for?** Data `view06_month.json`.
One mark per month in both modes (12).

| Encoding | Misleading | Honest |
|---|---|---|
| Measure | Total nominal revenue by month (`revenue_sum`) | Median relative revenue (`relative_median`) with a line from `relative_p25` to `relative_p75` |
| Mark | Bar | Dot and range line |
| Y scale | Linear, from 0 to the largest total, `nice` | Log, powers of two around 1, symmetric, wide enough for every range (`ratioDomain`, `ratioTicks`); labels such as 0.5x |
| Reference | None | Dashed line at `overall_relative_median` (1.345), labeled as the typical film of any month |
| Annotation | Outlines the month with the biggest total and the month with the most films (June $92,863,073,718 nominal; September, 872 films) and a note under the chart | Names the months with the highest and lowest `relative_median` (June 1.721, September 0.895) |

X is the month, a band scale of 12. On narrow charts the tick labels shrink to one letter.
Interactions: the mode toggle, a tooltip over each month's full column, and a data table
(month, films, total, median and quartiles as multiples).

**View 07: Do longer films rate higher?** Data `extension_films.json`, no toggle. Every film
is a faint dot (radius 1.6, opacity 0.14) at (runtime, `vote_average`). On top, each runtime bin
is a dot at the median with a line from `p25` to `p75`. X is linear, from 20 minutes below the
first bin to 10 above the last (`runtimeDomain`), and the two open-ended bins are drawn across that
padding and labeled. Y is linear, 0 to 10. A thin bin is drawn hollow and dashed. Annotation:
rings the thin bin and states its film count. Films outside the drawn axis are not plotted
(`filmsOutsideRuntime`). Tooltip per bin; data table of bins. Pearson r is 0.1744 and r squared
(`sharedVariation`) is the square of it.

**View 08: Are the most popular films the best rated?** Data `extension_films.json`, no
toggle. One faint dot per film (radius 2, opacity 0.2) at (`vote_count`, `vote_average`). X is
log, from 0.8 times the smallest vote count to 1.2 times the largest, ticks at 100, 1,000 and
10,000. Y is linear, 0 to 10. Annotation: the 25 most-voted films as larger dark dots, at most 5
of them named (`pickLabels`, labels at least 15 px apart), and the highest-rated film ringed in
the accent color. The sentence under the chart reads the rank facts from `top_voted`
(`popularitySummary`). Hover snaps to the nearest film within 20 px (Voronoi) and gives a tooltip.
The Spearman value is 0.2367.

**View 09: How concentrated is box office among studios?** Data `view09_studios.json`, no
toggle. Two panels, side by side from 720 px width, stacked below that. Left: one bar per studio
(12), sorted by `share_of_total_adj`, linear from 0, with the share as a label. Right: two lines
over the five decades, top 5 and top 10 share, linear from 0 to the largest top 10 share. The
2020s point is hollow, the line into it dashed and the point labeled as so far. Annotation:
outlines the studio with the highest `median_revenue_adj_per_film` (Marvel Studios, $909,210,356) with a
note under the chart. Tooltips on bars and decades; two data tables.

**View 10: Can we predict revenue?** Data `ml_revenue.json`. This view is the documented
exception to "same data, different encoding" (Part F of the brief): the toggle changes how the
model is scored, so the marks differ between modes.

| | Misleading ("as often published") | Honest ("honest redesign") |
|---|---|---|
| Model | Leaky features | Honest features |
| Films drawn | 3,900 training films (`misleading_points`) | 3,717 unseen test films, 2011 to 2026 (`honest_points`) |
| Readout | R2 0.89 and typical miss 34% (`leaky_train`, 0.8913 and 0.3444) | R2 0.42, budget-only R2 0.37 and typical miss 76% (`honest_test`, `baseline_test`, 0.4183, 0.3688 and 0.7621) |
| Tooltip | Actual and predicted | Plus the leaky and budget-only predictions for that film |
| Annotation | Two lines: graded on training films with vote counts, and the honest R2 | None |

Both modes use one pair of log axes, actual on x and predicted on y, with one domain taken from
every point of both sets (`revenueDomain`), so the toggle does not rescale the plot. A dashed
diagonal marks predicted equals actual. Marks are dots (radius 2, opacity 0.3). Hover snaps to
the nearest film within 24 px.

**View 11: What drives the prediction?** Data `ml_drivers.json`, no toggle. Top: one bar per
feature family for the honest model, from 0, with a whisker of one standard deviation. Below:
four partial-dependence panels (budget on a log x axis, month, runtime, genre) sharing one y
scale from 0, so heights compare across panels. The year curve is in the file but not drawn.
Annotation: outlines each family's bar at the leaky model's value and adds the `votes` row.
Tooltips per bar and per point; tables for both.

**View 12: Hit or flop?** Data `ml_hit.json`, no toggle. Readout of `accuracy_test` and
`majority_accuracy_test` (0.5959 and 0.5609, shown as 60% and 56%). The chart is a calibration plot:
one dot per probability bin at (mean predicted, observed hit rate), both axes 0 to 100%, with a
dashed diagonal. Dot area carries `n` (square-root scale, radius 3 to 11 px). Bins under 30
films are hollow (`SMALL_BIN`). Beside it, two lists of 10 surprises, each with title, year,
probability and return on budget. A table lists the bins. There is no annotation.

**View 13: Try a film.** Data `ml_predictor.json`, no toggle. Five controls: budget (12
values), genre (9), month, runtime (5) and major studio (no or yes). It starts on a typical
film read from the axes: the middle budget, month and runtime, the first genre, not a major
studio (`defaultSelection`). Readouts: middle guess, low and high guess, and hit odds. The chart has one
row per budget on a log x axis (the chosen film's p10 to p90 as a line, the median as a dot);
the chosen budget's row is thicker, and a dashed line marks the chosen budget. Clicking a row
picks that budget. Annotation: the high guess as a multiple of the low guess. A table lists
every budget for the chosen film.

### 10.6 Guarantees and tests

| Guarantee | How it is enforced |
|---|---|
| Views 06 to 09 draw the same marks in both modes and on a phone | `web/src/views/extension.test.tsx` (view 06 `C3`: one mark per month in both modes; view 07 every bin and every film inside the axis; view 08 every film once; view 09 one mark per studio and two per decade) |
| Extension encodings and helpers | The same file tests `ratioDomain` (symmetric around 1, holds every range), `runtimeSpan`, `popularitySummary`, `pickLabels` and `truncate` |
| View 10 shows different films per mode, as stated | `web/src/views/model.test.tsx`: misleading ids equal the training ids, honest ids the test ids; each mode has its score readout |
| Views 11 to 13 | `model.test.tsx`: one bar per family and the panels' point counts; marks identical with the comparison on and on a phone; one dot per calibration bin; the predictor layout, the index order, dollars with low <= middle <= high, the default film, one range per budget; `powerOfTenTicks` |
| Data files match the build | `data/validate.py` (section 10.4) |
| Loaded files have the expected keys | `decodeAs`, `decodeExtension` and `decodeMlRevenue` in `web/src/lib/useData.ts` throw on a missing key |

### 10.7 Caveats

- **Estimates.** Model outputs are estimates, and the copy says so. The model knows only what
  is in the dataset: budget, release year and month, runtime, genres, companies, and (for the
  leaky model) votes. It uses only the columns listed in 10.3.
- **Time split.** Train on films up to 2010 and test on 2011 to 2026, so test scores describe
  unseen later films. Genre and studio lists use training films only. The predictor fixes `year`
  at 2010 because tree models do not extrapolate past the years they were trained on
  (`meta.ml.predictor.year_note`); its figures are in 2024 dollars for a film released that year.
- **Leaky scores.** The "as often published" score uses vote counts and ratings, which exist only
  after release, and is measured on the films the model was fitted on.
- **Same financial set.** Views 06, 09 and 10 to 13 inherit the financial set's limits (section 8):
  films that report budget and revenue, lifetime gross, US prices, and the 2017 source seam (film counts and genre shares; votes and ratings were refreshed, section 8). The
  test films (2011 to 2026) mix both sources and include recent films whose revenue can still grow.
- **Studio split.** Equal splitting ignores each company's real share of a film. Company names
  are counted as written. The 2020s decade is partial. `Unknown` holds 156 films and 0.14% of adjusted revenue.
- **View 06 fit.** The reference is the all-films median, 1.345, not 1.0, because the fit sits
  below the typical film (`meta.extension.rules.month_fit`).
- **Thin and open runtime bins.** The first and last bins collect everything beyond them, and
  bins under 30 films are flagged (none is with the current data). Runtime and rating are correlated at r 0.1744.
- **Hit definition.** A hit is `roi >= 2` on nominal budget and revenue, a rule chosen in the
  code (`HIT_ROI`). 43.91% of the test films meet it (`base_rate_test`).
