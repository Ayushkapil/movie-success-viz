/**
 * ALL user-facing text lives here so the team can edit it in one place.
 *
 * Rules: no em dashes; every number comes from data or meta.json through the function
 * arguments below, never typed in.
 *
 * A `// TEAM REVIEW` comment marks a line that makes an argumentative or evaluative
 * claim. The team owns the argument; those lines are drafts for the team to keep,
 * rewrite or cut. Unmarked lines are factual (what a chart shows, how data was built).
 */
import {
  type Mode,
  type View03Rising,
  type View04Summary,
  type View05Metric,
  type View05Overlap,
  type View05Status,
  type View05TinyBudgets,
} from '@/lib/encodings'
import { currencyCompact, decimal, multiple, number, percent } from '@/lib/format'
import type { Meta, View01Data, View02Data, View03Data, View04Data, View05Data } from '@/types/data'

/** 1st, 2nd, 3rd, 4th, 11th, 21st. */
function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return `${n}${suffix}`
}

/** A step under the chart. `mode` is what the chart shows while the step is active; "explore" hands the toggle to the reader. */
export interface StepCopy {
  heading: string
  body: string
  mode: Mode | 'explore'
  /** Show the view's annotation of the distortion while this step is active. */
  annotate?: boolean
}

/**
 * The four-step sequence for views 01 to 04 (brief 2.3): the chart as usually published,
 * what is wrong with it, the honest redesign, then the toggle handed to the reader.
 */
function toggleSteps(body: { usual: string; wrong: string; honest: string; explore: string }): StepCopy[] {
  return [
    { mode: 'misleading', heading: "As it's usually shown.", body: body.usual },
    { mode: 'misleading', annotate: true, heading: "What's wrong.", body: body.wrong },
    { mode: 'honest', heading: 'The honest version.', body: body.honest },
    { mode: 'explore', heading: 'Explore.', body: body.explore },
  ]
}

