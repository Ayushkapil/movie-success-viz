# Methods

A factual description of how the data was prepared and how each chart is encoded. It
describes what the code does. It makes no judgement about the charts. The critique and
reflection are written by the team in the report.

Numbers below come from `web/public/data/meta.json` (cited as `meta.<field>`), the other
JSON files in `web/public/data/`, or constants in the code (cited by file and name). They
reflect the build stamped `meta.build_timestamp` (2026-11-28T15:15:14+00:00). If the data is
rebuilt, `meta.json` is the source of truth, and the on-page methods section reads from it.

## 1. Data source and license

| Item | Value | Where it comes from |
|---|---|---|
| Film data | The Movies Dataset by Rounak Banik, Kaggle, file `movies_metadata.csv` | `meta.dataset` |
| URL | https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset | `meta.dataset.source` |
| License | CC0: Public Domain | `meta.dataset.license` |
| Latest release date in the data | 2017-12-27 | `meta.latest_release_date` |
| Inflation data | US Bureau of Labor Statistics, CPI for All Urban Consumers (CPI-U), U.S. city average, all items, not seasonally adjusted, annual average, series `CUUR0000SA0` | `meta.cpi` |
| CPI API | https://api.bls.gov/publicAPI/v2/timeseries/data/ (BLS Public Data API v2, annual average is period `M13`) | `meta.cpi.api`, `data/build.py` (`fetch_cpi_from_bls`) |

The raw files live in `data/raw/` and are not committed. The CPI file `data/raw/cpi_u.csv`
(columns `year,cpi`) is downloaded on the first run and cached. `meta.cpi.loaded_from` records
which source a given build used (here, the cached file).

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

The build keeps two film sets. Steps 1 and 2 are shared. Steps 3 to 7 build the catalogue.
Steps 8 to 10 build the financial set from the catalogue. Counts are `meta.steps`.

| # | Branch | Step | Rows before | Rows after | Dropped |
|---|---|---|---|---|---|
| 0 | shared | Raw rows | 45,466 | 45,466 | 0 |
| 1 | shared | Drop rows with a non-numeric id | 45,466 | 45,463 | 3 |
| 2 | shared | Drop duplicate ids (keep the most-voted copy) | 45,463 | 45,433 | 30 |
| 3 | catalogue | Drop missing or invalid release_date | 45,433 | 45,346 | 87 |
| 4 | catalogue | Drop years outside 1915 to 2017 | 45,346 | 45,113 | 233 |
| 5 | catalogue | Drop runtime missing or <= 0 | 45,113 | 43,338 | 1,775 |
| 6 | catalogue | Drop films with no genre | 43,338 | 41,515 | 1,823 |
| 7 | catalogue | Drop films with no title | 41,515 | 41,515 | 0 |
| 8 | financial | Drop budget or revenue of 0 or missing | 41,515 | 5,352 | 36,163 |
| 9 | financial | Drop budget or revenue <= $1,000 (suspect) | 5,352 | 5,286 | 66 |
| 10 | financial | Drop films on the documented exclusion list | 5,286 | 5,285 | 1 |

Between the steps the code also does the following (`data/build.py`, `load_and_parse`,
`build_financial`):

- Coerces `budget`, `revenue`, `vote_average`, `vote_count` and `runtime` to numbers
  (unparseable values become missing).
- Parses `genres` and `production_companies` with `ast.literal_eval`. Anything that fails to
  parse becomes an empty list. A film's primary genre is the first genre listed (`meta.rules.primary_genre`).
- Derives `year` from `release_date`.
- On the financial set, derives `profit = revenue - budget`, `roi = revenue / budget`, and the
  adjusted money columns (section 4). Money is rounded to whole dollars, `roi` to 3 decimals,
  `vote_average` to 1 decimal.
- Sorts duplicates by `vote_count` (highest first) and keeps the first copy of each `id`.
  The duplicate copies differ only in `popularity` and `vote_count` (`meta.rules.duplicates`).

