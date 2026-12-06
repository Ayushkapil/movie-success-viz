# Numbers

Every figure on the site, with the file and field it comes from. Values match the JSON in `web/public/data/` and the site's code and copy as committed after Session 15 (rating bins chosen by the Freedman-Diaconis rule, model files rebuilt with the pinned libraries). They were computed by running the site's own formatting and summary code (`web/src/content/copy.ts`, `web/src/lib/encodings.ts`, `web/src/lib/extension.ts`, `web/src/lib/model.ts`, `web/src/lib/format.ts`). `python data/build.py` regenerates the JSON; after that these values change. Dollar figures use compact form (for example $2.8B) as on the site. Where a value depends on the chart version or a control, each variant is listed.

Sections follow page order. Views 01 to 04, 06 and 10 have a chart version toggle (as often published, honest redesign); the other extension views show one version. Views 06 to 13 come after the conclusion, in two marked parts ("Beyond the proposal" and the model part). Per-film tooltip and table values are described by field, not listed row by row.

## View 01: Does a bigger budget mean bigger revenue?

Data: `view01_scatter.json` (type `View01Data`). Financial film set. Window and axis extents come from `summarizeView01` and `view01Encoding` in `web/src/lib/encodings.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the chart | `view01_scatter.json` → `count` | 7,617 films loaded |
| Caption, honest | Adjusted r², film count, nominal r² | `stats.r_squared_adjusted`, `count`, `stats.r_squared_nominal` | Every film, in 2024 dollars. r² = 0.31 across 7,617 films (0.51 in nominal dollars). |
| Axis labels | Base year of the adjusted dollars | `cpi_base_year` | Budget (US$, 2024 dollars); Revenue (US$, 2024 dollars) |
| Log note (honest, log) | r² of the logs, adjusted dollars | `stats.r_squared_loglog_adjusted` | 0.42 |
| Break-even label (honest) | Share of films below the break-even line | `stats.share_lost_money` | 33.8% |
| Step 2 annotation (misleading) | Films outside the window | `films.length` minus count of `films` with `budget` and `revenue` inside the window | 848 |
| Step 2 annotation (misleading) | Films above the window: the biggest budgets and hits | count of `films` with `budget` or `revenue` past the top of the window | 168 |
| Axis, misleading | Budget window (x), nominal | 5th to 99.5th percentile of `films.budget` | $752.2K to $250M |
| Axis, misleading | Revenue window (y), nominal | 5th to 98th percentile of `films.revenue` | $205.9K to $713.9M |
| Axis, honest, linear | Budget axis, adjusted | 0 to max of `films.budget_adj` | $0 to $1.7B |
| Axis, honest, linear | Revenue axis, adjusted | 0 to max of `films.revenue_adj` | $0 to $9B |
| Axis, honest, log | Budget axis, adjusted | min and max of `films.budget_adj`, widened to powers of ten | $1K to $10B |
| Axis, honest, log | Revenue axis, adjusted | min and max of `films.revenue_adj`, widened to powers of ten | $1K to $10B |
| Tooltip | Title, year, budget, revenue (nominal or adjusted by mode), return on budget | `films.title`, `year`, `budget` or `budget_adj`, `revenue` or `revenue_adj`; return = `revenue` / `budget`, a multiple as in view 05 | Return ranges from 0.0x to 12,890.4x across films |
| Table (hidden, screen reader) | Title, year, genre, budget, revenue, adjusted budget, adjusted revenue, return, one row per film | `films` (all fields) | 7,617 rows |

Check: films with `revenue < budget` counted from rows = 2,576; `stats.films_lost_money` = 2,576. Share = 33.8%.

In the file but not shown on the site: `stats.pearson_r_nominal` (0.71), `pearson_r_adjusted` (0.55), `pearson_r_loglog` (0.63), `r_squared_loglog` (0.40), `pearson_r_loglog_adjusted` (0.65).

## View 02: How inflated are ratings?

Data: `view02_ratings.json` (type `View02Data`). Catalogue film set, films with at least the minimum vote count.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films and number of bins | `count`, `counts.length` | 33,099 films in 100 bins |
| Caption, honest | Minimum votes for a film to count; bin width and the rule behind it | `min_vote_count`, `bin_width`, `bin_rule.freedman_diaconis`, `bin_rule.step` | Zero baseline, full 0 to 10 range. Only films with at least 50 votes, so a rating from a handful of voters cannot put a film at either end. Bins are 0.1 wide: the Freedman-Diaconis width for these ratings (0.07), rounded up to a whole step of 0.1. |
| Annotation (honest) | Mean and median label | `stats.mean`, `stats.median` | Mean 6.38, median 6.4 |
| Annotation (honest) | Shaded band: share of films and band edges | `stats.share_in_band`, `stats.band_low`, `stats.band_high` | 77.6% of films rate 5.5 to 7.5 |
| Step 2 annotation (misleading) | Y axis start, drawn ratio, real ratio of tallest to shortest visible bar | `counts` in bins inside the x window; `view02Distortion` in `encodings.ts` | The y axis starts at 200, not 0. The tallest bar is drawn 27 times the height of the shortest; it holds 6.2 times as many films. |
| Axis, misleading | X window (5th and 95th percentile of rating, rounded) | `stats.p5`, `stats.p95` | 5 to 8 (p5 4.85, p95 7.69) |
| Axis, misleading | Y axis range | `counts` (min of bins in window, max of all, nice) | 200 to 1,600 |
| Axis, honest | X and Y range | fixed 0 to 10; 0 to max of `counts` | 0 to 10; 0 to 1,563 |
| Axis label | Rating scale | fixed constant (`view02Encoding`, x domain 0 to 10) | Average rating (0 to 10) |
| Tooltip | Bin range, film count, share of all films | `bin_edges[i]`, `bin_edges[i+1]`, `counts[i]`, `count` | tallest bin: 6.6 to 6.7: 1,563 films (4.7%) |
| Table (hidden) | Rating from, rating to, films, one row per bin | `bin_edges`, `counts` | 100 rows, one per 0.1 step from 0.0 to 10.0. Bins below 1.7 are empty; the 30 bins in the misleading x window (5.0 to 8.0) run from 251 to 1,563 films. Full counts in `counts`. |

## View 03: Which genres are actually growing?

Data: `view03_genres.json` (type `View03Data`). Catalogue film set, years limited by `meta.json` → `view03`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Row count, year span, genre count | `rows.length`, `year_last - year_first + 1`, `genres.length` | 846 rows loaded (94 years by 9 genres) |
| Legend and panel titles | Genre names, in total-count order, with Other last | `genres` | Drama, Comedy, Thriller, Romance, Action, Horror, Crime, Documentary, Other |
| Step 2 annotation | Genre with the largest rise in mean share, its early and late share | `rows` (`share_of_year`) averaged over the first and last 10 years of `year_first` to `year_last`; `view03Rising` | Thriller went from 4.2% of genre labels in 1932 to 1941 to 10.8% in 2016 to 2025. |
| Axis, x | Year range | `year_first`, `year_last` | 1932 to 2025 |
| Axis, misleading | Y maximum: tallest yearly stack | max over years of the sum of `rows.count` | 4,819 |
| Axis, honest, films | Shared Y maximum: largest single genre count in a year | max of `rows.count` | 1,057 |
| Axis, honest, share | Shared Y maximum: largest genre share in a year | max of `rows.share_of_year` | 33.0% |
| Tooltip (panel) | Genre, year, film count, share of genre labels | `rows.genre`, `year`, `count`, `share_of_year` | e.g. Drama, 2000: 382 films (25.5% of genre labels) |
| Tooltip (stack) | Film count per genre for the year | `rows.count` for that year | one number per genre, same field as above |
| Table (hidden) | Year, genre, films, share of year, one row per year and genre | `rows` | 846 rows |

Check: `films_per_year` sums to 58,506 films; `meta.json` → `view03.films_in_range` = 58,506. Stack axis maximum above is multi-genre counts, so it exceeds the largest `films_per_year` value (2,473).

## View 04: Is Avatar really the biggest?

Data: `view04_ranking.json` (type `View04Data`). Financial film set, union of the nominal and adjusted top lists. The chart shows up to 15 bars (`VIEW04_VISIBLE_BARS`); a short phone chart shows fewer (5 to 15), so the year range in the step 2 note can change with screen height.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `films.length` | 37 films loaded |
| Caption, honest | Base year of adjusted dollars | `cpi_base_year` | Highest worldwide revenue in 2024 dollars, adjusted with the CPI. Arrows show each film's move from the nominal ranking. |
| Step 2 annotation (misleading) | Number of films shown, release year range, oldest film year, and its dollar factor | top rows by `rank_nominal` (count and min and max `year`); oldest film: `revenue_adj / revenue`; `view04Summary` | All 15 films here were released between 1997 and 2026. Nominal dollars ignore inflation: one dollar in 1937 bought what 21.78 dollars buy in 2024. |
| Step 2 annotation (phone, 5 bars) | Same line with fewer bars | same, with 5 bars (a chart about 100 px tall) | All 5 films here were released between 2009 and 2026. Nominal dollars ignore inflation: one dollar in 1937 bought what 21.78 dollars buy in 2024. |
| Leader line (honest) | Adjusted leader, its year, nominal leader and its adjusted rank | `title`, `year` where `rank_adjusted` = 1; `rank_adjusted` of the film where `rank_nominal` = 1 | Gone with the Wind (1939) tops the ranking in 2024 dollars. Avengers: Endgame, first in nominal dollars, is at rank 6. |
| Caveats | Latest release date, CPI series, publisher, base year | `meta.json` → `latest_release_date`, `cpi.series`, `cpi.publisher`, `cpi.base_year` | Ranked within this dataset only: its latest release date is 2026-11-27, so later films are missing. Lifetime grosses include re-releases, so adjusting the whole total by the original release year's prices can overstate older films. Inflation: CPI-U (series CUUR0000SA0, US Bureau of Labor Statistics), 2024 dollars. |
| Bar labels and rank column | Revenue per bar and its rank; honest mode adds the rank change arrow | `revenue` or `revenue_adj`; `rank_nominal` or `rank_adjusted`; change = `rank_nominal - rank_adjusted` | see the two lists below |
| Tooltip | Nominal revenue and rank, adjusted revenue and rank | `revenue`, `rank_nominal`, `revenue_adj`, `rank_adjusted` | $2.9B nominal, rank 1; $3.6B in 2024 dollars, rank 6 |
| Table (hidden) | Title, year, revenue, adjusted revenue, both ranks, one row per film | `films` | 37 rows |

Misleading mode: the 15 bars, rank, title, year and bar label (`rank_nominal`, `title`, `year`, `revenue`):

| Rank | Title | Year | Revenue (nominal) |
|---|---|---|---|
| 1 | Avengers: Endgame | 2019 | $2.9B |
| 2 | Avatar | 2009 | $2.8B |
| 3 | Spider-Man: Brand New Day | 2026 | $2.5B |
| 4 | Avatar: The Way of Water | 2022 | $2.3B |
| 5 | Ne Zha 2 | 2025 | $2.3B |
| 6 | Star Wars: The Force Awakens | 2015 | $2.1B |
| 7 | Avengers: Infinity War | 2018 | $2.1B |
| 8 | Spider-Man: No Way Home | 2021 | $1.9B |
| 9 | Zootopia 2 | 2025 | $1.9B |
| 10 | Titanic | 1997 | $1.8B |
| 11 | The Odyssey | 2026 | $1.8B |
| 12 | Inside Out 2 | 2024 | $1.7B |
| 13 | The Lion King | 2019 | $1.7B |
| 14 | The Avengers | 2012 | $1.5B |
| 15 | Jurassic World | 2015 | $1.5B |

Honest mode: the 15 bars, rank, title, year, bar label and rank change (`rank_adjusted`, `title`, `year`, `revenue_adj`, `rank_nominal - rank_adjusted`):

| Rank | Title | Year | Revenue (2024 dollars) | Change |
|---|---|---|---|---|
| 1 | Gone with the Wind | 1939 | $9B | ▲380 (up 380, from nominal rank 381) |
| 2 | Bambi | 1942 | $5.1B | ▲661 (up 661, from nominal rank 663) |
| 3 | Avatar | 2009 | $4.1B | ▼1 (down 1, from nominal rank 2) |
| 4 | Snow White and the Seven Dwarfs | 1937 | $4B | ▲997 (up 997, from nominal rank 1001) |
| 5 | Star Wars | 1977 | $4B | ▲122 (up 122, from nominal rank 127) |
| 6 | Avengers: Endgame | 2019 | $3.6B | ▼5 (down 5, from nominal rank 1) |
| 7 | Titanic | 1997 | $3.6B | ▲3 (up 3, from nominal rank 10) |
| 8 | Cinderella | 1950 | $3.4B | ▲666 (up 666, from nominal rank 674) |
| 9 | The Exorcist | 1973 | $3.1B | ▲319 (up 319, from nominal rank 328) |
| 10 | The Sound of Music | 1965 | $2.9B | ▲612 (up 612, from nominal rank 622) |
| 11 | Jaws | 1975 | $2.7B | ▲284 (up 284, from nominal rank 295) |
| 12 | Star Wars: The Force Awakens | 2015 | $2.7B | ▼6 (down 6, from nominal rank 6) |
| 13 | E.T. the Extra-Terrestrial | 1982 | $2.6B | ▲106 (up 106, from nominal rank 119) |
| 14 | Avengers: Infinity War | 2018 | $2.6B | ▼7 (down 7, from nominal rank 7) |
| 15 | Avatar: The Way of Water | 2022 | $2.5B | ▼11 (down 11, from nominal rank 4) |

## View 05: What even counts as success?

Data: `view05_films.json` (type `View05Data`), plus `meta.json` for the base year and vote threshold. Financial film set. No misleading mode. Defaults: top 10%, minimum budget at the 10th percentile of `budget`, minimum votes `meta.thresholds.min_vote_count`. Success sets come from `view05Success` in `encodings.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 7,617 films loaded |
| Control: Top | Default share of films that count as successful (slider 1% to 50%) | constant `VIEW05_DEFAULT_TOP` in `encodings.ts` | 10% |
| Control: Min budget (return on budget only) | Default floor and its percentile (slider 0% to 50%) | 10th percentile of `films.budget` | $1.8M (10th percentile); exact value $1,800,000 |
| Control: Min votes (rating only) | Default vote floor (slider 0 to 1,000) | `meta.json` → `thresholds.min_vote_count` | 50 |
| Readout (all metrics) | Films passing at least one definition, and all five, at defaults | `view05Overlap`: union and intersection of the five success sets | At the default settings, 1,765 films pass at least one definition. Only 63 pass every one. |
| Caveat (return on budget) | Films the floor leaves out, percentile and floor value | count of `films` where `budget` < the 10th percentile | Return on budget explodes on tiny budgets, so the default floor, the 10th percentile budget of $1.8M, leaves out 756 films. Without it, Paranormal Activity would lead at 12,890x its $15K budget. Some tiny budgets look like errors: Agak Laen reports $60K from 40 votes. |
| Caveat, phone form | Same figures, shorter text | same | Tiny budgets make return on budget explode, so the default floor ($1.8M, 10th percentile) leaves out 756 films. |
| Axis, x | Budget range, log, widened to powers of ten | min and max of `films.budget` | $1K to $1B |
| Axis, y | Rating range | fixed constant 0 to 10 (`view05Encoding`) | 0 to 10 |
| Tooltip | Budget, rating and votes, status with the metric value | `films.budget`, `vote_average`, `vote_count`, and the chosen metric field | one film per hover, same fields as the table |
| Table (hidden) | Title, year, budget, revenue, adjusted revenue, profit, return (revenue / budget), rating, votes, one row per film | `films` | 7,617 rows |

