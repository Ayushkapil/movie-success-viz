# Progress log

Updated at the end of every session. Newest session first.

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
