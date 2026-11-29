# Master Brief: "What Really Predicts a Movie's Success?"

> **How to use this file.** Put this file in the repo root and point Claude Code at it
> ("Read PROJECT_BRIEF_FULL.md and PROGRESS.md, then do Phase N"). Run **one phase per
> session**. Every session starts by reading this brief and `PROGRESS.md`, and ends by
> updating `PROGRESS.md`. Do not start a phase until the previous phase's acceptance checks
> pass and a human has confirmed. This file is the single source of truth for both
> teammates.

---

# PART A: CONTEXT (applies to every phase)

## A1. Who you are working for

You are the engineer on a university Data Visualization course project at Indiana University
(Luddy School). It is a pair project by **Ayush Kapileshwar** and **Aryan Kathale**. The
proposal has been presented and approved, so the concept, dataset, views, and stack below
are **fixed**. Your job is to build it well, not to redesign it.

## A2. The thesis

Movie box-office data is some of the most widely visualized entertainment data, yet the
charts people actually see routinely distort what the numbers say. The project lets the
reader **experience** each distortion by toggling between the misleading chart and an honest
redesign of the **same data**, and then asks the question the misleading charts skip: what
does "success" even mean?

Three real-world offenders the project critiques:

1. **"Highest-grossing" rankings** (Wikipedia, Box Office Mojo): always nominal dollars, so
   recent films dominate and older blockbusters disappear. The single most important
   normalization is missing.
2. **Rating bar charts** (various media outlets): y-axis starts at 5 or 6 instead of 0, so a
   narrow 5.5 to 7.5 range looks dramatic.
3. **Genre trend stacked-area charts** (The Numbers / Nash Information Services): only the
   bottom band has a flat baseline, so individual genre trends are unreadable.

## A3. What we are building

A single-page, web-based **scrollytelling explorable**. The page reads like a long-form
article. Each section poses one question, shows one chart, and walks the reader from the
misleading rendering to the honest one, then hands them a toggle to explore freely.

## A4. The five views (fixed)

| # | Question | Chart | Toggle |
|---|----------|-------|--------|
| 01 | Does higher budget reliably predict higher revenue? | Scatter | Honest axes vs. truncated axes |
| 02 | How inflated are movie ratings, really? | Histogram | Zero baseline vs. non-zero baseline |
| 03 | Which genres are actually growing? | Stacked area vs. small multiples | Switch encodings |
| 04 | Is Avatar really the biggest movie ever? | Horizontal bar ranking | Nominal vs. inflation-adjusted |
| 05 | What even counts as "success"? | Linked filter + scatter + ranked list | Reader defines success |

Anything beyond these five goes in `FUTURE.md`, not in the build.

> **Amendment (2026-11-29, Session 9):** the five views above stay exactly as proposed. The
> team approved a clearly marked extension after view 05, "Beyond the proposal": four more
> views and four model-based views. See Part F.

## A5. Course concepts the project must demonstrate

These are graded. Treat them as requirements, not decoration.

- **Data-ink ratio (Tufte):** no chartjunk, no decorative color, no gridlines unless they
  aid reading, no borders, shadows, or plot-area fills.
- **Axis integrity:** honest mode uses a zero baseline wherever zero is meaningful (lengths,
  counts, money). Where a non-zero or log axis is the honest choice, say so in the caption.
- **Color encoding:** qualitative palette for categorical variables (genre), sequential only
  for ordered quantities. Never a rainbow gradient for categories. Never color as the only
  channel carrying meaning.
- **Perception:** prefer position and length encodings. Where area is used (stacked area),
  it is used precisely to show why it is hard to read.
- **Honest normalization:** money compared across years is inflation-adjusted in honest mode.
- **Expressiveness and effectiveness:** every encoding should show all of the data's
  relevant facts and nothing more.

## A6. Tech stack (fixed)

| Layer | Choice | Notes |
|---|---|---|
| Data pipeline | Python 3.11+, pandas | Offline only. Never runs in the browser. |
| Build tool | Vite | |
| UI | React + **TypeScript (strict)** | |
| Charts | **Visx** | `d3-scale`, `d3-array`, `d3-shape` as math libraries are fine. No Plotly, Chart.js, Recharts, or raw D3 DOM manipulation. |
| Motion | Framer Motion | Toggle transitions and scroll reveals. |
| Styling | Tailwind CSS | Use the current official Vite setup for whatever Tailwind version installs. Check the docs, do not guess config syntax. |
| Hosting | Vercel | |
| Tests | Vitest (web), plain `assert`-based script (data) | |

