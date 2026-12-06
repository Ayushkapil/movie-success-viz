# Progress log

Updated at the end of every session. Newest session first.

---

## Session 15 (2026-12-06): course concepts check, palette, bins, data dictionary

**Status:** The user shared the lecture slides and asked which concepts still need work,
keeping it simple. Most were already covered; three small gaps were found and fixed. Type
check, tests (79), build, `validate.py` and the new palette check pass; views 01 to 03
checked in the browser at desktop and 375px; all figures re-exported. Not committed.

### Completed

- Genre palette (`theme.ts`): the old eight colors plus gray failed 12 of 36 pairs on a
  color-blindness check (Comedy and Documentary were close even for normal vision). New
  colors keep the old hues as closely as possible and pass every pair. The check is
  `npm run check:palette` (`web/scripts/check-palette.mjs`): Machado et al. (2009)
  simulation, OKLab distance, every pair because view 01 mixes all genres. METHODS.md
  section 6 documents it.
- View 02 bin width: was a fixed 0.5 with no reason given. `build.py` now uses the
  Freedman-Diaconis width rounded up to a step of 0.1 (0.072 becomes 0.1, 100 bins), and
  bins in integer tenths so float edges cannot misplace a rating. `view02_ratings.json`
  gains `bin_rule`; `meta.json` gains `rules.rating_bins`; `validate.py` checks the
  rule. The honest caption and the Methods rules quote it from the data (TEAM REVIEW).
- Data dictionary: new section in `data/README.md` with the source columns, derived
  fields and every output file's fields, types and units.
- Model files rebuilt with the right libraries. The models were never random: the same
  run gives the same numbers on any hash seed or thread count. The committed `ml_*.json`
  had been built with a system (Anaconda) Python, scikit-learn 1.3.2, not the project's
  `.venv` (1.9.1), and the two versions give slightly different models. `build.py` now
  stops before importing anything if an installed library differs from
  `requirements.txt`, which now also pins numpy. Rebuilt with `.venv`: only the four model
  files and `meta.json` changed. Honest test R2 0.4228 to 0.4183, leaky test 0.5801 to
  0.5759, budget-only unchanged at 0.3688; hit accuracy 59.8% to 59.6% (still shown as 60%
  against 56%); different calibration bins, surprise films and predictor cells. Visible on
  the site: view 10's misleading typical miss 35% to 34%, new surprise films in view 12, and
  view 13's default film ($7M middle guess, was $7.5M; hit odds 36%, was 30%).
  METHODS.md and NUMBERS.md updated; view 10 to 13 figures re-exported.

### Next step

1. Team: review the new view 02 caption sentence (TEAM REVIEW in `copy.ts`).
2. Always run `build.py` with `.venv/bin/python`; it now refuses other installs.
3. Session 14's items still stand.

---

## Session 14 (2026-12-04): new typefaces, plainer controls, a shorter hero

**Status:** The user said the site feels a little AI made, asked for work on the
typography (they like Verdana) and for what makes it read that way, then picked three of
the fixes. Done; type check, tests (79) and build pass; checked at 1440px and 375px; all
figures re-exported. Committed and pushed at the user's request.

### Completed

- Type (`index.css`): Matthew Carter's 1996 screen pair, installed on nearly every Mac,
  Windows and iOS device, so nothing is downloaded. Georgia, regular weight, sets h1 and
  h2 only; Verdana sets everything else, charts included. `font-size-adjust: 0.5` on the
  body tames Verdana's tall x-height (about 8% smaller). DejaVu fallbacks for Linux.
  Brief 379 (one face for prose, tabular numerals on axes) still holds.
- Controls: the step buttons are text tabs under a rule, the current one marked by an
  accent bar; Back and Next are text links, Next in the accent. The version switch and
  the in-chart Linear / Log switch are words with a slash between them, the chosen one
  underlined. The locked switch keeps its padlock and gray (Session 8's fix).
- Section headings: the view number is a muted Georgia numeral above the title, hung in
  the left margin at 1280px and up. The figure exports show it the same way.
- Hero: a short left aligned masthead on the sections' grid (byline over a rule, title,
  framing) instead of a 90vh centered block. The scroll cue the brief asks for is now a
  link to view 01, and view 01 starts on the first screen.

### What still reads as AI made (reported, not changed)

- Every title is a question and every section has the same four steps; varying them is
  a copy change in `copy.ts`, the team's call.
- Step headings end in a period ("As it's usually shown."), even inside the tabs.
- Microcopy that explains the UI ("The switch unlocks at the Explore step.").
- The uppercase tracked kicker on the two part intros.
- Hierarchy carried by two grays; the tidy triads and aphoristic close in the conclusion.

### Next step

1. Team: decide on the copy items above, plus view 07 step 3 (Session 13).
2. Refetch the TMDB data and the votes within 6 months of 2026-11-29 (TMDB caching limit).

---

## Session 13 (2026-11-30): votes refreshed for the pre-2017 films, nav relabel

**Status:** The user asked to refresh the vote counts of the pre-2017 films and to fix the
right-margin nav order. Both done locally; validation, type check and tests (79) pass;
all figures re-exported. Not yet committed.

### Completed

- `data/fetch_votes.py` (new): reads today's `vote_count` and `vote_average` from
  `/movie/{id}` for every Kaggle film id (45,433 ids, about 45 minutes) into
  `data/raw/tmdb_votes.csv`, resumable through `data/raw/tmdb/votes.jsonl`.
  `fetch_tmdb.py`'s `get` takes `missing_ok`, so a 404 (film removed from TMDB) is recorded
  as `found` false instead of failing.
- `data/build.py`: `refresh_kaggle_votes` replaces both fields for every Kaggle film TMDB
  still lists, before any filter. 44,345 of 44,862 Kaggle rows refreshed on 2026-11-30;
  517 no longer on TMDB keep their 2017 values. `meta.sources.votes_refresh` records the
  counts and the rule; `validate.py` checks no Kaggle film was left unfetched.
