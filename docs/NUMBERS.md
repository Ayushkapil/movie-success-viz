# Numbers

Every figure on the site, with the file and field it comes from. Values match the committed JSON in `web/public/data/` and the site's code at git commit `51af85e` (the JSON was last changed at `bfb4cff`). They were computed by running the site's own formatting and summary code (`web/src/content/copy.ts`, `web/src/lib/encodings.ts`, `web/src/lib/extension.ts`, `web/src/lib/model.ts`, `web/src/lib/format.ts`). `python data/build.py` regenerates the JSON; after that these values change. Dollar figures use compact form (for example $2.8B) as on the site. Where a value depends on the chart version or a control, each variant is listed.

Sections follow page order. Views 01 to 04, 06 and 10 have a chart version toggle (as often published, honest redesign); the other extension views show one version. Views 06 to 13 come after the conclusion, in two marked parts ("Beyond the proposal" and the model part). Per-film tooltip and table values are described by field, not listed row by row.

## View 01: Does a bigger budget mean bigger revenue?

Data: `view01_scatter.json` (type `View01Data`). Financial film set. Window and axis extents come from `summarizeView01` and `view01Encoding` in `web/src/lib/encodings.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the chart | `view01_scatter.json` → `count` | 5,285 films loaded |
| Caption, honest | Adjusted r², film count, nominal r² | `stats.r_squared_adjusted`, `count`, `stats.r_squared_nominal` | Every film, in 2024 dollars. r² = 0.25 across 5,285 films (0.53 in nominal dollars). |
| Axis labels | Base year of the adjusted dollars | `cpi_base_year` | Budget (US$, 2024 dollars); Revenue (US$, 2024 dollars) |
| Log note (honest, log) | r² of the logs, adjusted dollars | `stats.r_squared_loglog_adjusted` | 0.41 |
| Break-even label (honest) | Share of films below the break-even line | `stats.share_lost_money` | 29.6% |
| Step 2 annotation (misleading) | Films outside the window | `films.length` minus count of `films` with `budget` and `revenue` inside the window | 575 |
| Step 2 annotation (misleading) | Films above the window: the biggest budgets and hits | count of `films` with `budget` or `revenue` past the top of the window | 113 |
| Axis, misleading | Budget window (x), nominal | 5th to 99.5th percentile of `films.budget` | $750K to $217.9M |
| Axis, misleading | Revenue window (y), nominal | 5th to 98th percentile of `films.revenue` | $304.1K to $653.9M |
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

## Part intro: Beyond the proposal

Code: `PartIntro` with `copy.extension.intro`. Its two paragraphs contain no data figures; they name "five views" and "four more questions" in words (see the typed numbers table below). The part kickers and the view kickers 06 to 13 are labels.

## View 06: Does the release month matter?

Data: `view06_month.json` (type `View06Data`). Financial film set. Months, ticks and labels come from `monthExtremes`, `ratioDomain`, `ratioTicks` and `ratioLabel` in `web/src/lib/extension.ts`. Chart versions: as often published (total nominal revenue bars) and honest (revenue relative to the budget fit). Steps 1 and 2 show the first version, step 3 the second, step 4 hands the toggle to the reader. The step texts (`toggleSteps`) contain no figures; the note under the chart appears on step 2 only.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the chart | `count` | 5,285 films loaded |
| Caption, honest | Fit r², film count, typical film's multiple of the fit, and the multiple 1x | `r2`, `count`, `overall_relative_median` | Both as a multiple of the revenue that a straight-line fit of log revenue on log budget predicts (r² = 0.41, 5,285 films, inflation-adjusted). The typical film earns 1.28x its fit, not 1x, because a long tail of flops pulls the fit line down; the dashed line marks it. |
| Caption, misleading | No figures | not shown | none |
| Reference line label (honest) | Typical film of any month | `overall_relative_median` | Dashed line, 1.28x: the typical film of any month |
| Step 2 note (misleading) | Month with the biggest total and its total and film count; month with the most releases, its film count and total | `months.revenue_sum` and `months.count`; index from `monthExtremes` | June has the biggest total, $70.2B from 454 films. September has the most releases, 612 films, but a total of only $27.7B. |
| Step 2 outlines (misleading) | The two months the note compares | `monthExtremes` | June and September |
| Labels on extremes (honest, annotated) | Highest and lowest typical month with the multiple | `months.relative_median` | Jun 1.67x; Sep 0.83x |
| Axis, misleading, y | Total nominal revenue, from zero, 5 ticks | max of `months.revenue_sum`, nice | $0 to $80B (ticks $0, $20B, $40B, $60B, $80B) |
| Axis, honest, y | Symmetric log ratio axis around 1, powers of two | `months.relative_p25`, `relative_p75` via `ratioDomain` | 0.25x to 4x (ticks 0.25x, 0.5x, 1x, 2x, 4x) |
| Axis, x | Month names (one letter on a narrow chart) | `copy.extension.views.v06.monthShort` | Jan to Dec |
| Tooltip, honest | Film count, typical film multiple, middle half, share profitable | `months.count`, `relative_median`, `relative_p25`, `relative_p75`, `share_profitable` | e.g. June: 454 films. Typical film 1.67x its budget fit, middle half 0.79x to 3.13x. 80% turned a profit. |
| Tooltip, misleading | Total and film count | `months.revenue_sum`, `months.count` | e.g. June: $70.2B in total from 454 films (nominal). |
| Table (hidden) | Month, films, total revenue, typical vs budget fit, low and high end of middle half | `months` | 12 rows (below) |

Table rows (`count`, `revenue_sum`, `relative_median`, `relative_p25`, `relative_p75`; the last column, `share_profitable`, appears only in the honest tooltip):

| Month | Films | Total (nominal) | Typical | Low | High | Profitable |
|---|---|---|---|---|---|---|
| January | 335 | $14.7B | 1.09x | 0.38x | 2.59x | 66% |
| February | 358 | $24.9B | 1.19x | 0.42x | 2.57x | 68% |
| March | 394 | $35B | 1.23x | 0.49x | 2.4x | 70% |
| April | 393 | $33B | 1.16x | 0.44x | 2.52x | 68% |
| May | 410 | $56B | 1.42x | 0.52x | 2.72x | 73% |
| June | 454 | $70.2B | 1.67x | 0.79x | 3.13x | 80% |
| July | 424 | $49.8B | 1.57x | 0.75x | 3.06x | 80% |
| August | 460 | $27.4B | 1.18x | 0.5x | 2.28x | 69% |
| September | 612 | $27.7B | 0.83x | 0.28x | 1.87x | 57% |
| October | 487 | $32B | 1.18x | 0.38x | 2.61x | 65% |
| November | 409 | $50.2B | 1.39x | 0.51x | 2.63x | 71% |
| December | 549 | $64B | 1.62x | 0.67x | 3.03x | 77% |

## View 07: Do longer films get better ratings?

Data: `extension_films.json` (type `ExtensionData`). Catalogue films with at least `min_vote_count` votes. One version only (no toggle); steps 1 to 3 are honest, step 3 turns on the thin-group annotation, step 4 is explore. Axis and group helpers: `runtimeDomain`, `runtimeTicks`, `filmsOutsideRuntime`, `sharedVariation`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 9,085 films loaded |
| Caption | Vote floor, Pearson r, share of rating differences explained (r squared), group size floor, films outside the drawn running times | `min_vote_count`, `pearson_runtime_rating`, `runtime_min_bin_n`, `films.runtime` against `runtimeDomain` | Films with at least 50 votes. Pearson r = 0.23: a weak link, with running time accounting for about 5% of the differences in rating. Rating axis from 0 to 10. Dashed hollow marks: groups of fewer than 30 films. 149 films run outside the drawn range of running times and are left out of the picture, not out of the groups. |
| Step 1 text | Rating axis range, typed | wording | "The rating axis runs the full 0 to 10." |
| Axis, y | Rating | fixed 0 to 10 in the view, ticks 0, 2, 4, 6, 8, 10 | Average rating (0 to 10) |
| Axis, x | Running time: first bin start minus 20 to last bin end plus 10 | `runtime_bins` (`lo`, `hi`) via `runtimeDomain` | 40 to 220 minutes |
| Axis, x ticks | Bin edges between the open ends, every 2nd (every 4th on a narrow chart) | `runtime_bins.hi` via `runtimeTicks` | 70, 90, 110, 130, 150, 170, 190 (narrow: 70, 110, 150, 190) |
| Open group labels | Name of the two open groups, on the chart | `runtime_bins` open flags | under 70; 200+ |
| Step 3 annotation | Films held by each thin group (groups with `thin` set) | `runtime_bins.n` | Only 18 films (the group 190 to 200) |
| Tooltip | Group, film count, median, middle half, thin warning | `runtime_bins` (`n`, `median`, `p25`, `p75`, `thin`) | e.g. 100 to 110 min: 1,979 films, median 6.3, middle half 5.8 to 6.9 |
| Dots | One faint dot per film, inside the drawn range | `films` (`runtime`, `vote_average`) | 9,085 films in the file, 8,936 inside the drawn range |
| Table (hidden) | Group, films, median, 25th and 75th percentile | `runtime_bins` | 15 rows (below) |

Table rows (`n`, `median`, `p25`, `p75`):

| Group | Films | Median | 25th | 75th |
|---|---|---|---|---|
| under 70 | 196 | 7.0 | 6.5 | 7.5 |
| 70 to 80 | 255 | 6.5 | 5.9 | 7.0 |
| 80 to 90 | 1,117 | 5.9 | 5.3 | 6.6 |
| 90 to 100 | 2,431 | 6.1 | 5.5 | 6.7 |
| 100 to 110 | 1,979 | 6.3 | 5.8 | 6.9 |
| 110 to 120 | 1,348 | 6.6 | 6.0 | 7.0 |
| 120 to 130 | 805 | 6.8 | 6.3 | 7.2 |
| 130 to 140 | 438 | 6.9 | 6.4 | 7.3 |
| 140 to 150 | 190 | 7.0 | 6.6 | 7.4 |
| 150 to 160 | 104 | 7.2 | 6.7 | 7.5 |
| 160 to 170 | 62 | 7.1 | 6.8 | 7.7 |
| 170 to 180 | 46 | 7.4 | 7.0 | 7.7 |
| 180 to 190 | 39 | 7.3 | 6.9 | 7.6 |
| 190 to 200 | 18 | 7.4 | 7.2 | 7.6 |
| 200+ | 57 | 7.5 | 6.9 | 8.1 |

In the file but not shown on the site as a figure: `runtime_bins.mean`, `films.genre`, `spearman_logvotes_rating` (shown in view 08).

## View 08: Are the most popular films the best rated?

Data: `extension_films.json` (type `ExtensionData`), the same file as view 07. One version only; step 2 and the explore step turn on the annotation. Summary from `popularitySummary` in `extension.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 9,085 films loaded |
| Caption | Vote floor, Spearman correlation | `min_vote_count`, `spearman_logvotes_rating` | Films with at least 50 votes. Log vote axis. Spearman rank correlation between votes and rating: 0.15, a weak positive link. Rating axis from 0 to 10. |
| Note under the chart (annotated steps) | Number of most voted films, how many of them rate above the median film (all), best rank among them, median rank among them, total films; highest rated film with rating and votes | `top_voted.length`, `top_voted.rating_rank` (min and median), `films.length`, `films.vote_average` and `vote_count` | All 25 of the most voted films rate above the median film, yet the best placed of them is 7th by rating and the middle one is 567th of 9,085. The highest rated film, Planet Earth II, has 9.5 from 50 votes. |
| Label on the accent ring | Highest rated film | `films` with the maximum `vote_average` | Highest rated: Planet Earth II |
| Names on dark dots | Up to 5 of the 25 most voted film titles, none closer than 15 px vertically, cut to 26 characters | `top_voted.title`; which ones depend on chart height | not fixed; chosen from the list in the table below |
| Axis, y | Rating | fixed 0 to 10, ticks 0, 2, 4, 6, 8, 10 | Average rating (0 to 10) |
| Axis, x | Log vote axis, from 0.8 times the fewest votes to 1.2 times the most | min and max of `films.vote_count` | 40 to 16,890 votes (min 50, max 14,075) |
| Axis, x ticks | Powers of ten inside the range | fixed list 100, 1,000, 10,000 filtered to the range | 100, 1,000, 10,000 |
| Tooltip | Title, year, rating, votes, rank by rating among all films | `films` fields; `top_voted.rating_rank` for the 25 most voted | e.g. Inception (2010): 8.1 from 14,075 votes. Rated 65th of 9,085 (rank shown only for the 25 most voted films) |
| Table (hidden) | Film, year, votes, average rating, for the most voted | `top_voted` | 25 rows |

