"""Build the small, pre-aggregated JSON files the site loads.

Run from the repo root:

    python data/build.py

Inputs (in data/raw/, never committed):
  - movies_metadata.csv: The Movies Dataset by Rounak Banik, Kaggle, CC0.
  - cpi_u.csv: US BLS CPI-U annual averages. Downloaded from the BLS Public Data API
    on the first run and cached here, so later runs work offline.

Outputs (in web/public/data/): one JSON file per view plus meta.json.

Two film sets come out of the cleaning:
  - The "catalogue": every film with a usable release date, runtime, and genre.
    Views 02 (ratings) and 03 (genres) use it, because they do not need money data.
  - The "financial" set: catalogue films that also report a believable budget and
    revenue. Views 01, 04, and 05 use it.

Every step logs how many rows it removed. The counts are saved in meta.json so the
site can disclose each filter.
"""

from __future__ import annotations

import ast
import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

import extension
import ml

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
OUT_DIR = ROOT / "web" / "public" / "data"
MOVIES_CSV = RAW_DIR / "movies_metadata.csv"
CPI_CSV = RAW_DIR / "cpi_u.csv"

# ---------------------------------------------------------------------------
# Thresholds. These were confirmed with the team in Phase 1 (see PROGRESS.md).
# validate.py reads the same values back from meta.json.
# ---------------------------------------------------------------------------

# Budgets or revenues at or below this are treated as data-entry errors. TMDB has
# entries where a budget "in millions" was typed as a tiny number (for example 113
# for $113M), which would produce absurd ROI values.
SUSPECT_THRESHOLD = 1_000

# Ratings from a handful of votes are noise, so rating outputs need this many votes.
MIN_VOTE_COUNT = 50
VOTE_COUNT_CANDIDATES = [20, 50, 100]

YEAR_MIN = 1915
YEAR_MAX = 2017  # the dataset is a mid-2017 snapshot

RATING_BIN_WIDTH = 0.5
RATING_BAND = (5.5, 7.5)

GENRE_TOP_N = 8
# View 03 only shows years with at least this many catalogue films, because shares
# computed from a few dozen films swing wildly from year to year.
GENRE_MIN_FILMS_PER_YEAR = 100

RANKING_TOP_N = 25

# Films removed from the financial set by hand because a money value in TMDB is clearly
# wrong. We never substitute an outside number; the film is simply left out of views
# 01, 04, and 05. Its rating and genres are unaffected, so it stays in the catalogue.
# The build stops if an entry no longer matches the data, so this list cannot go stale.
# Each addition was decided by the team; see PROGRESS.md.
EXCLUDED_FILMS = [
    {
        "id": 12092,
        "title": "Alice in Wonderland",
        "year": 1951,
        "reason": "TMDB lists revenue as $572,000,000, far beyond what a 1951 release "
        "earned; it would rank 2nd in the inflation-adjusted ranking on that value alone.",
    },
]

# ---------------------------------------------------------------------------
# CPI source: US Bureau of Labor Statistics, CPI for All Urban Consumers (CPI-U),
# U.S. city average, all items, not seasonally adjusted, series CUUR0000SA0.
# We use the official annual averages (period "M13" in the BLS API).
# ---------------------------------------------------------------------------
CPI_SERIES = "CUUR0000SA0"
CPI_API_URL = "https://api.bls.gov/publicAPI/v2/timeseries/data/"
CPI_FIRST_YEAR = 1913  # first year BLS publishes for this series
# 2024 is the latest year whose annual average covers all 12 months. The 2025
# average exists, but October 2025 was never collected (2025 lapse in appropriations).
CPI_BASE_YEAR = 2024
# Without an API key, BLS allows at most 10 years per request.
BLS_YEARS_PER_REQUEST = 10

DATASET_CITATION = {
    "name": "The Movies Dataset",
    "author": "Rounak Banik",
    "source": "https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset",
    "license": "CC0: Public Domain",
    "file": "movies_metadata.csv",
}