- Effects: the 50-vote set (views 02, 07, 08) grows from 19,974 to 33,099 films. View 02
  mean 6.38, median 6.44, 77.6% in the 5.5 to 7.5 band (was 77.7%). View 07 Pearson r
  0.17 (was 0.19); view 08 Spearman 0.24 (was 0.17). View 08's 25 most voted now run
  1994 to 2019 (Interstellar, Inception, The Dark Knight first) instead of all 2017 on.
  ML: the honest model and baseline are unchanged; the leaky model (with votes) now scores
  R² 0.58 on unseen films (was 0.45) because votes now compare across the split. The site
  shows only its training score (0.89), so no copy changes.
- `extension_films.json` is now 1.53 MB (534 KB gzipped). Every column is drawn, so its
  budget (ours, not the brief's) went from 1 MB to 2 MB instead of dropping films.
- Copy: the Methods seam caveat now says vote counts and ratings compare, with the refresh
  date and counts from meta. The nav's "End" is now "Verdict" (the conclusion closes views
  01 to 05, Part F), and the nav sets off the extension and Methods with a gap, so the
  order reads as three parts.
- Test: view 07's annotation test now expects one note per thin group, however many.
- Docs: README (rebuild steps include both fetch scripts), `data/README.md`,
  `docs/METHODS.md`, `docs/NUMBERS.md`.

### Caveats found

- View 07 step 3 (TEAM REVIEW) says groups with too few films are drawn dashed and hollow
  with a note. With the refresh no group is under 30 films (the smallest has 40), so
  nothing is dashed and the annotated step shows no note. The team should reword or drop
  that step.
- View 07 and 08 figure PDFs grew to about 8.6 and 9.6 MB (one vector dot per film).

### Next step

1. Team: view 07 step 3 (above), and the items still open from Session 12.
2. Refetch the TMDB data and the votes within 6 months of 2026-11-29 (TMDB caching limit).

---

## Session 12 (2026-11-29): TMDB API films merged into the build (local only)

**Status:** The user asked to merge the TMDB data into the build. Done: data, site and
docs now cover films to 2026-11-27. Committed, pushed and deployed at the user's request;
the instructor has not yet said whether TMDB data may be used (see Session 11). Validation, type check and tests (79) pass; all figures re-exported.

### Completed

- `data/build.py`: reads both CSVs with a `source` column (`kaggle`, `tmdb_api`) into
  one "Raw rows" step (64,571 = 45,466 + 19,105). Duplicate ids keep the API copy, else the
  most-voted copy (494 dropped); then Kaggle films from 2017 on are dropped (107).
  `YEAR_MAX` is 2026. Catalogue 59,915 films (40,993 Kaggle, 18,922 API); financial set
  7,617 (5,211 and 2,406).
- Partial year: the view 03 check is now date based (latest release in `YEAR_MAX`, not
  December 31). View 03 runs 1932 to 2025; 2026 is left out (731 films against 1,328).
- CPI: base year stays 2024. 2025 and 2026 use the mean of the BLS monthly values (11 and
  10 months), cached in `data/raw/cpi_u_recent.csv`.
- `meta.json`: `dataset_recent` (TMDB citation, fetch date, the required notice),
  `sources` (switch year, rule, rows and films per source), `rules.recent_revenue`,
  `cpi.recent_years` and its rule.
- Size: view 01 went to 562 KB, over its 500 KB budget. Instead of down-sampling, the genre
  column of `view01_scatter.json` and `extension_films.json` is now dictionary coded
  (`codes.genre`); `useData.ts` decodes it and `validate.py` checks the codes. View 01 is
  now 495.7 KB, close to the budget.
- `extension.py`: view 09 decades include the 2020s, flagged partial.
- ML: training set unchanged (3,900 films to 2010); test set now 3,717 films, 2011 to 2026.
- Copy: Methods names both sources, adds the source rule and counts, the CPI rule for
  recent years, and caveats for still-growing recent revenue and the 2017 seam (counts,
  genre mix, vote counts). Other sources lists the TMDB API with its notice; figure footers
  credit both sources and carry the notice.
- Docs: README, `data/README.md`, `docs/METHODS.md`, `docs/NUMBERS.md` updated.

### Caveats found

- The seam: Kaggle years include films with any vote count, API years only 20 or more.
  Films per year jump from 1,471 (2016) to 2,442 (2017); Documentary's share of genre labels
  drops (7.9% for Kaggle 2010 to 2016, 2.9% of those with 20+ votes, 4.1% for API 2017 to 2019). Disclosed, not corrected.
- Vote counts do not compare across the seam: Kaggle votes were counted in 2017, API votes
  in 2026. View 08's 25 most-voted films are now almost all from 2017 on. Disclosed in the
  Methods caveat only.