**Ask before installing any dependency not in this table** (including scrollama-style
libraries; scroll steps should be built with Framer Motion `useInView`/`useScroll` or
`IntersectionObserver`).

## A7. Non-negotiables

1. **Same data, different encoding.** In every view, both modes receive the identical
   dataset. Only scales, axes, and encodings change. This is the project's whole argument,
   so it must be structurally enforced, not a convention (see C3).
2. **No fabricated numbers.** No invented CPI values, statistics, box-office figures, or
   example claims. Every number on screen traces back to the pipeline output. If a value
   cannot be sourced, stop and ask.
3. **No hardcoded claims in copy.** Captions like "X tops the adjusted ranking" must read
   from data, not be typed in. The proposal assumed some results (for example that Gone with
   the Wind leads the adjusted ranking). Treat those as hypotheses. If the data disagrees,
   report it and follow the data.
4. **No machine-learning model.** This is a visualization project. A predictive model is
   off-theme.
   *Amendment (2026-11-29):* the team approved model-based views inside the marked
   extension only (Part F). Models run in the Python pipeline; the site ships their
   outputs as JSON, never a model. The five proposed views stay model-free.
5. **No em dashes** anywhere: UI copy, README, comments, commit messages. Use plain hyphens.
6. **If an instruction here conflicts with what the data shows, stop and say so** rather
   than forcing the result.

## A8. Working protocol

- **Plan first.** At the start of each phase, write a short plan (files to touch, order,
  risks) and wait for confirmation before writing code.
- **Small commits** with clear messages (`data: drop zero-budget rows`, `view04: animate
  bar reorder`). One concern per commit.
- **Readable code.** A second-year CS student should follow it. No clever one-liners, no
  premature abstraction. Comment the *why*, not the *what*.
- **Verify, do not assume.** Run the pipeline, run the validator, run `npm run build`,
  open the page. Report what you actually observed.
- **`PROGRESS.md`** in the repo root, updated at the end of every session with: phase,
  what was completed, decisions made (and why), open questions for the team, and the exact
  next step.
- **Stop conditions:** missing input files, a number you would have to guess, a data result
  that contradicts the brief, a dependency outside A6. In all cases, stop and ask.

---

# PART B: REPOSITORY LAYOUT

```
/
  PROJECT_BRIEF_FULL.md      <- this file
  PROGRESS.md                <- session log (create in Phase 0)
  FUTURE.md                  <- out-of-scope ideas
  README.md                  <- what the project is, how to run everything
  .gitignore
  data/
    raw/                     <- gitignored: movies_metadata.csv, cpi_u.csv
    build.py
    validate.py
    README.md
  web/
    public/data/             <- pipeline outputs (committed)
    src/
      components/
      views/
      lib/
      content/
      types/
      App.tsx
      main.tsx
    README.md
  docs/
    METHODS.md               <- factual pipeline + design description (Phase 6)
    NUMBERS.md               <- every figure cited in the site (Phase 6)
    figures/                 <- static exports for the report/poster (Phase 6)
```

---

# PART C: PHASES

## PHASE 0: REPO SETUP

**Goal:** an empty but correctly structured repo both teammates can clone and run.

1. Initialize git, create the layout in Part B with placeholder READMEs.
2. `.gitignore`: `data/raw/`, `node_modules/`, `.venv/`, `dist/`, `.DS_Store`, `.env*`.
3. `data/requirements.txt` with pinned pandas (and nothing else unless needed).
4. `.nvmrc` with the current Node LTS. Note the Python version in `data/README.md`.
5. Create `PROGRESS.md` and `FUTURE.md` (seed `FUTURE.md` with: director effect, world map
   of box office, build-your-own-chart, cross-view genre linking if not done in Phase 5).
6. Ask the user to place `movies_metadata.csv` at `data/raw/`.

**Acceptance:** clean clone works, layout matches Part B, nothing large committed.

---

## PHASE 1: DATA PIPELINE

**Goal:** turn the raw Kaggle file into small, pre-aggregated, validated JSON files, one per
view. **The browser never loads the raw dataset.**

### 1.1 Input