# ---------------------------------------------------------------------------
# Step logging
# ---------------------------------------------------------------------------

STEPS: list[dict] = []


def log_step(branch: str, name: str, rows_before: int, rows_after: int) -> None:
    """Record one cleaning step so its row count can go into meta.json."""
    dropped = rows_before - rows_after
    STEPS.append(
        {
            "branch": branch,
            "step": name,
            "rows_before": rows_before,
            "rows_after": rows_after,
            "dropped": dropped,
        }
    )
    print(f"  [{branch:<9}] {name:<52} {rows_after:>7,} rows  (-{dropped:,})")


def stop(message: str) -> None:
    """Exit with a clear message instead of guessing."""
    print(f"\nSTOPPED: {message}", file=sys.stderr)
    sys.exit(1)


# ---------------------------------------------------------------------------
# CPI
# ---------------------------------------------------------------------------


def fetch_cpi_from_bls() -> pd.DataFrame:
    """Download CPI-U annual averages from the BLS Public Data API."""
    rows = []
    for start in range(CPI_FIRST_YEAR, CPI_BASE_YEAR + 1, BLS_YEARS_PER_REQUEST):
        end = min(start + BLS_YEARS_PER_REQUEST - 1, CPI_BASE_YEAR)
        body = json.dumps(
            {
                "seriesid": [CPI_SERIES],
                "startyear": str(start),
                "endyear": str(end),
                "annualaverage": True,
            }
        ).encode()
        request = urllib.request.Request(
            CPI_API_URL, data=body, headers={"Content-Type": "application/json"}
        )
        print(f"  fetching CPI-U {start}-{end} from BLS")
        with urllib.request.urlopen(request, timeout=30) as response:
            payload = json.load(response)
        if payload.get("status") != "REQUEST_SUCCEEDED":
            raise RuntimeError(f"BLS API said: {payload.get('message')}")
        for point in payload["Results"]["series"][0]["data"]:
            if point["period"] == "M13":  # M13 is the annual average
                rows.append({"year": int(point["year"]), "cpi": float(point["value"])})
    return pd.DataFrame(rows).sort_values("year").reset_index(drop=True)


def load_cpi() -> tuple[pd.Series, str]:
    """Return CPI by year, downloading and caching it on the first run."""
    if CPI_CSV.exists():
        origin = f"cached file data/raw/{CPI_CSV.name}"
    else:
        try:
            cpi = fetch_cpi_from_bls()
        except (urllib.error.URLError, RuntimeError, KeyError, TimeoutError) as error:
            stop(
                f"could not download CPI-U from BLS ({error}). Please download the "
                f"annual averages for series {CPI_SERIES} and save them as "
                f"data/raw/{CPI_CSV.name} with columns year,cpi."
            )
        cpi.to_csv(CPI_CSV, index=False)
        origin = "BLS Public Data API v2 (downloaded this run)"

    cpi = pd.read_csv(CPI_CSV)
    if list(cpi.columns) != ["year", "cpi"]:
        stop(f"data/raw/{CPI_CSV.name} must have exactly the columns year,cpi")
    series = cpi.set_index("year")["cpi"]
    missing = [y for y in range(YEAR_MIN, YEAR_MAX + 1) if y not in series.index]
    if CPI_BASE_YEAR not in series.index:
        missing.append(CPI_BASE_YEAR)
    if missing:
        stop(f"CPI file is missing years {missing}. Delete it to re-download.")
    if (series <= 0).any():
        stop("CPI file contains non-positive values.")
    return series, origin


# ---------------------------------------------------------------------------
# Cleaning
# ---------------------------------------------------------------------------