Readout by metric at the defaults. "Pass" line is `current(passed, eligible, cutoff)`; the list beside the chart shows the top 10 films as `title` and metric value (leader shown here).

| Metric (`films` field) | Readout line | Top film in the list |
|---|---|---|
| Revenue (`revenue`) | 762 of 7,617 eligible films pass, at $237.7M or more. | Avengers: Endgame (2019), $2.9B |
| Revenue in 2024 dollars (`revenue_adj`) | 762 of 7,617 eligible films pass, at $404.5M or more. | Gone with the Wind (1939), $9B |
| Profit (`profit`) | 762 of 7,617 eligible films pass, at $169.2M or more. | Avengers: Endgame (2019), $2.6B |
| Return on budget (`roi`) | 687 of 6,861 eligible films pass, at 7.0x or more. | Gone with the Wind (1939), 100.0x |
| Average rating (`vote_average`) | 722 of 7,183 eligible films pass, at 7.6 or more. | Rite Here Rite Now (2024), 9.0 |

Values depend on the controls (metric dropdown, Top, Min budget, Min votes). The table above is the defaults; the page opens on Revenue. Min budget applies only to Return on budget and Min votes only to Average rating. The list value uses `t.value`: money in compact form, return as a multiple (`roi`, revenue / budget), rating to one decimal.