**The Movies Dataset** by Rounak Banik on Kaggle (CC0), file `movies_metadata.csv`, roughly
45,000 rows. Columns used:

| Column | Raw type | Gotcha |
|---|---|---|
| `id` | string | A few malformed rows have dates here. Also contains duplicates. |
| `title` | string | |
| `budget` | **string** | Must be coerced to numeric. |
| `revenue` | float | |
| `vote_average` | float | 0 to 10 |
| `vote_count` | float/int | |
| `genres` | **Python-literal string** | `[{'id': 28, 'name': 'Action'}]`. Single quotes, so `json.loads` fails. |
| `release_date` | string | Some missing, some invalid. |
| `runtime` | float | Some 0 or missing. |
| `production_companies` | Python-literal string | Same quoting problem. |

Known properties to account for (verify each, do not assume):

- The dataset was published around mid-2017, so **the final year is incomplete** and
  anything released after 2017 (Endgame, etc.) is absent. View 04's framing must say
  "in this dataset" rather than implying an all-time claim.
- **Suspect budgets:** some TMDB entries record budgets in millions as tiny numbers (for
  example `1` or `7`). These produce absurd ROI values. Flag rows with budget or revenue
  under a threshold (start at $1,000, report how many rows it catches, and confirm the
  threshold with the user).
- **Lifetime gross includes re-releases.** Adjusting a lifetime total by the original
  release year's CPI overstates older films that earned money in later re-releases. This
  must become a visible caveat in View 04, not a hidden one.

### 1.2 Cleaning steps (`data/build.py`, one command: `python data/build.py`)

Log the row count after **every** step. These counts go into `meta.json`.

1. **Load defensively:** `pd.read_csv(..., low_memory=False)`. Drop rows where `id` is not
   numeric (the shifted-column rows). Log how many.
2. **Deduplicate** on `id`. Log how many.
3. **Coerce numerics:** `budget`, `revenue`, `vote_average`, `vote_count`, `runtime` with
   `errors='coerce'`.
4. **Parse dates:** `release_date` to datetime with `errors='coerce'`; derive `year`.
5. **Parse genres and companies** with `ast.literal_eval` in a try/except; extract `name`
   lists; failures become `[]`. **Primary genre = first listed genre.** Document this rule.
6. **Financial filter:** drop rows where `budget == 0` or `revenue == 0` (unreported, not
   real zeros). **Log the exact count dropped.** This figure goes in the write-up.
7. **Suspect-value filter:** drop rows below the budget/revenue threshold from 1.1. Log it.
8. **Sanity filters:** missing `release_date`, `runtime <= 0`, years outside roughly 1915 to
   2017. Log each separately.
9. **Derived fields:** `profit = revenue - budget`, `roi = revenue / budget`.
10. **Inflation adjustment:**
    - Source: **US BLS CPI-U, U.S. city average, all items, annual average**
      (series `CUUR0000SA0`).
    - **Do not invent CPI values.** Download them programmatically if possible, otherwise ask
      the user to supply `data/raw/cpi_u.csv` with `year,cpi` columns. Cite the source in a
      comment and in `meta.json`. If real values cannot be obtained, stop.
    - Base year: the most recent year with a full annual average. Record it in `meta.json`.
    - `adjusted = nominal * (cpi_base / cpi_release_year)` for both `revenue` and `budget`.
11. **Rating reliability:** ratings from a handful of votes are noise. For rating-based
    outputs, apply a minimum `vote_count` (start at 50, report how many films survive at 20,
    50, and 100, and confirm with the user). Record the chosen value in `meta.json`.

### 1.3 Outputs (`web/public/data/`)

Each view gets exactly what it needs. Round money to whole dollars, ratings to one decimal.