The 25 most voted films (`top_voted`), as the tooltip shows them (rating, votes, `rating_rank` of 9,085):

| Film | Rating | Votes | Rated |
|---|---|---|---|
| Inception (2010) | 8.1 | 14,075 | 65th |
| The Dark Knight (2008) | 8.3 | 12,269 | 15th |
| Avatar (2009) | 7.2 | 12,114 | 1527th |
| The Avengers (2012) | 7.4 | 12,000 | 968th |
| Deadpool (2016) | 7.4 | 11,444 | 968th |
| Interstellar (2014) | 8.1 | 11,187 | 65th |
| Django Unchained (2012) | 7.8 | 10,297 | 289th |
| Guardians of the Galaxy (2014) | 7.9 | 10,014 | 188th |
| Fight Club (1999) | 8.3 | 9,678 | 15th |
| The Hunger Games (2012) | 6.9 | 9,634 | 2494th |
| Mad Max: Fury Road (2015) | 7.3 | 9,629 | 1224th |
| The Dark Knight Rises (2012) | 7.6 | 9,263 | 567th |
| The Matrix (1999) | 7.9 | 9,079 | 188th |
| Iron Man (2008) | 7.4 | 8,951 | 968th |
| Iron Man 3 (2013) | 6.8 | 8,951 | 2830th |
| The Lord of the Rings: The Fellowship of the Ring (2001) | 8.0 | 8,892 | 117th |
| Jurassic World (2015) | 6.5 | 8,842 | 3974th |
| Pulp Fiction (1994) | 8.3 | 8,670 | 15th |
| The Hobbit: An Unexpected Journey (2012) | 7.0 | 8,427 | 2145th |
| The Shawshank Redemption (1994) | 8.5 | 8,358 | 7th |
| The Lord of the Rings: The Return of the King (2003) | 8.1 | 8,226 | 65th |
| Forrest Gump (1994) | 8.2 | 8,147 | 31st |
| Star Wars: The Force Awakens (2015) | 7.5 | 7,993 | 753rd |
| Titanic (1997) | 7.5 | 7,770 | 753rd |
| Skyfall (2012) | 6.9 | 7,718 | 2494th |