- View 04: Avengers: Endgame now leads in nominal dollars (TMDB's figures), Avatar is
  second, so the brief's title "Is Avatar really the biggest?" answers itself differently.
  Gone with the Wind still leads adjusted. Two 2026 films enter the nominal top 25.
- Team copy now borderline: view 03 "the total climbs steeply" holds only to 2019 (counts
  fall after); view 09 "both shares fall ... spread across more names" (top 5 share is
  15.0% in the 2000s, 18.3% in the 2010s); view 07's runtime curve is not strictly rising.
- `npm run figures` sometimes fails on a cold start with "did not produce an SVG" (view 12
  once, view 13 once); a rerun of that view passes.
- TMDB terms also ask for the TMDB logo next to the notice. Added after the push: TMDB's
  "Primary short (blue)" SVG from their Logos & Attribution page, saved as
  `web/public/tmdb-logo.svg` and shown after the notice in Methods, Other sources, at text
  height (smaller than the site title, as TMDB asks). Figure footers carry the notice only.
- View 11: the honest model's month score is now slightly negative and shows as "-0.00" in
  the bar labels ("-0.002" in the table). Cosmetic; a format fix would print 0.00.

### Next step

1. Instructor decision on TMDB data. The merge was pushed and is live (commits `5c04b29`,
   `6bad0b6`) at the user's request before that decision. If the answer is no, revert those
   commits and the logo commit.
2. Decide on the vote seam: refresh vote counts for pre-2017 films from the API, or keep
   the disclosure.
3. Team: view 04 title, and the borderline TEAM REVIEW lines above.
4. Refetch the TMDB API data within 6 months of 2026-11-29 (TMDB caching limit).

---

## Session 11 (2026-11-29): TMDB data for 2017 to 2026, fetched but not used

**Status:** The user created a TMDB API key (stored in `TMDB_API_KEY` in their shell,
never in the repo) and asked for the newer films. `data/fetch_tmdb.py` downloaded them
into the git-ignored `data/raw/`. The site still uses only the Kaggle snapshot.

### Completed

- `data/fetch_tmdb.py`: discover per release year (20+ votes), then each film's details,
  written to `data/raw/tmdb_2017_2026.csv` in the Kaggle file's columns and format.
  Responses are cached in `data/raw/tmdb/` and refetched after 30 days (TMDB allows 6
  months). Standard library only. Documented in `data/README.md`.
- Full run: 19,105 films released 2017-01-01 to 2026-11-27; 2,411 have budget and revenue
  above $1,000. The first run stopped on a dropped connection; the script now retries
  those and timeouts too.
- Caveats found: vote counts have grown since the Kaggle snapshot, so 20+ votes keeps
  about three times as many films a year as it did there. 2026 is partial (751 films).
  2020 and 2021 dip with the pandemic. 425 of the Kaggle file's 532 films from 2017 are
  also in the new file, so a merge must deduplicate on `id`.

### Next step

1. Decide with the instructor whether TMDB data may be used, given the terms (no
   redistribution, ML-training rights reserved) and that views 10 to 13 are models.
2. If yes: merge in `build.py` (dedupe on `id`, pick a vote cutoff comparable across the
   two sources), extend the year range, re-run validation, and re-check every caption.
3. Team review of the extension copy (carried over).

## Session 10 (2026-11-29): figure export for every view, with PDF

**Status:** The user asked whether each view could be exported as a PDF or a clean lossless
image. `npm run figures` now covers all 13 views and writes a vector PDF next to the PNG and
SVG: 19 figures, 57 files in `docs/figures/`. Type check and tests (77) pass.

### Completed

- `web/src/figures/main.tsx` draws views 06 to 13 with their own chart components. Their
  kicker and title come from `copy.extension.views`. Only 06 and 10 have two modes; the rest
  export once, with no mode label. View 13 shows the default film, as the section opens.
- `web/scripts/export-figures.mjs` prints each figure to PDF with Chrome's
  `--print-to-pdf` (no new dependency). `figures.html` sets the print page to 1200 x 760 px
  and keeps background colors. Views can be named on the command line to export a subset.
- Re-exported views 01 to 05 too, since their files predated sessions 8 and 9.
- Export review found three layout bugs that are also on the live site, fixed in the views:
  - View 06 and view 13: the x-axis title was clipped at the bottom of the chart. Bottom
    margin raised to 44 px, the same as views 07, 08 and 10.
  - View 11: the month panel's last tick (12) ran into the runtime panel's first (80).
    The gap between panels went from 16 to 32 px.
- Live-site check after the deploy found two smaller nits, also fixed:
  - View 12: the x-axis title overhung the chart by 1.5 px. Bottom margin 42 to 44 px.
  - View 11: on narrow screens the budget ticks $10M and $100M nearly touched. When the
    decades sit under 44 px apart, only every other one is named ($1M, $100M).

### Next step

1. Team review of the extension copy and the model framing (carried over from session 9).
2. TMDB data for 2017 to 2026: possible with the team's own API key, but the API terms
   limit caching to 6 months, forbid redistribution, and reserve ML-training rights. Decide
   with the instructor before building it.

## Session 9 (2026-11-29): stepper layout, four more views and a model

**Status:** The user found the left-hand scroll steps awkward and asked for more charts
and some prediction. Agreed scope: a marked extension after the conclusion, so views 01
to 05 and the approved proposal stay as they were. Checked at 1366x768, 1280x720 and 375
wide on the local dev server; tests (77), type check and build pass. Not yet deployed.

### Layout

- **Stepper under the chart** replaces the sticky chart with scrolling text beside it.
  Each view shows its chart, then numbered step buttons with Back and Next, then the
  active step's text (`Steps.tsx`; `ScrollStep.tsx` is deleted). The toggle still stays
  locked until the Explore step, and the steps still pick the mode before that.

### Extension: beyond the proposal (views 06 to 09)

A `PartIntro` banner marks where the proposal ends. Each new view follows the same rules
as 01 to 05: every number from JSON, no recoloring between modes, one accent color.

- **06 Release month.** Misleading: total nominal revenue by month, so busy summer and
  holiday months tower. Honest: each month's typical film as a multiple of the revenue its
  budget predicts, with the middle half as a line. The dashed reference line is the
  typical film across all months (`overall_relative_median`, 1.28x), not 1x: the log fit
  sits below the typical film because a long tail of flops pulls it down, and against 1x
  eleven of twelve months looked lucky.
- **07 Runtime vs rating.** Every film as a faint dot, binned medians with their middle
  half on top. No toggle.
- **08 Popularity vs quality.** Votes (log) against rating, with the 25 most-voted films
  picked out. No toggle.
- **09 Studios.** Share of all revenue by studio (revenue split equally among a film's
  companies) and the top 5 and top 10 share by decade. No toggle.

### Extension: prediction (views 10 to 13)

scikit-learn is a pipeline-only dependency (`data/ml.py`); the browser only reads JSON.
Train on films up to 2010 (3,900), test on 2011 to 2017 (1,385).

- **10 Can a model predict success?** Misleading: a model that uses after-release facts
  (vote count and rating) scored on its own training films, R² 0.89. Honest: only
  pre-release facts, scored on unseen later films, R² 0.48 against 0.43 for budget alone.
  This view's two modes show different data on purpose (documented exception).
- **11 What drives it.** Permutation importance (budget dominates) and partial dependence
  for budget, month, runtime and genre on one shared y scale. No toggle, since the
  leaky and honest lists have different features.
- **12 Hit or flop.** A classifier for "earns at least 2x its budget": 60% accuracy on
  the test films against 52% for always guessing the common outcome, a calibration chart,
  and the biggest surprises.
- **13 Try a film.** Pick budget, genre, month, runtime and major studio; the page reads a
  precomputed grid and shows the middle guess, a low and high guess, and hit odds.

### Fixes from the browser check

- View 09 cut off "Metro-Goldwyn-Mayer (MGM)"; the label column now truncates sooner.
- Views 10, 11, 12 and 13: wider left margins so tick labels and axis titles neither clip
  nor overlap (checked by measuring every left axis at 1280x720).
- View 11 on a phone: the importance axis title moved clear of its ticks, and the genre
  panel names every other genre when the panel is too narrow for nine.
- View 12 on a phone: the "100%" tick no longer runs past the right edge.

### Team review

- 27 `// TEAM REVIEW` markers in the extension copy, including the model caveat in
  Methods. The team writes or approves those lines.
- The brief and FUTURE.md now describe the extension as beyond the approved proposal.

### Next step

1. Team review of the extension copy and the model framing.
2. Done: `docs/METHODS.md` section 10 and `docs/NUMBERS.md` views 06 to 13 (drafts for the
   team to check). Writing them found one copy error: the on-page Methods line for views 07
   and 08 said "a looser floor than view 02's", but both use 50 votes. Fixed: the line now
   compares the two floors from `meta.json` and says "the same floor".
3. Done: pushed and redeployed. Still to do: ask Aryan to look again.

## Session 8 (2026-11-29): clarity fixes after teammate feedback

**Status:** Aryan found the site unintuitive and the charts hard to read. Nothing was
broken on a laptop or an iPhone, so this session fixed what confuses a first-time reader.
Checked at 1366x768, 1280x720 and 375 wide on the local dev server; tests (48), type
check and build pass. Not yet deployed.

### Changes

- **Locked toggle looks locked.** Until the Explore step the switch is gray with a
  padlock, and the hint says scrolling picks the version for now. At Explore it takes the
  accent color and the hint says "Your turn". Before, the locked switch was drawn in the
  same accent color as the live one and looked clickable.
- **Visible mode badge removed (team review).** The badge beside the toggle repeated the
  pressed button's words. It is now screen-reader only and still announces changes. Brief
  2.5 lists the badge as one way the mode is shown, so this is a departure from the brief:
  the pressed toggle button now carries that job. Undo by restoring the old classes in
  `ModeBadge.tsx` if the team prefers the brief as written.
- **Shorter gaps between steps on a laptop.** Steps are `min-h-[55vh]` from `lg` up
  (was 70vh). The page at 1366x768 went from 15,601 to 13,420 px tall. Phones keep 70vh.
- **Section nav uses words.** The right-hand nav shows Budget, Ratings, Genres, Ranking,
  Success, End, Methods at `text-sm` instead of "01" to "05" at `text-xs`. Labels live
  in `copy.ts` (`navLabel` on each view).
- **View 01 axis title overlap.** The y-axis title overlapped the widest tick label
  ("$600M") by 3 px at every width. The shared chart margin's left side is now 72 px (was
  64) and view 01's title offset is 50 (was 44). Measured: no axis title in any view
  touches its ticks.

