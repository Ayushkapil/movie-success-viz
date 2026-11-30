"""Extension views (non-ML): month of release, runtime and rating, studio concentration.

Called from build.py. These functions only compute payloads; build.py writes the files.
Row counts of every new filter go into a step list (same shape as build.py's STEPS) that
build.py saves under meta.json "extension", so the existing "steps" log is untouched.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

RUNTIME_BIN_START = 60
RUNTIME_BIN_END = 210
RUNTIME_BIN_WIDTH = 10
RUNTIME_MIN_BIN_N = 30

TOP_VOTED_N = 25
STUDIO_TOP_N = 12
UNKNOWN_STUDIO = "Unknown"
DECADES = [1970, 1980, 1990, 2000, 2010, 2020]
CONCENTRATION_TOPS = [5, 10]


def log_step(steps: list[dict], name: str, rows_before: int, rows_after: int) -> None:
    """Same record as build.log_step, kept in a separate list for the extension meta."""
    steps.append(
        {"step": name, "rows_before": rows_before, "rows_after": rows_after,
         "dropped": rows_before - rows_after}
    )
    print(f"  [extension] {name:<52} {rows_after:>7,} rows  (-{rows_before - rows_after:,})")


def to_columns(df: pd.DataFrame, columns: list[str]) -> dict[str, list]:
    """Columnar layout, same as build.to_columns."""
    return {column: df[column].tolist() for column in columns}


def code_column(columns: dict[str, list], name: str) -> list[str]:
    """Replace a repeated text column with indexes into a sorted list of its values.

    The genre names repeat on every film, so they cost far more bytes than an index.
    Returns the list; the web loader maps the indexes back to names.
    """
    values = sorted(set(columns[name]))
    index = {value: i for i, value in enumerate(values)}
    columns[name] = [index[value] for value in columns[name]]
    return values


def coded_films(df: pd.DataFrame, columns: list[str]) -> dict:
    """{"films": columns with genre as indexes, "codes": {"genre": names}}."""
    films = to_columns(df, columns)
    return {"films": films, "codes": {"genre": code_column(films, "genre")}}


# ---------------------------------------------------------------------------
# View 06: release month
# ---------------------------------------------------------------------------


def build_view06(fin: pd.DataFrame) -> dict:
    month = fin["release_date"].dt.month
    log_budget = np.log(fin["budget_adj"].to_numpy(dtype=float))
    log_revenue = np.log(fin["revenue_adj"].to_numpy(dtype=float))

    # Least squares fit on all films: how much revenue the budget alone predicts.
    slope, intercept = np.polyfit(log_budget, log_revenue, 1)
    fitted = slope * log_budget + intercept
    ss_res = float(((log_revenue - fitted) ** 2).sum())
    ss_tot = float(((log_revenue - log_revenue.mean()) ** 2).sum())
    r2 = 1 - ss_res / ss_tot

    # exp(residual) = revenue relative to what the budget predicts (1.0 = as expected).
    relative = pd.Series(np.exp(log_revenue - fitted), index=fin.index)

    rows = []
    for m in range(1, 13):
        films = fin[month == m]
        rel = relative[films.index]
        rows.append(
            {
                "month": m,
                "count": len(films),
                "revenue_sum": int(films["revenue"].sum()),
                "revenue_adj_sum": int(films["revenue_adj"].sum()),
                "median_revenue_adj": int(round(films["revenue_adj"].median())),
                "share_profitable": round(float((films["revenue"] > films["budget"]).mean()), 4),
                "relative_median": round(float(rel.median()), 3),
                "relative_p25": round(float(rel.quantile(0.25)), 3),
                "relative_p75": round(float(rel.quantile(0.75)), 3),
            }
        )
    return {
        "count": len(fin),
        "slope": round(float(slope), 4),
        "intercept": round(float(intercept), 4),
        "r2": round(float(r2), 4),
        # The fit is pulled down by a long tail of flops, so the typical film lands above
        # 1.0. Months are compared against this all-films median, not against 1.0.
        "overall_relative_median": round(float(relative.median()), 3),
        "months": rows,
    }


# ---------------------------------------------------------------------------
# Views 07 and 08: runtime and rating, votes and rating (one shared film set)
# ---------------------------------------------------------------------------


def runtime_bins(films: pd.DataFrame) -> list[dict]:
    """10-minute bins from 60 to 210. The first bin is open below, the last open above."""
    edges = list(range(RUNTIME_BIN_START, RUNTIME_BIN_END + 1, RUNTIME_BIN_WIDTH))
    runtime = films["runtime"].to_numpy(dtype=float)
    bins = []
    for index, (lo, hi) in enumerate(zip(edges[:-1], edges[1:])):
        first, last = index == 0, index == len(edges) - 2
        if first:
            mask = runtime < hi
        elif last:
            mask = runtime >= lo
        else:
            mask = (runtime >= lo) & (runtime < hi)
        ratings = films.loc[mask, "vote_average"]
        bins.append(
            {
                "lo": lo,
                "hi": hi,
                "open_low": first,
                "open_high": last,
                "n": int(mask.sum()),
                "mean": round(float(ratings.mean()), 2),
                "median": round(float(ratings.median()), 2),
                "p25": round(float(ratings.quantile(0.25)), 2),
                "p75": round(float(ratings.quantile(0.75)), 2),
                "thin": bool(mask.sum() < RUNTIME_MIN_BIN_N),
            }
        )
    return bins


def build_extension_films(catalogue: pd.DataFrame, min_votes: int, steps: list[dict]) -> dict:
    films = catalogue[catalogue["vote_count"] >= min_votes].copy()
    log_step(steps, f"Catalogue films with at least {min_votes} votes", len(catalogue), len(films))
    films["vote_average"] = films["vote_average"].round(1)
    films = films.sort_values("id")

    pearson = float(np.corrcoef(films["runtime"], films["vote_average"])[0, 1])
    # Spearman = Pearson on ranks.
    log_votes = np.log10(films["vote_count"].astype(float))
    spearman = float(log_votes.rank().corr(films["vote_average"].rank()))

    # Rank 1 = highest rating; ties share the lowest rank.
    films["rating_rank"] = films["vote_average"].rank(ascending=False, method="min").astype(int)
    top = films.sort_values(["vote_count", "id"], ascending=[False, True]).head(TOP_VOTED_N)

    return {
        "count": len(films),
        "min_vote_count": min_votes,
        "runtime_min_bin_n": RUNTIME_MIN_BIN_N,
        "pearson_runtime_rating": round(pearson, 4),
        "spearman_logvotes_rating": round(spearman, 4),
        "runtime_bins": runtime_bins(films),
        "top_voted": top[["id", "title", "year", "vote_count", "vote_average", "rating_rank"]]
        .to_dict("records"),
        **coded_films(
            films, ["id", "title", "year", "genre", "runtime", "vote_average", "vote_count"]
        ),
    }


# ---------------------------------------------------------------------------
# View 09: studios, revenue split equally among a film's companies
# ---------------------------------------------------------------------------


def credit_table(fin: pd.DataFrame) -> pd.DataFrame:
    """One row per (film, company) with that company's equal share of the film's revenue."""
    rows = []
    for film in fin.itertuples():
        # Repeats of one company within a film are listed once.
        companies = list(dict.fromkeys(film.company_list)) or [UNKNOWN_STUDIO]
        for company in companies:
            rows.append(
                (film.id, film.year, company, film.revenue / len(companies),
                 film.revenue_adj / len(companies), film.revenue_adj)
            )
    return pd.DataFrame(
        rows, columns=["id", "year", "company", "revenue", "revenue_adj", "film_revenue_adj"]
    )


def concentration_by_decade(credits: pd.DataFrame) -> list[dict]:
    rows = []
    for start in DECADES:
        decade = credits[(credits["year"] >= start) & (credits["year"] < start + 10)]
        total = decade["revenue_adj"].sum()
        by_company = (
            decade[decade["company"] != UNKNOWN_STUDIO]
            .groupby("company")["revenue_adj"].sum().sort_values(ascending=False)
        )
        row = {"decade": start, "films": int(decade["id"].nunique()),
               "partial": start == DECADES[-1]}
        for n in CONCENTRATION_TOPS:
            row[f"top{n}_share"] = round(float(by_company.head(n).sum() / total), 4)
        rows.append(row)
    return rows


def build_view09(fin: pd.DataFrame) -> dict:
    credits = credit_table(fin)
    total_adj = credits["revenue_adj"].sum()
    unknown = credits[credits["company"] == UNKNOWN_STUDIO]

    named = credits[credits["company"] != UNKNOWN_STUDIO]
    grouped = named.groupby("company").agg(
        films=("id", "nunique"),
        revenue=("revenue", "sum"),
        revenue_adj=("revenue_adj", "sum"),
        median_film=("film_revenue_adj", "median"),
    )
    # Ties broken by name so rebuilds repeat.
    grouped = grouped.reset_index().sort_values(
        ["revenue_adj", "company"], ascending=[False, True]
    ).head(STUDIO_TOP_N)

    studios = [
        {
            "name": row.company,
            "films": int(row.films),
            "revenue_credited": int(round(row.revenue)),
            "revenue_adj_credited": int(round(row.revenue_adj)),
            "share_of_total_adj": round(float(row.revenue_adj / total_adj), 4),
            "median_revenue_adj_per_film": int(round(row.median_film)),
        }
        for row in grouped.itertuples()
    ]
    return {
        "count": len(fin),
        "unknown_films": int(unknown["id"].nunique()),
        "unknown_share_of_total_adj": round(float(unknown["revenue_adj"].sum() / total_adj), 4),
        "total_revenue_adj": int(round(total_adj)),
        "studios": studios,
        "concentration": concentration_by_decade(credits),
    }


def extension_meta(min_votes: int, steps: list[dict], extra: dict) -> dict:
    """Thresholds and rules for meta.json under "extension"."""
    return {
        "steps": steps,
        "thresholds": {
            "extension_films_min_vote_count": min_votes,
            "runtime_bin_start": RUNTIME_BIN_START,
            "runtime_bin_end": RUNTIME_BIN_END,
            "runtime_bin_width": RUNTIME_BIN_WIDTH,
            "runtime_min_bin_n": RUNTIME_MIN_BIN_N,
            "top_voted_n": TOP_VOTED_N,
            "studio_top_n": STUDIO_TOP_N,
            "concentration_decades": DECADES,
            "concentration_tops": CONCENTRATION_TOPS,
        },
        "rules": {
            "month_fit": "view06: least squares of ln(revenue_adj) on ln(budget_adj) over all "
            "financial films. relative_* is exp(residual): revenue relative to what the "
            "budget predicts, 1.0 = on the fit line. Because a long tail of flops pulls the fit "
            "down, the median film sits above 1.0; overall_relative_median is that all-films "
            "median, and months are compared against it.",
            "month_revenue_sum": "revenue_sum is nominal dollars (the total as often published); "
            "revenue_adj_sum is CPI-adjusted.",
            "runtime_bins": "10-minute bins from 60 to 210. The first bin (lo 60) is open "
            "below and holds every film under 70 minutes; the last (lo 200) is open above "
            "and holds every film of 200 minutes or more. Bins with fewer than "
            f"{RUNTIME_MIN_BIN_N} films are flagged thin.",
            "spearman": "Spearman r of log10(vote_count) vs vote_average, computed as the "
            "Pearson correlation of ranks.",
            "top_voted_rank": "rating_rank is the film's rank by vote_average among the "
            "extension film set, 1 = highest, ties share the lowest rank.",
            "studio_split": "Each film's revenue (nominal and adjusted) is split equally "
            "among its listed production companies (a company repeated within one film "
            "counts once). Films with no company are credited to Unknown, which is "
            "reported separately and left out of the top 12 and the top 5/10 concentration. "
            "share_of_total_adj and the decade shares divide by all revenue including "
            "Unknown. median_revenue_adj_per_film is the median of the full (unsplit) "
            "adjusted revenue of the company's films. The last decade is partial "
            "(the data ends partway through it).",
        },
        **extra,
    }