| File | Contents | Budget |
|---|---|---|
| `view01_scatter.json` | Per film: `id`, `title`, `year`, `budget`, `revenue`, `budget_adj`, `revenue_adj`, `genre`. Plus precomputed stats: Pearson r and r² for nominal and log-log, and the share of films that lost money. Down-sample only if over budget, stratified across the full budget range, and record that you did. | < 500 KB |
| `view02_ratings.json` | Bin edges and counts for `vote_average` (0.5 or 0.25 width, state which) after the vote-count filter; mean, median, p5, p95, and the share of films between 5.5 and 7.5. | < 20 KB |
| `view03_genres.json` | Long format: `year`, `genre`, `count`, `share_of_year`. Top 8 genres by total count plus `Other`. Year range limited to years with enough films to be meaningful (report the threshold) and excluding the partial final year. Note that multi-genre films count once per genre. | < 200 KB |
| `view04_ranking.json` | Top 25 by nominal and top 25 by adjusted revenue, union of both sets, each with `id`, `title`, `year`, `revenue`, `revenue_adj`, `rank_nominal`, `rank_adjusted`. | < 20 KB |
| `view05_films.json` | Per film: `id`, `title`, `year`, `genre`, `budget`, `revenue`, `revenue_adj`, `profit`, `roi`, `vote_average`, `vote_count`. | < 1 MB |
| `meta.json` | Row counts at every step, every filter and threshold, CPI source and base year, primary-genre rule, build timestamp, dataset citation. | tiny |

### 1.4 Validation (`data/validate.py`)

Assert, and fail loudly:

- No `NaN`/`null` in any emitted field.
- All `budget` and `revenue` strictly above the suspect threshold.
- All years inside the configured range.
- View 04's two rankings are **different orderings** (if not, the CPI join is broken).
- View 03 genre names are a clean, deduplicated set, and shares per year sum to roughly 1
  where applicable.
- Every `id` in view 04 exists in view 05.
- File sizes within budget.

Print a summary table of rows surviving each step.

### 1.5 Phase 1 deliverables

`build.py`, `validate.py`, `data/README.md`, the JSON files, and a **report back** of the
real numbers: rows dropped per filter, final film count, CPI base year, top 5 nominal and top
5 adjusted films, and anything that contradicts the proposal's assumptions.

**Acceptance:** `python data/build.py && python data/validate.py` passes from a clean
`data/raw/` in one go.

---

## PHASE 2: SITE FOUNDATION

**Goal:** a deployable shell with the scrollytelling engine, shared components, and typed
data loading for all five views. No view is fully built yet except as a smoke test.

### 2.1 Setup

- Vite + React + TS in `web/`, strict mode, no `any`.
- Install: `@visx/scale`, `@visx/shape`, `@visx/axis`, `@visx/group`, `@visx/tooltip`,
  `@visx/responsive`, `@visx/legend`, `@visx/voronoi`, `@visx/grid` (only if used),
  `framer-motion`, `tailwindcss`, `d3-array`, `d3-scale`, `d3-shape`, `vitest`.
- Path aliases: `@/components`, `@/views`, `@/lib`, `@/content`, `@/types`.

### 2.2 Structure

```
src/
  components/
    Layout.tsx            page shell, prose column, wide chart column
    Hero.tsx              title, one-paragraph framing, scroll cue
    Section.tsx           one view: sticky chart + scrolling steps + toggle + caption
    ScrollStep.tsx        a text step that reports when it is active
    ModeToggle.tsx        shared honest/misleading switch
    ModeBadge.tsx         label on the chart: "As often published" / "Honest redesign"
    ChartFrame.tsx        responsive wrapper (ParentSize) passing width/height
    Tooltip.tsx           shared Visx tooltip
    DataTable.tsx         visually hidden accessible table of each chart's data
    ProgressNav.tsx       small section index showing where the reader is
    Methods.tsx           closing methods, caveats, sources, credits
  views/
    View01BudgetRevenue.tsx
    View02Ratings.tsx
    View03Genres.tsx
    View04Ranking.tsx
    View05Success.tsx
  lib/
    theme.ts              color tokens, type scale, spacing, genre palette
    format.ts             currency (compact: $2.8B), number, percent formatters
    useData.ts            typed JSON loader hook with loading/error states
    encodings.ts          per-view pure functions: (mode, dims) -> scales/axis config
  content/
    copy.ts               ALL user-facing text in one place, editable by the team
  types/
    data.ts               interfaces matching every JSON file and meta.json
```

### 2.3 The scrollytelling pattern

*Amendment (2026-11-29):* readers found the sticky scroll column hard to follow, so each
section now shows a full-width chart with a step panel under it (numbered steps plus Back
and Next). The step sequence and the rules below are unchanged; clicking a step replaces
scrolling to it.

Each section is a **sticky chart beside (desktop) or above (mobile) a column of scroll
steps**. Default step sequence for views 01 to 04:

