# Numbers

Every figure on the site, with the file and field it comes from. Values were computed from the committed JSON in `web/public/data/` at git commit `f0bb898`, by running the site's own formatting and summary code (`web/src/content/copy.ts`, `web/src/lib/encodings.ts`, `web/src/lib/format.ts`). `python data/build.py` regenerates the JSON; after that these values change. Dollar figures use compact form (for example $2.8B) as on the site. Where a value depends on the chart version or a control, each variant is listed.

Sections follow page order. Views 01 to 04 have a chart version toggle (as often published, honest redesign). Per-film tooltip and table values are described by field, not listed row by row.

## View 01: Does a bigger budget mean bigger revenue?

Data: `view01_scatter.json` (type `View01Data`). Financial film set. Window and axis extents come from `summarizeView01` and `view01Encoding` in `web/src/lib/encodings.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the chart | `view01_scatter.json` → `count` | 5,285 films loaded |
| Caption, honest | Adjusted r², film count, nominal r² | `stats.r_squared_adjusted`, `count`, `stats.r_squared_nominal` | Every film, in 2024 dollars. r² = 0.25 across 5,285 films (0.53 in nominal dollars). |
| Axis labels | Base year of the adjusted dollars | `cpi_base_year` | Budget (US$, 2024 dollars); Revenue (US$, 2024 dollars) |
| Log note (honest, log) | r² of the logs, adjusted dollars | `stats.r_squared_loglog_adjusted` | 0.41 |
| Break-even label (honest) | Share of films below the break-even line | `stats.share_lost_money` | 29.6% |
| Step 2 annotation (misleading) | Films outside the window | `films.length` minus count of `films` with `budget` and `revenue` inside the window | 4,172 |
| Step 2 annotation (misleading) | Money-losing films outside the window | count of `films` where `revenue < budget` and outside the window | 1,553 |
| Step 2 annotation (misleading) | All money-losing films | `stats.films_lost_money` | 1,562 |
| Axis, misleading | Budget window (x), nominal | 50th to 99th percentile of `films.budget` | $17M to $200M |
| Axis, misleading | Revenue window (y), nominal | 75th to 99th percentile of `films.revenue` | $100.9M to $858.5M |
| Axis, honest, linear | Budget axis, adjusted | 0 to max of `films.budget_adj` | $0 to $1.7B |
| Axis, honest, linear | Revenue axis, adjusted | 0 to max of `films.revenue_adj` | $0 to $9B |
| Axis, honest, log | Budget axis, adjusted | min and max of `films.budget_adj`, widened to powers of ten | $1K to $10B |
| Axis, honest, log | Revenue axis, adjusted | min and max of `films.revenue_adj`, widened to powers of ten | $1K to $10B |
| Tooltip | Title, year, budget, revenue (nominal or adjusted by mode), return on budget | `films.title`, `year`, `budget` or `budget_adj`, `revenue` or `revenue_adj`; return = `revenue` / `budget`, a multiple as in view 05 | Return ranges from 0.0x to 12,890.4x across films |
| Table (hidden, screen reader) | Title, year, genre, budget, revenue, adjusted budget, adjusted revenue, return, one row per film | `films` (all fields) | 5,285 rows |

Check: films with `revenue < budget` counted from rows = 1,562; `stats.films_lost_money` = 1,562. Share = 29.6%.

In the file but not shown on the site: `stats.pearson_r_nominal` (0.73), `pearson_r_adjusted` (0.50), `pearson_r_loglog` (0.64), `r_squared_loglog` (0.42), `pearson_r_loglog_adjusted` (0.64).

## View 02: How inflated are ratings?

Data: `view02_ratings.json` (type `View02Data`). Catalogue film set, films with at least the minimum vote count.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films and number of bins | `count`, `counts.length` | 9,085 films in 20 bins |
| Caption, honest | Minimum votes for a film to count | `min_vote_count` | Zero baseline, full 0 to 10 range. Only films with at least 50 votes, so a rating from a handful of voters cannot put a film at either end. |
| Annotation (honest) | Mean and median label | `stats.mean`, `stats.median` | Mean 6.36, median 6.4 |
| Annotation (honest) | Shaded band: share of films and band edges | `stats.share_in_band`, `stats.band_low`, `stats.band_high` | 76.9% of films rate 5.5 to 7.5 |
| Step 2 annotation (misleading) | Y axis start, drawn ratio, real ratio of tallest to shortest visible bar | `counts` in bins inside the x window; `view02Distortion` in `encodings.ts` | The y axis starts at 700, not 0. The tallest bar is drawn 15 times the height of the shortest; it holds 2.4 times as many films. |
| Axis, misleading | X window (5th and 95th percentile of rating, rounded) | `stats.p5`, `stats.p95` | 5 to 8 (p5 4.9, p95 7.7) |
| Axis, misleading | Y axis range | `counts` (min of bins in window, max of all, nice) | 700 to 1,900 |
| Axis, honest | X and Y range | fixed 0 to 10; 0 to max of `counts` | 0 to 10; 0 to 1,896 |
| Axis label | Rating scale | fixed constant (`view02Encoding`, x domain 0 to 10) | Average rating (0 to 10) |
| Tooltip | Bin range, film count, share of all films | `bin_edges[i]`, `bin_edges[i+1]`, `counts[i]`, `count` | tallest bin: 6.5 to 7.0: 1,896 films (20.9%) |
| Table (hidden) | Rating from, rating to, films, one row per bin | `bin_edges`, `counts` | 20 rows, counts: 0, 0, 0, 0, 2, 5, 15, 47, 125, 338, 815, 1505, 1844, 1896, 1526, 780, 176, 9, 1, 1 |

## View 03: Which genres are actually growing?

Data: `view03_genres.json` (type `View03Data`). Catalogue film set, years limited by `meta.json` → `view03`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Row count, year span, genre count | `rows.length`, `year_last - year_first + 1`, `genres.length` | 765 rows loaded (85 years by 9 genres) |
| Legend and panel titles | Genre names, in total-count order, with Other last | `genres` | Drama, Comedy, Thriller, Romance, Action, Horror, Crime, Documentary, Other |
| Step 2 annotation | Genre with the largest rise in mean share, its early and late share | `rows` (`share_of_year`) averaged over the first and last 10 years of `year_first` to `year_last`; `view03Rising` | Documentary went from 0.4% of genre labels in 1932 to 1941 to 7.8% in 2007 to 2016. |
| Axis, x | Year range | `year_first`, `year_last` | 1932 to 2016 |
| Axis, misleading | Y maximum: tallest yearly stack | max over years of the sum of `rows.count` | 3,259 |
| Axis, honest, films | Shared Y maximum: largest single genre count in a year | max of `rows.count` | 756 |
| Axis, honest, share | Shared Y maximum: largest genre share in a year | max of `rows.share_of_year` | 33.0% |
| Tooltip (panel) | Genre, year, film count, share of genre labels | `rows.genre`, `year`, `count`, `share_of_year` | e.g. Drama, 2000: 382 films (25.5% of genre labels) |
| Tooltip (stack) | Film count per genre for the year | `rows.count` for that year | one number per genre, same field as above |
| Table (hidden) | Year, genre, films, share of year, one row per year and genre | `rows` | 765 rows |

Check: `films_per_year` sums to 40,344 films; `meta.json` → `view03.films_in_range` = 40,344. Stack axis maximum above is multi-genre counts, so it exceeds the largest `films_per_year` value (1,807).

## View 04: Is Avatar really the biggest?

Data: `view04_ranking.json` (type `View04Data`). Financial film set, union of the nominal and adjusted top lists. The chart shows up to 15 bars (`VIEW04_VISIBLE_BARS`); a short phone chart shows fewer (5 to 15), so the year range in the step 2 note can change with screen height.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `films.length` | 41 films loaded |
| Caption, honest | Base year of adjusted dollars | `cpi_base_year` | Highest worldwide revenue in 2024 dollars, adjusted with the CPI. Arrows show each film's move from the nominal ranking. |
| Step 2 annotation (misleading) | Number of films shown, release year range, oldest film year, and its dollar factor | top rows by `rank_nominal` (count and min and max `year`); oldest film: `revenue_adj / revenue`; `view04Summary` | All 15 films here were released between 1997 and 2017. Nominal dollars ignore inflation: one dollar in 1937 bought what 21.78 dollars buy in 2024. |
| Step 2 annotation (phone, 5 bars) | Same line with fewer bars | same, with 5 bars (a chart about 100 px tall) | All 5 films here were released between 1997 and 2015. Nominal dollars ignore inflation: one dollar in 1937 bought what 21.78 dollars buy in 2024. |
| Leader line (honest) | Adjusted leader, its year, nominal leader and its adjusted rank | `title`, `year` where `rank_adjusted` = 1; `rank_adjusted` of the film where `rank_nominal` = 1 | Gone with the Wind (1939) tops the ranking in 2024 dollars. Avatar, first in nominal dollars, is at rank 3. |
| Caveats | Latest release date, CPI series, publisher, base year | `meta.json` → `latest_release_date`, `cpi.series`, `cpi.publisher`, `cpi.base_year` | Ranked within this dataset only: its latest release date is 2017-12-27, so later films are missing. Lifetime grosses include re-releases, so adjusting the whole total by the original release year's prices can overstate older films. Inflation: CPI-U (series CUUR0000SA0, US Bureau of Labor Statistics), 2024 dollars. |
| Bar labels and rank column | Revenue per bar and its rank; honest mode adds the rank change arrow | `revenue` or `revenue_adj`; `rank_nominal` or `rank_adjusted`; change = `rank_nominal - rank_adjusted` | see the two lists below |
| Tooltip | Nominal revenue and rank, adjusted revenue and rank | `revenue`, `rank_nominal`, `revenue_adj`, `rank_adjusted` | $2.8B nominal, rank 1; $4.1B in 2024 dollars, rank 3 |
| Table (hidden) | Title, year, revenue, adjusted revenue, both ranks, one row per film | `films` | 41 rows |

Misleading mode: the 15 bars, rank, title, year and bar label (`rank_nominal`, `title`, `year`, `revenue`):

| Rank | Title | Year | Revenue (nominal) |
|---|---|---|---|
| 1 | Avatar | 2009 | $2.8B |
| 2 | Star Wars: The Force Awakens | 2015 | $2.1B |
| 3 | Titanic | 1997 | $1.8B |
| 4 | The Avengers | 2012 | $1.5B |
| 5 | Jurassic World | 2015 | $1.5B |
| 6 | Furious 7 | 2015 | $1.5B |
| 7 | Avengers: Age of Ultron | 2015 | $1.4B |
| 8 | Harry Potter and the Deathly Hallows: Part 2 | 2011 | $1.3B |
| 9 | Frozen | 2013 | $1.3B |
| 10 | Beauty and the Beast | 2017 | $1.3B |
| 11 | The Fate of the Furious | 2017 | $1.2B |
| 12 | Iron Man 3 | 2013 | $1.2B |
| 13 | Minions | 2015 | $1.2B |
| 14 | Captain America: Civil War | 2016 | $1.2B |
| 15 | Transformers: Dark of the Moon | 2011 | $1.1B |

Honest mode: the 15 bars, rank, title, year, bar label and rank change (`rank_adjusted`, `title`, `year`, `revenue_adj`, `rank_nominal - rank_adjusted`):

| Rank | Title | Year | Revenue (2024 dollars) | Change |
|---|---|---|---|---|
| 1 | Gone with the Wind | 1939 | $9B | ▲241 (up 241, from nominal rank 242) |
| 2 | Bambi | 1942 | $5.1B | ▲462 (up 462, from nominal rank 464) |
| 3 | Avatar | 2009 | $4.1B | ▼2 (down 2, from nominal rank 1) |
| 4 | Snow White and the Seven Dwarfs | 1937 | $4B | ▲720 (up 720, from nominal rank 724) |
| 5 | Star Wars | 1977 | $4B | ▲68 (up 68, from nominal rank 73) |
| 6 | Titanic | 1997 | $3.6B | ▼3 (down 3, from nominal rank 3) |
| 7 | Cinderella | 1950 | $3.4B | ▲468 (up 468, from nominal rank 475) |
| 8 | The Exorcist | 1973 | $3.1B | ▲202 (up 202, from nominal rank 210) |
| 9 | The Sound of Music | 1965 | $2.9B | ▲422 (up 422, from nominal rank 431) |
| 10 | Jaws | 1975 | $2.7B | ▲178 (up 178, from nominal rank 188) |
| 11 | Star Wars: The Force Awakens | 2015 | $2.7B | ▼9 (down 9, from nominal rank 2) |
| 12 | E.T. the Extra-Terrestrial | 1982 | $2.6B | ▲54 (up 54, from nominal rank 66) |
| 13 | One Hundred and One Dalmatians | 1961 | $2.3B | ▲591 (up 591, from nominal rank 604) |
| 14 | The Avengers | 2012 | $2.1B | ▼10 (down 10, from nominal rank 4) |
| 15 | The Empire Strikes Back | 1980 | $2B | ▲139 (up 139, from nominal rank 154) |

## View 05: What even counts as success?

Data: `view05_films.json` (type `View05Data`), plus `meta.json` for the base year and vote threshold. Financial film set. No misleading mode. Defaults: top 10%, minimum budget at the 10th percentile of `budget`, minimum votes `meta.thresholds.min_vote_count`. Success sets come from `view05Success` in `encodings.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 5,285 films loaded |
| Control: Top | Default share of films that count as successful (slider 1% to 50%) | constant `VIEW05_DEFAULT_TOP` in `encodings.ts` | 10% |
| Control: Min budget (return on budget only) | Default floor and its percentile (slider 0% to 50%) | 10th percentile of `films.budget` | $1.8M (10th percentile); exact value $1,800,000 |
| Control: Min votes (rating only) | Default vote floor (slider 0 to 1,000) | `meta.json` → `thresholds.min_vote_count` | 50 |
| Readout (all metrics) | Films passing at least one definition, and all five, at defaults | `view05Overlap`: union and intersection of the five success sets | At the default settings, 1,264 films pass at least one definition. Only 42 pass every one. |
| Caveat (return on budget) | Films the floor leaves out, percentile and floor value | count of `films` where `budget` < the 10th percentile | Return on budget explodes on tiny budgets, so the default floor, the 10th percentile budget of $1.8M, leaves out 527 films. Without it, Paranormal Activity would lead at 12,890x its $15K budget. Some tiny budgets look like errors: The Tiger: An Old Hunter's Tale reports $5K from 17 votes. |
| Caveat, phone form | Same figures, shorter text | same | Tiny budgets make return on budget explode, so the default floor ($1.8M, 10th percentile) leaves out 527 films. |
| Axis, x | Budget range, log, widened to powers of ten | min and max of `films.budget` | $1K to $1B |
| Axis, y | Rating range | fixed constant 0 to 10 (`view05Encoding`) | 0 to 10 |
| Tooltip | Budget, rating and votes, status with the metric value | `films.budget`, `vote_average`, `vote_count`, and the chosen metric field | one film per hover, same fields as the table |
| Table (hidden) | Title, year, budget, revenue, adjusted revenue, profit, return (revenue / budget), rating, votes, one row per film | `films` | 5,285 rows |