Resulting film sets (`meta.film_sets`):

| Set | Films | Used by | Rule |
|---|---|---|---|
| Catalogue | 41,515 | Views 02 and 03 | Valid release date, year 1915 to 2017, runtime above 0, at least one genre, a title |
| Financial | 5,285 | Views 01, 04 and 05 | Catalogue films with budget and revenue both above $1,000, minus the excluded films |

Views 02 and 03 use the catalogue because they need no money data.

### 2.3 Outputs

One file per view plus `meta.json` (`meta.outputs` gives the byte sizes of the five view files).
Views 01 and 05 store one array per field (columnar). The web loader (`columnsToRows` in
`web/src/lib/useData.ts`) turns the arrays back into row objects. It throws if a column is
missing or has the wrong length.

| File | Contents | Bytes (`meta.outputs`) | Budget in `validate.py` |
|---|---|---|---|
| `view01_scatter.json` | 5,285 films (columns `id, title, year, budget, revenue, budget_adj, revenue_adj, genre`), `stats`, `downsampled: false`, `cpi_base_year` | 389,601 | 500 KB |
| `view02_ratings.json` | `bin_edges`, `counts`, `stats`, `min_vote_count`, `bin_width`, `count` | 352 | 20 KB |
| `view03_genres.json` | `genres`, `year_first`, `year_last`, `films_per_year`, long `rows` (`year, genre, count, share_of_year`) | 52,611 | 200 KB |
| `view04_ranking.json` | `top_n`, `cpi_base_year`, `films` (row objects; the union of the nominal and adjusted top 25) | 5,650 | 20 KB |
| `view05_films.json` | `count`, 5,285 films (columns `id, title, year, genre, budget, revenue, revenue_adj, profit, roi, vote_average, vote_count`) | 462,719 | 1 MB |
| `meta.json` | Steps, film sets, thresholds, rules, CPI source, citation, exclusions, output sizes | not listed | 20 KB |

The page loads each view's file lazily as its section approaches (`web/src/App.tsx`,
`useData`). View 03's file is also loaded for view 01, because view 01 needs the genre list
for colors.

### 2.4 What `validate.py` checks

It reads thresholds back from `meta.json`, so it uses the same values as the build. It stops
at the first failed assert. The checks are:

- No null, NaN or infinity anywhere in any output file.
- Each file is under its size budget (table above).
- The step log chains: each step's `rows_before` equals the previous step's `rows_after` in its
  branch, `dropped = rows_before - rows_after`, and the last steps equal the stated film-set sizes.
- View 01: row count equals the financial set; exact column list and equal column lengths;
  budget and revenue above the suspect threshold; years inside the year range; ids unique;
  `cpi_base_year` matches `meta.cpi.base_year`; all four Pearson r values are within -1 to 1;
  the number of films with adjusted revenue below adjusted budget equals `films_lost_money`.
- View 02: `bin_edges` has one more entry than `counts`; counts sum to `count`; edges run from 0
  to 10; `min_vote_count` equals the threshold; `count` equals
  `meta.vote_count_survivors.catalogue` at that threshold; `p5 <= median <= p95`; the in-band
  share is within 0 to 1.