1. **"As it's usually shown."** Chart in misleading mode, toggle locked, caption names
   the source pattern.
2. **"What's wrong."** Same mode, an annotation points at the distortion (the cut axis, the
   wobbling band).
3. **"The honest version."** Chart animates to honest mode. This transition is the payoff,
   so it must be visible: bars grow, axes slide, points spread.
4. **"Explore."** Toggle unlocks. Reader flips freely.

The active step drives `mode`. Once the reader reaches step 4, the toggle takes over. If the
reader scrolls back up, scroll control resumes. View 05 uses its own flow (see 3.5).

### 2.4 Enforcing "same data, different encoding" (C3)

- Every view component has the signature `({ data, mode }: { data: ViewNData; mode: Mode })`.
- The view loads its data **once**, outside any mode-dependent branch. Mode only selects an
  encoding config from `lib/encodings.ts`.
- Encoding functions are **pure and unit-tested**: given a mode and dimensions, they return
  scale domains, ranges, and axis settings. They never filter, sort, or transform data rows.
  (View 04 sorting by the active metric is an encoding of order, done in the view from the
  same rows, and must be tested to keep the row set identical.)
- Add a Vitest test per view asserting the set of rendered data ids is identical in both
  modes.

### 2.5 Design direction

Editorial, not dashboard. A long-form article with charts in it.

- Near-black text on off-white. **One accent color**, used sparingly for annotations and the
  toggle. No blue-and-red "warning" theming.
- **Do not recolor the data between modes.** The mode is communicated by the badge, the
  caption, and the encoding itself. Changing colors would add a confound.
- Genre palette: one qualitative palette (8 colors + neutral gray for `Other`), colorblind
  safe, defined once in `theme.ts`, identical in every view.
- Restrained type scale (one serif or sans for prose, tabular numerals for axis labels).
- Generous whitespace. Prose column around 65ch, charts allowed wider.
- Respect `prefers-reduced-motion`: replace animations with fades or instant switches.

### 2.6 Phase 2 deliverables

All five sections scroll with real data loaded (each placeholder shows its loaded row count
and a minimal chart), the step engine drives a test mode flip, `npm run build` passes, and a
preview deploy on Vercel works.

**Acceptance:** zero TypeScript errors, zero console errors, encoding tests pass, deploy URL
loads.

---

## PHASE 3: THE FIVE VIEWS

Build one view per commit series, in order. For each view, all copy goes in `content/copy.ts`
and every number in copy is read from data or `meta.json`.

### 3.1 View 01: Does a bigger budget mean bigger revenue?

- **Data:** `view01_scatter.json`.
- **Chart:** scatter, `budget` on x, `revenue` on y, points colored by primary genre, low
  opacity for overplotting.
- **Misleading mode:** both axes truncated and zoomed into a sub-range where the trend looks
  tight and steep. Points outside the window are clipped, not removed from the data.
- **Honest mode:** both axes from 0 over the full range, units on axes, a dashed
  **break-even line** (revenue = budget), and the precomputed r² shown in the caption.
  Include a secondary "log scale" option inside honest mode only if it clarifies the
  skew, and explain in the caption why a log axis is honest here.
- **Interaction:** Voronoi-based hover (no hunting for tiny dots), tooltip with title, year,
  budget, revenue, ROI. Legend items toggle genre emphasis (dim others), never hide data.
- **Annotation:** call out the share of films that lost money (from data).

### 3.2 View 02: How inflated are ratings?

- **Data:** `view02_ratings.json`.
- **Chart:** histogram of `vote_average` after the vote-count filter.
- **Misleading mode:** y-axis starts well above 0 and the x-axis zooms to roughly 5 to 8,
  so small count differences between bins look enormous, mirroring the rating bar charts
  being critiqued.
- **Honest mode:** zero baseline, full 0 to 10 x-range, mean and median marked with thin
  labeled rules, the 5.5 to 7.5 band lightly shaded with the share of films inside it.
- **Annotation:** state the vote-count threshold used and why.
- **Interaction:** hover a bar for its range and count.

### 3.3 View 03: Which genres are actually growing?

- **Data:** `view03_genres.json`.
- **Misleading mode:** stacked area chart of film counts per genre per year.
- **Honest mode:** small multiples, one panel per genre, **shared y-scale** by default, same
  x-scale, panels sorted by recent growth or total count (state which). Offer a
  count/share switch inside honest mode, since total output grew over time and raw counts
  alone can mislead.
