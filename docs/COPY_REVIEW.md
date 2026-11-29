# Copy review sheet

Every line in `web/src/content/copy.ts` marked `// TEAM REVIEW`, in page order, so the team
can review the argument in one pass. These lines make an argumentative or evaluative claim;
they are drafts for the team to keep, rewrite or cut. Unmarked lines are factual and are not
listed here.

`copy.ts` is the source: edit it there, not here, then run `npx tsc -b` and `npx vitest run`
in `web/`. Remove a line's `// TEAM REVIEW` marker once the team has settled it. This sheet
is a snapshot of `copy.ts` at commit `9647a4b`; if the two differ, `copy.ts` wins.

Each item gives the key in the `copy` object, the line in `copy.ts`, any note left on the
marker, and the text as the site shows it. Rules that still apply to any rewrite: no em or
en dashes, and no numbers typed into the text (numbers come from the data through the
functions in `copy.ts`).

25 items.

## Opening

- [ ] **`hero.framing`** ([copy.ts:61](../web/src/content/copy.ts#L61))
  Note: first sentence is the project's thesis.

  > Budgets, box office, ratings and genre trends are some of the most charted numbers in film, and the usual charts often bend what those numbers say. Each section below shows one common chart the way it is often published, then redraws the same data honestly, and lets you switch between the two. The last section asks what should count as success in the first place.

## View 01: budget and revenue

- [ ] **`views.v01.why`** ([copy.ts:101](../web/src/content/copy.ts#L101))

  > Budget is the figure most often quoted before a film opens, so it matters how much it actually tells us about what the film will earn.

- [ ] **`views.v01.steps.usual`** ([copy.ts:104](../web/src/content/copy.ts#L104))
  Note: second sentence describes the impression the chart gives.

  > Each dot is a film, budget against worldwide revenue, in nominal dollars. Both axes are cut to a window that trims the extremes, and inside it the dots climb steeply from the lower left to the upper right: spend more, earn more.

- [ ] **`views.v01.steps.wrong`** ([copy.ts:107](../web/src/content/copy.ts#L107))

  > Both axes are truncated. The window clips the biggest budgets and hits at the top and the smallest films at the bottom, so the cloud fills the frame and the climb looks steep. The dollars are nominal, so budgets from different decades share one scale as if a dollar were worth the same in each, and the link looks stronger than it is. With no break-even line, the films that lost money blend into the cloud.

- [ ] **`views.v01.steps.honest`** ([copy.ts:110](../web/src/content/copy.ts#L110))
  Note: the finding (losses at every budget level) was checked against the data by budget quintile.

  > The same films with both axes starting at zero, in inflation-adjusted dollars. The dashed line is break-even. Bigger budgets raise how high revenue can go, but the dots fan out instead of following a line, and films fall below break-even at every budget level.

## View 02: ratings

- [ ] **`views.v02.why`** ([copy.ts:159](../web/src/content/copy.ts#L159))

  > Average ratings get used to call films hits or flops, so it matters how far apart they really are before a gap of half a point is treated as news.

- [ ] **`views.v02.steps.usual`** ([copy.ts:162](../web/src/content/copy.ts#L162))
  Note: second sentence describes the impression the chart gives.

  > How many films earn each average rating, drawn the way rating bar charts often are: the y axis starts well above zero and the x axis is zoomed in to the middle of the scale. The bars rise and fall steeply, so neighbouring ratings look far apart.

- [ ] **`views.v02.steps.wrong`** ([copy.ts:165](../web/src/content/copy.ts#L165))

  > The y axis is truncated, so bar heights stop tracking the counts: the tallest bar looks many times taller than the shortest, while the annotation shows how many times as many films it really holds. The zoomed x axis also hides that the scale runs from 0 to 10, so a narrow middle stretch looks like the whole range.

- [ ] **`views.v02.steps.honest`** ([copy.ts:168](../web/src/content/copy.ts#L168))

  > With a zero baseline and the full 0 to 10 range, most films sit in one narrow band near the middle, and the mean and median almost coincide. Differences that looked dramatic are small next to the full scale.

## View 03: genres

- [ ] **`views.v03.why`** ([copy.ts:200](../web/src/content/copy.ts#L200))

  > Claims that a genre is booming or fading shape what gets made, and they often rest on a single chart of films per genre over time.

- [ ] **`views.v03.steps.usual`** ([copy.ts:203](../web/src/content/copy.ts#L203))
  Note: second sentence describes the impression the chart gives.

  > Films per genre per year as a stacked area chart, a common way to show genre trends. The total climbs steeply and every band seems to swell with it.

- [ ] **`views.v03.steps.wrong`** ([copy.ts:206](../web/src/content/copy.ts#L206))

  > Only the bottom band sits on a flat baseline. Every other band rests on the ones below it, an unstable baseline, so its own rise or fall is mixed up with everything underneath. The annotation points at one genre whose change is hard to see in the stack.

- [ ] **`views.v03.steps.honest`** ([copy.ts:209](../web/src/content/copy.ts#L209))
  Note: the finding (several genres rise in count but fall in share) was checked against the data.

  > Small multiples: one panel per genre, all on a shared y scale, so each trend starts from zero and panels compare directly. Switch the measure to share to factor out the growth in total output. Several genres that rise in raw counts shrink as a share of all films.

- [ ] **`views.v03.risingHedge`** ([copy.ts:233](../web/src/content/copy.ts#L233))

  > Part of that rise may come from the catalogue rather than the films: TMDB may list recent films in this genre more fully than old ones.

## View 04: all-time ranking

- [ ] **`views.v04.why`** ([copy.ts:244](../web/src/content/copy.ts#L244))

  > All-time box office lists are how most people decide which film is the biggest, and they add up dollars from different decades as if they were worth the same.

- [ ] **`views.v04.steps.usual`** ([copy.ts:247](../web/src/content/copy.ts#L247))
  Note: second sentence describes the impression the chart gives.

  > The highest-grossing films ranked by worldwide revenue in nominal dollars, the way all-time box office lists usually rank them. The top of the list is almost entirely recent releases.

- [ ] **`views.v04.steps.wrong`** ([copy.ts:250](../web/src/content/copy.ts#L250))

  > Nominal dollars ignore inflation: a dollar earned decades ago bought far more than a dollar does now, yet the list counts them the same. A nominal ranking mostly measures when a film came out, and older blockbusters drop out of sight.

- [ ] **`views.v04.steps.honest`** ([copy.ts:253](../web/src/content/copy.ts#L253))
  Note: the finding (older films climb, the leader changes) was checked against the data.

  > The same revenues converted to recent prices with the consumer price index. The bars reorder: older films climb into the top of the list, and the arrows show how far each film moved.

## View 05: what counts as success

- [ ] **`views.v05.why`** ([copy.ts:298](../web/src/content/copy.ts#L298))

  > Every chart so far measured success one way, and the films that count as successful change with the measure.

- [ ] **`views.v05.steps[2].body (Explore)`** ([copy.ts:314](../web/src/content/copy.ts#L314))

  > Hover a film in the list to find it in the scatter, and the other way round. The readout under the chart counts how few films pass every definition at once: the definitions rarely agree.

## Conclusion

- [ ] **`conclusion.paragraphs[0]`** ([copy.ts:394](../web/src/content/copy.ts#L394))
  Note: the whole conclusion is argument. It names one drawing choice per view.

  > Drawn the usual way, each of the first four charts gave a confident answer, and each answer came from a drawing choice rather than from the data. A truncated axis made budget look like a forecast of revenue. A truncated baseline made small rating differences look large. Stacked areas, with an unstable baseline, hid how individual genres changed. Nominal dollars made the biggest films all recent ones.

- [ ] **`conclusion.paragraphs[1]`** ([copy.ts:396](../web/src/content/copy.ts#L396))

  > Redrawn from the same rows, the data says something more modest. A bigger budget raises how high revenue can go, but films lose money at every budget level. Most ratings sit in one narrow band. Some genres that look like they are growing are shrinking as a share of all films. Older films climb to the top of the box office once prices are adjusted.

- [ ] **`conclusion.paragraphs[2]`** ([copy.ts:398](../web/src/content/copy.ts#L398))

  > The last chart shows why no single chart settles the question. The films that count as successful change with the measure, and few pass every definition at once. What predicts a movie's success depends on how success is defined, and on how the chart is drawn.

## Methods: the charts this project critiques

- [ ] **`methods.references`** ([copy.ts:435](../web/src/content/copy.ts#L435))
  Note: confirm each link points at the exact chart the team critiques.

  The list as the Methods section shows it:

  - List of highest-grossing films, Wikipedia: all-time ranking in nominal dollars (view 04). https://en.wikipedia.org/wiki/List_of_highest-grossing_films
  - Top Lifetime Grosses, worldwide, Box Office Mojo: all-time ranking in nominal dollars (view 04). https://www.boxofficemojo.com/chart/ww_top_lifetime_gross/
  - Rating bar charts with a truncated y axis, various media outlets: truncated rating axis (view 02). No link yet.
  - Genre market share, The Numbers (Nash Information Services): stacked genre trends (view 03). https://www.the-numbers.com/market/genres

- [ ] **`methods.references[2] (rating bar charts)`** ([copy.ts:450](../web/src/content/copy.ts#L450))
  Note: the brief names "various media outlets"; add one specific published example and its link.
