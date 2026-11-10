# Data pipeline

Offline Python pipeline that turns the raw Kaggle file into small, validated JSON files
in `web/public/data/`. The browser never loads the raw dataset.

Status: placeholder. `build.py` and `validate.py` are written in Phase 1.

## Requirements

- Python 3.11 or newer (developed on 3.11.5)
- pandas, pinned in `requirements.txt`

## Setup

From the repo root:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r data/requirements.txt
```

## Inputs (not committed)

Place these in `data/raw/`:

| File | Source |
|---|---|
| `movies_metadata.csv` | The Movies Dataset by Rounak Banik, Kaggle (CC0) |
| `cpi_u.csv` | US BLS CPI-U annual average, series `CUUR0000SA0` (only if it cannot be downloaded automatically) |

## Run (from Phase 1 on)

```bash
python data/build.py && python data/validate.py
```