### View 01 encoding, unchanged on purpose

Aryan's "hard to read" includes view 01's honest mode, where most films crowd the lower
left. That is the brief's rule (3.1: zero-based linear axes in honest mode, log only as
the reader's option) and the team chose to match the brief earlier, so the encoding is
unchanged. The Explore step already points readers to the log option.

### Next step

1. Push and redeploy, then ask Aryan to look again.
2. Carried over from Session 7: a teammate follows the README from a fresh clone; team
   review of NUMBERS, METHODS and the copy; manual desktop Safari and Firefox check.

---

## Session 7 (2026-11-29): Phase 6, testing, docs and deploy

**Status:** Phase 6 deliverables done locally. The site is live at
https://movie-success-viz.vercel.app (unchanged code apart from new strings in `copy.ts`).
`docs/NUMBERS.md` and `docs/METHODS.md` are drafts for the team to check. Acceptance (a
teammate can clone, rebuild, run and deploy from the README alone) still needs a teammate to
try it.

### Completed

- **Data contract test** (`web/src/types/data.test.ts`): every JSON file in
  `web/public/data/` matches its type in `src/types/data.ts`, with no missing or extra
  fields. With the existing encoding, formatter and same-marks tests: 3 files, 48 tests.
- **Final checks:** `tsc -b` clean, Vitest 48 of 48, `npm run build` clean,
  `validate.py` "All checks passed.", no em or en dashes in the repo's text, no console
  output on the figure pages.
- **Static figures** (`npm run figures`): `web/figures.html` draws one view at
  1200 x 760 with a header, legend and source line; `web/scripts/export-figures.mjs`
  drives headless Chrome to write 9 PNGs (3600 x 2280) and 7 standalone SVGs to
  `docs/figures/`. No new dependency. The page is dev-only and not in `dist/`.