## Hero and conclusion

The hero (`copy.hero`) and the conclusion (`copy.conclusion`) contain no data figures. The section kickers 01 to 05 are labels. The conclusion refers to "the first four charts" and "the last chart" in words.

## Part intro: Beyond the proposal

Code: `PartIntro` with `copy.extension.intro`. Its two paragraphs contain no data figures; they name "five views" and "four more questions" in words (see the typed numbers table below). The part kickers and the view kickers 06 to 13 are labels.

## View 06: Does the release month matter?

Data: `view06_month.json` (type `View06Data`). Financial film set. Months, ticks and labels come from `monthExtremes`, `ratioDomain`, `ratioTicks` and `ratioLabel` in `web/src/lib/extension.ts`. Chart versions: as often published (total nominal revenue bars) and honest (revenue relative to the budget fit). Steps 1 and 2 show the first version, step 3 the second, step 4 hands the toggle to the reader. The step texts (`toggleSteps`) contain no figures; the note under the chart appears on step 2 only.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the chart | `count` | 7,617 films loaded |
| Caption, honest | Fit r², film count, typical film's multiple of the fit, and the multiple 1x | `r2`, `count`, `overall_relative_median` | Both as a multiple of the revenue that a straight-line fit of log revenue on log budget predicts (r² = 0.42, 7,617 films, inflation-adjusted). The typical film earns 1.34x its fit, not 1x, because a long tail of flops pulls the fit line down; the dashed line marks it. |
| Caption, misleading | No figures | not shown | none |
| Reference line label (honest) | Typical film of any month | `overall_relative_median` | Dashed line, 1.34x: the typical film of any month |
| Step 2 note (misleading) | Month with the biggest total and its total and film count; month with the most releases, its film count and total | `months.revenue_sum` and `months.count`; index from `monthExtremes` | June has the biggest total, $92.9B from 620 films. September has the most releases, 872 films, but a total of only $43.6B. |
| Step 2 outlines (misleading) | The two months the note compares | `monthExtremes` | June and September |
| Labels on extremes (honest, annotated) | Highest and lowest typical month with the multiple | `months.relative_median` | Jun 1.72x; Sep 0.9x |
| Axis, misleading, y | Total nominal revenue, from zero, `numTicks` 5 | max of `months.revenue_sum`, nice | $0 to $100B (ticks $0, $20B, $40B, $60B, $80B, $100B) |
| Axis, honest, y | Symmetric log ratio axis around 1, powers of two | `months.relative_p25`, `relative_p75` via `ratioDomain` | 0.25x to 4x (ticks 0.25x, 0.5x, 1x, 2x, 4x) |
| Axis, x | Month names (one letter on a narrow chart) | `copy.extension.views.v06.monthShort` | Jan to Dec |
| Tooltip, honest | Film count, typical film multiple, middle half, share profitable | `months.count`, `relative_median`, `relative_p25`, `relative_p75`, `share_profitable` | e.g. June: 620 films. Typical film 1.72x its budget fit, middle half 0.67x to 3.37x. 73% turned a profit. |
| Tooltip, misleading | Total and film count | `months.revenue_sum`, `months.count` | e.g. June: $92.9B in total from 620 films (nominal). |
| Table (hidden) | Month, films, total revenue, typical vs budget fit, low and high end of middle half | `months` | 12 rows (below) |