- View 03: 9 genres (top N plus `Other`, `Other` last), unique and trimmed; the year list is
  continuous and ends before the excluded partial year; every year has at least the minimum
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
| `year_min`, `year_max` | 1915, 2017 | Catalogue | The dataset is a mid-2017 snapshot (comment on `YEAR_MAX`) |
| Runtime | above 0 | Catalogue | Missing or 0 runtime dropped |
| `min_vote_count` | 50 | View 02 only (rating histogram) | Ratings from a handful of votes are noise |
| `vote_count_survivors` | Catalogue: 15,574 at 20 votes, 9,085 at 50, 6,031 at 100. Financial: 4,838, 4,349, 3,784 | Reported in meta for the choice of threshold | Candidates are `VOTE_COUNT_CANDIDATES = [20, 50, 100]` |
| `rating_bin_width` | 0.5 | View 02 | 20 bins from 0 to 10 |
| `rating_band` | 5.5 to 7.5 | View 02, honest mode shading and share | `stats.films_in_band` 6,986 of 9,085 (`stats.share_in_band` 0.769) |
| `genre_top_n` | 8 | View 03 | Top 8 genres by tag count in the view's year range, plus `Other` |
| `genre_min_films_per_year` | 100 | View 03 | Shares from a few dozen films swing from year to year (comment on the constant) |
| `ranking_top_n` | 25 | View 04 | The file holds the union of the nominal and adjusted top 25 (41 films, `view04_ranking.json`) |
| Excluded film | Alice in Wonderland (1951), id 12092 | Removed from the financial set | `meta.excluded_films[0].reason`: TMDB lists revenue as $572,000,000, far beyond what a 1951 release earned; it would rank 2nd in the inflation-adjusted ranking on that value alone |

Notes on how some thresholds work:

- **View 03 year range.** `view03_year_range` starts at the last full year (2016) and walks
  back while each year has at least 100 catalogue films. It stops at the first year below 100.
  The result is 1932 to 2016 (`meta.view03.year_first`, `year_last`), covering 40,344 catalogue
  films (`meta.view03.films_in_range`). The smallest year in range is 1938 with 122 films
  (`view03_genres.json`, `films_per_year`).
- **Partial final year.** 2017 is excluded from view 03. The build checks this against the
  data and stops if 2017 has at least half as many films as 2016. It has 493 films against
  1,498 in 2016 (`meta.view03.partial_year_films`, `previous_year_films`).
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
  9,085 films, mean 6.36, median 6.4, 5th percentile 4.9, 95th percentile 7.7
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
- Reason for 2024 (`meta.cpi.base_year_reason`): it is the latest year whose annual average
  covers all 12 months. The 2025 average exists, but October 2025 was not collected because of
  the 2025 lapse in appropriations (comment on `CPI_BASE_YEAR`).
- The build stops if the CPI file lacks any year from 1915 to 2017 or the base year, or holds a
  non-positive value.
- Lifetime gross includes re-releases, so adjusting by the original release year's CPI overstates
  older films that earned money in later re-releases (`meta.rules.lifetime_gross`).
- Adjusting does not change which films lost money, because budget and revenue share one factor.
  `validate.py` asserts this against `stats.films_lost_money`.

## 5. Views

Every view has a "Misleading" encoding and an "Honest" encoding of the same rows, except view 05
(no misleading mode). The two modes differ only in the functions in `web/src/lib/encodings.ts`.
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

- **Data file:** `view01_scatter.json` (financial set, 5,285 films, not downsampled).
- **Marks:** one circle per film. Radius 2.5 px, fill opacity 0.45, filled with the genre color of
  the film's primary genre (section 6). Dimmed marks use opacity 0.07.
- **Axes:** x is budget, y is revenue. Compact currency tick labels.

| Encoding | Misleading | Honest |
|---|---|---|
| Money columns plotted | Nominal `budget`, `revenue` | Inflation-adjusted `budget_adj`, `revenue_adj` (base year 2024) |
| Scale type | Linear only | Linear by default; reader can switch to log |
| X domain | 5th to 99.5th percentile of nominal budget: $750,000 to about $217,900,000 | Linear: 0 to the largest adjusted budget ($1,669,762,941). Log: whole powers of ten around the adjusted extent |
| Y domain | 5th to 98th percentile of nominal revenue: about $304,116 to about $653,934,809 | Linear: 0 to the largest adjusted revenue ($9,031,003,831). Log: whole powers of ten around the adjusted extent |
| Baseline | Non-zero on both axes | Zero on both axes (linear); decades on log |
| Clipping | Yes. An SVG clip path hides points outside the window. They stay in the DOM and the data | No clipping. All points are inside the domain |
| Break-even line | Not drawn | Dashed line where revenue equals budget, with a label giving the share of films below it (`stats.share_lost_money`, 0.2956) |
| Dollars | Nominal | Adjusted to 2024 dollars (axis labels and tooltip say which) |
| Ordering | Not applicable | Not applicable |