def parse_names(raw_value) -> list[str]:
    """Turn "[{'id': 28, 'name': 'Action'}]" into ["Action"].

    The column holds Python literals (single quotes), so json.loads fails on it.
    Anything that does not parse becomes an empty list.
    """
    try:
        parsed = ast.literal_eval(raw_value)
        return [item["name"] for item in parsed]
    except (ValueError, SyntaxError, TypeError, KeyError):
        return []


def load_and_parse() -> pd.DataFrame:
    """Steps shared by both film sets: load, fix ids, dedupe, coerce, parse."""
    if not MOVIES_CSV.exists():
        stop(f"missing {MOVIES_CSV}. Download it from {DATASET_CITATION['source']}.")

    df = pd.read_csv(MOVIES_CSV, low_memory=False)
    raw_rows = len(df)
    STEPS.append(
        {"branch": "shared", "step": "Raw rows", "rows_before": raw_rows,
         "rows_after": raw_rows, "dropped": 0}
    )
    print(f"  [shared   ] {'Raw rows':<52} {raw_rows:>7,} rows")

    # A few rows are shifted one column to the left, which puts a date in `id`.
    numeric_id = pd.to_numeric(df["id"], errors="coerce")
    before = len(df)
    df = df[numeric_id.notna()].copy()
    df["id"] = numeric_id[numeric_id.notna()].astype(int)
    log_step("shared", "Drop rows with a non-numeric id", before, len(df))

    for column in ["budget", "revenue", "vote_average", "vote_count", "runtime"]:
        df[column] = pd.to_numeric(df[column], errors="coerce")

    # Duplicate ids differ only in popularity and vote_count, so keep the copy with
    # the most votes (the more complete snapshot of that film).
    before = len(df)
    df = df.sort_values(["id", "vote_count"], ascending=[True, False])
    df = df.drop_duplicates("id", keep="first")
    log_step("shared", "Drop duplicate ids (keep the most-voted copy)", before, len(df))

    df["release_date"] = pd.to_datetime(df["release_date"], errors="coerce")
    df["year"] = df["release_date"].dt.year

    df["genre_list"] = df["genres"].map(parse_names)
    df["company_list"] = df["production_companies"].map(parse_names)
    # Primary genre rule: the first genre TMDB lists for the film.
    df["genre"] = df["genre_list"].map(lambda names: names[0] if names else None)
    return df


def build_catalogue(df: pd.DataFrame) -> pd.DataFrame:
    """Sanity filters: keep films with a usable date, runtime, title, and genre."""
    branch = "catalogue"

    before = len(df)
    df = df[df["release_date"].notna()]
    log_step(branch, "Drop missing or invalid release_date", before, len(df))

    before = len(df)
    df = df[(df["year"] >= YEAR_MIN) & (df["year"] <= YEAR_MAX)]
    log_step(branch, f"Drop years outside {YEAR_MIN}-{YEAR_MAX}", before, len(df))

    before = len(df)
    df = df[df["runtime"] > 0]  # NaN compares False, so missing runtimes go too
    log_step(branch, "Drop runtime missing or <= 0", before, len(df))

    before = len(df)
    df = df[df["genre_list"].map(len) > 0]
    log_step(branch, "Drop films with no genre", before, len(df))

    before = len(df)
    df = df[df["title"].notna() & (df["title"].astype(str).str.strip() != "")]
    log_step(branch, "Drop films with no title", before, len(df))

    df = df.copy()
    df["year"] = df["year"].astype(int)
    df["vote_count"] = df["vote_count"].fillna(0).astype(int)
    return df