- **Docs:** `docs/NUMBERS.md` (every figure on the site with its file and field, computed
  by running the site's code), `docs/METHODS.md` (facts only, no critique), README
  rewritten (live link, setup, data rebuild, run, figures, deploy, credits, license),
  `web/README.md` and `FUTURE.md` updated.

### Decisions

- **No ESLint.** The brief asks for a lint step, but none was set up in earlier phases and
  adding one means new dependencies. TypeScript strict is the static check for now; listed
  in `FUTURE.md`.
- **Figures use the site's own components** at a fixed size rather than a separate drawing
  path, so they cannot drift from the site. View 04 is HTML, so PNG only.
- **View 05 figure** uses the section's default rules (top 10% by revenue, 10th percentile
  budget floor, minimum vote count).

### For the team to review

- Return on budget is now a multiple (revenue / budget, "3.2x") in both view 01 and
  view 05; view 01 used to show a percent. One formatter, `multiple` in `lib/format.ts`.
- `docs/NUMBERS.md` notes two other inconsistencies: view 04's step-2 note names different years depending on how
  many bars fit; view 03's stacked maximum (3,259) exceeds the films-per-year peak (1,807)
  because films with several genres count once per genre.
- **Brief differences settled** (`docs/METHODS.md` section 9). View 01's misleading window
  now matches brief 3.1: budget 5th to 99.5th percentile, revenue 5th to 98th, nominal
  dollars, so the dots climb steeply. It used to hide almost every film that lost money. The
  data cannot make the band genuinely tighter (every truncated window has a lower r than the
  full range); METHODS 5.1 says why. The step 1 and 2 copy, caption and step 2 annotation
  were rewritten and carry `// TEAM REVIEW`. The other four differences (view 03 panel order,
  view 05 $1.8M floor, view 04 5 to 15 bars, view 01 extra stats) were accepted as they are.
- The Session 5 copy review (`// TEAM REVIEW` lines) is still open. `docs/COPY_REVIEW.md`
  gathers all 25 marked lines in page order, with their notes, as a checklist.

### Browser check

- **iOS Safari (iPhone 17 Pro simulator, iOS 26.5), live site:** passed. Scrolled through all
  five views, the conclusion and Methods. Steps activate, annotations and break-even label
  render, the toggle stays locked until each Explore step and then switches modes on tap,
  bar and dot colours do not change between modes. View 05: the native metric picker,
  the Top slider and the min budget slider (shown for return on budget) all update the
  chart, list and counts. No horizontal page scroll, no NaN or blank text.
- **Minor, not changed:** on a phone the genre legend in views 01 and 03 is one row that
  scrolls sideways (`overflow-x-auto` below `sm`), so the last names are clipped with no
  cue that it scrolls. The team may want a fade or wrap; it needs no fix to work.
- **Desktop Safari and Firefox:** not checked. Safari's driver refused to start ("Allow
  remote automation" not taking effect) and Firefox could not find its profile folder.
  Both need a manual look.

### Next step

1. A teammate follows the README from a fresh clone.
2. Team review of NUMBERS, METHODS and the copy (`docs/COPY_REVIEW.md`); then write the
   critique and reflection.
3. Manual desktop Safari and Firefox check of the live site (iOS Safari passed).

---

## Session 6 (2026-11-29): Phase 5, polish

**Status:** acceptance met on a local production build (`vite preview`). Desktop
Lighthouse: performance 100, accessibility 100, best practices 100, SEO 100. No
horizontal scroll at 390, 768, 1280 or 1920. Cross-browser (Safari, Firefox) still needs
a manual pass. Stretch goal not started; it needs the team's go-ahead.

### Lighthouse, before and after

| | Perf | A11y | BP | SEO | Notes |
|---|---|---|---|---|---|
| Desktop, live, before | 99 | 96 | 96 | 90 | |
| Desktop, after | 100 | 100 | 100 | 100 | FCP 0.3 s, LCP 0.4 s, TBT 60 ms |
| Mobile, live, before | 80 | | | | TBT 780 ms |
| Mobile, after | 86 | 100 | 100 | 100 | FCP 1.4 s, LCP 1.8 s, TBT 520 ms |

Main JS chunk: 520.6 kB (169 kB gzip) before, 283.8 kB (92.4 kB gzip) after.

### Completed