Readout by metric at the defaults. "Pass" line is `current(passed, eligible, cutoff)`; the list beside the chart shows the top 10 films as `title` and metric value (leader shown here).

| Metric (`films` field) | Readout line | Top film in the list |
|---|---|---|
| Revenue (`revenue`) | 529 of 5,285 eligible films pass, at $242.3M or more. | Avatar (2009), $2.8B |
| Revenue in 2024 dollars (`revenue_adj`) | 529 of 5,285 eligible films pass, at $454.7M or more. | Gone with the Wind (1939), $9B |
| Profit (`profit`) | 529 of 5,285 eligible films pass, at $173.6M or more. | Avatar (2009), $2.6B |
| Return on budget (`roi`) | 476 of 4,758 eligible films pass, at 7.4x or more. | Gone with the Wind (1939), 100.0x |
| Average rating (`vote_average`) | 531 of 4,349 eligible films pass, at 7.4 or more. | Dilwale Dulhania Le Jayenge (1995), 9.1 |

Values depend on the controls (metric dropdown, Top, Min budget, Min votes). The table above is the defaults; the page opens on Revenue. Min budget applies only to Return on budget and Min votes only to Average rating. The list value uses `t.value`: money in compact form, return as a multiple (`roi`, revenue / budget), rating to one decimal.