Table rows (`count`, `revenue_sum`, `relative_median`, `relative_p25`, `relative_p75`; the last column, `share_profitable`, appears only in the honest tooltip):

| Month | Films | Total (nominal) | Typical | Low | High | Profitable |
|---|---|---|---|---|---|---|
| January | 513 | $25.8B | 1.22x | 0.38x | 3.12x | 64% |
| February | 545 | $39.9B | 1.31x | 0.43x | 2.83x | 66% |
| March | 570 | $49B | 1.28x | 0.47x | 2.62x | 67% |
| April | 541 | $48.2B | 1.29x | 0.42x | 2.92x | 66% |
| May | 565 | $74.2B | 1.51x | 0.56x | 3.18x | 70% |
| June | 620 | $92.9B | 1.72x | 0.67x | 3.37x | 73% |
| July | 597 | $76.7B | 1.68x | 0.72x | 3.31x | 75% |
| August | 675 | $37B | 1.22x | 0.45x | 2.59x | 65% |
| September | 872 | $43.6B | 0.9x | 0.28x | 2.17x | 54% |
| October | 749 | $46.7B | 1.08x | 0.34x | 2.75x | 60% |
| November | 605 | $69.7B | 1.36x | 0.48x | 2.84x | 65% |
| December | 765 | $89.4B | 1.69x | 0.63x | 3.21x | 72% |

## View 07: Do longer films get better ratings?

Data: `extension_films.json` (type `ExtensionData`). Catalogue films with at least `min_vote_count` votes. One version only (no toggle); steps 1 to 3 are honest, step 3 turns on the thin-group annotation, step 4 is explore. Axis and group helpers: `runtimeDomain`, `runtimeTicks`, `filmsOutsideRuntime`, `sharedVariation`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 33,099 films loaded |
| Caption | Vote floor, Pearson r, share of rating differences explained (r squared), group size floor, films outside the drawn running times | `min_vote_count`, `pearson_runtime_rating`, `runtime_min_bin_n`, `films.runtime` against `runtimeDomain` | Films with at least 50 votes. Pearson r = 0.17: a weak link, with running time accounting for about 3% of the differences in rating. Rating axis from 0 to 10. Dashed hollow marks: groups of fewer than 30 films. 884 films run outside the drawn range of running times and are left out of the picture, not out of the groups. |
| Step 1 text | Rating axis range, typed | wording | "The rating axis runs the full 0 to 10." |
| Axis, y | Rating | fixed 0 to 10 in the view, ticks 0, 2, 4, 6, 8, 10 | Average rating (0 to 10) |
| Axis, x | Running time: first bin start minus 20 to last bin end plus 10 | `runtime_bins` (`lo`, `hi`) via `runtimeDomain` | 40 to 220 minutes |
| Axis, x ticks | Bin edges between the open ends, every 2nd (every 4th on a narrow chart) | `runtime_bins.hi` via `runtimeTicks` | 70, 90, 110, 130, 150, 170, 190 (narrow: 70, 110, 150, 190) |
| Open group labels | Name of the two open groups, on the chart | `runtime_bins` open flags | under 70; 200+ |
| Step 3 annotation | Films held by each thin group (groups with `thin` set) | `runtime_bins.n` | none at current data (no group is under 30 films; the smallest, 190 to 200, holds 40) |
| Tooltip | Group, film count, median, middle half, thin warning | `runtime_bins` (`n`, `median`, `p25`, `p75`, `thin`) | e.g. 100 to 110 min: 6,771 films, median 6.4, middle half 5.9 to 6.9 |
| Dots | One faint dot per film, inside the drawn range | `films` (`runtime`, `vote_average`) | 33,099 films in the file, 32,215 inside the drawn range |
| Table (hidden) | Group, films, median, 25th and 75th percentile | `runtime_bins` | 15 rows (below) |

Table rows (`n`, `median`, `p25`, `p75`):

| Group | Films | Median | 25th | 75th |
|---|---|---|---|---|
| under 70 | 1,498 | 6.9 | 6.5 | 7.3 |
| 70 to 80 | 1,126 | 6.5 | 5.8 | 7.0 |
| 80 to 90 | 5,110 | 6.1 | 5.4 | 6.7 |
| 90 to 100 | 9,198 | 6.1 | 5.6 | 6.7 |
| 100 to 110 | 6,771 | 6.4 | 5.9 | 6.9 |
| 110 to 120 | 4,095 | 6.6 | 6.2 | 7.1 |
| 120 to 130 | 2,364 | 6.8 | 6.3 | 7.2 |
| 130 to 140 | 1,253 | 6.9 | 6.5 | 7.3 |
| 140 to 150 | 623 | 7.0 | 6.5 | 7.4 |
| 150 to 160 | 380 | 7.0 | 6.5 | 7.4 |
| 160 to 170 | 229 | 7.0 | 6.5 | 7.5 |
| 170 to 180 | 179 | 7.0 | 6.6 | 7.5 |
| 180 to 190 | 102 | 7.1 | 6.7 | 7.6 |
| 190 to 200 | 40 | 7.4 | 6.8 | 7.6 |
| 200+ | 131 | 7.5 | 7.0 | 7.9 |

In the file but not shown on the site as a figure: `runtime_bins.mean`, `films.genre`, `spearman_logvotes_rating` (shown in view 08).

## View 08: Are the most popular films the best rated?