The window percentiles are `VIEW01_BUDGET_WINDOW = [0.05, 0.995]` and
`VIEW01_REVENUE_WINDOW = [0.05, 0.98]` in `encodings.ts`. The percentile is computed with
d3-array `quantile` on all nominal values. With this build, 4,710 films fall inside both
windows and 575 fall outside. Of those 575, 113 are above the window (budget or revenue past
the top cut): the biggest budgets and hits. The page computes these two counts live for its
step 2 annotation, which also draws the top edge of the plot in the accent color.

Why this window (brief 3.1 asks for a sub-range where the trend looks tight and steep): the
top cut clips the films that stretch the axes, so the remaining cloud fills the frame and
climbs from the lower left to the upper right, and the bottom cut drops the smallest films.
The data does not allow a window that is genuinely tighter. Every truncated window tried
(a grid of percentile windows on both axes) has a lower Pearson r than the full nominal range,
because cutting a range lowers the correlation. The window was chosen by rendering
candidates and keeping the one with the clearest steep climb. Inside it, r is about 0.67 in
nominal dollars, against 0.50 for the honest chart's adjusted dollars, so the misleading
version still reads as the stronger link. Most of that gap comes from nominal dollars, not
from the cut.

Statistics in the JSON (`stats`): Pearson r and r squared for nominal (0.73, 0.5328), nominal
log-log (0.6449, 0.416), adjusted (0.4985, 0.2485) and adjusted log-log (0.6429, 0.4134), plus
`films_lost_money` 1,562. The honest caption shows r squared for adjusted dollars with the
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

- **Data file:** `view02_ratings.json` (catalogue films with at least 50 votes, 9,085 films, 20
  bins of width 0.5).
- **Marks:** one bar per bin, 20 in both modes. Gray fill. The hovered bar is darker.

| Encoding | Misleading | Honest |
|---|---|---|
| X domain | `[round(p5), round(p95)]` of ratings: 5 to 8 (p5 = 4.9, p95 = 7.7) | 0 to 10 |
| Y baseline | Starts at the shortest bar fully inside the x window, rounded down to a nice tick: 700 (shortest visible bar is 780 films, tallest is 1,896) | 0 |
| Y top | The tallest bar of all bins, rounded up to a nice tick: 1,900 | The tallest bar of all bins (1,896) |
| Clipping | Yes (clip path). Bins outside 5 to 8 stay in the DOM | No |
| Reference marks | None | Mean (6.36, solid line) and median (6.4, dashed line), one label; the 5.5 to 7.5 band shaded with its share of films (76.9%) |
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

- **Data file:** `view03_genres.json` (catalogue films, 1932 to 2016, 9 genres, 765 rows of
  year by genre).
- **Marks:** one area per genre, 9 in both modes (8 genres plus `Other`).

| Encoding | Misleading | Honest |
|---|---|---|
| Layout | One stacked area chart | Small multiples: one panel per genre, 3 columns by 3 rows (`VIEW03_COLUMNS = 3`) |
| Measure | Film count (tag count) | Film count by default; reader can switch to share of the year's genre tags |
| Baseline | Only the bottom band has a flat zero baseline; every other band sits on the ones below | Every panel has a zero baseline |
| Y domain | 0 to the tallest yearly stack: 3,259 | One y scale shared by all panels. Count: 0 to 756 (largest single genre count in any year). Share: 0 to 0.3299 (largest single share) |
| X domain | 1932 to 2016 | 1932 to 2016 (same) |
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