## Hero and conclusion

The hero (`copy.hero`) and the conclusion (`copy.conclusion`) contain no data figures. The section kickers 01 to 05 are labels. The conclusion refers to "the first four charts" and "the last chart" in words.

## Numbers typed in `copy.ts` (not read from data)

These are fixed scale facts or counts of controls, not data values. Most match a constant in `web/src/lib/encodings.ts`.

| Where | Text | Matches |
|---|---|---|
| `copy.ts:158`, `:161`, `:168` (View 02 steps and caption) | "0 to 10" | x domain `[0, 10]` in `view02Encoding` |
| `copy.ts:171` (View 02 x axis label) | "(0 to 10)" | same |
| `copy.ts:313` (View 05 y axis label) | "(0 to 10)" | y domain `[0, 10]` in `view05Encoding` |
| `copy.ts:151` (View 02 "why" line) | "half a point" | wording, no data field |
| `copy.ts:123` (View 01 log note) | "ten times the one before" | log axis ticks on powers of ten (`decades` in `encodings.ts`) |
| `copy.ts:386` (conclusion) | "the first four charts" | views 01 to 04 |

## Methods section

Data: `meta.json` (type `Meta`). Every figure below is read from it.

| Where | Says | Source | Value |
|---|---|---|---|
| Data paragraph | Latest release date in the data | `latest_release_date` | 2017-12-27 |
| Film sets paragraph | Catalogue film count | `film_sets.catalogue.films` | 41,515 |
| Film sets paragraph | Financial film count | `film_sets.financial.films` | 5,285 |
| Rules: View 03 | First and last year of the genre view | `view03.year_first`, `view03.year_last` | 1932 to 2016 |
| Rules: View 03 | Minimum films per year to keep a year | `thresholds.genre_min_films_per_year` | 100 |
| Rules: View 03 | Partial year left out, its film count, previous year film count | `view03.partial_year_excluded`, `partial_year_films`, `previous_year_films` | 2017, 493, 1,498 |
| Rules: money | Threshold below which budgets and revenues are dropped | `thresholds.suspect_money_threshold` | $1K |
| Rules: inflation | CPI series, base year | `cpi.series`, `cpi.base_year` | CUUR0000SA0, 2024 |
| Rules: ratings | Minimum votes for a rating to count | `thresholds.min_vote_count` | 50 |
| Rules: ratings | Share of catalogue films that meet it | `vote_count_survivors.catalogue["50"]` / `film_sets.catalogue.films` | 21.9% (9,085 of 41,515) |
| Rules: genre counting | Number of top genres (in the meta text) | `rules.genre_counting`; matches `thresholds.genre_top_n` | 8 |
| Rules: inflation text | Base year reason (text names a month and year) | `cpi.base_year_reason` | Latest year whose annual average covers all 12 months; October 2025 was not collected due to the 2025 lapse in appropriations. |
| Caveats | Latest release date | `latest_release_date` | 2017-12-27 |
| Credits | Data pipeline last run | `build_timestamp` | 2026-11-28T15:15:14+00:00 |
| Excluded films list | Title, year, reason for each film excluded | `excluded_films` | Alice in Wonderland (1951): TMDB lists revenue as $572,000,000, far beyond what a 1951 release earned; it would rank 2nd in the inflation-adjusted ranking on that value alone. |

