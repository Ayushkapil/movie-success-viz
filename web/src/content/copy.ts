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
import {
  filmsOutsideRuntime,
  listedShare,
  ratioLabel,
  runtimeDomain,
  sharedVariation,
  type MonthExtremes,
  type PopularitySummary,
} from '@/lib/extension'
import { currencyCompact, decimal, multiple, number, percent } from '@/lib/format'
import type { ExtensionFilm, RuntimeBin, Studio, StudioDecade, View06Month } from '@/types/data'
import type {
  ExtensionData,
  Meta,
  MlDriversData,
  MlHitData,
  MlPredictorData,
  MlRevenueData,
  View01Data,
  View02Data,
  View03Data,
  View04Data,
  View05Data,
  View06Data,
  View09Data,
} from '@/types/data'

/** 1st, 2nd, 3rd, 4th, 11th, 21st. */
function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return `${n}${suffix}`
}

/** "on 2026-11-30", or "between 2026-11-28 and 2026-11-30" when the days differ. */
function dateSpan(first: string, last: string): string {
  const [a, b] = [first.slice(0, 10), last.slice(0, 10)]
  return a === b ? `on ${a}` : `between ${a} and ${b}`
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
    source: (title: string, m: Meta) =>
      `${title} Data: ${m.dataset.name} by ${m.dataset.author} (${m.dataset.license}), films before ${m.sources.switch_year}; ${m.dataset_recent.name}, films ${m.dataset_recent.year_first} to ${m.dataset_recent.year_last}.`,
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
          ? // TEAM REVIEW: last sentence (bin width rule) added in session 15.
            `Zero baseline, full 0 to 10 range. Only films with at least ${number(d.min_vote_count)} votes, so a rating from a handful of voters cannot put a film at either end. Bins are ${decimal(d.bin_width, 1)} wide: the Freedman-Diaconis width for these ratings (${decimal(d.bin_rule.freedman_diaconis, 2)}), rounded up to a whole step of ${decimal(d.bin_rule.step, 1)}.`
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

  /**
   * Beyond the proposal (brief Part F). Approved by the team on 2026-11-29: four more views
   * on the same data, then four views built on a model fitted in data/ml.py. The site
   * ships the model's outputs as JSON, never the model.
   */
  extension: {
    intro: {
      id: 'beyond',
      kicker: 'Beyond the proposal',
      navLabel: 'Beyond',
      title: 'Four more questions, then a model',
      paragraphs: [
        'The five views above are the ones our proposal promised. Everything from here on goes further than the proposal, and is marked as such.',
        'First come four more questions about the same films: when they open, how long they run, how popular they are, and who makes them. The same rules hold: every number comes from the data, and every filter is disclosed in the methods.',
      ],
    },
    /** Opens views 10 to 13. Numbers come from meta.ml. */
    modelIntro: {
      id: 'model',
      kicker: 'Beyond the proposal: prediction',
      navLabel: 'Model',
      title: 'Can a model predict success?',
      paragraphs: (m: Meta) => [
        `The last four views fit a model to the films instead of only drawing them: gradient-boosted trees, trained on the ${number(m.ml.split.train_count)} films released up to ${m.ml.split.train_last_year} and tested on the ${number(m.ml.split.test_count)} released from ${m.ml.split.test_first_year} to ${m.ml.split.test_last_year}, which it never saw.`,
        // TEAM REVIEW
        "A model's score is a number, and like an axis it can be drawn honestly or not. The first of these views shows how.",
      ],
    },
    views: {
      v06: {
        id: 'month',
        kicker: '06',
        navLabel: 'Month',
        title: 'Does the release month matter?',
        // TEAM REVIEW
        why: 'Studios save their biggest films for summer and the holidays, so a month can look lucky only because of what opens in it.',
        steps: toggleSteps({
          usual:
            'Total box office of the films released in each calendar month, in nominal dollars, with the bars starting at zero. The early summer and holiday months tower over the rest.',
          // TEAM REVIEW
          wrong:
            'A total adds up every film that opens in a month, so a tall bar mostly says how many big films a month holds, not whether opening then helps a film. The note under the chart sets the biggest total beside the month with the most releases: they are different months. Nominal dollars also mix decades, as if a dollar were worth the same in each.',
          // TEAM REVIEW: the finding (June, July and December highest; September lowest; ranges overlap) was checked against view06_month.json.
          honest:
            'Each dot is the typical film of that month, as a multiple of the revenue its budget predicts, and the line spans the middle half of that month’s films. The dashed line is the typical film across all months. June, July and December sit highest and September lowest, but the gaps are small next to the spread inside every month: the ranges overlap heavily, and the month matters far less than the totals suggested.',
          explore:
            'The toggle is yours. Flip between the two and watch tall bars turn into dots that differ only a little. Hover a month for its film count and figures.',
        }),
        loaded: (d: View06Data) => `${number(d.count)} films loaded`,
        caption: (d: View06Data, mode: Mode) =>
          mode === 'honest'
            ? `Dot: the typical film. Line: the middle half of films. Both as a multiple of the revenue that a straight-line fit of log revenue on log budget predicts (r² = ${decimal(d.r2, 2)}, ${number(d.count)} films, inflation-adjusted). The typical film earns ${ratioLabel(d.overall_relative_median)} its fit, not ${ratioLabel(1)}, because a long tail of flops pulls the fit line down; the dashed line marks it. Log axis, so 2x and half are equally far apart.`
            : 'Total nominal worldwide revenue of the films released in each month, bars from zero. Each bar adds up every film that opened that month.',
        table: 'Films, total revenue and revenue relative to the budget fit, by release month',
        columns: { month: 'Month', films: 'Films', total: 'Total revenue (nominal)', median: 'Typical vs budget fit', low: 'Low end of middle half', high: 'High end of middle half' },
        monthShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        monthLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
        xLabel: 'Release month',
        yLabel: (mode: Mode) => (mode === 'honest' ? 'Revenue vs. budget fit (log scale)' : 'Total revenue (US$, nominal)'),
        reference: (d: View06Data) => `Dashed line, ${ratioLabel(d.overall_relative_median)}: the typical film of any month`,
        /** Step 2 note under the chart: a total follows the number of big films, not the month. */
        totals: (months: View06Month[], names: string[], e: MonthExtremes) => {
          const top = months[e.topTotal]
          const busy = months[e.mostFilms]
          if (!top || !busy) return ''
          return `${names[e.topTotal]} has the biggest total, ${currencyCompact(top.revenue_sum)} from ${number(top.count)} films. ${names[e.mostFilms]} has the most releases, ${number(busy.count)} films, but a total of only ${currencyCompact(busy.revenue_sum)}.`
        },
        /** Labels on the highest and lowest dots (honest version, annotated). */
        extreme: (name: string, m: View06Month) => `${name} ${ratioLabel(m.relative_median)}`,
        tooltip: (name: string, m: View06Month, mode: Mode) =>
          mode === 'honest'
            ? `${name}: ${number(m.count)} films. Typical film ${ratioLabel(m.relative_median)} its budget fit, middle half ${ratioLabel(m.relative_p25)} to ${ratioLabel(m.relative_p75)}. ${percent(m.share_profitable, 0)} turned a profit.`
            : `${name}: ${currencyCompact(m.revenue_sum)} in total from ${number(m.count)} films (nominal).`,
      },
      v07: {
        id: 'runtime',
        kicker: '07',
        navLabel: 'Runtime',
        title: 'Do longer films get better ratings?',
        // TEAM REVIEW
        why: 'Long running times are often read as ambition or as self-indulgence, so it is worth seeing what audiences actually rate.',
        steps: [
          {
            mode: 'honest',
            heading: 'Every film.',
            body: 'Each faint dot is one film: running time across, average rating up. The rating axis runs the full 0 to 10. Most dots bunch around ordinary feature lengths, and at nearly every length the ratings spread across a wide range.',
          },
          {
            mode: 'honest',
            heading: 'The middle of each group.',
            // TEAM REVIEW
            body: 'Films are grouped by running time. Each dark dot is the median rating of a group and its line spans the middle half of that group. The median falls from the shortest group to films of about an hour and a half, then climbs through the longer groups, but the climb is small next to the spread of the dots behind it.',
          },
          {
            mode: 'honest',
            annotate: true,
            heading: 'Where the data thins.',
            // TEAM REVIEW
            body: 'Groups with too few films are drawn dashed and hollow, and the note says how many films they hold. The long end rests on far fewer films than the middle, so a few films can move a median there.',
          },
          {
            mode: 'explore',
            heading: 'Explore.',
            body: 'Hover a group for its median, middle half and film count. The shortest group also holds every shorter film, and the longest every longer one.',
          },
        ] satisfies StepCopy[],
        loaded: (d: ExtensionData) => `${number(d.count)} films loaded`,
        caption: (d: ExtensionData, _mode: Mode) =>
          // TEAM REVIEW: "weak" is our reading of the correlation.
          `Films with at least ${number(d.min_vote_count)} votes. Pearson r = ${decimal(d.pearson_runtime_rating, 2)}: a weak link, with running time accounting for about ${percent(sharedVariation(d.pearson_runtime_rating), 0)} of the differences in rating. Rating axis from 0 to 10. Dashed hollow marks: groups of fewer than ${number(d.runtime_min_bin_n)} films. ${number(filmsOutsideRuntime(d.films, runtimeDomain(d.runtime_bins)))} films run outside the drawn range of running times and are left out of the picture, not out of the groups.`,
        table: 'Films, median rating and middle half of ratings for each running-time group',
        columns: { group: 'Running time (minutes)', films: 'Films', median: 'Median rating', low: 'Rating, 25th percentile', high: 'Rating, 75th percentile' },
        xLabel: 'Running time (minutes)',
        yLabel: 'Average rating (0 to 10)',
        /** Group name: open ends say so ("under 70", "200+"). */
        group: (bin: RuntimeBin) => (bin.open_low ? `under ${bin.hi}` : bin.open_high ? `${bin.lo}+` : `${bin.lo} to ${bin.hi}`),
        thin: (bin: RuntimeBin) => `Only ${number(bin.n)} films`,
        tooltip: (label: string, bin: RuntimeBin) =>
          `${label} min: ${number(bin.n)} films, median ${decimal(bin.median, 1)}, middle half ${decimal(bin.p25, 1)} to ${decimal(bin.p75, 1)}${bin.thin ? ' (too few films to lean on)' : ''}`,
      },
      v08: {
        id: 'popularity',
        kicker: '08',
        navLabel: 'Popularity',
        title: 'Are the most popular films the best rated?',
        // TEAM REVIEW
        why: 'Vote counts measure how many people watched and cared enough to rate, which is not the same as how good they found the film.',
        steps: [
          {
            mode: 'honest',
            heading: 'Every film.',
            body: 'Each dot is one film: how many people voted on it across, its average rating up. The vote axis is logarithmic, each tick ten times the one before, because a few films have far more votes than most.',
          },
          {
            mode: 'honest',
            annotate: true,
            heading: 'The most voted, and the best rated.',
            // TEAM REVIEW
            body: 'The most voted films are drawn dark and the biggest are named. They all rate above the typical film, so popular films are well liked. But being the most voted is not the same as being the best rated: the accent marks the highest-rated film in the set, which has far fewer votes.',
          },
          {
            mode: 'explore',
            heading: 'Explore.',
            body: 'Hover any dot for its title, rating and votes. The dark dots keep their labels, and the note under the chart stays up.',
          },
        ] satisfies StepCopy[],
        loaded: (d: ExtensionData) => `${number(d.count)} films loaded`,
        caption: (d: ExtensionData, _mode: Mode) =>
          // TEAM REVIEW: "weak" is our reading of the correlation.
          `Films with at least ${number(d.min_vote_count)} votes. Log vote axis. Spearman rank correlation between votes and rating: ${decimal(d.spearman_logvotes_rating, 2)}, a weak positive link. Rating axis from 0 to 10.`,
        table: 'The most voted films, with their votes and average rating',
        columns: { title: 'Film', year: 'Year', votes: 'Votes', rating: 'Average rating' },
        xLabel: 'Votes (log scale)',
        yLabel: 'Average rating (0 to 10)',
        tooltip: (f: ExtensionFilm, rank?: number, total?: number) =>
          `${f.title} (${f.year}): ${decimal(f.vote_average, 1)} from ${number(f.vote_count)} votes${rank && total ? `. Rated ${ordinal(rank)} of ${number(total)}` : ''}`,
        /** Note under the chart on the annotated steps. */
        summary: (s: PopularitySummary) =>
          `All ${number(s.topCount)} of the most voted films rate above the median film, yet the best placed of them is ${ordinal(s.bestRank)} by rating and the middle one is ${ordinal(s.medianRank)} of ${number(s.total)}. The highest rated film, ${s.topRated.title}, has ${decimal(s.topRated.vote_average, 1)} from ${number(s.topRated.vote_count)} votes.`,
        topRated: (f: ExtensionFilm) => `Highest rated: ${f.title}`,
      },
      v09: {
        id: 'studios',
        kicker: '09',
        navLabel: 'Studios',
        title: 'Who earns the box office?',
        // TEAM REVIEW
        why: 'A handful of studio names appear on most blockbusters, so it matters how much of the money they really account for, and whether that has changed.',
        steps: [
          {
            mode: 'honest',
            heading: 'Who earns what.',
            // TEAM REVIEW
            body: 'Each bar is one studio’s share of all box office, in inflation-adjusted dollars, drawn from zero. Even the biggest studio holds only a small slice of the total.',
          },
          {
            mode: 'honest',
            annotate: true,
            heading: 'Share is not pull.',
            // TEAM REVIEW
            body: 'A studio’s share grows with how many films it makes, so it says little about how much a single film earns. The accent marks the studio whose median film earns the most: it ranks lower on share than the studios that release many more films.',
          },
          {
            mode: 'honest',
            heading: 'Concentration over time.',
            // TEAM REVIEW
            body: 'The lines show how much of each decade’s box office went to its five and ten biggest studios. Both shares fall from the earliest decade to the latest complete one, so the money is spread across more names than it used to be. The newest decade is still incomplete and is drawn hollow.',
          },
          {
            mode: 'explore',
            heading: 'Explore.',
            body: 'Hover a bar for a studio’s share, film count and median film, or a point for its decade.',
          },
        ] satisfies StepCopy[],
        loaded: (d: View09Data) => `${number(d.count)} films loaded`,
        caption: (d: View09Data, _mode: Mode) =>
          `Inflation-adjusted revenue. A film’s revenue is split equally among its listed production companies, so a studio gets a share of each co-production. The ${number(d.studios.length)} studios shown hold ${percent(listedShare(d))} of the ${currencyCompact(d.total_revenue_adj)} total, and ${number(d.unknown_films)} films with no company listed hold ${percent(d.unknown_share_of_total_adj)}. Companies are counted as named in the data, so related names are listed separately.`,
        table: 'Share of total revenue, films and median revenue per film for each studio',
        columns: { studio: 'Studio', films: 'Films', share: 'Share of total revenue', median: 'Median revenue per film (adjusted)' },
        decadeTable: 'Share of revenue held by the biggest studios in each decade',
        decadeColumns: { decade: 'Decade', films: 'Films', top5: 'Biggest five studios', top10: 'Biggest ten studios' },
        barsTitle: 'Share of all box office, by studio',
        linesTitle: 'Share held by the biggest studios, by decade',
        decade: (d: StudioDecade) => `${d.decade}s`,
        /** Label on the hollow point of the decade that is not complete in the data. */
        soFar: 'incomplete',
        topN: (n: number) => `Top ${n}`,
        tooltipStudio: (s: Studio) =>
          `${s.name}: ${percent(s.share_of_total_adj)} of revenue from ${number(s.films)} films. Median film ${currencyCompact(s.median_revenue_adj_per_film)}.`,
        tooltipDecade: (d: StudioDecade, n: number, share: number) =>
          `${d.decade}s: the biggest ${n} studios hold ${percent(share)} of revenue across ${number(d.films)} films${d.partial ? ' (decade incomplete)' : ''}`,
        /** Note under the chart on the annotated steps. */
        pull: (s: Studio, rank: number) =>
          `${s.name} ranks ${ordinal(rank)} by share (${percent(s.share_of_total_adj)}, ${number(s.films)} films), but its median film earned ${currencyCompact(s.median_revenue_adj_per_film)}.`,
      },
      v10: {
        id: 'predict',
        kicker: '10',
        navLabel: 'Predict',
        title: 'How well can a model predict revenue?',
        // TEAM REVIEW
        why: 'Headlines about models that predict hits rarely say what the model knew, or which films it was tested on.',
        steps: toggleSteps({
          // TEAM REVIEW: second sentence describes the impression the chart gives.
          usual:
            'A model predicts each film\'s revenue, and the dots hug the diagonal where a prediction equals the real figure. The score beside the chart sounds strong.',
          // TEAM REVIEW
          wrong:
            'Two things inflate that score. The model is graded on films it was trained on, so it is marking its own homework. And it was given vote counts, which only exist after a film is released, so nobody could use it to predict a new film.',
          // TEAM REVIEW: the finding (a score well above the budget-only guess on seen films, barely above it on unseen films) was checked against the data.
          honest:
            'The honest model uses only facts known before release and is graded on later films it never saw. The dots spread out, and its score is only slightly above a rule that looks at budget alone. These are estimates, and not strong ones.',
          explore:
            'The toggle is yours. Flip between the two ways of scoring and watch which films are drawn: the toggle changes which films are scored, not only how they are drawn. Hover a dot for the film and what each model guessed.',
        }),
        loaded: (d: MlRevenueData) => `${number(d.train_count + d.test_count)} films loaded`,
        caption: (d: MlRevenueData, mode: Mode) => {
          const years = d.honest_points.map((p) => p.year)
          return mode === 'honest'
            ? `Predicted against actual revenue for the ${number(d.honest_points.length)} films from ${Math.min(...years)} to ${Math.max(...years)} that the model never saw, using only facts known before release. Both axes are logarithmic, in CPI-adjusted dollars. The dashed line is a perfect prediction. R² is measured on log revenue. Predictions are estimates.`
            : `Predicted against actual revenue for ${number(d.misleading_points.length)} films the model was trained on, using vote counts that only exist after release. Both axes are logarithmic, in CPI-adjusted dollars. The dashed line is a perfect prediction. R² is measured on log revenue. Predictions are estimates.`
        },
        table: 'Actual and predicted revenue of each film shown',
        xLabel: 'Actual revenue (log scale)',
        yLabel: 'Predicted revenue (log scale)',
        /** The score readout above the chart, per mode. */
        readout: (d: MlRevenueData, mode: Mode): { label: string; value: string }[] =>
          mode === 'honest'
            ? [
                { label: 'R² on unseen films', value: decimal(d.metrics.honest_test.r2, 2) },
                { label: 'R² of a budget-only guess', value: decimal(d.metrics.baseline_test.r2, 2) },
                { label: 'Typical miss', value: percent(d.metrics.honest_test.median_abs_pct_error, 0) },
              ]
            : [
                { label: 'R² on films it trained on', value: decimal(d.metrics.leaky_train.r2, 2) },
                { label: 'Typical miss', value: percent(d.metrics.leaky_train.median_abs_pct_error, 0) },
              ],
        /** Step 2 annotation, two short lines drawn on the chart. */
        annotation: (d: MlRevenueData): [string, string] => [
          'Graded on its own training films, with vote counts',
          `Unseen films, no vote counts: R² ${decimal(d.metrics.honest_test.r2, 2)}`,
        ],
        tooltip: {
          revenue: (actual: number, predicted: number) =>
            `Actual ${currencyCompact(actual)}, predicted ${currencyCompact(predicted)}`,
          others: (withVotes: number, budgetOnly: number) =>
            `With vote counts: ${currencyCompact(withVotes)}. Budget only: ${currencyCompact(budgetOnly)}`,
        },
        columns: {
          title: 'Film',
          year: 'Year',
          genre: 'Genre',
          actual: 'Actual revenue',
          predicted: 'Predicted revenue',
        },
      },
      v11: {
        id: 'drivers',
        kicker: '11',
        navLabel: 'Drivers',
        title: 'What does the model rely on?',
        // TEAM REVIEW
        why: 'A prediction is only as useful as what it is built from, so it is worth asking which facts about a film do the work.',
        steps: [
          {
            mode: 'honest',
            heading: 'What the model leans on.',
            // TEAM REVIEW
            body: "Each bar shows how much the model's score drops when one fact about the films is scrambled. Budget carries almost all of it. The thin line on a bar shows how much that drop varied between repeats.",
          },
          {
            mode: 'honest',
            annotate: true,
            heading: 'Compare the vote-count model.',
            // TEAM REVIEW
            body: 'The outlines show the same measure for the model from the previous view, the one given vote counts. Votes take over, which is how it looked so good while being no use before a film opens.',
          },
          {
            mode: 'honest',
            heading: 'What each fact does.',
            // TEAM REVIEW
            body: "The small panels show the model's average predicted revenue as one fact changes and everything else stays as it is. Budget moves the prediction far more than month, runtime or genre, and mostly upward as it grows.",
          },
          {
            mode: 'explore',
            heading: 'Explore.',
            body: 'Hover a bar for its score drop, or a point on a panel for the prediction it gives. All four panels share one vertical scale, so their heights compare directly.',
          },
        ] satisfies StepCopy[],
        loaded: (d: MlDriversData) =>
          `${number(d.importance_honest.length)} facts scored, ${number(Object.keys(d.partial_dependence).length)} curves loaded`,
        caption: (d: MlDriversData, _mode: Mode) => {
          const year = d.importance_honest.find((i) => i.family === 'year')
          const yearNote = year
            ? ` Year scores ${decimal(year.mean, 2)}: every test film is later than every training film, and a tree model cannot extrapolate past the years it saw, so year is left out of the panels.`
            : ''
          return `Permutation importance of the honest model on films it never saw: the drop in R² when one fact is shuffled, with one standard deviation as the line.${yearNote} Panels show average predicted revenue in CPI-adjusted dollars. The budget panel uses a logarithmic x axis. These are estimates from one model.`
        },
        table: 'Importance of each fact, honest and vote-count models',
        panelsTable: 'Average predicted revenue as each fact changes',
        columns: { fact: 'Fact', honest: 'Score drop, honest model', leaky: 'Score drop, vote-count model', x: 'Value', y: 'Average predicted revenue' },
        /** Plain names for the model's feature families. */
        families: {
          budget: 'Budget',
          studios: 'Studios',
          runtime: 'Runtime',
          genre: 'Genre',
          month: 'Release month',
          year: 'Release year',
          votes: 'Vote counts',
        } as Record<string, string>,
        barsLabel: 'Drop in R² when shuffled',
        leakyKey: 'Outline: model given vote counts',
        panel: { budget: 'Budget (log scale)', month: 'Release month', runtime: 'Runtime (minutes)', genre: 'Genre' },
        yLabel: 'Average predicted revenue',
        tooltip: {
          importance: (label: string, mean: number, std: number) =>
            `${label}: score drops by ${decimal(mean, 3)} (give or take ${decimal(std, 3)})`,
          leaky: (mean: number) => `Vote-count model: ${decimal(mean, 3)}`,
          point: (label: string, x: string, y: number) => `${label} ${x}: model predicts ${currencyCompact(y)} on average`,
        },
      },
      v12: {
        id: 'hits',
        kicker: '12',
        navLabel: 'Hit or flop',
        title: 'Can a model call a hit before it opens?',
        // TEAM REVIEW
        why: 'Calling hits in advance is what studios want most from data, so it is worth seeing how often the odds hold up.',
        steps: [
          {
            mode: 'honest',
            heading: 'What counts as a hit.',
            body: 'For every film it never saw, the model gives a probability of being a hit, meaning it earns back at least a set multiple of its budget (stated under the chart). Each dot groups the films given similar odds and shows how many of them really were hits.',
          },
          {
            mode: 'honest',
            heading: 'Do the odds hold up?',
            // TEAM REVIEW
            body: 'If the odds could be trusted, the dots would sit on the dashed diagonal. They lie flatter: films given low odds hit more often than promised, and films given high odds hit less often. The biggest groups are in the middle, where the odds are closest to right.',
          },
          {
            mode: 'honest',
            heading: 'Barely better than guessing.',
            // TEAM REVIEW
            body: 'Set the model\'s accuracy against simply guessing the more common outcome every time. It does better, but only by a small margin. The lists show the films it was most sure about and most wrong about.',
          },
          {
            mode: 'explore',
            heading: 'Explore.',
            body: 'Hover a dot for the films in that group. Small hollow dots are groups with too few films to trust, so ignore their height.',
          },
        ] satisfies StepCopy[],
        loaded: (d: MlHitData) => `${number(d.test_count)} test films loaded`,
        caption: (d: MlHitData, _mode: Mode) =>
          `Films from after the training years, grouped by the probability the model gave. A hit earns at least ${multiple(d.hit_roi, 0)} its budget in revenue; ${percent(d.base_rate_test, 0)} of these films were hits. Hollow dots are groups of few films. Probabilities are estimates.`,
        table: 'Predicted chance of a hit and the share that were hits, by group',
        xLabel: 'Predicted chance of a hit',
        yLabel: 'Share that were hits',
        columns: { from: 'Odds from', to: 'Odds to', predicted: 'Average predicted', observed: 'Share that were hits', films: 'Films' },
        readout: (d: MlHitData): { label: string; value: string }[] => [
          { label: 'Model accuracy', value: percent(d.accuracy_test, 0) },
          { label: 'Always guessing the common outcome', value: percent(d.majority_accuracy_test, 0) },
        ],
        bin: (b: MlHitData['calibration'][number]) =>
          `Odds ${percent(b.bin_lo, 0)} to ${percent(b.bin_hi, 0)}: ${percent(b.observed_rate, 0)} were hits (average prediction ${percent(b.mean_predicted, 0)}). ${number(b.n)} films.`,
        surprises: {
          flopped: 'Called a hit, flopped',
          hit: 'Called a flop, was a hit',
          film: (s: MlHitData['surprises']['predicted_hit_but_flopped'][number]) => `${s.title} (${s.year})`,
          detail: (s: MlHitData['surprises']['predicted_hit_but_flopped'][number]) =>
            `${percent(s.prob_hit, 0)} odds, earned ${multiple(s.roi, 1)} its budget`,
        },
      },
      v13: {
        id: 'try',
        kicker: '13',
        navLabel: 'Try a film',
        title: 'Try a film',
        why: 'Pick what a studio knows before release and see what the model expects, including how unsure it is.',
        steps: [
          {
            mode: 'honest',
            heading: 'A typical film.',
            body: "The chart starts from a typical film: a middle budget, the most common genre, a middle month and runtime, and no major studio. The dot is the model's middle guess for its revenue. The line is the range between a low guess and a high guess.",
          },
          {
            mode: 'honest',
            annotate: true,
            heading: 'How unsure it is.',
            // TEAM REVIEW
            body: 'The range is wide even for a typical film: the high guess is a large multiple of the low one. The model knows only a few facts about a film, and most of what decides a film\'s revenue is not among them.',
          },
          {
            mode: 'explore',
            heading: 'Explore.',
            body: 'Change any input above. The highlighted row is the film you picked; the other rows show the same film at every other budget. Click a row to pick its budget.',
          },
        ] satisfies StepCopy[],
        loaded: (d: MlPredictorData) => `${number(d.cells)} combinations loaded`,
        caption: (d: MlPredictorData, _mode: Mode) =>
          `Estimates from a model, not forecasts. Revenue is in CPI-adjusted dollars and every film is treated as released in ${d.fixed.year}, because the model cannot look beyond the years it was trained on. The money axis is logarithmic. The low guess is a figure most films like this beat; the high guess is one most fall short of.`,
        table: 'Predicted revenue range at each budget for the film chosen above',
        columns: { budget: 'Budget', low: 'Low guess', middle: 'Middle guess', high: 'High guess', hit: 'Chance of a hit' },
        controls: {
          budget: 'Budget',
          genre: 'Genre',
          month: 'Release month',
          runtime: 'Runtime',
          studio: 'Major studio',
          yes: 'Yes',
          no: 'No',
          runtimeValue: (minutes: number) => `${minutes} min`,
          months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
        },
        readout: {
          middle: (c: { median: number }) => `Middle guess: ${currencyCompact(c.median)}`,
          range: (c: { p10: number; p90: number }) => `Range: ${currencyCompact(c.p10)} to ${currencyCompact(c.p90)}`,
          hit: (c: { hitProb: number }) => `Chance of being a hit: ${percent(c.hitProb, 0)}`,
        },
        /** Step 2 annotation: how wide the range is for the chosen film. */
        spread: (c: { p10: number; p90: number }) =>
          c.p10 > 0 ? `The high guess is ${multiple(c.p90 / c.p10, 0)} the low guess.` : '',
        xLabel: 'Predicted revenue (log scale)',
        yLabel: 'Budget',
        budgetMark: (budget: number) => `Budget ${currencyCompact(budget)}`,
        tooltip: (budget: number, c: { p10: number; median: number; p90: number }) =>
          `Budget ${currencyCompact(budget)}: middle ${currencyCompact(c.median)}, range ${currencyCompact(c.p10)} to ${currencyCompact(c.p90)}`,
      },
    },
  },

  conclusion: {
    id: 'conclusion',
    title: 'So what predicts success?',
    navLabel: 'Verdict',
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
      `Two sources, both from TMDB. Films before ${m.sources.switch_year}: ${m.dataset.name} by ${m.dataset.author} (${m.dataset.license}), file ${m.dataset.file}. Films from ${m.dataset_recent.year_first} to ${m.dataset_recent.year_last}: the ${m.dataset_recent.name}, fetched ${m.dataset_recent.fetched_at.slice(0, 10)}. Latest release date in the data: ${m.latest_release_date}.`,
    sources: (m: Meta) =>
      `${m.sources.rule} The catalogue holds ${number(m.sources.films.catalogue.kaggle)} films from the snapshot and ${number(m.sources.films.catalogue.tmdb_api)} from the API; the financial set ${number(m.sources.films.financial.kaggle)} and ${number(m.sources.films.financial.tmdb_api)}.`,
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
      `Inflation: ${m.cpi.description}, series ${m.cpi.series}, from the ${m.cpi.publisher}. Base year ${m.cpi.base_year}. ${m.cpi.base_year_reason} ${m.cpi.recent_years_rule} ${m.rules.inflation}`,
      `Ratings use films with at least ${number(m.thresholds.min_vote_count)} votes, so a rating from a handful of voters cannot put a film at either end of the scale. ${percent(
        (m.vote_count_survivors.catalogue[String(m.thresholds.min_vote_count)] ?? 0) / m.film_sets.catalogue.films,
      )} of catalogue films meet it.`,
      m.rules.rating_bins,
    ],
    extensionTitle: 'Beyond the proposal: views 06 to 09',
    extensionRules: (m: Meta): string[] => [
      `Views 06 and 09 use the financial set. Views 07 and 08 use the ${number(m.extension.steps[m.extension.steps.length - 1]?.rows_after ?? 0)} catalogue films with at least ${number(m.extension.thresholds.extension_films_min_vote_count)} votes, ${
        m.extension.thresholds.extension_films_min_vote_count === m.thresholds.min_vote_count
          ? "the same floor as view 02's"
          : m.extension.thresholds.extension_films_min_vote_count < m.thresholds.min_vote_count
            ? `a looser floor than view 02's ${number(m.thresholds.min_vote_count)}`
            : `a stricter floor than view 02's ${number(m.thresholds.min_vote_count)}`
      }, so a rating from a handful of voters cannot set where a film sits.`,
      `Release month (view 06): ${m.extension.rules.month_fit} ${m.extension.rules.month_revenue_sum}`,
      `Runtime (view 07): ${m.extension.rules.runtime_bins}`,
      `Popularity (view 08): ${m.extension.rules.spearman} ${m.extension.rules.top_voted_rank}`,
      `Studios (view 09): ${m.extension.rules.studio_split}`,
    ],
    modelTitle: 'Beyond the proposal: the models in views 10 to 13',
    modelRules: (m: Meta): string[] => [
      `Split: ${m.ml.split.rule} That leaves ${number(m.ml.split.train_count)} training films (up to ${m.ml.split.train_last_year}) and ${number(m.ml.split.test_count)} test films (${m.ml.split.test_first_year} to ${m.ml.split.test_last_year}).`,
      `Revenue model: ${m.ml.models.regressor.type} predicting ${m.ml.target}, ${number(m.ml.models.regressor.max_iter)} iterations, learning rate ${m.ml.models.regressor.learning_rate}, seed ${m.ml.seed}. The baseline is a ${m.ml.models.baseline.type} on ${m.ml.models.baseline.features.join(', ')} only.`,
      `Features: ${m.ml.features.definition} ${m.ml.features.genre} ${m.ml.features.major_studio}`,
      `Importance (view 11): ${m.ml.importance.method} Partial dependence: ${m.ml.partial_dependence}`,
      `Hit or flop (view 12): ${m.ml.models.classifier.type}, ${m.ml.models.classifier.label}, a hit is called at a probability of ${percent(m.ml.hit.probability_threshold, 0)} or more. Calibration uses ${number(m.ml.hit.calibration_bins)} equal-width bins.`,
      `Try a film (view 13): the range is the ${m.ml.models.quantiles.quantiles.map((q) => percent(q, 0)).join(' and ')} quantiles. ${m.ml.predictor.quantiles} ${m.ml.predictor.year_note} Company count: ${m.ml.predictor.company_count} ${m.ml.predictor.genre_rule}`,
    ],
    caveatsTitle: 'Known caveats',
    caveats: (m: Meta): string[] => [
      m.rules.lifetime_gross,
      `The data ends at ${m.latest_release_date}, so later films are missing, and every ranking here is a ranking within this dataset.`,
      'Budgets and revenues are figures reported to TMDB, not audited accounts. Most films do not report both, so the financial set is a small, uneven subset of the catalogue.',
      m.rules.recent_revenue,
      `The two sources were read years apart and filtered differently: films before ${m.sources.switch_year} include those with any number of votes, films from ${m.sources.switch_year} on only those with at least ${number(m.dataset_recent.min_vote_count)}. Film counts and genre shares can step at ${m.sources.switch_year} for that reason alone. Vote counts and ratings do compare: the older films' votes were read again from the TMDB API ${dateSpan(m.sources.votes_refresh.fetched_first, m.sources.votes_refresh.fetched_last)}, for ${number(m.sources.votes_refresh.refreshed)} of ${number(m.sources.votes_refresh.kaggle_films)} films. The ${number(m.sources.votes_refresh.not_on_tmdb)} that TMDB no longer lists keep the votes counted when the snapshot was taken.`,
      'Worldwide revenue is adjusted with US consumer prices, which ignores exchange rates and price changes in other countries.',
      'TMDB may list recent films more completely than old ones, so part of any growth over time can reflect the catalogue rather than the films.',
      // TEAM REVIEW
      `The models in views 10 to 13 are estimates from one time split, on films whose studios chose to report budgets and revenue. They describe patterns in this dataset up to ${m.ml.split.test_last_year}, not how any particular film will do.`,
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
    recentSource: (m: Meta) => `${m.dataset_recent.name}, ${m.dataset_recent.publisher}`,
    tmdbLogoAlt: 'TMDB logo',
    creditsTitle: 'Credits',
    credits: (m: Meta) => `Built by ${copy.site.authors}. Data pipeline last run ${m.build_timestamp}.`,
  },
}

export type ViewKey = keyof typeof copy.views