- **Transition:** animate each band peeling out of the stack into its own panel. If a
  true morph is too complex, a choreographed crossfade with matched colors is acceptable;
  ask before spending more than a session on it.
- **Annotation:** one genre whose trend is invisible in the stack but clear in its panel,
  chosen from the data, not assumed.
- **Caveat in caption:** multi-genre films are counted in each of their genres.

### 3.4 View 04: Is Avatar really the biggest?

- **Data:** `view04_ranking.json`.
- **Chart:** horizontal bars, top 15 by the active metric.
- **Misleading mode:** nominal dollars.
- **Honest mode:** inflation-adjusted to the CPI base year.
- **Transition:** bars **reorder with layout animation** (Framer Motion `layout`) so the
  reader watches older films climb. This is the key moment of the project. Show a small rank
  change indicator per bar (up 12, down 3).
- **Labels:** title and year on each bar, value at the bar end, compact currency.
- **Required caveats (visible, not footnote-only):** "in this dataset" (ends mid-2017),
  lifetime grosses include re-releases so adjusting by release year can overstate older
  films, and the CPI source and base year.
- Whatever film tops each ranking is **read from data**.

### 3.5 View 05: What even counts as success?

- **Data:** `view05_films.json`.
- **Flow:** this section is exploratory. Steps introduce the controls, then hand over.
- **Controls:** success metric (revenue, inflation-adjusted revenue, profit, ROI, rating),
  a threshold slider (default: top 10% for the chosen metric), minimum budget for ROI
  (default from the suspect threshold, because ROI on tiny budgets explodes), minimum vote
  count for rating.
- **Linked views:**
  1. Scatter of budget vs. rating with "successful" films highlighted and the rest dimmed.
  2. Ranked list of the top 10 successful films under the current definition.
  3. An **overlap readout**: how many films are successful under all five definitions at
     their defaults, versus under any one. This number is the section's punchline, computed
     live, never hardcoded.
- **Interaction:** hovering a film in the list highlights it in the scatter and vice versa.
  Controls are keyboard operable with visible values.

### 3.6 Per-view acceptance checklist

- [ ] Both modes render the identical row set (test passes).
- [ ] Transition is visible and under about 800 ms; reduced-motion fallback works.
- [ ] Every number in copy comes from data or `meta.json`.
- [ ] Axes labeled with units; no decorative color; no unnecessary gridlines.
- [ ] Tooltip and keyboard access work; `DataTable` populated for screen readers.
- [ ] Readable at 1280px and 390px widths.

---

## PHASE 4: NARRATIVE AND COPY

**Goal:** the page reads as one argument, not five disconnected charts.

- **Hero:** title, a two to three sentence framing of the question, a scroll cue.
- **Section intros:** one question, one sentence of why it matters.
- **Step text:** short. Two to three sentences per step. Name the technique precisely
  ("truncated axis", "unstable baseline", "nominal dollars").
- **Conclusion:** ties the four critiques to View 05's point: the answer to "what predicts
  success" depends on how success is defined and how the chart is drawn.
- **Methods section:** dataset citation, every filter and its row count from `meta.json`,
  CPI source and base year, primary-genre rule, vote-count threshold, known caveats,
  references for the three critiqued chart sources, team credits.
- **Tone:** clear, plain, specific. No hype, no em dashes.
- Draft all copy in `content/copy.ts`. **Mark any sentence that makes an argumentative or
  evaluative claim with a `// TEAM REVIEW` comment.** The team owns the argument; you own
  accuracy and clarity.

**Acceptance:** a reader who skips all the text still understands each chart from its
badge, caption, and annotation; a reader who skips all the charts still follows the
argument from the text.

---

## PHASE 5: POLISH

- **Responsive:** sticky-chart layout on desktop, stacked on mobile, no horizontal scroll.
- **Accessibility:** WCAG AA contrast, focus states, `aria-pressed` on the toggle,
  `aria-live` announcement when mode changes, `DataTable` per chart, alt summaries.
- **Performance:** load each view's JSON when its section approaches the viewport, not all up
  front; check bundle size and remove unused Visx packages; target under 2 seconds to first
  meaningful paint on a normal connection.
