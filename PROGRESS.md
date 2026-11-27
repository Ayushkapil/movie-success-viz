# Progress log

Updated at the end of every session. Newest session first.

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
2. Still open from Session 1: Aryan's GitHub username; Node upgrade via `nvm install`
   before Phase 2.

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