def build_financial(catalogue: pd.DataFrame, cpi: pd.Series) -> pd.DataFrame:
    """Money filters plus derived fields, applied on top of the catalogue."""
    branch = "financial"
    df = catalogue

    # A budget or revenue of 0 means "not reported", not a real zero.
    before = len(df)
    df = df[(df["budget"] > 0) & (df["revenue"] > 0)]
    log_step(branch, "Drop budget or revenue of 0 or missing", before, len(df))

    before = len(df)
    df = df[(df["budget"] > SUSPECT_THRESHOLD) & (df["revenue"] > SUSPECT_THRESHOLD)]
    log_step(
        branch, f"Drop budget or revenue <= ${SUSPECT_THRESHOLD:,} (suspect)", before, len(df)
    )

    for film in EXCLUDED_FILMS:
        match = df[df["id"] == film["id"]]
        if len(match) != 1 or match.iloc[0]["title"] != film["title"] \
                or match.iloc[0]["year"] != film["year"]:
            stop(
                f"excluded film {film['id']} ({film['title']}, {film['year']}) is not in "
                "the financial set as listed. Update EXCLUDED_FILMS."
            )
    before = len(df)
    df = df[~df["id"].isin([film["id"] for film in EXCLUDED_FILMS])]
    log_step(branch, "Drop films on the documented exclusion list", before, len(df))

    df = df.copy()
    df["profit"] = df["revenue"] - df["budget"]
    df["roi"] = df["revenue"] / df["budget"]

    # adjusted = nominal * (CPI in base year / CPI in release year)
    factor = cpi[CPI_BASE_YEAR] / df["year"].map(cpi)
    df["budget_adj"] = df["budget"] * factor
    df["revenue_adj"] = df["revenue"] * factor

    for column in ["budget", "revenue", "profit", "budget_adj", "revenue_adj"]:
        df[column] = df[column].round().astype("int64")
    df["roi"] = df["roi"].round(3)
    df["vote_average"] = df["vote_average"].round(1)
    return df


# ---------------------------------------------------------------------------
# Outputs
# ---------------------------------------------------------------------------


def to_columns(df: pd.DataFrame, columns: list[str]) -> dict[str, list]:
    """Store one array per field instead of one object per film.

    Repeating every key for ~5,000 films would push views 01 and 05 over their
    size budgets. The web loader turns these arrays back into row objects.
    """
    return {column: df[column].tolist() for column in columns}


def build_view01(fin: pd.DataFrame) -> dict:
    budget = fin["budget"].to_numpy(dtype=float)
    revenue = fin["revenue"].to_numpy(dtype=float)
    r_nominal = float(np.corrcoef(budget, revenue)[0, 1])
    r_log = float(np.corrcoef(np.log10(budget), np.log10(revenue))[0, 1])
    # Honest mode plots inflation-adjusted dollars (films span decades), so it needs its
    # own r. Budget and revenue share a release-year CPI factor, so who lost money does
    # not change.
    budget_adj = fin["budget_adj"].to_numpy(dtype=float)
    revenue_adj = fin["revenue_adj"].to_numpy(dtype=float)
    r_adjusted = float(np.corrcoef(budget_adj, revenue_adj)[0, 1])
    r_log_adjusted = float(np.corrcoef(np.log10(budget_adj), np.log10(revenue_adj))[0, 1])
    lost_money = int((fin["revenue"] < fin["budget"]).sum())
    columns = ["id", "title", "year", "budget", "revenue", "budget_adj", "revenue_adj", "genre"]
    return {
        "count": len(fin),
        "downsampled": False,
        "cpi_base_year": CPI_BASE_YEAR,
        "stats": {
            "pearson_r_nominal": round(r_nominal, 4),
            "r_squared_nominal": round(r_nominal**2, 4),
            "pearson_r_loglog": round(r_log, 4),
            "r_squared_loglog": round(r_log**2, 4),
            "pearson_r_adjusted": round(r_adjusted, 4),
            "r_squared_adjusted": round(r_adjusted**2, 4),
            "pearson_r_loglog_adjusted": round(r_log_adjusted, 4),
            "r_squared_loglog_adjusted": round(r_log_adjusted**2, 4),
            "films_lost_money": lost_money,
            "share_lost_money": round(lost_money / len(fin), 4),
        },
        "films": to_columns(fin, columns),
    }