Rows kept after each cleaning step (table in the section, from `steps`):

| Set | Step | Rows after | Dropped |
|---|---|---|---|
| shared | Raw rows | 45,466 |  |
| shared | Drop rows with a non-numeric id | 45,463 | 3 |
| shared | Drop duplicate ids (keep the most-voted copy) | 45,433 | 30 |
| catalogue | Drop missing or invalid release_date | 45,346 | 87 |
| catalogue | Drop years outside 1915-2017 | 45,113 | 233 |
| catalogue | Drop runtime missing or <= 0 | 43,338 | 1,775 |
| catalogue | Drop films with no genre | 41,515 | 1,823 |
| catalogue | Drop films with no title | 41,515 |  |
| financial | Drop budget or revenue of 0 or missing | 5,352 | 36,163 |
| financial | Drop budget or revenue <= $1,000 (suspect) | 5,286 | 66 |
| financial | Drop films on the documented exclusion list | 5,285 | 1 |

The step names contain figures typed in the pipeline (`data/build.py`), written into `meta.json` → `steps[].step`: "Drop years outside 1915-2017"; "Drop runtime missing or <= 0"; "Drop budget or revenue of 0 or missing"; "Drop budget or revenue <= $1,000 (suspect)".

The data paragraph and "Other sources" read `dataset.name`, `dataset.author`, `dataset.license`, `dataset.file`, `cpi.publisher` and `cpi.series`: The Movies Dataset, Rounak Banik, CC0: Public Domain, movies_metadata.csv, US Bureau of Labor Statistics, CUUR0000SA0.