Highest rated film tooltip: Planet Earth II (2016): 9.5 from 50 votes. Rated 1st of 9,085.

## View 09: Who earns the box office?

Data: `view09_studios.json` (type `View09Data`). Financial film set, inflation-adjusted revenue. One version only; step 2 turns on the "share is not pull" note and accent bar. Helpers `listedShare`, `bestPerFilm`, `truncate`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 5,285 films loaded |
| Caption | Studios shown, their combined share, total revenue, films with no company and their share | `studios.length`, sum of `studios.share_of_total_adj`, `total_revenue_adj`, `unknown_films`, `unknown_share_of_total_adj` | The 12 studios shown hold 32.7% of the $919.1B total, and 151 films with no company listed hold 0.2%. |
| Note under the chart (annotated) | Studio with the highest median revenue per film, its rank by share, its share, film count and median film | `studios` (max `median_revenue_adj_per_film`), `share_of_total_adj`, `films` | Lucasfilm ranks 12th by share (1.3%, 21 films), but its median film earned $1.1B. |
| Bar labels | Share of total adjusted revenue per studio | `studios.share_of_total_adj` | see the table below |
| Axis, bars, x | Share, from zero to the largest share | max of `studios.share_of_total_adj` | 0% to 4.7%; ticks 0%, 1%, 2%, 3%, 4% (phone: 0%, 2%, 4%) |
| Axis, bars, y | Studio names, cut to fit (about 22 characters wide, 13 on a phone) | `studios.name` | e.g. "Twentieth Century F...", "Metro-Goldwyn-Mayer..." |
| Lines, series labels | The two series | `LINES` in the view (5 and 10), same as `meta.json` → `extension.thresholds.concentration_tops` | Top 5, Top 10 |
| Axis, lines, y | Share held by the biggest studios, from zero to the largest top 10 share, niced | max of `concentration.top10_share` | 0% to 65%; ticks 0%, 20%, 40%, 60% (same on phone) |
| Axis, lines, x | Decade labels | `concentration.decade` | 1970s, 1980s, 1990s, 2000s, 2010s |
| Label on hollow point | Decade not complete in the data | `concentration.partial` | incomplete (the 2010s) |
| Tooltip, studio | Studio, share, film count, median film | `studios` fields | e.g. Paramount Pictures: 4.7% of revenue from 335 films. Median film $156.7M. |
| Tooltip, decade | Decade, top 10 share, film count, incomplete flag | `concentration` fields | e.g. 1970s: the biggest 10 studios hold 61.4% of revenue across 185 films |
| Table (hidden), studios | Studio, films, share, median revenue per film (adjusted) | `studios` | 12 rows (below) |
| Table (hidden), decades | Decade, films, biggest five studios, biggest ten studios | `concentration` | 5 rows (below) |