- **Data file:** `view04_ranking.json` (41 films: the union of the top 25 by nominal revenue and
  the top 25 by adjusted revenue, ranked across the whole 5,285 film financial set).
- **Marks:** one horizontal bar per film, rendered as a list. All 41 rows are always in the DOM.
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

At the current build, rank 1 nominal is Avatar (2009, $2,787,965,087) and rank 1 adjusted is Gone
with the Wind (1939, $9,031,003,831). Avatar is 3rd adjusted. Both are read from the data by the
page, not typed. Row order changes with a layout animation (Framer Motion `layout="position"`,
0.6 s), so each row moves from its nominal position to its adjusted position.

The number of visible bars is `floor(height / 20)` capped at 15 and floored at 5
(`VIEW04_MIN_ROW = 20`, `VIEW04_FEWEST_BARS = 5`). A short, sticky phone chart therefore shows
fewer than 15 rows.

When annotated in misleading mode, release years are highlighted in the accent color. The page
also states the span of release years in the visible nominal list. Honest mode states the adjusted
leader and the rank the nominal leader falls to. View 04 shows its caveats (the data ends 2017-12-27 so it
is a ranking in this dataset, lifetime gross includes re-releases, and the CPI source and base
year) in both modes.

Interactions: the mode toggle; hover on a row shows a tooltip with the title, year, nominal
revenue and rank, and adjusted revenue and rank; a data table of all 41 films in nominal order.

### 5.5 View 05: What even counts as success?

- **Data file:** `view05_films.json` (financial set, 5,285 films).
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

- **Palette.** `GENRE_SLOTS` holds 8 fixed colors, in order: `#2a78d6`, `#eb6834`, `#1baf7a`,
  `#eda100`, `#e87ba4`, `#008300`, `#6250d6`, `#e34948`.
- **Assignment rule.** `makeGenreColor(genres)` takes the `genres` list from `view03_genres.json`,
  removes `Other`, and gives slot i to the i-th remaining genre. The list is ordered by the data
  (top genres by tag count), so the assignment is decided by the data, not typed. With the
  current list: Drama `#2a78d6`, Comedy `#eb6834`, Thriller `#1baf7a`, Romance `#eda100`,
  Action `#e87ba4`, Horror `#008300`, Crime `#6250d6`, Documentary `#e34948`.
- **Other.** `Other` and any genre not in the colored list (for example, a film whose primary
  genre is Adventure) use the neutral gray `OTHER_GRAY = #8c8b86`.
- **One lookup for the whole page.** `App.tsx` builds the lookup once from view 03's genre list
  and provides it through context (`GenreColorContext`, `GenreListContext`). Every view and the
  legend read colors from it. This is why view 01 loads view 03's data.
- **Mode.** Color is not an input to any function in `encodings.ts`, so it cannot change
  between modes. The mode only changes positions, scales and ordering.
- **Contrast note in code.** The comment on `GENRE_SLOTS` says every adjacent pair passes the
  color-vision-deficiency and normal-vision separation checks against the `#faf9f6` surface.
  It also says that three of the slots are below 3:1 contrast on the surface (the comment names
  "slots 3, 4 and 5"), so charts using them also carry visible labels or a data table.
- **Where genre color is used.** Views 01 and 03 (marks, legend, tooltip swatches). Views 02, 04
  and 05 use gray and the accent color only.
- **UI colors** (ink, surface, rule, accent) come from CSS variables in `index.css`.

## 7. Guarantees and how they are enforced