def build_view02(catalogue: pd.DataFrame) -> dict:
    rated = catalogue[catalogue["vote_count"] >= MIN_VOTE_COUNT]
    ratings = rated["vote_average"].to_numpy(dtype=float)
    edges = np.arange(0, 10 + RATING_BIN_WIDTH, RATING_BIN_WIDTH)
    # np.histogram bins are [a, b) except the last, which is [9.5, 10].
    counts, _ = np.histogram(ratings, bins=edges)
    low, high = RATING_BAND
    in_band = int(((ratings >= low) & (ratings <= high)).sum())
    return {
        "count": len(rated),
        "min_vote_count": MIN_VOTE_COUNT,
        "bin_width": RATING_BIN_WIDTH,
        "bin_edges": [round(float(edge), 2) for edge in edges],
        "counts": [int(count) for count in counts],
        "stats": {
            "mean": round(float(ratings.mean()), 2),
            "median": round(float(np.median(ratings)), 2),
            "p5": round(float(np.percentile(ratings, 5)), 2),
            "p95": round(float(np.percentile(ratings, 95)), 2),
            "band_low": low,
            "band_high": high,
            "films_in_band": in_band,
            "share_in_band": round(in_band / len(rated), 4),
        },
    }


def view03_year_range(films_per_year: pd.Series, partial_year: int) -> tuple[int, int]:
    """Latest full year back to the first year where every year meets the minimum."""
    last_full = partial_year - 1
    first = last_full
    year = last_full
    while films_per_year.get(year, 0) >= GENRE_MIN_FILMS_PER_YEAR:
        first = year
        year -= 1
    return first, last_full


def build_view03(catalogue: pd.DataFrame) -> tuple[dict, dict]:
    films_per_year = catalogue.groupby("year").size()

    # The snapshot ends mid-2017. Check that against the data before excluding it.
    partial_year = YEAR_MAX
    partial_count = int(films_per_year.get(partial_year, 0))
    previous_count = int(films_per_year.get(partial_year - 1, 0))
    if partial_count >= 0.5 * previous_count:
        stop(
            f"{partial_year} has {partial_count} films vs {previous_count} the year "
            "before, so it does not look partial. Check the brief's assumption."
        )

    first, last = view03_year_range(films_per_year, partial_year)
    in_range = catalogue[(catalogue["year"] >= first) & (catalogue["year"] <= last)]

    # One row per (film, genre): multi-genre films count once in each genre.
    tags = in_range[["id", "year", "genre_list"]].explode("genre_list")
    tags = tags.rename(columns={"genre_list": "genre_name"})
    top = tags["genre_name"].value_counts().head(GENRE_TOP_N).index.tolist()
    tags["genre"] = tags["genre_name"].where(tags["genre_name"].isin(top), "Other")
    # A film tagged with two minor genres still counts once in "Other".
    tags = tags.drop_duplicates(["id", "genre"])

    genres = top + ["Other"]
    counts = tags.groupby(["year", "genre"]).size().unstack(fill_value=0)
    counts = counts.reindex(index=range(first, last + 1), columns=genres, fill_value=0)

    rows = []
    for year, year_counts in counts.iterrows():
        total_tags = int(year_counts.sum())
        for genre in genres:
            count = int(year_counts[genre])
            rows.append(
                {
                    "year": int(year),
                    "genre": genre,
                    "count": count,
                    "share_of_year": round(count / total_tags, 4),
                }
            )

    view = {
        "genres": genres,
        "year_first": first,
        "year_last": last,
        "films_per_year": [
            {"year": int(y), "films": int(films_per_year[y])} for y in range(first, last + 1)
        ],
        "rows": rows,
    }
    info = {
        "partial_year_excluded": partial_year,
        "partial_year_films": partial_count,
        "previous_year_films": previous_count,
        "films_in_range": len(in_range),
    }
    return view, info