Studios, sorted by share (`share_of_total_adj`, `films`, `median_revenue_adj_per_film`):

| Studio | Share | Films | Median film |
|---|---|---|---|
| Paramount Pictures | 4.7% | 335 | $156.7M |
| Warner Bros. | 4.5% | 416 | $141.6M |
| Universal Pictures | 4.2% | 385 | $137.9M |
| Twentieth Century Fox Film Corporation | 3.9% | 295 | $174.9M |
| Walt Disney Pictures | 3.4% | 132 | $298.7M |
| Columbia Pictures | 2.2% | 210 | $163.3M |
| Metro-Goldwyn-Mayer (MGM) | 2.0% | 162 | $89.1M |
| Walt Disney Productions | 2.0% | 20 | $348.7M |
| New Line Cinema | 1.6% | 174 | $103.2M |
| United Artists | 1.5% | 89 | $129.7M |
| DreamWorks Animation | 1.4% | 34 | $514.7M |
| Lucasfilm | 1.3% | 21 | $1.1B |

Decades (`concentration`):

| Decade | Films | Biggest five | Biggest ten | Note |
|---|---|---|---|---|
| 1970s | 185 | 47.4% | 61.4% | |
| 1980s | 517 | 36.9% | 53.1% | |
| 1990s | 922 | 29.1% | 41.9% | |
| 2000s | 1,748 | 15.0% | 25.6% | |
| 2010s | 1,613 | 17.5% | 27.2% | decade incomplete (hollow point, dashed segment) |