| Guarantee | How it is enforced |
|---|---|
| Both modes draw the same rows (nothing added or dropped by the toggle) | `web/src/views/views.test.tsx` ("C3: identical marks in both modes"). It renders each chart to static markup in both modes and compares the sorted set of `data-mark-id` values. It also checks that set equals the ids in the fixture (every film, every bin, every genre). It includes view 01 on the log scale with annotation on, and view 04's `orderView04` check that reordering keeps the same films. |
| Encodings are pure functions of mode and summary values | `encodings.ts` header: the functions never filter, sort or change data rows. Misleading view 01 clips through an SVG clip path (`enc.clip`). Rows are never removed. |
| Encoding facts hold (zero baselines, shared scales, windows) | `web/src/lib/lib.test.ts`. It tests, per view: honest view 01 starts both axes at zero in adjusted dollars; honest log covers every film on whole powers of ten; the misleading window is nominal, linear and clips; the window hides almost every film that lost money; view 02 baseline and zoom; view 03 panel counts, shared y scale, same year range in both modes, and that the annotated genre is never `Other`; view 04 shares one x domain across modes; view 04 visible bar counts; view 05 domains and success rules. It also tests the genre palette (slot order, gray for `Other` and unknown genres), `columnsToRows`, and number formatting. |
| No hardcoded numbers in text | A rule in the header of `web/src/content/copy.ts`: every number in the copy comes from data or `meta.json` through function arguments. This is a convention. No automated test checks it. Some static prose contains scale constants such as "0 to 10". The current rising genre, the leaders, the overlap counts, the window counts and the methods figures are computed at render time. |
| Colors never change between modes | Section 6. `makeGenreColor` takes only the genre list. No color argument exists in any encoding function. |
| Data files are consistent with the build | `data/validate.py` (section 2.4). |
| The excluded-film list cannot go stale | `build.py` stops if an entry in `EXCLUDED_FILMS` does not match the data. `validate.py` checks that no excluded film appears in views 04 or 05. |
| Reduced motion | `MotionConfig reducedMotion="user"` in `web/src/App.tsx`. |

## 8. Caveats

From `meta.rules`, `meta.json` and the code:

- **Dataset end.** The data ends at 2017-12-27 (`meta.latest_release_date`). Later films are
  absent, and every ranking is a ranking within this dataset. The page states this. The build
  comment describes the dataset as a mid-2017 snapshot, and 2017 is treated as partial (493
  films against 1,498 in 2016).
- **Lifetime gross.** Revenue includes re-releases. Adjusting it by the original release year's
  CPI overstates older films that earned money in later re-releases (`meta.rules.lifetime_gross`).
- **Reported figures.** Budgets and revenues are the figures reported to TMDB, not audited
  accounts. Most films do not report both. 5,285 of 41,515 catalogue films (12.7%) are in the
  financial set, so it is a small subset of the catalogue. The step "Drop budget or revenue of 0
  or missing" removes 36,163 films.
- **US prices only.** Worldwide revenue is adjusted with US consumer prices. Exchange rates and
  price changes in other countries are not considered.
- **Catalogue coverage over time.** TMDB may list recent films more completely than old ones,
  so part of any growth over time can reflect the catalogue and not the films.
- **Multi-genre counting.** In view 03 a film with several genres counts once in each, so the
  stacked total is a count of genre tags and is larger than the count of films. The total of
  the tallest stack year is 3,259 tags (`maxStackTotal`).
- **Primary genre.** View 01 colors by the first genre TMDB lists. This is an order TMDB gives,
  not a judgement about the film's main genre.
- **Rating filter.** View 02 keeps 9,085 of 41,515 catalogue films (21.9%) because of the
  50-vote minimum.
- **Excluded film.** Alice in Wonderland (1951) is removed from views 01, 04 and 05 only.
  Other films with wrong money values may remain, because the filters catch only zero values,
  values at or below $1,000, and the one documented exclusion.
- **Small budgets and ROI.** ROI on very small budgets can be extreme. View 05 applies a budget
  floor (10th percentile by default) to the ROI metric only, and says so on the page.
- **Missing values after filters.** The CPI file has to cover 1915 to 2017 and 2024, or the build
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