Data: `extension_films.json` (type `ExtensionData`), the same file as view 07. One version only; step 2 and the explore step turn on the annotation. Summary from `popularitySummary` in `extension.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 33,099 films loaded |
| Caption | Vote floor, Spearman correlation | `min_vote_count`, `spearman_logvotes_rating` | Films with at least 50 votes. Log vote axis. Spearman rank correlation between votes and rating: 0.24, a weak positive link. Rating axis from 0 to 10. |
| Note under the chart (annotated steps) | Number of most voted films, how many of them rate above the median film (all), best rank among them, median rank among them, total films; highest rated film with rating and votes | `top_voted.length`, `top_voted.rating_rank` (min and median), `films.length`, `films.vote_average` and `vote_count` | All 25 of the most voted films rate above the median film, yet the best placed of them is 26th by rating and the middle one is 214th of 33,099. The highest rated film, The Way to the Heart, has 9.9 from 143 votes. |
| Label on the accent ring | Highest rated film | `films` with the maximum `vote_average` | Highest rated: The Way to the Heart |
| Names on dark dots | Up to 5 of the 25 most voted film titles, none closer than 15 px vertically, cut to 26 characters | `top_voted.title`; which ones depend on chart height | not fixed; chosen from the list in the table below |
| Axis, y | Rating | fixed 0 to 10, ticks 0, 2, 4, 6, 8, 10 | Average rating (0 to 10) |
| Axis, x | Log vote axis, from 0.8 times the fewest votes to 1.2 times the most | min and max of `films.vote_count` | 40 to 50,498 votes (min 50, max 42,082) |
| Axis, x ticks | Powers of ten inside the range | fixed list 100, 1,000, 10,000 filtered to the range | 100, 1,000, 10,000 |
| Tooltip | Title, year, rating, votes, rank by rating among all films | `films` fields; `top_voted.rating_rank` for the 25 most voted | e.g. Avengers: Infinity War (2018): 8.2 from 33,507 votes. Rated 214th of 33,099 (rank shown only for the 25 most voted films) |
| Table (hidden) | Film, year, votes, average rating, for the most voted | `top_voted` | 25 rows |

The 25 most voted films (`top_voted`), as the tooltip shows them (rating, votes, `rating_rank` of 33,099):

| Film | Rating | Votes | Rated |
|---|---|---|---|
| Interstellar (2014) | 8.5 | 42,082 | 56th |
| Inception (2010) | 8.4 | 40,870 | 89th |
| The Avengers (2012) | 8.1 | 40,507 | 339th |
| The Dark Knight (2008) | 8.5 | 37,518 | 56th |
| Avatar (2009) | 7.6 | 35,115 | 1,820th |
| Deadpool (2016) | 7.6 | 33,707 | 1,820th |
| Avengers: Infinity War (2018) | 8.2 | 33,507 | 214th |
| Fight Club (1999) | 8.4 | 33,475 | 89th |
| The Shawshank Redemption (1994) | 8.7 | 31,971 | 26th |
| Pulp Fiction (1994) | 8.5 | 31,438 | 56th |
| Forrest Gump (1994) | 8.5 | 31,003 | 56th |
| Guardians of the Galaxy (2014) | 7.9 | 30,737 | 695th |
| Harry Potter and the Philosopher's Stone (2001) | 7.9 | 30,720 | 695th |
| Avengers: Endgame (2019) | 8.2 | 29,552 | 214th |
| The Matrix (1999) | 8.3 | 29,381 | 150th |
| Iron Man (2008) | 7.7 | 29,327 | 1,360th |
| Django Unchained (2012) | 8.2 | 29,065 | 214th |
| The Lord of the Rings: The Fellowship of the Ring (2001) | 8.5 | 28,996 | 56th |
| Joker (2019) | 8.1 | 28,780 | 339th |
| Titanic (1997) | 7.9 | 28,164 | 695th |
| The Lord of the Rings: The Return of the King (2003) | 8.5 | 27,941 | 56th |
| The Wolf of Wall Street (2013) | 8.0 | 27,043 | 493rd |
| Shutter Island (2010) | 8.2 | 26,919 | 214th |
| Avengers: Age of Ultron (2015) | 7.3 | 25,436 | 4,024th |
| The Dark Knight Rises (2012) | 7.8 | 25,402 | 978th |

Highest rated film tooltip: The Way to the Heart (2024): 9.9 from 143 votes. Rated 1st of 33,099.

## View 09: Who earns the box office?

Data: `view09_studios.json` (type `View09Data`). Financial film set, inflation-adjusted revenue. One version only; step 2 turns on the "share is not pull" note and accent bar. Helpers `listedShare`, `bestPerFilm`, `truncate`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in the file | `count` | 7,617 films loaded |
| Caption | Studios shown, their combined share, total revenue, films with no company and their share | `studios.length`, sum of `studios.share_of_total_adj`, `total_revenue_adj`, `unknown_films`, `unknown_share_of_total_adj` | The 12 studios shown hold 29.9% of the $1.2T total, and 156 films with no company listed hold 0.1%. |
| Note under the chart (annotated) | Studio with the highest median revenue per film, its rank by share, its share, film count and median film | `studios` (max `median_revenue_adj_per_film`), `share_of_total_adj`, `films` | Marvel Studios ranks 6th by share (2.5%, 38 films), but its median film earned $909.2M. |
| Bar labels | Share of total adjusted revenue per studio | `studios.share_of_total_adj` | see the table below |
| Axis, bars, x | Share, from zero to the largest share | max of `studios.share_of_total_adj` | 0% to 4.2%; ticks 0%, 1%, 2%, 3%, 4% (phone: the same) |
| Axis, bars, y | Studio names, cut to fit (about 22 characters wide, 13 on a phone) | `studios.name` | e.g. "Twentieth Century F...", "Metro-Goldwyn-Mayer..." |
| Lines, series labels | The two series | `LINES` in the view (5 and 10), same as `meta.json` → `extension.thresholds.concentration_tops` | Top 5, Top 10 |
| Axis, lines, y | Share held by the biggest studios, from zero to the largest top 10 share, niced | max of `concentration.top10_share` | 0% to 65%; ticks 0%, 20%, 40%, 60% (same on phone) |
| Axis, lines, x | Decade labels | `concentration.decade` | 1970s, 1980s, 1990s, 2000s, 2010s, 2020s |
| Label on hollow point | Decade not complete in the data | `concentration.partial` | incomplete (the 2020s) |
| Tooltip, studio | Studio, share, film count, median film | `studios` fields | e.g. Universal Pictures: 4.2% of revenue from 477 films. Median film $133.6M. |
| Tooltip, decade | Decade, top 10 share, film count, incomplete flag | `concentration` fields | e.g. 1970s: the biggest 10 studios hold 61.4% of revenue across 185 films |
| Table (hidden), studios | Studio, films, share, median revenue per film (adjusted) | `studios` | 12 rows (below) |
| Table (hidden), decades | Decade, films, biggest five studios, biggest ten studios | `concentration` | 6 rows (below) |

Studios, sorted by share (`share_of_total_adj`, `films`, `median_revenue_adj_per_film`):

| Studio | Share | Films | Median film |
|---|---|---|---|
| Universal Pictures | 4.2% | 477 | $133.6M |
| Paramount Pictures | 4.1% | 396 | $151.5M |
| Warner Bros. | 3.5% | 409 | $140.1M |
| Twentieth Century Fox Film Corporation | 3.1% | 291 | $173.2M |
| Walt Disney Pictures | 3.1% | 153 | $276.8M |
| Marvel Studios | 2.5% | 38 | $909.2M |
| Columbia Pictures | 2.3% | 285 | $155.7M |
| Metro-Goldwyn-Mayer (MGM) | 1.6% | 162 | $89.1M |
| Walt Disney Productions | 1.6% | 20 | $348.7M |
| DreamWorks Animation | 1.5% | 51 | $435.1M |
| New Line Cinema | 1.4% | 212 | $103.2M |
| United Artists | 1.2% | 89 | $129.7M |

Decades (`concentration`):

| Decade | Films | Biggest five | Biggest ten | Note |
|---|---|---|---|---|
| 1970s | 185 | 47.4% | 61.4% | |
| 1980s | 517 | 36.9% | 53.1% | |
| 1990s | 922 | 29.1% | 41.9% | |
| 2000s | 1,748 | 15.0% | 25.6% | |
| 2010s | 2,460 | 18.3% | 26.5% | |
| 2020s | 1,485 | 17.9% | 28.8% | decade incomplete (hollow point, dashed segment) |

## Part intro: Beyond the proposal, prediction

Code: `PartIntro` with `copy.extension.modelIntro`, text built from `meta.json` → `ml.split`.

| Where | Says | Source | Value |
|---|---|---|---|
| Paragraph 1 | Training film count, last training year, test film count, first and last test year | `ml.split.train_count`, `train_last_year`, `test_count`, `test_first_year`, `test_last_year` | trained on the 3,900 films released up to 2010 and tested on the 3,717 released from 2011 to 2026 |
| Paragraph 2 | No figures | not shown | none |

## View 10: How well can a model predict revenue?

Data: `ml_revenue.json` (type `MlRevenueData`). Financial film set. Chart versions: as often published (the vote-count model scored on training films) and honest (the pre-release model scored on unseen films). The toggle changes which films are scored. Step texts contain no figures. Helpers `revenueDomain`, `powerOfTenTicks` in `web/src/lib/model.ts`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Films in both sets | `train_count + test_count` | 7,617 films loaded |
| Caption, honest | Test film count, first and last year | `honest_points.length`, min and max of `honest_points.year` | Predicted against actual revenue for the 3,717 films from 2011 to 2026 that the model never saw |
| Caption, misleading | Training film count | `misleading_points.length` | Predicted against actual revenue for 3,900 films the model was trained on |
| Readout, honest | R² on unseen films | `metrics.honest_test.r2` | 0.42 |
| Readout, honest | R² of a budget-only guess | `metrics.baseline_test.r2` | 0.37 |
| Readout, honest | Typical miss | `metrics.honest_test.median_abs_pct_error` | 76% |
| Readout, misleading | R² on films it trained on | `metrics.leaky_train.r2` | 0.89 |
| Readout, misleading | Typical miss | `metrics.leaky_train.median_abs_pct_error` | 34% |
| Step 2 annotation (misleading) | Second line: honest R² | `metrics.honest_test.r2` | Graded on its own training films, with vote counts; Unseen films, no vote counts: R² 0.42 |
| Axis, both axes (shared by both versions) | Log domain from the smallest to the largest positive actual or predicted revenue in either set, ticks at powers of ten | `misleading_points` and `honest_points` (`actual`, `predicted`) | $1.3K to $9B; ticks $10K, $100K, $1M, $10M, $100M, $1B |
| Tooltip (both versions) | Title, year, genre, actual and predicted revenue | `title`, `year`, `genre`, `actual`, `predicted` | e.g. Sin City: A Dame to Kill For (2014), Crime: Actual $52.2M, predicted $69.3M (honest); Four Rooms (1995), Crime: Actual $8.9M, predicted $18.7M (misleading) |
| Tooltip (honest only) | What the vote-count model and the budget-only model guessed | `predicted_leaky`, `predicted_baseline` | e.g. With vote counts: $142.6M. Budget only: $133.2M |
| Table (hidden) | Film, year, genre, actual, predicted for the version shown | `misleading_points` or `honest_points` | 3,900 rows (misleading) or 3,717 rows (honest) |

In the file but not shown on the site: `metrics.leaky_test` (R² 0.58), `honest_train` (R² 0.78), the `mae_log` values, and the leaky and baseline R² of the training sets.

## View 11: What does the model rely on?

Data: `ml_drivers.json` (type `MlDriversData`). One version only; step 2 and the explore step add the vote-count outlines. Bars from `importance_honest` plus any family only in `importance_leaky`.

| Where | Says | Source | Value |
|---|---|---|---|
| Loaded line | Facts scored, curves loaded | `importance_honest.length`, number of keys of `partial_dependence` | 6 facts scored, 5 curves loaded |
| Caption | Score of the year fact | `importance_honest` where `family` is year, `mean` | Year scores 0.00 |
| Bar labels | Mean score drop of each fact in the honest model, 2 decimals | `importance_honest.mean` | Budget 0.66, Studios 0.05, Runtime 0.05, Genre 0.02, Release year 0.00, Release month -0.00 |
| Bar whisker | One standard deviation either side of the mean | `importance_honest.std` | Budget 0.020 (tooltip) |
| Outlines (annotated) | Same measure for the vote-count model | `importance_leaky.mean` | Vote counts 0.472, Budget 0.252, Runtime 0.056, Genre 0.034, Studios 0.020, Release month 0.003, Release year 0.000 |
| Axis, bars, x | Drop in R² when shuffled, from 0 to the longest bar plus its whisker | max of `importance_honest.mean + std` and `importance_leaky.mean` | 0.0 to 0.7 (ticks 0.0, 0.2, 0.4, 0.6; axis ends at 0.6776) |
| Axis, panels, y (shared) | Average predicted revenue, from zero, niced | max of the four `partial_dependence.*.y` | $0 to $400M; ticks $0, $100M, $200M, $300M, $400M (drawn on the first panel only) |
| Axis, budget panel, x | Log axis, powers of ten inside the range | `partial_dependence.budget.x` | $1M, $10M, $100M (range $664.8K to $231.9M) |
| Axis, month panel, x | Month number | `partial_dependence.month.x` | 1 to 12 (ticks 2, 4, 6, 8, 10, 12) |
| Axis, runtime panel, x | Minutes | `partial_dependence.runtime.x` | 80 to 170 (ticks 80, 100, 120, 140, 160) |
| Axis, genre panel, x | Genres, first three letters (every other one on a phone) | `partial_dependence.genre.x` | Dra, Com, Thr, Act, Rom, Adv, Cri, Sci, Oth |
| Panel points | Points per curve | `partial_dependence.*.x` | budget 30, month 12, runtime 25, genre 9 (the year curve, 25 points, is not drawn) |
| Tooltip, bar | Fact, score drop, standard deviation, and in annotated steps the vote-count model's drop | `importance_honest.mean`, `std`; `importance_leaky.mean` | e.g. Budget: score drops by 0.658 (give or take 0.020); Vote-count model: 0.252 |
| Tooltip, panel point | Panel, x value, predicted revenue | `partial_dependence.*` | e.g. Budget (log scale) $664.8K: model predicts $7.8M on average |
| Table (hidden), facts | Fact, score drop honest, score drop vote-count model (3 decimals) | `importance_honest`, `importance_leaky` | 7 rows (below) |
| Table (hidden), curves | Fact, value, average predicted revenue | `partial_dependence` (budget, month, runtime, genre) | 76 rows (30 + 12 + 25 + 9) |

Facts table (honest, vote-count model; a fact one model lacks shows 0.000; honest Release month is -0.002, a small negative drop):

| Fact | Honest | Vote-count model |
|---|---|---|
| Budget | 0.658 | 0.252 |
| Studios | 0.050 | 0.020 |
| Runtime | 0.046 | 0.056 |
| Genre | 0.018 | 0.034 |
| Release year | 0.000 | 0.000 |
| Release month | -0.002 | 0.003 |
| Vote counts | 0.000 | 0.472 |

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
| Loaded line | Test films | `test_count` | 3,717 test films loaded |
| Caption | Hit multiple of budget, share of test films that were hits | `hit_roi`, `base_rate_test` | A hit earns at least 2x its budget in revenue; 44% of these films were hits. |
| Readout | Model accuracy | `accuracy_test` | 60% |
| Readout | Accuracy of always guessing the common outcome | `majority_accuracy_test` | 56% |
| Axis, both | Fixed 0 to 100%, 5 ticks | fixed domain 0 to 1 in the view | 0%, 20%, 40%, 60%, 80%, 100% |
| Dot size and hollow dots | Area scales with film count; groups below 30 films are hollow | `calibration.n`; the threshold 30 is a constant `SMALL_BIN` in `View12Hits.tsx` | Hollow: the 0% to 10% group (12 films) |
| Tooltip | Odds range, share that were hits, average prediction, film count | `calibration` fields | e.g. Odds 20% to 30%: 35% were hits (average prediction 25%). 468 films. |
| Lists: films it was most sure about and most wrong about | Film, year, odds and return, 10 each | `surprises.*` | see the two lists below |
| Table (hidden) | Odds from and to, average predicted, share that were hits, films | `calibration` | 10 rows (below) |

Calibration groups (`bin_lo` to `bin_hi`, `mean_predicted`, `observed_rate`, `n`):

| Odds | Average predicted | Share that were hits | Films |
|---|---|---|---|
| 0% to 10% | 0.08 | 0.17 | 12 |
| 10% to 20% | 0.16 | 0.21 | 173 |
| 20% to 30% | 0.25 | 0.35 | 468 |
| 30% to 40% | 0.35 | 0.37 | 701 |
| 40% to 50% | 0.45 | 0.40 | 697 |
| 50% to 60% | 0.55 | 0.45 | 726 |
| 60% to 70% | 0.65 | 0.57 | 486 |
| 70% to 80% | 0.75 | 0.61 | 309 |
| 80% to 90% | 0.85 | 0.73 | 119 |
| 90% to 100% | 0.93 | 0.65 | 26 |

Called a hit, flopped (`surprises.predicted_hit_but_flopped`: `title`, `year`, `prob_hit`, `roi`):

| Film | Odds | Earned |
|---|---|---|
| Shithouse (2020) | 94% | 0.2x its budget |
| The Glassworker (2024) | 92% | 0.9x |
| Stitches (2012) | 92% | 1.0x |
| Mars Needs Moms (2011) | 90% | 0.3x |
| Tanu Weds Manu (2011) | 90% | 0.6x |
| Chapiteau-Show (2011) | 90% | 0.2x |
| The Canyons (2013) | 89% | 0.2x |
| The Crucifix: Blood of the Exorcist (2025) | 89% | 0.8x |
| Ramayana: Rise of a Legend (2026) | 88% | 0.7x |
| Santosh (2024) | 87% | 0.4x |

Called a flop, was a hit (`surprises.predicted_flop_but_hit`):

| Film | Odds | Earned |
|---|---|---|
| Kick (2014) | 6% | 2.5x its budget |
| Sisu (2022) | 10% | 2.2x |
| #Alive (2020) | 12% | 2.1x |
| A Walk in the Woods (2015) | 14% | 4.5x |
| Hostage: Missing Celebrity (2021) | 14% | 2.1x |
| Grandma (2015) | 15% | 11.8x |
| Three Billboards Outside Ebbing, Missouri (2017) | 16% | 10.8x |
| Lady Bird (2017) | 16% | 7.9x |
| The Words (2012) | 16% | 2.2x |
| Sonic the Hedgehog (2020) | 16% | 3.8x |

In the file but not shown on the site: `train_count` (3,900), `base_rate_train` (0.5126), `roc_auc_test` (0.6271), `brier_test` (0.2398).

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
| `copy.ts:199`, `:202`, `:209` (View 02 steps and caption) | "0 to 10" | x domain `[0, 10]` in `view02Encoding` |
| `copy.ts:212` (View 02 x axis label) | "(0 to 10)" | same |
| `copy.ts:357` (View 05 y axis label) | "(0 to 10)" | y domain `[0, 10]` in `view05Encoding` |
| `copy.ts:192` (View 02 "why" line) | "half a point" | wording, no data field |
| `copy.ts:163` (View 01 log note) | "ten times the one before" | log axis ticks on powers of ten (`decades` in `encodings.ts`) |
| `copy.ts:882` (conclusion) | "the first four charts" | views 01 to 04 |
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
| Data paragraph | Latest release date in the data | `latest_release_date` | 2026-11-27 |
| Data paragraph | Year the second source takes over, its name, first and last year, fetch date | `sources.switch_year`, `dataset_recent.name`, `year_first`, `year_last`, `fetched_at` (first 10 characters) | Two sources, both from TMDB. Films before 2017: The Movies Dataset by Rounak Banik (CC0: Public Domain), file movies_metadata.csv. Films from 2017 to 2026: the TMDB API, fetched 2026-11-29. |
| Sources paragraph | Rule for which source supplies a film, minimum votes asked of the API | `sources.rule` | Films released before 2017 come from the Kaggle snapshot; films from 2017 on come from the TMDB API, which was asked only for films with at least 20 votes. Both are TMDB data. The Kaggle films' vote counts and ratings were read again from the TMDB API, so both sources count votes as of the same weeks; the mix of films can still shift at the seam. |
| Sources paragraph | Films per source in the catalogue and financial sets | `sources.films.catalogue.kaggle`, `catalogue.tmdb_api`, `financial.kaggle`, `financial.tmdb_api` | The catalogue holds 40,993 films from the snapshot and 18,922 from the API; the financial set 5,211 and 2,406. |
| Film sets paragraph | Catalogue film count | `film_sets.catalogue.films` | 59,915 |
| Film sets paragraph | Financial film count | `film_sets.financial.films` | 7,617 |
| Rules: View 03 | First and last year of the genre view | `view03.year_first`, `view03.year_last` | 1932 to 2025 |
| Rules: View 03 | Minimum films per year to keep a year | `thresholds.genre_min_films_per_year` | 100 |
| Rules: View 03 | Partial year left out, its film count, previous year film count | `view03.partial_year_excluded`, `partial_year_films`, `previous_year_films` | 2026, 731, 1,328 |
| Rules: money | Threshold below which budgets and revenues are dropped | `thresholds.suspect_money_threshold` | $1K |
| Rules: inflation | CPI series, base year | `cpi.series`, `cpi.base_year` | CUUR0000SA0, 2024 |
| Rules: ratings | Minimum votes for a rating to count | `thresholds.min_vote_count` | 50 |
| Rules: ratings | Share of catalogue films that meet it | `vote_count_survivors.catalogue["50"]` / `film_sets.catalogue.films` | 55.2% (33,099 of 59,915) |
| Rules: genre counting | Number of top genres (in the meta text) | `rules.genre_counting`; matches `thresholds.genre_top_n` | 8 |
| Rules: inflation text | Base year reason (text names a month and year) | `cpi.base_year_reason` | Latest year whose annual average covers all 12 months; October 2025 was not collected due to the 2025 lapse in appropriations. |
| Rules: inflation text | How years after the base year are handled (text names the base year) | `cpi.recent_years_rule` | Years after 2024 have no complete annual average, so each uses the mean of the monthly values BLS has published. |
| Extension rules: film sets | Films in views 07 and 08, and their vote floor | `extension.steps[-1].rows_after`, `extension.thresholds.extension_films_min_vote_count` | 33,099 films, at least 50 votes. The text compares this with view 02's floor (`thresholds.min_vote_count`, also 50) and says "the same floor as view 02's". |
| Model rules: split | Training films and last year, test films and years | `ml.split.train_count`, `train_last_year`, `test_count`, `test_first_year`, `test_last_year` | 3,900 (up to 2010); 3,717 (2011 to 2026) |
| Model rules: revenue model | Model type, target, iterations, learning rate, seed; baseline | `ml.models.regressor.type`, `ml.target`, `max_iter`, `learning_rate`, `ml.seed`; `ml.models.baseline` | HistGradientBoostingRegressor predicting ln(revenue_adj), 300 iterations, learning rate 0.05, seed 0; LinearRegression on log_budget only |
| Model rules: hit or flop | Classifier, hit probability threshold, calibration bins | `ml.models.classifier.type`, `ml.hit.probability_threshold`, `ml.hit.calibration_bins` | HistGradientBoostingClassifier, 50%, 10 bins |
| Model rules: try a film | Quantiles of the range | `ml.models.quantiles.quantiles` | 10% and 90% |
| Caveats | Latest release date | `latest_release_date` | 2026-11-27 |
| Caveats (new) | Seam between the two sources: switch year, API vote floor, fetch date | `sources.switch_year`, `dataset_recent.min_vote_count`, `sources.votes_refresh.fetched_first` and `fetched_last` (equal, so the text reads "on" the date), `refreshed`, `kaggle_films`, `not_on_tmdb` | The two sources were read years apart and filtered differently: films before 2017 include those with any number of votes, films from 2017 on only those with at least 20. Film counts and genre shares can step at 2017 for that reason alone. Vote counts and ratings do compare: the older films' votes were read again from the TMDB API on 2026-11-30, for 44,345 of 44,862 films. The 517 that TMDB no longer lists keep the votes counted when the snapshot was taken. |
| Caveats (new) | Catalogue completeness | none (fixed text) | TMDB may list recent films more completely than old ones, so part of any growth over time can reflect the catalogue rather than the films. |
| Credits | Data pipeline last run | `build_timestamp` | 2026-11-30T19:33:27+00:00 |
| Excluded films list | Title, year, reason for each film excluded | `excluded_films` | Alice in Wonderland (1951): TMDB lists revenue as $572,000,000, far beyond what a 1951 release earned; it would rank 2nd in the inflation-adjusted ranking on that value alone. |

Rows kept after each cleaning step (table in the section, from `steps`):

| Set | Step | Rows after | Dropped |
|---|---|---|---|
| shared | Raw rows | 64,571 |  |
| shared | Drop rows with a non-numeric id | 64,568 | 3 |
| shared | Drop duplicate ids (TMDB API copy, else most-voted) | 64,074 | 494 |
| shared | Drop Kaggle films from 2017 on (TMDB API has them) | 63,967 | 107 |
| catalogue | Drop missing or invalid release_date | 63,882 | 85 |
| catalogue | Drop years outside 1915-2026 | 63,655 | 227 |
| catalogue | Drop runtime missing or <= 0 | 61,756 | 1,899 |
| catalogue | Drop films with no genre | 59,916 | 1,840 |
| catalogue | Drop films with no title | 59,915 | 1 |
| financial | Drop budget or revenue of 0 or missing | 7,704 | 52,211 |
| financial | Drop budget or revenue <= $1,000 (suspect) | 7,618 | 86 |
| financial | Drop films on the documented exclusion list | 7,617 | 1 |

The step names contain figures typed in the pipeline (`data/build.py`), written into `meta.json` → `steps[].step`: "Drop years outside 1915-2026"; "Drop runtime missing or <= 0"; "Drop budget or revenue of 0 or missing"; "Drop budget or revenue <= $1,000 (suspect)".

The data paragraph and "Other sources" read `dataset.name`, `dataset.author`, `dataset.license`, `dataset.file`, `cpi.publisher` and `cpi.series`: The Movies Dataset, Rounak Banik, CC0: Public Domain, movies_metadata.csv, US Bureau of Labor Statistics, CUUR0000SA0. They also read `dataset_recent.name`, `dataset_recent.publisher`, `dataset_recent.notice`, `dataset_recent.year_first`, `dataset_recent.year_last` and `dataset_recent.fetched_at`: TMDB API, TMDB (The Movie Database), 2017 to 2026, fetched 2026-11-29.

Other sources (list under the references):

| Where | Says | Source | Value |
|---|---|---|---|
| Other sources, Kaggle line | Dataset name, author | `dataset.name`, `dataset.author` | The Movies Dataset, Rounak Banik, on Kaggle |
| Other sources, TMDB API line | Source name and publisher, then the notice TMDB requires | `dataset_recent.name`, `dataset_recent.publisher`, `dataset_recent.notice` | TMDB API, TMDB (The Movie Database). This product uses the TMDB API but is not endorsed or certified by TMDB. |
| Other sources, CPI line | Publisher and series | `cpi.publisher`, `cpi.series` | US Bureau of Labor Statistics, consumer price index (series CUUR0000SA0) |

Figure footer (static exports in `docs/figures`, `copy.figures.source`; the figure's own title comes first, then these two lines):

| Where | Says | Source | Value |
|---|---|---|---|
| Footer line 1 | Datasets, author, license, switch year, recent source name and years | `dataset.name`, `dataset.author`, `dataset.license`, `sources.switch_year`, `dataset_recent.name`, `year_first`, `year_last` | Data: The Movies Dataset by Rounak Banik (CC0: Public Domain), films before 2017; TMDB API, films 2017 to 2026. |
| Footer line 2 | TMDB notice | `dataset_recent.notice` | This product uses the TMDB API but is not endorsed or certified by TMDB. |
