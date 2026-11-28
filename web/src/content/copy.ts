/**
 * ALL user-facing text lives here so the team can edit it in one place.
 *
 * Rules: no em dashes; every number comes from data or meta.json through the function
 * arguments below, never typed in. Text marked [Draft] is a Phase 2 placeholder; the
 * final narrative is written by the team in Phase 4.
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
import { currencyCompact, decimal, number, percent } from '@/lib/format'
import type { Meta, View01Data, View02Data, View03Data, View04Data, View05Data } from '@/types/data'

/** 1st, 2nd, 3rd, 4th, 11th, 21st. */
function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return `${n}${suffix}`
}

/** A scroll step. `mode` is what the chart shows while the step is active; "explore" hands the toggle to the reader. */
export interface StepCopy {
  heading: string
  body: string
  mode: Mode | 'explore'
  /** Show the view's annotation of the distortion while this step is active. */
  annotate?: boolean
}

/** The default four-step sequence for views 01 to 04 (brief 2.3). */
function toggleSteps(what: string): StepCopy[] {
  return [
    { mode: 'misleading', heading: "As it's usually shown.", body: `[Draft] The ${what} as it often appears.` },
    { mode: 'misleading', annotate: true, heading: "What's wrong.", body: '[Draft] An annotation will point at the distortion here.' },
    { mode: 'honest', heading: 'The honest version.', body: '[Draft] The same data, redrawn with honest scales.' },
    { mode: 'explore', heading: 'Explore.', body: '[Draft] The toggle is yours now. Flip between the two versions.' },
  ]
}

