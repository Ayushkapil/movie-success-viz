# What Really Predicts a Movie's Success?

A scrollytelling explorable about movie budgets, revenue, ratings and genres. Each of the
first four charts appears first as it is usually published, then as an honest redesign of
the same data, and readers can toggle between the two. The fifth view asks what "success"
even means and lets readers set the rule themselves.

**Live site: https://movie-success-viz.vercel.app**

Data Visualization course project, Indiana University (Luddy School), by
**Ayush Kapileshwar** and **Aryan Kathale**.

The full spec is in [`PROJECT_BRIEF_FULL.md`](PROJECT_BRIEF_FULL.md). Session-by-session
status is in [`PROGRESS.md`](PROGRESS.md). Ideas left out of scope are in
[`FUTURE.md`](FUTURE.md).

## Repository layout

```
data/          Python pipeline (raw inputs go in data/raw/, not committed)
web/           Vite + React site; the pipeline's JSON output is committed in web/public/data/
docs/          METHODS.md, NUMBERS.md, COPY_REVIEW.md, and static figures for the report and poster
```

## 1. Set up

Requirements: Node 26 (pinned in `.nvmrc`), Python 3.11 or newer, git. Google Chrome is
needed only to export the static figures.

```bash
git clone https://github.com/Ayushkapil/movie-success-viz.git
cd movie-success-viz
nvm install
python3 -m venv .venv && source .venv/bin/activate
pip install -r data/requirements.txt
cd web && npm ci && cd ..
```

Without nvm, install Node 26 another way and skip `nvm install`; `node -v` should print
`v26`.

## 2. Rebuild the data (optional)

The site's JSON files are committed, so you can skip this step to run the site as is.

1. Download `movies_metadata.csv` from
   [The Movies Dataset](https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset)
   (free Kaggle account) and put it in `data/raw/`.
2. Get a TMDB API Read Access Token, set it in the `TMDB_API_KEY` environment variable,
   and from the repo root, with the virtual environment active, fetch the films from 2017
   on and today's votes for the older films (about 20 and 45 minutes):

   ```bash
   python data/fetch_tmdb.py && python data/fetch_votes.py
   ```

3. Build and check:

   ```bash
   python data/build.py && python data/validate.py
   ```

`build.py` writes the JSON files to `web/public/data/` and prints the row count after each
cleaning step. On the first run it downloads CPI-U from the BLS public API (needs internet,
no key) and caches it as `data/raw/cpi_u.csv`. Later runs work offline. `validate.py`
should end with `All checks passed.` Pipeline details are in
[`data/README.md`](data/README.md) and [`docs/METHODS.md`](docs/METHODS.md).

A rebuild from the same inputs changes only `web/public/data/meta.json`: the build time,
and where the CPI came from. Discard that with `git checkout web/public/data/meta.json`
if nothing else changed. If any `view*.json` file changes, the data itself changed, and the
figures in
[`docs/NUMBERS.md`](docs/NUMBERS.md) and [`docs/figures/`](docs/figures/) need refreshing
too (step 4).

## 3. Run the site locally

```bash
cd web
npm run dev          # http://localhost:5173
```

Checks to run before pushing, all from `web/`:

```bash
npm run typecheck    # TypeScript, strict, over the app, tests and config
npm test             # Vitest: encodings, formatters, same marks in both modes, data contract
npm run build        # typecheck, then a production build in web/dist/
```

## 4. Export the static figures

```bash
cd web
npm run figures
```

This writes all 13 views to [`docs/figures/`](docs/figures/) in about a minute, in both
versions for the views that have two (01 to 04, 06 and 10). Each figure comes in three
formats:

- **PDF:** one vector page (1200 x 760 px, 900 x 570 pt), sharp at any zoom. Best for the
  report and slides.
- **SVG:** a standalone vector file, editable in Figma or Illustrator. View 04 is drawn in
  HTML, so it has no SVG.
- **PNG:** lossless, 3600 x 2280 px (3x).

To export only some views, name them: `npm run figures -- view06 view10`. The script
starts its own Vite server and uses headless Chrome. If Chrome is not at the default macOS
path, set `CHROME_PATH`.

## 5. Deploy

The site is on Vercel (project `movie-success-viz`). Every push to `main` deploys to
production. Pushes to other branches get a preview URL.

To set up a new Vercel project from scratch:

1. In Vercel, choose Add New, then Project, and import this GitHub repository.
2. Set **Root Directory** to `web`. Vercel detects Vite (build `npm run build`, output
   `dist`). No environment variables are needed.
3. Deploy.

Vercel blocks a deployment when the commit's author email is not linked to a GitHub
account with access to the project. If a push does not deploy, check `git config
user.email` against the emails on your GitHub account.

## Data and license

- Film data, films before 2017: [The Movies Dataset](https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset)
  by Rounak Banik on Kaggle, released under CC0 (public domain), a 2017 snapshot of TMDB
  metadata.
- Film data, films from 2017 on: the [TMDB API](https://www.themoviedb.org/), fetched by
  `data/fetch_tmdb.py` (films with at least 20 votes). Vote counts and ratings of the
  older films are read again from the same API by `data/fetch_votes.py`, so both eras
  count votes within days of each other. This product uses the TMDB API but is
  not endorsed or certified by TMDB. TMDB's terms forbid redistributing the raw data, so it
  stays in the git-ignored `data/raw/`; only the derived JSON is committed.
- Both sources are TMDB data, so budgets and revenues are self-reported.
- Inflation: US Bureau of Labor Statistics CPI-U, series `CUUR0000SA0` (US government
  work, public domain), base year 2024. Annual averages up to 2024; for 2025 and 2026 the
  mean of the monthly values published so far.