- **Stretch (only if all of the above passes, and ask first):** a shared genre highlight
  across views 01, 03, and 05 (select a genre once, it is emphasized everywhere).
- Cross-browser check: Chrome, Safari, Firefox.

**Acceptance:** Lighthouse accessibility 95+, performance 90+ on desktop; no layout breaks
at 390px, 768px, 1280px, 1920px.

---

## PHASE 6: QA, DEPLOY, AND HAND-OFF

1. **Tests:** encoding tests, same-data tests, formatter tests, and a data-contract test that
   each JSON file matches its TypeScript interface.
2. **Final checks:** `npm run build`, type check, lint, validator, zero console output.
3. **Deploy** to Vercel production. Put the URL in `README.md`.
4. **`docs/NUMBERS.md`:** every figure that appears on the site, with the file and field it
   comes from. The team uses this for the report and presentation.
5. **`docs/METHODS.md`:** factual description of the pipeline, filters, thresholds,
   encodings per view, and caveats. Facts only; the team writes the critique and reflection.
6. **`docs/figures/`:** static SVG and PNG exports of every view in both modes at a
   poster-friendly size, for the report, slides, or poster.
7. **README:** what the project is, live link, how to rebuild data, how to run locally, how
   to deploy, team credits, dataset license.
8. Update `FUTURE.md` with anything deferred.

**Acceptance:** a teammate can clone the repo, rebuild the data, run the site, and deploy,
using only the README.

---

# PART D: GLOBAL ACCEPTANCE CRITERIA

1. Every view's two modes use **identical data**; only the encoding differs (tested).
2. Money compared across years is inflation-adjusted in honest mode, with source cited.
3. No fabricated or hardcoded numbers anywhere in the UI.
4. No decorative color; genre colors consistent across all views.
5. Pipeline reproducible from raw CSV in one command, with validation.
6. Every filter and threshold is disclosed on the page.
7. Accessible, responsive, fast, deployed.
8. No em dashes anywhere.

# PART E: DO NOT

- Do not change the dataset, the five views, or the stack.
- Do not add a predictive model. (Amended 2026-11-29: allowed in the Part F extension only.)
- Do not invent data, CPI values, or results.
- Do not add a UI component library.
- Do not recolor data between modes.
- Do not write the team's graded critique or reflection; draft factual copy and flag
  argumentative lines for review.
- Do not start the next phase without passing acceptance and getting confirmation.

# PART F: APPROVED EXTENSION (2026-11-29, Session 9)

The team asked for more views and for some prediction. This part records what was approved
so the extension reads as intentional, not as drift from the proposal.

**Placement.** After view 05 and the conclusion, before Methods, under a heading that says
it goes beyond the approved proposal. The conclusion stays where it was because it sums up
views 01 to 05. Views 01 to 05 are unchanged.

**New views (no model):**

| # | Question | Chart |
|---|----------|-------|
| 06 | Does release month matter once budget is accounted for? | Monthly revenue and budget-controlled residuals |
| 07 | Do longer films rate higher? | Runtime vs. rating, binned |
| 08 | Are the most popular films the best rated? | Vote count vs. rating |
| 09 | How concentrated is box office among studios? | Studio shares and concentration by decade |

**Model-based views:**

| # | Question | What it shows |
|---|----------|---------------|
| 10 | Can we predict revenue? | The same model scored two ways: misleading (post-release vote features, scored on its own training films) vs. honest (pre-release features only, scored on later films it never saw). Both versions load from one file; here the toggle changes how the model is scored, which is the distortion this view is about, so the points differ between modes. The four-step sequence matches views 01 to 04. |
| 11 | What drives the prediction? | Permutation importance and partial dependence |
| 12 | Hit or flop? | Classifier probability, calibration, and its biggest surprises |
| 13 | Try a film | Pre-computed prediction grids; the reader picks budget, genre, month, runtime, studio |

**Rules for the extension.**

- Every Part A non-negotiable still applies except A7.4, which is lifted for views 10 to 13.
- Models are fitted only in `data/ml.py` (scikit-learn, a pipeline-only dependency approved
  by the team). The site loads JSON; no model, no new npm package.
- Time-based split: train on films up to 2010, test on films from 2011. Test metrics are the
  ones the copy reports.
- Model outputs are estimates, and the copy says so. Argumentative lines carry
  `// TEAM REVIEW`.