def build_view04(fin: pd.DataFrame) -> dict:
    # Rank across the whole financial set; ties are broken by id so builds repeat.
    ranked = fin.sort_values("id")
    ranked = ranked.assign(
        rank_nominal=ranked["revenue"].rank(ascending=False, method="first").astype(int),
        rank_adjusted=ranked["revenue_adj"].rank(ascending=False, method="first").astype(int),
    )
    chosen = ranked[
        (ranked["rank_nominal"] <= RANKING_TOP_N) | (ranked["rank_adjusted"] <= RANKING_TOP_N)
    ].sort_values("rank_nominal")
    columns = ["id", "title", "year", "revenue", "revenue_adj", "rank_nominal", "rank_adjusted"]
    return {
        "top_n": RANKING_TOP_N,
        "cpi_base_year": CPI_BASE_YEAR,
        "films": chosen[columns].to_dict("records"),
    }


def build_view05(fin: pd.DataFrame) -> dict:
    columns = [
        "id", "title", "year", "genre", "budget", "revenue", "revenue_adj",
        "profit", "roi", "vote_average", "vote_count",
    ]
    return {"count": len(fin), "films": to_columns(fin, columns)}


def write_json(name: str, payload: dict) -> int:
    """Write compact JSON. allow_nan=False makes any stray NaN fail loudly."""
    text = json.dumps(payload, separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    path = OUT_DIR / name
    path.write_text(text, encoding="utf-8")
    return path.stat().st_size


def plain(value):
    """Convert numpy scalars (from to_dict) into plain Python numbers for JSON."""
    if isinstance(value, dict):
        return {key: plain(item) for key, item in value.items()}
    if isinstance(value, list):
        return [plain(item) for item in value]
    if isinstance(value, np.integer):
        return int(value)
    if isinstance(value, np.floating):
        return float(value)
    return value


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("CPI")
    cpi, cpi_origin = load_cpi()
    print(f"  CPI-U loaded from {cpi_origin}; base {CPI_BASE_YEAR} = {cpi[CPI_BASE_YEAR]}")

    print("Cleaning")
    films = load_and_parse()
    catalogue = build_catalogue(films)
    financial = build_financial(catalogue, cpi)

    print("Outputs")
    view01 = build_view01(financial)
    view02 = build_view02(catalogue)
    view03, view03_info = build_view03(catalogue)
    view04 = plain(build_view04(financial))
    view05 = build_view05(financial)

    ext_steps: list[dict] = []
    ext_films = extension.build_extension_films(catalogue, MIN_VOTE_COUNT, ext_steps)
    ext_outputs = {
        "view06_month.json": extension.build_view06(financial),
        "extension_films.json": ext_films,
        "view09_studios.json": extension.build_view09(financial),
    }
    print("Machine learning")
    ml_outputs, ml_meta = ml.build_ml(financial)
    new_sizes = {}
    for name, payload in {**ext_outputs, **ml_outputs}.items():
        new_sizes[name] = write_json(name, plain(payload))
        print(f"  wrote {name:<22} {new_sizes[name] / 1024:>7.1f} KB")

    meta = {
        "dataset": DATASET_CITATION,
        "build_timestamp": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "latest_release_date": catalogue["release_date"].max().date().isoformat(),
        "steps": STEPS,
        "film_sets": {
            "catalogue": {
                "films": len(catalogue),
                "used_by": ["view02", "view03"],
                "description": "Films with a valid release date, year in range, "
                "runtime above 0, at least one genre, and a title.",
            },
            "financial": {
                "films": len(financial),
                "used_by": ["view01", "view04", "view05"],
                "description": "Catalogue films that report both a budget and a "
                f"revenue above ${SUSPECT_THRESHOLD:,}, minus the excluded films.",
            },
        },
        "excluded_films": EXCLUDED_FILMS,
        "thresholds": {
            "suspect_money_threshold": SUSPECT_THRESHOLD,
            "min_vote_count": MIN_VOTE_COUNT,
            "year_min": YEAR_MIN,
            "year_max": YEAR_MAX,
            "rating_bin_width": RATING_BIN_WIDTH,
            "rating_band": list(RATING_BAND),
            "genre_top_n": GENRE_TOP_N,
            "genre_min_films_per_year": GENRE_MIN_FILMS_PER_YEAR,
            "ranking_top_n": RANKING_TOP_N,
        },
        "vote_count_survivors": {
            set_name: {
                str(minimum): int((frame["vote_count"] >= minimum).sum())
                for minimum in VOTE_COUNT_CANDIDATES
            }
            for set_name, frame in [("catalogue", catalogue), ("financial", financial)]
        },
        "rules": {
            "primary_genre": "A film's primary genre is the first genre TMDB lists for it.",
            "duplicates": "Duplicate ids differ only in popularity and vote_count; "
            "the copy with the most votes is kept.",
            "zero_money": "A budget or revenue of 0 means unreported, so those films "
            "are dropped from the financial set rather than treated as real zeros.",
            "genre_counting": "In view 03, a film with several genres counts once in "
            "each of them. A film with several genres outside the top "
            f"{GENRE_TOP_N} counts once in Other. share_of_year is a genre's share of "
            "all genre tags that year, so shares in a year sum to 1.",
            "inflation": "adjusted = nominal * (CPI base year / CPI release year), "
            "applied to budget and revenue.",
            "lifetime_gross": "Revenue is lifetime gross, which includes re-releases. "
            "Adjusting it by the original release year's CPI overstates older films "
            "that earned money in later re-releases.",
        },
        "cpi": {
            "series": CPI_SERIES,
            "description": "CPI for All Urban Consumers (CPI-U), U.S. city average, "
            "all items, not seasonally adjusted, annual average",
            "publisher": "US Bureau of Labor Statistics",
            "api": CPI_API_URL,
            "loaded_from": cpi_origin,
            "base_year": CPI_BASE_YEAR,
            "base_value": float(cpi[CPI_BASE_YEAR]),
            "base_year_reason": "Latest year whose annual average covers all 12 months; "
            "October 2025 was not collected due to the 2025 lapse in appropriations.",
        },
        "view03": view03_info | {"year_first": view03["year_first"],
                                 "year_last": view03["year_last"]},
        "outputs": {},
        "extension": extension.extension_meta(
            MIN_VOTE_COUNT, ext_steps,
            {"outputs": {n: {"bytes": new_sizes[n]} for n in ext_outputs}},
        ),
        "ml": ml_meta | {"outputs": {n: {"bytes": new_sizes[n]} for n in ml_outputs}},
    }

    outputs = {
        "view01_scatter.json": view01,
        "view02_ratings.json": view02,
        "view03_genres.json": view03,
        "view04_ranking.json": view04,
        "view05_films.json": view05,
    }
    for name, payload in outputs.items():
        size = write_json(name, payload)
        meta["outputs"][name] = {"bytes": size}
        print(f"  wrote {name:<22} {size / 1024:>7.1f} KB")
    size = write_json("meta.json", meta)
    print(f"  wrote {'meta.json':<22} {size / 1024:>7.1f} KB")

    print("\nTop 5 by nominal revenue:")
    for film in sorted(view04["films"], key=lambda f: f["rank_nominal"])[:5]:
        print(f"  {film['rank_nominal']:>2}. {film['title']} ({film['year']}): ${film['revenue']:,}")
    print(f"Top 5 by revenue adjusted to {CPI_BASE_YEAR} dollars:")
    for film in sorted(view04["films"], key=lambda f: f["rank_adjusted"])[:5]:
        print(f"  {film['rank_adjusted']:>2}. {film['title']} ({film['year']}): ${film['revenue_adj']:,}")


if __name__ == "__main__":
    main()