export const copy = {
  site: {
    title: "What Really Predicts a Movie's Success?",
    authors: 'Ayush Kapileshwar and Aryan Kathale',
  },

  hero: {
    framing:
      '[Draft] Five common movie charts, each shown first the way it is often published and then redrawn honestly. Same data, different encoding.',
    scrollCue: 'Scroll to begin',
  },

  modes: {
    misleading: 'As often published',
    honest: 'Honest redesign',
  } satisfies Record<Mode, string>,

  toggle: {
    label: 'Chart version',
    lockedHint: 'Scroll to the last step to take over the toggle.',
  },

  status: {
    loading: 'Loading data',
    error: (detail: string) => `Could not load the data for this chart (${detail}).`,
  },

  nav: { label: 'Sections' },

  legend: {
    label: 'Emphasize genres',
    reset: 'Show all evenly',
  },

  views: {
    v01: {
      id: 'budget',
      kicker: '01',
      title: 'Does a bigger budget mean bigger revenue?',
      steps: toggleSteps('budget and revenue scatter'),
      loaded: (d: View01Data) => `${number(d.count)} films loaded`,
      caption: (d: View01Data, mode: Mode) =>
        mode === 'honest'
          ? `[Draft] Every film, in ${d.cpi_base_year} dollars. r² = ${decimal(d.stats.r_squared_adjusted, 2)} across ${number(d.count)} films (${decimal(d.stats.r_squared_nominal, 2)} in nominal dollars).`
          : '[Draft] Nominal dollars, both axes cut to a window of mid-budget hits. Points outside it are clipped, not removed.',
      table: 'Budget and worldwide revenue for every film in the chart',
      xLabel: (mode: Mode, baseYear: number) =>
        mode === 'honest' ? `Budget (US$, ${baseYear} dollars)` : 'Budget (US$, nominal)',
      yLabel: (mode: Mode, baseYear: number) =>
        mode === 'honest' ? `Revenue (US$, ${baseYear} dollars)` : 'Revenue (US$, nominal)',
      scale: {
        label: 'Axis scale',
        linear: 'Linear',
        log: 'Log',
        linearNote: '[Draft] Both axes start at zero.',
        logNote: (d: View01Data) =>
          `[Draft] Each gridline is ten times the one before, so the many small films spread out instead of piling up at zero. Every film is still drawn and the dashed line is still break-even. r² of the logs = ${decimal(d.stats.r_squared_loglog_adjusted, 2)}.`,
      },
      /** Step 2 annotation: what the misleading window leaves out. */
      clipped: (outside: number, lostHidden: number, lostTotal: number) =>
        `${number(outside)} films sit outside this window, including ${number(lostHidden)} of the ${number(lostTotal)} that lost money.`,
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
      title: 'How inflated are ratings?',
      steps: toggleSteps('ratings histogram'),
      loaded: (d: View02Data) => `${number(d.count)} films in ${number(d.counts.length)} bins`,
      caption: (d: View02Data, mode: Mode) =>
        mode === 'honest'
          ? `[Draft] Zero baseline, full 0 to 10 range. Films with at least ${number(d.min_vote_count)} votes.`
          : '[Draft] The y axis starts above zero and the x axis is zoomed in.',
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
      title: 'Which genres are actually growing?',
      steps: toggleSteps('genre chart'),
      loaded: (d: View03Data) =>
        `${number(d.rows.length)} rows loaded (${number(d.year_last - d.year_first + 1)} years by ${number(d.genres.length)} genres)`,
      caption: (_d: View03Data, mode: Mode) =>
        mode === 'honest'
          ? '[Draft] One panel per genre on a shared y scale, ordered by total count. Multi-genre films count in each of their genres.'
          : '[Draft] Stacked areas: every band sits on top of the ones below it. Multi-genre films count in each of their genres.',
      table: "Films per genre per year, and each genre's share of that year's genre labels",
      yLabel: 'Films',
      measure: {
        label: 'Measure',
        count: 'Films',
        share: 'Share',
        countNote: '[Draft] Raw counts. Total output grew over time, so most genres rise.',
        shareNote: "[Draft] Share of each year's genre labels, so the growth in total output is factored out.",
      },
      /** Step 2 annotation: the genre picked by view03Rising, with its early and late share. */
      rising: (r: View03Rising) =>
        `${r.genre} went from ${percent(r.early.share)} of genre labels in ${r.early.from} to ${r.early.to} to ${percent(r.late.share)} in ${r.late.from} to ${r.late.to}.`,
      risingHedge: '[Draft] Part of that may be the catalogue: TMDB may list recent films in this genre more fully than old ones.',
      tooltip: (genre: string, year: number, count: number, share: number) =>
        `${genre}, ${year}: ${number(count)} films (${percent(share)} of genre labels)`,
      stackTooltip: (year: number) => `${year}, films per genre`,
      columns: { year: 'Year', genre: 'Genre', films: 'Films', share: 'Share of year' },
    },
    v04: {
      id: 'ranking',
      kicker: '04',
      title: 'Is Avatar really the biggest?',
      steps: toggleSteps('box office ranking'),
      loaded: (d: View04Data) => `${number(d.films.length)} films loaded`,
      caption: (d: View04Data, mode: Mode) =>
        mode === 'honest'
          ? `[Draft] Highest worldwide revenue in ${d.cpi_base_year} dollars. Arrows show the move from the nominal ranking.`
          : '[Draft] Highest worldwide revenue in nominal dollars.',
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
      title: 'What even counts as success?',
      steps: [
        {
          mode: 'honest',
          heading: 'Pick a definition.',
          body: '[Draft] Success can mean box office, box office adjusted for inflation, profit, return on budget, or audience rating. Pick one above the chart.',
        },
        {
          mode: 'honest',
          heading: 'Set the bar.',
          body: '[Draft] The slider sets how exclusive success is: the top share of films under the chosen measure. Return on budget skips the smallest budgets, and rating skips films with few votes.',
        },
        {
          mode: 'explore',
          heading: 'Explore.',
          body: '[Draft] Hover a film in the list to find it in the scatter, and the other way round. The readout under the chart counts how rarely the definitions agree.',
        },
      ] satisfies StepCopy[],
      loaded: (d: View05Data) => `${number(d.count)} films loaded`,
      caption: () => '[Draft] Budget against rating. Highlighted films are successful under your definition.',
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
        metric === 'roi' ? `${decimal(v, 1)}x` : metric === 'vote_average' ? decimal(v, 1) : currencyCompact(v),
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
        `[Draft] At the default settings, ${number(o.any)} films pass at least one definition. Only ${number(o.all)} pass every one.`,
      listTitle: (label: string) => `Top films by ${label.toLowerCase()}`,
      empty: 'No film passes these settings.',
      tinyBudgets: (tiny: View05TinyBudgets, floor: number, percentile: number) =>
        [
          `[Draft] Return on budget explodes on tiny budgets, so the default floor, the ${ordinal(Math.round(percentile * 100))} percentile budget of ${currencyCompact(floor)}, leaves out ${number(tiny.excluded)} films.`,
          tiny.leader &&
            `Without it, ${tiny.leader.title} would lead at ${decimal(tiny.leader.roi, 0)}x its ${currencyCompact(tiny.leader.budget)} budget.`,
          tiny.doubtful &&
            `Some tiny budgets look like errors: ${tiny.doubtful.title} reports ${currencyCompact(tiny.doubtful.budget)} from ${number(tiny.doubtful.vote_count)} votes.`,
        ]
          .filter(Boolean)
          .join(' '),
      tinyBudgetsShort: (tiny: View05TinyBudgets, floor: number, percentile: number) =>
        `[Draft] Tiny budgets make return on budget explode, so the default floor (${currencyCompact(floor)}, ${ordinal(Math.round(percentile * 100))} percentile) leaves out ${number(tiny.excluded)} films.`,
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

  methods: {
    id: 'methods',
    title: 'Methods, caveats and sources',
    navLabel: 'Methods',
    dataset: (m: Meta) =>
      `Data: ${m.dataset.name} by ${m.dataset.author} (${m.dataset.license}), file ${m.dataset.file}. Latest release date in the data: ${m.latest_release_date}.`,
    filmSets: (m: Meta) =>
      `Two film sets: the catalogue (${number(m.film_sets.catalogue.films)} films) for views 02 and 03, and the financial set (${number(m.film_sets.financial.films)} films) for views 01, 04 and 05.`,
    cpi: (m: Meta) =>
      `Inflation: ${m.cpi.description}, series ${m.cpi.series}, from the ${m.cpi.publisher}. Base year ${m.cpi.base_year}. ${m.cpi.base_year_reason}`,
    stepsCaption: 'Rows kept after each cleaning step',
    excludedTitle: 'Films excluded from the financial set',
    ratingsRule: (m: Meta) =>
      `Ratings use films with at least ${number(m.thresholds.min_vote_count)} votes. Share of catalogue films that meet it: ${percent(
        (m.vote_count_survivors.catalogue[String(m.thresholds.min_vote_count)] ?? 0) / m.film_sets.catalogue.films,
      )}.`,
    credits: (m: Meta) => `Built by ${copy.site.authors}. Pipeline run ${m.build_timestamp}.`,
  },
}

export type ViewKey = keyof typeof copy.views