- **Lazy loading.** Each view is its own chunk (`React.lazy`), and its JSON is requested
  only when its section comes within a viewport of the screen (`useData(key, enabled)`,
  `Section`'s `onNear`). At page load only `meta`, `view01` and `view03` are fetched
  (view 01 shares the genre list from view 03).
- **Removed** `@visx/legend` and `@visx/shape`; neither was imported.
- **Toggles** (`ModeToggle`, `Segmented`) are button groups with `aria-pressed`; the
  mode change is announced by the existing `aria-live` on `ModeBadge`.
- **Contrast.** Inactive scroll steps were dimmed with opacity, which failed AA. They now
  fade by color to `ink-3` (4.5:1).
- **Charts as figures.** Each chart sits in a `figure` labelled by the section title and
  described by its caption, which is the chart's text summary. Every view already had a
  `DataTable`.
- **Nav names.** Side-nav links whose label does not start with the visible short name
  ("End") get an accessible name that does.
- **Skip link** to the story, visible on focus.
- **Head:** meta description, SVG favicon (the missing favicon was the console error),
  `robots.txt`.

### Decisions

- **`aria-pressed` buttons, not radios.** The brief asks for `aria-pressed`, and a
  two-button toggle reads more simply as buttons.
- **Mobile perf stays at 86.** The remaining blocking time is React and framer-motion
  starting up under Lighthouse's 4x CPU throttle. The brief's target is desktop.

### Still to do

- Cross-browser pass in Safari and Firefox (not automatable here).
- Stretch goal: a shared genre highlight across views 01, 03 and 05. Ask the team first.
- The Session 5 team items below are still open.

### Next step

1. Manual Safari and Firefox check of the live site.
2. Decide on the stretch goal.

---

## Session 5 (2026-11-29): Phase 4, narrative and copy

**Status:** Phase 4 copy drafted in `web/src/content/copy.ts`, built and checked at 1280
and 390. Committed (f52817a) and live. Vercel had blocked every push since the import
because the commit email (the IU address) is not on the GitHub account; this repo now
commits with the GitHub noreply address (local git config), and f620742 deployed. Every argumentative or evaluative line carries a
`// TEAM REVIEW` comment for Ayush and Aryan to keep, rewrite or cut.

### Completed

- Hero: a three-sentence framing of the question, then the scroll cue.
- Section intros: each view keeps its question as the title and adds one sentence on why
  it matters (`why` in `SectionCopy`, shown under the title).
- Steps: views 01 to 04 each have four steps written out (as usually shown, what is
  wrong, the honest version, explore), naming the technique: truncated axis, unstable
  baseline, nominal dollars. View 05's three steps explain the controls and the overlap.
- Captions, scale notes and annotations: every `[Draft]` tag is gone.
- Conclusion: a new section between view 05 and the methods ties the four drawing choices
  to view 05's point that the answer depends on how success is defined and how the chart
  is drawn. It is in the side nav as "End".
- Methods: rebuilt from `meta.json` into Data (citation, film sets, the cleaning table,
  the excluded film), Rules (primary genre, genre counting, view 03 year range and the
  partial 2017, duplicates, zero and suspect money, CPI and the formula, vote threshold
  and why), Known caveats, The charts this project critiques, Other sources, Credits.
- Claims in the step text were checked against the data before writing them: losses
  happen in every budget quintile (about a third of films in the lower four, a fifth in
  the top), several genres rise in count but fall in share, older films take most of
  the inflation-adjusted top 15, and the view 02 truncated axis exaggerates the tallest
  bar against the shortest.
- `tsc -b`, 39 tests and `npm run build` pass. No em or en dashes on the page.

### Decisions

- **`// TEAM REVIEW` replaces `[Draft]`.** The brief asks for comments in `copy.ts`, not
  visible tags, so the page reads as finished while the source shows what needs review.
- **Step text has no numbers.** Steps are fixed strings; the numbers live in the
  annotations and captions, which read them from data. This keeps "no hardcoded numbers"
  without making steps depend on loaded data.
- **References** sit in `copy.methods.references`: Wikipedia's list of highest-grossing
  films, Box Office Mojo's worldwide lifetime grosses, and The Numbers' genre market
  share page.

### Open for the team

- The rating bar chart reference has no specific example yet (the brief says "various
  media outlets"). Add one published chart and its link in `copy.methods.references`.
- Confirm each reference link points at the chart being critiqued. The Numbers blocks
  automated requests, so that link was not checked.
- Review every `// TEAM REVIEW` line in `copy.ts`; they are the argument.

### Next step

1. Team review of the copy.
2. Phase 5: polish (responsive, accessibility, performance, Lighthouse).

---

## Session 4 (2026-11-28): Phase 3, the real views

**Status:** All five views built, tested, committed and pushed. Every view checked in the
browser at 1280 and 390 wide; two phone layout fixes came out of that pass (below).

### Completed

- Data: inflation-adjusted r and r squared for view 01, and the CPI base year in its file.
- View 01: real scatter with hover, genre emphasis and a log switch. Misleading mode hides
  the flops; honest mode uses inflation-adjusted dollars.
- View 02: rating histogram with mean, median and the middle band; misleading mode cuts
  the baseline to a percentile window, and the annotation names what was cut.
- View 03: genre small multiples with a count/share switch and a rising-genre annotation
  chosen by a rule from the data.
- View 04: ranking that reorders between nominal and adjusted with rank-change arrows,
  year and value labels, caveats from `meta.json`, and a bar count fitted to the height.
- View 05: explorer. Pick one of five definitions of success, set the top share and the
  floors; the scatter (budget against rating) highlights passing films and a top-ten
  list links to it on hover and focus. The readout gives the count, the cutoff and the
  overlap of the five default definitions; a caveat on tiny budgets shows for return on
  budget.
- Tests: 39, all passing (encodings for every view, view 05 rules on the real fixtures,
  and the same-marks test in both modes). `tsc -b` and `npm run build` pass.
- A code review of view 05 led to four fixes: memoized hidden table and accent layer, no
  re-render while the pointer stays on one film, no double screen-reader announcement
  from the sliders, and no hardcoded "five" in the overlap copy.
- Check at 1280 and 390: no horizontal scroll at either width, every step sequence flips
  the mode where it should. Two phone fixes:
  - Step cards covered the bottom of the chart (axis label, caption, view 04 caveats).
    Below `lg` the sticky chart now sits above the cards (z-20), and the step trigger
    line moves to 81% of the viewport, in the clear strip under the 62vh chart.
  - The view 01 clip note wraps to three lines at 390 and was cut off; its box now has
    room for three lines and sits just above the x-axis.
- Deployed on Vercel (project `movie-success-viz`, Root Directory `web`, Vite preset,
  default build settings): https://movie-success-viz.vercel.app. Pushes to `main` deploy
  to production. The live site passes the same check as local: all six data files load,
  all five charts mount, every step sequence flips the mode at 1280 and 390, and nothing
  scrolls sideways.

### Decisions

- **View 01 misleading = hide the flops:** budgets from the 50th to the 99th percentile
  (`VIEW01_BUDGET_WINDOW`) and revenue from the 75th to the 99th (`VIEW01_REVENUE_WINDOW`).
  **Honest = inflation-adjusted dollars.**
- **View 02 misleading window** is the 5th to 95th percentile of ratings (`view02Window`),
  replacing the fixed 5 to 8 placeholder.
- **View 05 return-on-budget floor** is the 10th percentile budget, computed live and
  disclosed beside the slider and in the caveat. Rating uses the vote floor from
  `meta.json`. The other three definitions have no floor.
- **View 05 budget axis is log scale**, with decade ticks shared with view 01.
- **View 05 drops genre color:** gray points with the passing films in the accent, so the
  one color means one thing.
- **View 04 on phones** shows fewer bars when the chart is short, rather than squeezing
  15 rows.

### Placeholders still in place

- All step text, captions and the view 05 readout are marked `[Draft]` (26 strings). The
  final narrative and the critique of each misleading version are the team's (Phase 4).

### Notes for Phase 4

- JS bundle is 511 KB (165 KB gzipped), over Vite's 500 KB warning. Phase 5 covers it.
- Gone with the Wind and Bambi rank very high adjusted partly because their revenue
  includes re-releases. View 04's caveats say so; the narrative should not lean on them.
- View 05: Paranormal Activity leads return on budget at a $15K budget, and The Tiger
  (about $5K, 17 votes) is the doubtful case; the 10th percentile floor removes both.
- At the default settings far more films pass at least one definition than pass all
  five; the overlap line quotes both from the data.
- Visual checks need the browser pane visible; when it is hidden, no chart mounts and
  scripted scrolling stalls. Scroll in small steps to test the steps: a single jump does
  not fire the step observers.
- On a phone the genre legend is a sideways scroll strip with no visible cue that it
  scrolls; an edge fade would help (polish).
- The space under views 02 and 03 on early steps is reserved for annotations that appear
  later, not a layout gap.

### Open questions for the team

None.

### Next step

1. Start Phase 4: the team writes the narrative and the critique of each misleading view.

---

## Session 3 (2026-11-28): Phase 2, app skeleton

**Status:** Phase 2 built and checked locally. Vercel preview deploy still to do (needs a
push and the Vercel import, both by Ayush).

### Completed

- Vite + React 19 + TypeScript 7 (strict, `noUncheckedIndexedAccess`) app in `web/`, with
  Tailwind 4 tokens in `src/index.css`.
- Data layer: typed decoders for all six files, columnar files rebuilt into rows, one
  fetch per file per session.
- `lib/encodings.ts`: pure encoding functions for all five views, honest and misleading.
- Scroll engine: sticky chart, steps that activate at the viewport center, locked toggle
  until the Explore step, mode badge, progress nav, Methods section from `meta.json`.
- Five placeholder views, each with its real data, a minimal chart, a caption and loaded
  count read from data, and a visually hidden data table.
- Tests (22, all passing): decoders, formatters, palette, encodings, and a C3 test that
  renders every view in both modes and checks the set of `data-mark-id` values is equal
  and matches the data.
- Checked in the browser at 1280 and 390 wide: all sections load, scrolling flips the mode
  on step 3, the toggle unlocks on step 4, no console errors, no horizontal scroll.
- `npm run build` passes (JS 470 KB, 152 KB gzipped).

### Decisions

- **Node 26 comes from Homebrew**, not nvm (nvm is not installed). Session 1's
  `nvm install` advice was wrong for this machine; `.nvmrc` still documents the version.
- **oxlint dropped** from the Vite template (not in the stack table). TypeScript 7 kept
  from the template.
- **Genre palette:** 8 hues validated with the dataviz palette checker against the
  `#faf9f6` surface, plus gray for Other and for genres outside the top 8. Slots go to
  view 03's genre order (decided by the data). Slots 3 to 5 are under 3:1 contrast, so
  every chart that uses them carries labels or a table.
- **Accent `#0f5c63`** for the toggle, active nav item and future annotations only.
- `tsconfig.test.json` split off so tests get Node types and the app does not.
- View 04 renders all 41 films and clips past 15, so no row appears or disappears when the
  ranking changes.
- View 05 shows no mode badge or toggle (it has one version).
- Views that color by genre wait for view 03, so points never draw gray and then recolor.

### Placeholders to replace in Phase 3

- View 01 misleading window: the 25th to 75th percentile of budget and revenue
  (`VIEW01_WINDOW_QUANTILES`). Needs a chosen, justified window.
- View 02 misleading x range is 5 to 8 (`VIEW02_MISLEADING_X`).
- All step text and captions marked `[Draft]` (final narrative is the team's, Phase 4).

### Notes for Phase 3

- In view 01 many films fall to gray (Adventure 409, Animation 145, Fantasy 138 and
  others are outside the top 8). Decide whether the scatter needs genre color at all.
- The palette passes only for adjacent pairs; with all 8 genres in one scatter, only the
  first 3 slots stay distinct. Another reason to reconsider color in view 01.
- View 03 honest panels show a sharp Documentary rise after 2000; worth checking before
  it becomes a claim.
- The Tiger: An Old Hunter's Tale caveat for view 05 (see Session 2).

### Open questions for the team

None. Aryan (GitHub `aryanKathale`) was invited to the repo with write access; he needs
to accept the invitation.

### Next step

1. `main` is pushed. Import the repo in Vercel with Root Directory `web` and confirm the
   preview URL loads.
2. Start Phase 3: "Read PROJECT_BRIEF_FULL.md and PROGRESS.md, then do Phase 3."

---

## Session 2 (2026-11-28): Phase 1, data pipeline

**Status:** Phase 1 complete. Waiting for human confirmation before Phase 2.

### Completed

- `data/build.py`: cleaning, CPI-U download and cache, five view files plus `meta.json`.
- `data/validate.py`: plain asserts on every output, prints the step table.
- `data/README.md` rewritten for the real pipeline.
- Acceptance: the first build ran with no `cpi_u.csv` (downloaded CPI from BLS) and
  `validate.py` passed on it. A second build from the cached CPI produced byte-identical
  view files. A deliberately broken copy of view 03 made the validator fail as expected.

### Real numbers

| Step | Rows after | Dropped |
|---|---|---|
| Raw rows | 45,466 | |
| Non-numeric id | 45,463 | 3 |
| Duplicate ids | 45,433 | 30 |
| Missing or invalid release_date | 45,346 | 87 |
| Years outside 1915-2017 | 45,113 | 233 |
| Runtime missing or <= 0 | 43,338 | 1,775 |
| No genre | 41,515 | 1,823 |
| No title | 41,515 | 0 |
| **Catalogue** | **41,515** | |
| Budget or revenue 0 or missing | 5,352 | 36,163 |
| Budget or revenue <= $1,000 | 5,286 | 66 |
| Documented exclusion list | 5,285 | 1 |
| **Financial** | **5,285** | |

- CPI-U base year 2024 (313.689). Latest release date in the data: 2017-08-04.
- View 01: Pearson r 0.730 nominal (r² 0.533), 0.645 log-log (r² 0.416). 1,562 films
  (29.6%) earned less than their budget.
- View 02: 9,085 films with 50+ votes. Mean 6.36, median 6.4, p5 4.9, p95 7.7. 76.9% fall
  between 5.5 and 7.5.
- View 03: years 1932 to 2016 (every year has 100+ films). 2017 has 493 films vs 1,498 in
  2016, so it is partial. Top 8: Drama, Comedy, Thriller, Romance, Action, Horror, Crime,
  Documentary.
- Vote survivors at 20 / 50 / 100: catalogue 15,574 / 9,085 / 6,031; financial
  4,838 / 4,349 / 3,784.
- Top 5 nominal: Avatar, Star Wars: The Force Awakens, Titanic, The Avengers, Jurassic World.
- Top 5 adjusted (2024 dollars): Gone with the Wind, Bambi, Avatar, Snow White and the
  Seven Dwarfs, Star Wars (1977).
- Output sizes: view01 380 KB, view02 0.3 KB, view03 51 KB, view04 5.5 KB, view05 452 KB,
  meta 4.1 KB.

### Decisions

- Thresholds confirmed with the team: $1,000 suspect floor, 50 minimum votes, 0.5 rating
  bins, view 03 minimum 100 films per year, CPI base year 2024.
- Two film sets: views 02 and 03 use the 41,515-film catalogue; views 01, 04, 05 use the
  5,285-film financial set.
- **Alice in Wonderland (1951), id 12092, is excluded from the financial set** through the
  documented `EXCLUDED_FILMS` list in `build.py` (recorded in `meta.json`). TMDB lists its
  revenue as $572,000,000, which put it 2nd in the adjusted ranking. No replacement value
  was used. It stays in the catalogue, so views 02 and 03 are unchanged.
- Sanity filters run before the money filters, so the money-filter counts differ slightly
  from the brief's step order. Each filter is still logged separately.
- Columnar JSON for views 01 and 05 to meet size budgets. No down-sampling was needed.
- CPI comes from the BLS Public Data API v2 (the flat-file download returns 403 to scripts).

### Contradictions with the proposal

- **Gone with the Wind does lead the adjusted ranking**, as expected.
- **Alice in Wonderland (1951) ranks 2nd adjusted** on a TMDB revenue of $572,000,000. That
  figure is far beyond what a 1951 release earned and looks like a data-entry error.
  Resolved: excluded (see Decisions). The figures above are after the exclusion.

### Open questions for the team

1. A few low-budget rows still pass the $1,000 floor and look doubtful (for example The
   Tiger: An Old Hunter's Tale, 2015, budget $5,000, ROI about 2,217). The floor was
   confirmed at $1,000, so they stay; worth a caveat in View 05.
2. Still open from Session 1: Aryan's GitHub username; Node upgrade before Phase 2
   (done in Session 3, via Homebrew).

### Next step

Start Phase 2: "Read PROJECT_BRIEF_FULL.md and
PROGRESS.md, then do Phase 2."

---

## Session 1 (2026-11-10): Phase 0, repo setup

**Status:** Phase 0 complete, waiting for human confirmation before Phase 1.

### Completed

- Initialized git on `main` and created the Part B layout with placeholder READMEs.
- Saved the master brief as `PROJECT_BRIEF_FULL.md`.
- `.gitignore`, `.nvmrc`, `data/requirements.txt`, `FUTURE.md` (seeded), this file.
- Created the private GitHub repo `Ayushkapil/movie-success-viz` and pushed `main`.
- Verified with a fresh clone: layout matches Part B, no raw data or large files committed.

### Decisions

- **`.nvmrc` is `26`** (Node 26 "Lithium" is the current LTS; latest patch at setup time was
  26.13.0). A major-only pin lets `nvm install` pick up security patches.
- **pandas pinned to 3.1.1**, the latest release at setup time. It requires Python 3.11+,
  which matches the brief.
- **`data/raw/*` with a `.gitkeep` exception** instead of ignoring `data/raw/` outright, so
  a fresh clone already has the folder where the CSVs go. CSV contents are still never
  committed.
- `.gitkeep` files hold the empty `web/src/*`, `web/public/data/`, and `docs/figures/`
  folders. Remove each one once real files land there.
- Also ignored `__pycache__/`, `*.pyc`, and `.vercel/` (generated files, not in the brief's
  list but never worth committing).
- GitHub repo is **private**. Make it public only if the course requires it.

### Open questions for the team

1. **Aryan's GitHub username**, so he can be added as a collaborator on the repo.
2. **Local Node upgrade:** Ayush's machine has Node 20.9.0, which is end-of-life and too old
   for current Vite. Run `nvm install` (reads `.nvmrc`) before Phase 2.

### Next step

1. Ayush places `movies_metadata.csv` at `data/raw/movies_metadata.csv`.
2. Start Phase 1: "Read PROJECT_BRIEF_FULL.md and PROGRESS.md, then do Phase 1." The first
   task is a plan for the pipeline, including how CPI-U values will be obtained.
