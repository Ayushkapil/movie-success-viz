# What Really Predicts a Movie's Success?

A scrollytelling explorable that lets readers toggle between misleading charts of movie
box-office data and honest redesigns of the same data, then asks what "success" even means.

Data Visualization course project, Indiana University (Luddy School), by
**Ayush Kapileshwar** and **Aryan Kathale**.

Live site: not deployed yet.

The full spec is in [`PROJECT_BRIEF_FULL.md`](PROJECT_BRIEF_FULL.md). Session-by-session
status is in [`PROGRESS.md`](PROGRESS.md).

## Repository layout

```
data/          Python pipeline (raw inputs in data/raw/, not committed)
web/           Vite + React site; pipeline outputs live in web/public/data/
docs/          Methods, cited numbers, and static figures for the report
```

## Setup

Requirements: Node (version in `.nvmrc`, use `nvm use`), Python 3.11+, git.

```bash
git clone https://github.com/Ayushkapil/movie-success-viz.git
cd movie-success-viz
nvm install
python3 -m venv .venv && source .venv/bin/activate
pip install -r data/requirements.txt
```

Then place `movies_metadata.csv` from
[The Movies Dataset](https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset)
in `data/raw/`.

Instructions for rebuilding the data, running the site, and deploying are added as each
phase lands.

## Data and license

The Movies Dataset by Rounak Banik on Kaggle, released under CC0. Inflation adjustment uses
the US BLS CPI-U (series `CUUR0000SA0`).