## Part intro: Beyond the proposal, prediction

Code: `PartIntro` with `copy.extension.modelIntro`, text built from `meta.json` → `ml.split`.

| Where | Says | Source | Value |
|---|---|---|---|
| Paragraph 1 | Training film count, last training year, test film count, first and last test year | `ml.split.train_count`, `train_last_year`, `test_count`, `test_first_year`, `test_last_year` | trained on the 3,900 films released up to 2010 and tested on the 1,385 released from 2011 to 2017 |
| Paragraph 2 | No figures | not shown | none |

## View 10: How well can a model predict revenue?

Data: `ml_revenue.json` (type `MlRevenueData`). Financial film set. Chart versions: as often published (the vote-count model scored on training films) and honest (the pre-release model scored on unseen films). The toggle changes which films are scored. Step texts contain no figures. Helpers `revenueDomain`, `powerOfTenTicks` in `web/src/lib/model.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in both sets | `train_count + test_count` | 5,285 films loaded |
| Caption, honest | Test film count, first and last year | `honest_points.length`, min and max of `honest_points.year` | Predicted against actual revenue for the 1,385 films from 2011 to 2017 that the model never saw |
| Caption, misleading | Training film count | `misleading_points.length` | Predicted against actual revenue for 3,900 films the model was trained on |
| Readout, honest | R² on unseen films | `metrics.honest_test.r2` | 0.48 |
| Readout, honest | R² of a budget-only guess | `metrics.baseline_test.r2` | 0.43 |
| Readout, honest | Typical miss | `metrics.honest_test.median_abs_pct_error` | 68% |
| Readout, misleading | R² on films it trained on | `metrics.leaky_train.r2` | 0.89 |
| Readout, misleading | Typical miss | `metrics.leaky_train.median_abs_pct_error` | 34% |
| Step 2 annotation (misleading) | Second line: honest R² | `metrics.honest_test.r2` | Graded on its own training films, with vote counts; Unseen films, no vote counts: R² 0.48 |
| Axis, both axes (shared by both versions) | Log domain from the smallest to the largest positive actual or predicted revenue in either set, ticks at powers of ten | `misleading_points` and `honest_points` (`actual`, `predicted`) | $2.5K to $9B; ticks $10K, $100K, $1M, $10M, $100M, $1B |
| Tooltip (both versions) | Title, year, genre, actual and predicted revenue | `title`, `year`, `genre`, `actual`, `predicted` | e.g. Sin City: A Dame to Kill For (2014), Crime: Actual $52.2M, predicted $69.3M (honest); Four Rooms (1995), Crime: Actual $8.9M, predicted $25.7M (misleading) |
| Tooltip (honest only) | What the vote-count model and the budget-only model guessed | `predicted_leaky`, `predicted_baseline` | e.g. With vote counts: $148.9M. Budget only: $133.2M |
| Table (hidden) | Film, year, genre, actual, predicted for the version shown | `misleading_points` or `honest_points` | 3,900 rows (misleading) or 1,385 rows (honest) |

In the file but not shown on the site: `metrics.leaky_test` (R² 0.61), `honest_train` (R² 0.78), the `mae_log` values, and the leaky and baseline R² of the training sets.

## View 11: What does the model rely on?

Data: `ml_drivers.json` (type `MlDriversData`). One version only; step 2 and the explore step add the vote-count outlines. Bars from `importance_honest` plus any family only in `importance_leaky`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Facts scored, curves loaded | `importance_honest.length`, number of keys of `partial_dependence` | 6 facts scored, 5 curves loaded |
| Caption | Score of the year fact | `importance_honest` where `family` is year, `mean` | Year scores 0.00 |
| Bar labels | Mean score drop of each fact in the honest model, 2 decimals | `importance_honest.mean` | Budget 0.68, Studios 0.06, Runtime 0.03, Genre 0.01, Release month 0.00, Release year 0.00 |
| Bar whisker | One standard deviation either side of the mean | `importance_honest.std` | Budget 0.028 (tooltip) |
| Outlines (annotated) | Same measure for the vote-count model | `importance_leaky.mean` | Vote counts 0.554, Budget 0.256, Runtime 0.048, Genre 0.038, Studios 0.028, Release month 0.004, Release year 0.000 |
| Axis, bars, x | Drop in R² when shuffled, from 0 to the longest bar plus its whisker | max of `importance_honest.mean + std` and `importance_leaky.mean` | 0.0 to 0.7 (ticks 0.0, 0.2, 0.4, 0.6; axis ends at 0.7087) |
| Axis, panels, y (shared) | Average predicted revenue, from zero, niced | max of the four `partial_dependence.*.y` | $0 to $400M; ticks $0, $100M, $200M, $300M, $400M (drawn on the first panel only) |
| Axis, budget panel, x | Log axis, powers of ten inside the range | `partial_dependence.budget.x` | $1M, $10M, $100M (range $664.8K to $231.9M) |
| Axis, month panel, x | Month number | `partial_dependence.month.x` XX panel, x | Minutes | `partial_dependence.runtime.x` | 80 to 170 (ticks 80, 100, 120, 140, 160) |
| Axis, genre panel, x | Genres, first three letters (every other one on a phone) | `partial_dependence.genre.x` | Dra, Com, Thr, Act, Rom, Adv, Cri, Sci, Oth |
| Panel points | Points per curve | `partial_dependence.*.x` | budget 30, month 12, runtime 25, genre 9 (the year curve, 25 points, is not drawn) |
| Tooltip, bar | Fact, score drop, standard deviation, and in annotated steps the vote-count model's drop | `importance_honest.mean`, `std`; `importance_leaky.mean` | e.g. Budget: score drops by 0.681 (give or take 0.028); Vote-count model: 0.256 |
| Tooltip, panel point | Panel, x value, predicted revenue | `partial_dependence.*` | e.g. Budget (log scale) $664.8K: model predicts $7.8M on average |
| Table (hidden), facts | Fact, score drop honest, score drop vote-count model (3 decimals) | `importance_honest`, `importance_leaky` | 7 rows (below) |
| Table (hidden), curves | Fact, value, average predicted revenue | `partial_dependence` (budget, month, runtime, genre) | 76 rows (30 + 12 + 25 + 9) |

Facts table (honest, vote-count model; the vote-count model has no value for a fact it lacks):

| Fact | Honest | Vote-count model |
|---|---|---|
| Budget | 0.681 | 0.256 |
| Studios | 0.062 | 0.028 |
| Runtime | 0.028 | 0.048 |
| Genre | 0.013 | 0.038 |
| Release month | 0.001 | 0.004 |
| Release year | 0.000 | 0.000 |
| Vote counts | 0.000 | 0.554 |

Panel curves (`partial_dependence`, values shown by the tooltip and table):

| Panel | x values | Average predicted revenue (y) |
|---|---|---|
| Budget | 30 values from $664.8K to $231.9M | $7.8M to $400M (first $7.8M, last $400M) |
| Release month | 1 to 12 | $37.1M, $43.9M, $46.8M, $46.8M, $52.8M, $55.1M, $59.5M, $48.7M, $39.9M, $42.4M, $52.9M, $57.5M |
| Runtime | 80, 83.7, 87.5 ... 170 (25 values, step 3.75; the table prints whole numbers) | $34.6M at 80 to $80.8M at 170; peak $88.6M at 151.2 |
| Genre | Drama, Comedy, Thriller, Action, Romance, Adventure, Crime, Science Fiction, Other | $40.4M, $47.9M, $55.2M, $43.8M, $49.9M, $48.6M, $40M, $39.1M, $50.9M |

## View 12: Can a model call a hit before it opens?

Data: `ml_hit.json` (type `MlHitData`). One version only. The step texts contain no figures; the hit multiple is stated under the chart.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Test films | `test_count` | 1,385 test films loaded |
| Caption | Hit multiple of budget, share of test films that were hits | `hit_roi`, `base_rate_test` | A hit earns at least 2x its budget in revenue; 52% of these films were hits. |
| Readout | Model accuracy | `accuracy_test` | 60% |
| Readout | Accuracy of always guessing the common outcome | `majority_accuracy_test` | 52% |
| Axis, both | Fixed 0 to 100%, 5 ticks | fixed domain 0 to 1 in the view | 0%, 20%, 40%, 60%, 80%, 100% |
| Dot size and hollow dots | Area scales with film count; groups below 30 films are hollow | `calibration.n`; the threshold 30 is a constant `SMALL_BIN` in `View12Hits.tsx` | Hollow: the 0% to 10% group (5 films) and the 90% to 100% group (10 films) |
| Tooltip | Odds range, share that were hits, average prediction, film count | `calibration` fields | e.g. Odds 20% to 30%: 46% were hits (average prediction 25%). 185 films. |
| Lists: films it was most sure about and most wrong about | Film, year, odds and return, 10 each | `surprises.*` | see the two lists below |
| Table (hidden) | Odds from and to, average predicted, share that were hits, films | `calibration` | 10 rows (below) |

Calibration groups (`bin_lo` to `bin_hi`, `mean_predicted`, `observed_rate`, `n`):

| Odds | Average predicted | Share that were hits | Films |
|---|---|---|---|
| 0% to 10% | 0.07 | 0.20 | 5 |
| 10% to 20% | 0.16 | 0.27 | 83 |
| 20% to 30% | 0.25 | 0.46 | 185 |
| 30% to 40% | 0.35 | 0.44 | 266 |
| 40% to 50% | 0.45 | 0.46 | 222 |
| 50% to 60% | 0.55 | 0.56 | 243 |
| 60% to 70% | 0.65 | 0.68 | 189 |
| 70% to 80% | 0.74 | 0.66 | 133 |
| 80% to 90% | 0.84 | 0.78 | 49 |
| 90% to 100% | 0.93 | 0.70 | 10 |

Called a hit, flopped (`surprises.predicted_hit_but_flopped`: `title`, `year`, `prob_hit`, `roi`):

| Film | Odds | Earned |
|---|---|---|
| Stitches (2012) | 92% | 1.0x its budget |
| Mars Needs Moms (2011) | 90% | 0.3x |
| Tanu Weds Manu (2011) | 90% | 0.6x |
| Chapiteau-Show (2011) | 90% | 0.2x |
| The Canyons (2013) | 89% | 0.2x |
| Dear Zindagi (2016) | 85% | 0.8x |
| In the Heart of the Sea (2015) | 85% | 0.9x |
| Valerian and the City of a Thousand Planets (2017) | 81% | 0.5x |
| Afflicted (2014) | 81% | 0.4x |
| Love (2015) | 80% | 0.1x |

Called a flop, was a hit (`surprises.predicted_flop_but_hit`):

| Film | Odds | Earned |
|---|---|---|
| Kick (2014) | 6% | 2.5x its budget |
| A Walk in the Woods (2015) | 14% | 4.5x |
| Grandma (2015) | 15% | 11.8x |
| The Words (2012) | 16% | 2.2x |
| Safety Not Guaranteed (2012) | 16% | 5.3x |
| The Guard (2011) | 16% | 3.3x |
| Before I Fall (2017) | 16% | 2.0x |
| The Perks of Being a Wallflower (2012) | 16% | 2.6x |
| Gravity (2013) | 17% | 6.8x |
| Gabbar Singh (2012) | 17% | 2.3x |

In the file but not shown on the site: `train_count` (3,900), `base_rate_train` (0.5126), `roc_auc_test` (0.6334), `brier_test` (0.243).

## View 13: Try a film

Data: `ml_predictor.json` (type `MlPredictorData`). One version only; an interactive predictor. A lookup grid of `cells` combinations, read with `predictorCell` and `defaultSelection` in `model.ts`. Money values are stored as integers times `money_unit` (10,000). Step 2 turns on the spread note.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Combinations in the grid | `cells` | 12,960 combinations loaded |
| Caption | Year every film is treated as released in | `fixed.year` | 2010 |
| Control: Budget | Default and choices | `axes.budget`, default index = middle of the axis | $14.5M; 12 choices: $1.8M, $2.8M, $4.2M, $6.4M, $9.6M, $14.5M, $22M, $33.2M, $50.2M, $75.8M, $114.6M, $173.2M |
| Control: Genre | Default and choices | `axes.genre`, default is the first | Drama; 9 choices: Drama, Comedy, Thriller, Action, Romance, Adventure, Crime, Science Fiction, Other |
| Control: Release month | Default and choices | `axes.month`, default index = middle of the axis | June; 12 choices, January to December |
| Control: Runtime | Default and choices | `axes.runtime`, default index = middle of the axis | 120 min; 5 choices: 90, 105, 120, 135, 150 min |
| Control: Major studio | Default and choices | `axes.major_studio`, default is the first | No; choices No, Yes |
| Readout at defaults | Middle guess | `median` × `money_unit` | Middle guess: $7M |
| Readout at defaults | Low to high guess | `p10`, `p90` × `money_unit` | Range: $1.6M to $91.7M |
| Readout at defaults | Chance of a hit | `hit_prob` | Chance of being a hit: 36% |
| Step 2 note at defaults | High guess as a multiple of the low guess | `p90 / p10`, 0 decimals | The high guess is 59x the low guess. |
| Chart label | The chosen budget, on a dashed line through every row | `axes.budget[selection]` | Budget $14.5M |
| Axis, x | Log domain: smallest of the positive low guesses and all budgets to the largest high guess or budget | `p10`, `p90`, `axes.budget` | $30K to $1.3B; ticks $100K, $1M, $10M, $100M, $1B |
| Axis, y | One row per budget, largest on top | `axes.budget` | $173.2M down to $1.8M (12 rows) |
| Tooltip | Budget row: middle guess and range for the film chosen at that budget | `p10`, `median`, `p90` | e.g. Budget $14.5M: middle $7M, range $1.6M to $91.7M (at the defaults) |
| Table (hidden) | Budget, low, middle, high guess, chance of a hit, for the film chosen above (same film at each budget) | cells at the chosen genre, month, runtime, studio | 12 rows (below, at the defaults) |

The table at the default inputs (Drama, June, 120 min, no major studio). The "Note" column is the step 2 spread text for that row's film, shown only for the highlighted row:

| Budget | Low | Middle | High | Chance of a hit | Note |
|---|---|---|---|---|---|
| $1.8M | $820K | $4.4M | $22.6M | 49% | 28x |
| $2.8M | $1M | $7.5M | $38.8M | 65% | 39x |
| $4.2M | $1.7M | $7.1M | $31.4M | 59% | 19x |
| $6.4M | $3.3M | $6.1M | $51.4M | 40% | 16x |
| $9.6M | $3M | $8.4M | $51.3M | 35% | 17x |
| $14.5M | $1.6M | $7M | $91.7M | 36% | 59x |
| $22M | $2.9M | $14.6M | $113.3M | 37% | 39x |
| $33.2M | $9.3M | $35.2M | $207.8M | 37% | 22x |
| $50.2M | $22.6M | $75.1M | $255.4M | 35% | 11x |
| $75.8M | $23.7M | $113.1M | $333.8M | 41% | 14x |
| $114.6M | $53.9M | $188.9M | $441.8M | 54% | 8x |
| $173.2M | $119.8M | $270.5M | $498M | 30% | 4x |

The values change with the controls; every one is read from the same grid with `predictorIndex` (order `budget`, `genre`, `month`, `runtime`, `major_studio`). In the file but not shown on the site: `fixed.n_companies` (2).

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
| `copy.ts:436`, `:437` (Beyond intro) | "five views", "four more questions" | views 01 to 05; views 06 to 09 |
| `copy.ts:447` (Model intro) | "The last four views" | views 10 to 13 |
| `copy.ts:475` (View 06 caption) | "not 1x" (from `ratioLabel(1)`), "2x and half" | the fit line is 1; a log axis around 1 |
| `copy.ts:509`, `:533`, `:537` (View 07 step 1, caption, y label) | "0 to 10" | y domain `[0, 10]` in `View07Runtime.tsx` |
| `copy.ts:515` (View 07 step 2) | "an hour and a half" | wording, no data field (the group 80 to 90 has the lowest median) |
| `copy.ts:555` (View 08 step 1) | "each tick ten times the one before" | log ticks 100, 1,000, 10,000 in `View08Popularity.tsx` |
| `copy.ts:573`, `:577` (View 08 caption, y label) | "0 to 10" | y domain `[0, 10]` in `View08Popularity.tsx` |
| `copy.ts:610`, `:624` (View 09 step 3, decade table) | "five and ten biggest studios" | `LINES` (5 and 10) in `View09Studios.tsx`; matches `meta.json` → `extension.thresholds.concentration_tops` |
| `copy.ts:630` (View 09 line labels) | "Top 5", "Top 10" | same `LINES` constant |
| `copy.ts:730` (View 11 step 4) | "All four panels" | the four panels in `View11Drivers.tsx` |

Numbers typed in the extension views (not in `copy.ts`): `View07Runtime.tsx` and `View08Popularity.tsx` y ticks 0, 2, 4, 6, 8, 10; `View08Popularity.tsx` x ticks 100, 1,000, 10,000, domain padding 0.8 and 1.2, at most 5 labels (`MAX_LABELS`), 15 px label gap, 26 characters (`LABEL_CHARS`); `extension.ts` `runtimeDomain` padding of 20 minutes below and 10 above; `View12Hits.tsx` hollow dots below 30 films (`SMALL_BIN`; the pipeline's `runtime_min_bin_n` is also 30 but is a separate setting for view 07); `View11Drivers.tsx` genre names cut to 3 letters. The probability and threshold wording in view 12 ("at least 2x") is read from `hit_roi`, not typed.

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
| Extension rules: film sets | Films in views 07 and 08, and their vote floor | `extension.steps[-1].rows_after`, `extension.thresholds.extension_films_min_vote_count` | 9,085 films, at least 50 votes. The text compares this with view 02's floor (`thresholds.min_vote_count`, also 50) and says "the same floor as view 02's". |
| Model rules: split | Training films and last year, test films and years | `ml.split.train_count`, `train_last_year`, `test_count`, `test_first_year`, `test_last_year` | 3,900 (up to 2010); 1,385 (2011 to 2017) |
| Model rules: revenue model | Model type, target, iterations, learning rate, seed; baseline | `ml.models.regressor.type`, `ml.target`, `max_iter`, `learning_rate`, `ml.seed`; `ml.models.baseline` | HistGradientBoostingRegressor predicting ln(revenue_adj), 300 iterations, learning rate 0.05, seed 0; LinearRegression on log_budget only |
| Model rules: hit or flop | Classifier, hit probability threshold, calibration bins | `ml.models.classifier.type`, `ml.hit.probability_threshold`, `ml.hit.calibration_bins` | HistGradientBoostingClassifier, 50%, 10 bins |
| Model rules: try a film | Quantiles of the range | `ml.models.quantiles.quantiles` | 10% and 90% |
| Caveats | Latest release date | `latest_release_date` | 2017-12-27 |
| Credits | Data pipeline last run | `build_timestamp` | 2026-11-29T07:10:50+00:00 |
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