export const copy = {
  site: {
    title: "What Really Predicts a Movie's Success?",
    authors: 'Ayush Kapileshwar and Aryan Kathale',
  },

  hero: {
    framing:
      // TEAM REVIEW: first sentence is the project's thesis.
      'Budgets, box office, ratings and genre trends are some of the most charted numbers in film, and the usual charts often bend what those numbers say. Each section below shows one common chart the way it is often published, then redraws the same data honestly, and lets you switch between the two. The last section asks what should count as success in the first place.',
    scrollCue: 'Scroll to begin',
  },

  modes: {
    misleading: 'As often published',
    honest: 'Honest redesign',
  } satisfies Record<Mode, string>,

  stepper: {
    label: 'Steps',
    back: 'Back',
    next: 'Next',
  },

  toggle: {
    label: 'Chart version',
    lockedHint: 'The steps below the chart pick the version for now. The switch unlocks at the Explore step.',
    unlockedHint: 'Your turn: switch between the two versions.',
  },

  status: {
    loading: 'Loading data',
    error: (detail: string) => `Could not load the data for this chart (${detail}).`,
  },

  nav: { label: 'Sections', skip: 'Skip to the story' },

  legend: {
    label: 'Emphasize genres',
    reset: 'Show all evenly',
  },

  /** Static exports in docs/figures (web/figures.html), for the report and poster. */
  figures: {
    v05Passes: (top: string, metric: string) => `Top ${top} by ${metric}`,
    v05Rest: 'Every other film',
    source: (title: string, dataset: string, author: string, license: string) =>
      `${title} Data: ${dataset} by ${author} (${license}).`,
  },

  views: {
    v01: {
      id: 'budget',
      kicker: '01',
      navLabel: 'Budget',
      title: 'Does a bigger budget mean bigger revenue?',
      // TEAM REVIEW
      why: 'Budget is the figure most often quoted before a film opens, so it matters how much it actually tells us about what the film will earn.',
      steps: toggleSteps({
        // TEAM REVIEW: second sentence describes the impression the chart gives.
        usual:
          'Each dot is a film, budget against worldwide revenue, in nominal dollars. Both axes are cut to a window that trims the extremes, and inside it the dots climb steeply from the lower left to the upper right: spend more, earn more.',
        // TEAM REVIEW
        wrong:
          'Both axes are truncated. The window clips the biggest budgets and hits at the top and the smallest films at the bottom, so the cloud fills the frame and the climb looks steep. The dollars are nominal, so budgets from different decades share one scale as if a dollar were worth the same in each, and the link looks stronger than it is. With no break-even line, the films that lost money blend into the cloud.',
        // TEAM REVIEW: the finding (losses at every budget level) was checked against the data by budget quintile.
        honest:
          'The same films with both axes starting at zero, in inflation-adjusted dollars. The dashed line is break-even. Bigger budgets raise how high revenue can go, but the dots fan out instead of following a line, and films fall below break-even at every budget level.',
        explore:
          'The toggle is yours. Flip back to watch the clipped films disappear. In the honest version, the log scale spreads out the many small films that crowd the corner of a linear axis.',
      }),
      loaded: (d: View01Data) => `${number(d.count)} films loaded`,
      caption: (d: View01Data, mode: Mode) =>
        mode === 'honest'
          ? `Every film, in ${d.cpi_base_year} dollars. r² = ${decimal(d.stats.r_squared_adjusted, 2)} across ${number(d.count)} films (${decimal(d.stats.r_squared_nominal, 2)} in nominal dollars).`
          : 'Nominal dollars, both axes truncated to trim the extremes. Films outside the window are clipped from view, not removed from the data.',
      table: 'Budget and worldwide revenue for every film in the chart',
      xLabel: (mode: Mode, baseYear: number) =>
        mode === 'honest' ? `Budget (US$, ${baseYear} dollars)` : 'Budget (US$, nominal)',
      yLabel: (mode: Mode, baseYear: number) =>
        mode === 'honest' ? `Revenue (US$, ${baseYear} dollars)` : 'Revenue (US$, nominal)',
      scale: {
        label: 'Axis scale',
        linear: 'Linear',
        log: 'Log',
        linearNote: 'Both axes start at zero. Most films crowd the lower left because a few hits reach far higher.',
        logNote: (d: View01Data) =>
          `Each gridline is ten times the one before, so the many small films spread out instead of piling up at zero. This is honest because every film is still drawn and the dashed line is still break-even. r² of the logs = ${decimal(d.stats.r_squared_loglog_adjusted, 2)}.`,
      },
      /** Step 2 annotation: what the misleading window leaves out. */
      clipped: (outside: number, above: number) =>
        `${number(outside)} films sit outside this window. ${number(above)} of them are cut off above it: the biggest budgets and hits.`,
      breakEven: (d: View01Data) => `Break-even. ${percent(d.stats.share_lost_money)} of films fall below it.`,
      tooltip: {
        dollars: (mode: Mode, baseYear: number) => (mode === 'honest' ? `${baseYear} dollars` : 'nominal'),
        budget: 'Budget',
        revenue: 'Revenue',
        roi: 'Return on budget',
      },
      columns: {
        title: 'Title',
        year: 'Year',
        genre: 'Primary genre',
        budget: 'Budget (nominal)',
        revenue: 'Revenue (nominal)',
        budgetAdj: (baseYear: number) => `Budget (${baseYear} dollars)`,
        revenueAdj: (baseYear: number) => `Revenue (${baseYear} dollars)`,
        roi: 'Return on budget',
      },
    },
    v02: {
      id: 'ratings',
      kicker: '02',
      navLabel: 'Ratings',
      title: 'How inflated are ratings?',
      // TEAM REVIEW
      why: 'Average ratings get used to call films hits or flops, so it matters how far apart they really are before a gap of half a point is treated as news.',
      steps: toggleSteps({
        // TEAM REVIEW: second sentence describes the impression the chart gives.
        usual:
          'How many films earn each average rating, drawn the way rating bar charts often are: the y axis starts well above zero and the x axis is zoomed in to the middle of the scale. The bars rise and fall steeply, so neighbouring ratings look far apart.',
        // TEAM REVIEW
        wrong:
          'The y axis is truncated, so bar heights stop tracking the counts: the tallest bar looks many times taller than the shortest, while the annotation shows how many times as many films it really holds. The zoomed x axis also hides that the scale runs from 0 to 10, so a narrow middle stretch looks like the whole range.',
        // TEAM REVIEW
        honest:
          'With a zero baseline and the full 0 to 10 range, most films sit in one narrow band near the middle, and the mean and median almost coincide. Differences that looked dramatic are small next to the full scale.',
        explore:
          'The toggle is yours. Flip between the two and compare the same bars at both heights. Hover a bar for its range and how many films it holds.',
      }),
      loaded: (d: View02Data) => `${number(d.count)} films in ${number(d.counts.length)} bins`,
      caption: (d: View02Data, mode: Mode) =>
        mode === 'honest'
          ? `Zero baseline, full 0 to 10 range. Only films with at least ${number(d.min_vote_count)} votes, so a rating from a handful of voters cannot put a film at either end.`
          : 'Truncated y axis that starts above zero, and an x axis zoomed in to the middle of the scale.',
      table: 'Number of films in each rating bin',
      xLabel: 'Average rating (0 to 10)',
      yLabel: 'Films',
      tooltip: (lo: number, hi: number, count: number, total: number) =>
        `${decimal(lo, 1)} to ${decimal(hi, 1)}: ${number(count)} films (${percent(count / total)})`,
      /** The mean and median sit almost on top of each other, so one label names both. */
      centre: (d: View02Data) => `Mean ${decimal(d.stats.mean, 2)}, median ${decimal(d.stats.median, 1)}`,
      /** Two lines, so the label fits beside the band on a phone. */
      band: (d: View02Data): [string, string] => [
        `${percent(d.stats.share_in_band)} of films`,
        `rate ${decimal(d.stats.band_low, 1)} to ${decimal(d.stats.band_high, 1)}`,
      ],
      /** Step 2 annotation: what the lifted baseline does to the bars. */
      baseline: (baseline: number, drawn: number, real: number) =>
        `The y axis starts at ${number(baseline)}, not 0. The tallest bar is drawn ${decimal(drawn, 0)} times the height of the shortest; it holds ${decimal(real, 1)} times as many films.`,
      columns: { from: 'Rating from', to: 'Rating to', films: 'Films' },
    },
    v03: {
      id: 'genres',
      kicker: '03',
      navLabel: 'Genres',
      title: 'Which genres are actually growing?',
      // TEAM REVIEW
      why: 'Claims that a genre is booming or fading shape what gets made, and they often rest on a single chart of films per genre over time.',
      steps: toggleSteps({
        // TEAM REVIEW: second sentence describes the impression the chart gives.
        usual:
          'Films per genre per year as a stacked area chart, a common way to show genre trends. The total climbs steeply and every band seems to swell with it.',
        // TEAM REVIEW
        wrong:
          'Only the bottom band sits on a flat baseline. Every other band rests on the ones below it, an unstable baseline, so its own rise or fall is mixed up with everything underneath. The annotation points at one genre whose change is hard to see in the stack.',
        // TEAM REVIEW: the finding (several genres rise in count but fall in share) was checked against the data.
        honest:
          'Small multiples: one panel per genre, all on a shared y scale, so each trend starts from zero and panels compare directly. Switch the measure to share to factor out the growth in total output. Several genres that rise in raw counts shrink as a share of all films.',
        explore:
          'The toggle is yours. Flip between the stack and the panels, and between counts and shares, to see which genres grew faster than film output overall.',
      }),
      loaded: (d: View03Data) =>
        `${number(d.rows.length)} rows loaded (${number(d.year_last - d.year_first + 1)} years by ${number(d.genres.length)} genres)`,
      caption: (_d: View03Data, mode: Mode) =>
        mode === 'honest'
          ? 'One panel per genre on a shared y scale, ordered by total count. Multi-genre films count once in each of their genres.'
          : 'Stacked areas: only the bottom band has a flat baseline; every other band sits on the ones below it. Multi-genre films count once in each of their genres.',
      table: "Films per genre per year, and each genre's share of that year's genre labels",
      yLabel: 'Films',
      measure: {
        label: 'Measure',
        count: 'Films',
        share: 'Share',
        countNote: 'Raw counts. Total output grew over time, so most genres rise.',
        shareNote: "Share of each year's genre labels, so the growth in total output is factored out.",
      },
      /** Step 2 annotation: the genre picked by view03Rising, with its early and late share. */
      rising: (r: View03Rising) =>
        `${r.genre} went from ${percent(r.early.share)} of genre labels in ${r.early.from} to ${r.early.to} to ${percent(r.late.share)} in ${r.late.from} to ${r.late.to}.`,
      // TEAM REVIEW
      risingHedge: 'Part of that rise may come from the catalogue rather than the films: TMDB may list recent films in this genre more fully than old ones.',
      tooltip: (genre: string, year: number, count: number, share: number) =>
        `${genre}, ${year}: ${number(count)} films (${percent(share)} of genre labels)`,
      stackTooltip: (year: number) => `${year}, films per genre`,
      columns: { year: 'Year', genre: 'Genre', films: 'Films', share: 'Share of year' },
    },
    v04: {
      id: 'ranking',
      kicker: '04',
      navLabel: 'Ranking',
      title: 'Is Avatar really the biggest?',
      // TEAM REVIEW
      why: 'All-time box office lists are how most people decide which film is the biggest, and they add up dollars from different decades as if they were worth the same.',
      steps: toggleSteps({
        // TEAM REVIEW: second sentence describes the impression the chart gives.
        usual:
          'The highest-grossing films ranked by worldwide revenue in nominal dollars, the way all-time box office lists usually rank them. The top of the list is almost entirely recent releases.',
        // TEAM REVIEW
        wrong:
          'Nominal dollars ignore inflation: a dollar earned decades ago bought far more than a dollar does now, yet the list counts them the same. A nominal ranking mostly measures when a film came out, and older blockbusters drop out of sight.',
        // TEAM REVIEW: the finding (older films climb, the leader changes) was checked against the data.
        honest:
          'The same revenues converted to recent prices with the consumer price index. The bars reorder: older films climb into the top of the list, and the arrows show how far each film moved.',
        explore:
          'The toggle is yours. Flip between nominal and adjusted dollars and follow a single film. The caveats under the chart still apply to both versions.',
      }),
      loaded: (d: View04Data) => `${number(d.films.length)} films loaded`,
      caption: (d: View04Data, mode: Mode) =>
        mode === 'honest'
          ? `Highest worldwide revenue in ${d.cpi_base_year} dollars, adjusted with the CPI. Arrows show each film's move from the nominal ranking.`
          : 'Highest worldwide revenue in nominal dollars, as all-time lists usually rank it.',
      table: 'Worldwide revenue, nominal and inflation adjusted, with both ranks',
      /** Required caveats (brief 3.4), shown under the chart in both modes. */
      caveats: (m: Meta) =>
        `Ranked within this dataset only: its latest release date is ${m.latest_release_date}, so later films are missing. Lifetime grosses include re-releases, so adjusting the whole total by the original release year's prices can overstate older films. Inflation: CPI-U (series ${m.cpi.series}, ${m.cpi.publisher}), ${m.cpi.base_year} dollars.`,
      /** The same three caveats, shortened for a phone's sticky chart. */
      caveatsShort: (m: Meta) =>
        `This dataset only (latest release ${m.latest_release_date}). Grosses include re-releases, which can overstate older films. CPI-U, ${m.cpi.base_year} dollars.`,
      /** Step 2 annotation: every film on the nominal list is recent. */
      recent: (s: View04Summary, baseYear: number) =>
        `All ${number(s.nominalYears.films)} films here were released between ${s.nominalYears.from} and ${s.nominalYears.to}. Nominal dollars ignore inflation: one dollar in ${s.oldest.year} bought what ${decimal(s.oldest.factor, 2)} dollars buy in ${baseYear}.`,
      leaders: (s: View04Summary, baseYear: number) =>
        s.nominalLeader.id === s.adjustedLeader.id
          ? `${s.adjustedLeader.title} (${s.adjustedLeader.year}) tops both rankings.`
          : `${s.adjustedLeader.title} (${s.adjustedLeader.year}) tops the ranking in ${baseYear} dollars. ${s.nominalLeader.title}, first in nominal dollars, is at rank ${number(s.nominalLeader.rank_adjusted)}.`,
      /** Rank change from the nominal ranking: a short visible form and a spoken one. */
      change: (delta: number) => (delta > 0 ? `up ${number(delta)}` : delta < 0 ? `down ${number(-delta)}` : 'no change'),
      changeShort: (delta: number) => (delta > 0 ? `▲${number(delta)}` : delta < 0 ? `▼${number(-delta)}` : '='),
      tooltip: {
        nominal: (value: string, rank: number) => `${value} nominal, rank ${number(rank)}`,
        adjusted: (value: string, rank: number, baseYear: number) => `${value} in ${baseYear} dollars, rank ${number(rank)}`,
      },
      columns: {
        title: 'Title',
        year: 'Year',
        revenue: 'Revenue (nominal)',
        revenueAdj: (baseYear: number) => `Revenue (${baseYear} dollars)`,
        rankNominal: 'Nominal rank',
        rankAdjusted: 'Adjusted rank',
      },
    },
    v05: {
      id: 'success',
      kicker: '05',
      navLabel: 'Success',
      title: 'What even counts as success?',
      // TEAM REVIEW
      why: 'Every chart so far measured success one way, and the films that count as successful change with the measure.',
      steps: [
        {
          mode: 'honest',
          heading: 'Pick a definition.',
          body: 'Success can mean box office, box office adjusted for inflation, profit, return on budget, or audience rating. Pick one above the chart. The scatter plots budget against rating and highlights the films that pass.',
        },
        {
          mode: 'honest',
          heading: 'Set the bar.',
          body: 'The slider sets how exclusive success is: the top share of films under the chosen measure. Return on budget leaves out the smallest budgets, where a tiny denominator makes the ratio explode, and rating leaves out films with too few votes.',
        },
        {
          mode: 'explore',
          heading: 'Explore.',
          // TEAM REVIEW
          body: 'Hover a film in the list to find it in the scatter, and the other way round. The readout under the chart counts how few films pass every definition at once: the definitions rarely agree.',
        },
      ] satisfies StepCopy[],
      loaded: (d: View05Data) => `${number(d.count)} films loaded`,
      caption: () => 'Budget against average rating. Highlighted films are successful under the definition you picked; the rest are dimmed.',
      table: 'Budget, revenue, profit, return on budget and rating for every film',
      xLabel: 'Budget (US$, nominal, log scale)',
      yLabel: 'Average rating (0 to 10)',
      yLabelShort: 'Rating',
      metric: (metric: View05Metric, baseYear: number): string =>
        ({
          revenue: 'Revenue',
          revenue_adj: `Revenue in ${baseYear} dollars`,
          profit: 'Profit',
          roi: 'Return on budget',
          vote_average: 'Average rating',
        })[metric],
      /** A metric value as the list and tooltip show it. */
      value: (metric: View05Metric, v: number): string =>
        metric === 'roi' ? multiple(v) : metric === 'vote_average' ? decimal(v, 1) : currencyCompact(v),
      controls: {
        metric: 'Success means',
        top: 'Top',
        topValue: (share: number) => percent(share, 0),
        minBudget: 'Min budget',
        minBudgetValue: (budget: number) => currencyCompact(budget),
        minBudgetNote: (percentile: number) =>
          percentile === 0 ? '(no floor)' : `(${ordinal(Math.round(percentile * 100))} percentile)`,
        minVotes: 'Min votes',
        minVotesValue: (votes: number) => number(votes),
      },
      current: (passed: number, eligible: number, cutoff: string) =>
        `${number(passed)} of ${number(eligible)} eligible films pass, at ${cutoff} or more.`,
      overlap: (o: View05Overlap) =>
        `At the default settings, ${number(o.any)} films pass at least one definition. Only ${number(o.all)} pass every one.`,
      listTitle: (label: string) => `Top films by ${label.toLowerCase()}`,
      empty: 'No film passes these settings.',
      tinyBudgets: (tiny: View05TinyBudgets, floor: number, percentile: number) =>
        [
          `Return on budget explodes on tiny budgets, so the default floor, the ${ordinal(Math.round(percentile * 100))} percentile budget of ${currencyCompact(floor)}, leaves out ${number(tiny.excluded)} films.`,
          tiny.leader &&
            `Without it, ${tiny.leader.title} would lead at ${multiple(tiny.leader.roi, 0)} its ${currencyCompact(tiny.leader.budget)} budget.`,
          tiny.doubtful &&
            `Some tiny budgets look like errors: ${tiny.doubtful.title} reports ${currencyCompact(tiny.doubtful.budget)} from ${number(tiny.doubtful.vote_count)} votes.`,
        ]
          .filter(Boolean)
          .join(' '),
      tinyBudgetsShort: (tiny: View05TinyBudgets, floor: number, percentile: number) =>
        `Tiny budgets make return on budget explode, so the default floor (${currencyCompact(floor)}, ${ordinal(Math.round(percentile * 100))} percentile) leaves out ${number(tiny.excluded)} films.`,
      tooltip: {
        budget: (v: number) => `Budget: ${currencyCompact(v)}`,
        rating: (v: number, votes: number) => `Rating: ${decimal(v, 1)} from ${number(votes)} votes`,
        status: (status: View05Status, label: string, value: string) =>
          ({
            successful: `Successful: ${label.toLowerCase()} ${value}`,
            below: `Below the bar: ${label.toLowerCase()} ${value}`,
            budget: 'Not counted: budget under the minimum',
            votes: 'Not counted: too few votes',
          })[status],
      },
      columns: {
        title: 'Title',
        year: 'Year',
        budget: 'Budget',
        revenue: 'Revenue',
        revenueAdj: (baseYear: number) => `Revenue in ${baseYear} dollars`,
        profit: 'Profit',
        roi: 'Return on budget (revenue / budget)',
        rating: 'Average rating',
        votes: 'Votes',
      },
    },
  },

  conclusion: {
    id: 'conclusion',
    title: 'So what predicts success?',
    navLabel: 'End',
    paragraphs: [
      // TEAM REVIEW: the whole conclusion is argument. It names one drawing choice per view.
      'Drawn the usual way, each of the first four charts gave a confident answer, and each answer came from a drawing choice rather than from the data. A truncated axis made budget look like a forecast of revenue. A truncated baseline made small rating differences look large. Stacked areas, with an unstable baseline, hid how individual genres changed. Nominal dollars made the biggest films all recent ones.',
      // TEAM REVIEW
      'Redrawn from the same rows, the data says something more modest. A bigger budget raises how high revenue can go, but films lose money at every budget level. Most ratings sit in one narrow band. Some genres that look like they are growing are shrinking as a share of all films. Older films climb to the top of the box office once prices are adjusted.',
      // TEAM REVIEW
      "The last chart shows why no single chart settles the question. The films that count as successful change with the measure, and few pass every definition at once. What predicts a movie's success depends on how success is defined, and on how the chart is drawn.",
    ],
  },

  methods: {
    id: 'methods',
    title: 'Methods, caveats and sources',
    navLabel: 'Methods',
    dataTitle: 'Data',
    dataset: (m: Meta) =>
      `${m.dataset.name} by ${m.dataset.author} (${m.dataset.license}), file ${m.dataset.file}, built from TMDB. Latest release date in the data: ${m.latest_release_date}.`,
    filmSets: (m: Meta) =>
      `Two film sets: the catalogue (${number(m.film_sets.catalogue.films)} films) for views 02 and 03, and the financial set (${number(m.film_sets.financial.films)} films) for views 01, 04 and 05.`,
    stepsCaption: 'Rows kept after each cleaning step',
    excludedTitle: 'Films excluded from the financial set',
    rulesTitle: 'Rules',
    rules: (m: Meta): string[] => [
      `${m.rules.primary_genre} It sets the point colors in view 01.`,
      m.rules.genre_counting,
      `View 03 runs from ${m.view03.year_first} to ${m.view03.year_last}: the longest run of years that each have at least ${number(m.thresholds.genre_min_films_per_year)} catalogue films, because shares from a few dozen films swing wildly. ${m.view03.partial_year_excluded} is left out because the data stops partway through it (${number(m.view03.partial_year_films)} films, against ${number(m.view03.previous_year_films)} the year before).`,
      m.rules.duplicates,
      `${m.rules.zero_money} Budgets or revenues of ${currencyCompact(m.thresholds.suspect_money_threshold)} or less are treated as errors and dropped too.`,
      `Inflation: ${m.cpi.description}, series ${m.cpi.series}, from the ${m.cpi.publisher}. Base year ${m.cpi.base_year}. ${m.cpi.base_year_reason} ${m.rules.inflation}`,
      `Ratings use films with at least ${number(m.thresholds.min_vote_count)} votes, so a rating from a handful of voters cannot put a film at either end of the scale. ${percent(
        (m.vote_count_survivors.catalogue[String(m.thresholds.min_vote_count)] ?? 0) / m.film_sets.catalogue.films,
      )} of catalogue films meet it.`,
    ],
    caveatsTitle: 'Known caveats',
    caveats: (m: Meta): string[] => [
      m.rules.lifetime_gross,
      `The data ends at ${m.latest_release_date}, so later films are missing, and every ranking here is a ranking within this dataset.`,
      'Budgets and revenues are figures reported to TMDB, not audited accounts. Most films do not report both, so the financial set is a small, uneven subset of the catalogue.',
      'Worldwide revenue is adjusted with US consumer prices, which ignores exchange rates and price changes in other countries.',
      'TMDB may list recent films more completely than old ones, so part of any growth over time can reflect the catalogue rather than the films.',
    ],
    referencesTitle: 'The charts this project critiques',
    // TEAM REVIEW: confirm each link points at the exact chart the team critiques.
    references: [
      {
        name: 'List of highest-grossing films',
        publisher: 'Wikipedia',
        url: 'https://en.wikipedia.org/wiki/List_of_highest-grossing_films',
        note: 'all-time ranking in nominal dollars (view 04)',
      },
      {
        name: 'Top Lifetime Grosses, worldwide',
        publisher: 'Box Office Mojo',
        url: 'https://www.boxofficemojo.com/chart/ww_top_lifetime_gross/',
        note: 'all-time ranking in nominal dollars (view 04)',
      },
      {
        // TEAM REVIEW: the brief names "various media outlets"; add one specific published example and its link.
        name: 'Rating bar charts with a truncated y axis',
        publisher: 'various media outlets',
        url: undefined,
        note: 'truncated rating axis (view 02)',
      },
      {
        name: 'Genre market share',
        publisher: 'The Numbers (Nash Information Services)',
        url: 'https://www.the-numbers.com/market/genres',
        note: 'stacked genre trends (view 03)',
      },
    ] satisfies { name: string; publisher: string; url: string | undefined; note: string }[],
    otherSourcesTitle: 'Other sources',
    cpiSource: (m: Meta) => `${m.cpi.publisher}, consumer price index (series ${m.cpi.series})`,
    cpiUrl: 'https://www.bls.gov/cpi/',
    datasetSource: (m: Meta) => `${m.dataset.name}, ${m.dataset.author}, on Kaggle`,
    creditsTitle: 'Credits',
    credits: (m: Meta) => `Built by ${copy.site.authors}. Data pipeline last run ${m.build_timestamp}.`,
  },
}

export type ViewKey = keyof typeof copy.views
