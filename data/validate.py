"""Check the JSON files that build.py wrote. Plain asserts, no test framework.

Run from the repo root, after the build:

    python data/build.py && python data/validate.py

Exits non-zero on the first failed check. Thresholds are read back from meta.json so
this file never disagrees with build.py.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "web" / "public" / "data"

SIZE_BUDGETS = {
    "view01_scatter.json": 500 * 1024,
    "view02_ratings.json": 20 * 1024,
    "view03_genres.json": 200 * 1024,
    "view04_ranking.json": 20 * 1024,
    "view05_films.json": 1024 * 1024,
    "meta.json": 20 * 1024,
}

NEW_SIZE_BUDGETS = {
    "view06_month.json": 20 * 1024,
    "extension_films.json": 2 * 1024 * 1024,
    "view09_studios.json": 20 * 1024,
    "ml_revenue.json": 600 * 1024,
    "ml_drivers.json": 50 * 1024,
    "ml_hit.json": 100 * 1024,
    "ml_predictor.json": 300 * 1024,
}


def load(name: str):
    path = OUT_DIR / name
    assert path.exists(), f"{name} is missing; run data/build.py first"
    return json.loads(path.read_text(encoding="utf-8"))


def assert_no_nulls(value, where: str) -> None:
    """Walk the whole payload: no null and no NaN or infinity anywhere."""
    if value is None:
        raise AssertionError(f"null value at {where}")
    if isinstance(value, float):
        assert math.isfinite(value), f"non-finite number at {where}"
    elif isinstance(value, dict):
        for key, item in value.items():
            assert_no_nulls(item, f"{where}.{key}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            assert_no_nulls(item, f"{where}[{index}]")


def assert_columns(films: dict, expected: list[str], count: int, where: str) -> None:
    assert list(films) == expected, f"{where} columns are {list(films)}"
    lengths = {column: len(values) for column, values in films.items()}
    assert set(lengths.values()) == {count}, f"{where} column lengths differ: {lengths}"


def assert_codes(payload: dict, where: str) -> None:
    """A coded column holds valid indexes into payload["codes"][column], all used."""
    for column, values in payload["codes"].items():
        assert values == sorted(set(values)), f"{where} codes for {column} are not unique and sorted"
        used = set(payload["films"][column])
        assert used == set(range(len(values))), f"{where} {column} indexes do not match its codes"


def check_extension(meta: dict, v5: dict) -> None:
    """Checks for the extension views and the ML outputs."""
    new = {name: load(name) for name in NEW_SIZE_BUDGETS}
    for name, payload in new.items():
        assert_no_nulls(payload, name)
        size = (OUT_DIR / name).stat().st_size
        assert size < NEW_SIZE_BUDGETS[name], f"{name} is {size:,} bytes"
    financial_count = meta["film_sets"]["financial"]["films"]
    assert set(meta["extension"]["outputs"]) | set(meta["ml"]["outputs"]) == set(new)

    # View 06
    v6 = new["view06_month.json"]
    assert v6["count"] == financial_count and {"slope", "intercept", "r2"} <= set(v6)
    assert [m["month"] for m in v6["months"]] == list(range(1, 13))
    assert sum(m["count"] for m in v6["months"]) == financial_count
    for m in v6["months"]:
        assert 0 <= m["share_profitable"] <= 1
        assert 0 < m["relative_p25"] <= m["relative_median"] <= m["relative_p75"], m
    assert 0 < v6["overall_relative_median"], v6["overall_relative_median"]
    assert sum(m["revenue_adj_sum"] for m in v6["months"]) > sum(m["revenue_sum"] for m in v6["months"])

    # Extension films (views 07 and 08)
    ef = new["extension_films.json"]
    assert_columns(ef["films"], ["id", "title", "year", "genre", "runtime", "vote_average",
                                 "vote_count"], ef["count"], "extension_films.films")
    assert_codes(ef, "extension_films")
    assert ef["min_vote_count"] == meta["thresholds"]["min_vote_count"]
    assert ef["count"] == meta["vote_count_survivors"]["catalogue"][str(ef["min_vote_count"])]
    assert min(ef["films"]["vote_count"]) >= ef["min_vote_count"]
    assert len(set(ef["films"]["id"])) == ef["count"]
    assert -1 <= ef["pearson_runtime_rating"] <= 1 and -1 <= ef["spearman_logvotes_rating"] <= 1
    assert sum(b["n"] for b in ef["runtime_bins"]) == ef["count"], "runtime bins miss films"
    for b in ef["runtime_bins"]:
        assert b["thin"] == (b["n"] < ef["runtime_min_bin_n"]), b
        assert b["p25"] <= b["median"] <= b["p75"], b
    assert len(ef["top_voted"]) == meta["extension"]["thresholds"]["top_voted_n"]
    votes = [f["vote_count"] for f in ef["top_voted"]]
    assert votes == sorted(votes, reverse=True)

    # View 09
    v9 = new["view09_studios.json"]
    assert v9["count"] == financial_count and len(v9["studios"]) == 12
    credited = [s["revenue_adj_credited"] for s in v9["studios"]]
    assert credited == sorted(credited, reverse=True)
    assert sum(s["share_of_total_adj"] for s in v9["studios"]) <= 1
    assert "Unknown" not in [s["name"] for s in v9["studios"]]
    for row in v9["concentration"]:
        assert 0 < row["top5_share"] <= row["top10_share"] <= 1, row
    assert [r["decade"] for r in v9["concentration"]] == [1970, 1980, 1990, 2000, 2010, 2020]

    # ML: split counts match meta
    split = meta["ml"]["split"]
    assert split["train_count"] + split["test_count"] == financial_count
    rev = new["ml_revenue.json"]
    assert (rev["train_count"], rev["test_count"]) == (split["train_count"], split["test_count"])
    assert set(rev["metrics"]) == {"leaky_train", "leaky_test", "honest_train", "honest_test",
                                   "baseline_test"}
    for m in rev["metrics"].values():
        assert set(m) == {"r2", "mae_log", "median_abs_pct_error"} and m["mae_log"] >= 0
    mp, hp = rev["misleading_points"], rev["honest_points"]
    assert_columns(mp, ["id", "title", "year", "genre", "actual", "predicted"],
                   split["train_count"], "ml_revenue.misleading_points")
    assert_columns(hp, ["id", "title", "year", "genre", "actual", "predicted",
                        "predicted_leaky", "predicted_baseline"],
                   split["test_count"], "ml_revenue.honest_points")
    assert max(mp["year"]) <= split["train_last_year"] < min(hp["year"])
    assert set(mp["id"]) | set(hp["id"]) <= set(v5["films"]["id"])
    assert min(mp["predicted"]) > 0 and min(hp["predicted"]) > 0

    # ML drivers
    dr = new["ml_drivers.json"]
    for key, extra in [("importance_honest", set()), ("importance_leaky", {"votes"})]:
        fams = {r["family"] for r in dr[key]}
        assert fams == {"budget", "year", "month", "runtime", "genre", "studios"} | extra
        assert all(r["std"] >= 0 for r in dr[key])
    for key, curve in dr["partial_dependence"].items():
        assert len(curve["x"]) == len(curve["y"]) and min(curve["y"]) > 0, key
    assert len(dr["partial_dependence"]["budget"]["x"]) == 30
    assert dr["partial_dependence"]["month"]["x"] == list(range(1, 13))

    # ML hit
    hit = new["ml_hit.json"]
    assert (hit["train_count"], hit["test_count"]) == (split["train_count"], split["test_count"])
    for key in ["base_rate_train", "base_rate_test", "accuracy_test", "majority_accuracy_test",
                "roc_auc_test", "brier_test"]:
        assert 0 <= hit[key] <= 1, key
    assert hit["majority_accuracy_test"] >= 0.5
    assert sum(b["n"] for b in hit["calibration"]) == split["test_count"]
    for b in hit["calibration"]:
        assert 0 <= b["mean_predicted"] <= 1 and 0 <= b["observed_rate"] <= 1 and b["n"] > 0
    for f in hit["surprises"]["predicted_hit_but_flopped"]:
        assert f["prob_hit"] >= 0.5 and f["roi"] < 1 and 0 <= f["prob_hit"] <= 1
    for f in hit["surprises"]["predicted_flop_but_hit"]:
        assert f["prob_hit"] < 0.5 and f["roi"] >= hit["hit_roi"] and 0 <= f["prob_hit"] <= 1

    # ML predictor
    pr = new["ml_predictor.json"]
    sizes = [len(pr["axes"][k]) for k in pr["index_order"]]
    cells = math.prod(sizes)
    assert pr["cells"] == cells == 12 * 9 * 12 * 5 * 2
    for key in ["p10", "median", "p90", "hit_prob"]:
        assert len(pr[key]) == cells, key
    assert all(0 <= p <= 1 for p in pr["hit_prob"])
    assert all(a <= b <= c for a, b, c in zip(pr["p10"], pr["median"], pr["p90"]))
    assert pr["fixed"]["year"] == split["train_last_year"]


def main() -> None:
    meta = load("meta.json")
    views = {name: load(name) for name in SIZE_BUDGETS if name != "meta.json"}
    thresholds = meta["thresholds"]
    money_floor = thresholds["suspect_money_threshold"]
    year_min, year_max = thresholds["year_min"], thresholds["year_max"]
    financial_count = meta["film_sets"]["financial"]["films"]

    for name, payload in [("meta.json", meta), *views.items()]:
        assert_no_nulls(payload, name)

    # File sizes
    for name, budget in SIZE_BUDGETS.items():
        size = (OUT_DIR / name).stat().st_size
        assert size < budget, f"{name} is {size:,} bytes, budget {budget:,}"

    # Step log is consistent: each step starts where the previous one in its branch ended
    last_rows: dict[str, int] = {}
    for step in meta["steps"]:
        assert step["dropped"] == step["rows_before"] - step["rows_after"], step
        assert step["dropped"] >= 0, step
        branch = step["branch"]
        previous = last_rows.get(branch, last_rows.get("shared"))
        if previous is not None and step["step"] != "Raw rows":
            if branch == "financial" and branch not in last_rows:
                previous = meta["film_sets"]["catalogue"]["films"]
            assert step["rows_before"] == previous, f"step chain broken at {step}"
        last_rows[branch] = step["rows_after"]
    assert last_rows["catalogue"] == meta["film_sets"]["catalogue"]["films"]
    assert last_rows["financial"] == financial_count

    # Vote refresh: every Kaggle film was looked up, so both sources count votes alike
    refresh = meta["sources"]["votes_refresh"]
    assert refresh["not_fetched"] == 0, f"{refresh['not_fetched']} Kaggle films not fetched"
    assert refresh["refreshed"] + refresh["not_on_tmdb"] == refresh["kaggle_films"], refresh

    # View 01: scatter
    v1 = views["view01_scatter.json"]
    assert v1["count"] == financial_count
    assert_columns(
        v1["films"],
        ["id", "title", "year", "budget", "revenue", "budget_adj", "revenue_adj", "genre"],
        v1["count"], "view01.films",
    )
    films = v1["films"]
    assert min(films["budget"]) > money_floor and min(films["revenue"]) > money_floor
    assert min(films["year"]) >= year_min and max(films["year"]) <= year_max
    assert len(set(films["id"])) == v1["count"], "view01 has duplicate ids"
    assert_codes(v1, "view01")
    assert v1["cpi_base_year"] == meta["cpi"]["base_year"]
    assert -1 <= v1["stats"]["pearson_r_nominal"] <= 1
    assert -1 <= v1["stats"]["pearson_r_loglog"] <= 1
    assert -1 <= v1["stats"]["pearson_r_adjusted"] <= 1
    assert -1 <= v1["stats"]["pearson_r_loglog_adjusted"] <= 1
    lost_adjusted = sum(r < b for b, r in zip(films["budget_adj"], films["revenue_adj"]))
    assert lost_adjusted == v1["stats"]["films_lost_money"], "inflation changed who lost money"

    # View 02: ratings histogram
    v2 = views["view02_ratings.json"]
    assert len(v2["bin_edges"]) == len(v2["counts"]) + 1
    assert sum(v2["counts"]) == v2["count"], "histogram counts do not sum to count"
    assert v2["bin_edges"][0] == 0 and v2["bin_edges"][-1] == 10
    assert v2["min_vote_count"] == thresholds["min_vote_count"]
    rule = v2["bin_rule"]
    assert v2["bin_width"] == thresholds["rating_bin_width"]
    assert v2["bin_width"] >= rule["freedman_diaconis"] > v2["bin_width"] - rule["step"] - 1e-9, (
        "rating bin width is not Freedman-Diaconis rounded up to the step"
    )
    widths = {round(b - a, 6) for a, b in zip(v2["bin_edges"], v2["bin_edges"][1:])}
    assert widths == {v2["bin_width"]}, "rating bins are not all the same width"
    assert v2["count"] == meta["vote_count_survivors"]["catalogue"][str(v2["min_vote_count"])]
    stats = v2["stats"]
    assert stats["p5"] <= stats["median"] <= stats["p95"]
    assert 0 <= stats["share_in_band"] <= 1

    # View 03: genres over time
    v3 = views["view03_genres.json"]
    genres = v3["genres"]
    assert len(genres) == thresholds["genre_top_n"] + 1 and genres[-1] == "Other"
    assert len(set(genres)) == len(genres), "view03 genres are not unique"
    assert all(genre.strip() == genre and genre for genre in genres)
    years = list(range(v3["year_first"], v3["year_last"] + 1))
    assert v3["year_last"] < meta["view03"]["partial_year_excluded"]
    assert [row["year"] for row in v3["films_per_year"]] == years
    min_films = thresholds["genre_min_films_per_year"]
    assert all(row["films"] >= min_films for row in v3["films_per_year"])
    assert len(v3["rows"]) == len(years) * len(genres), "view03 grid is not complete"
    for year in years:
        rows = [row for row in v3["rows"] if row["year"] == year]
        assert [row["genre"] for row in rows] == genres
        total = sum(row["share_of_year"] for row in rows)
        assert abs(total - 1) < 0.002, f"view03 shares for {year} sum to {total}"

    # View 04: nominal vs adjusted ranking
    v4 = views["view04_ranking.json"]
    top_n = v4["top_n"]
    assert v4["cpi_base_year"] == meta["cpi"]["base_year"]
    nominal = [f["id"] for f in sorted(v4["films"], key=lambda f: f["rank_nominal"])[:top_n]]
    adjusted = [f["id"] for f in sorted(v4["films"], key=lambda f: f["rank_adjusted"])[:top_n]]
    assert nominal != adjusted, "nominal and adjusted orderings are identical"
    assert sorted(f["rank_nominal"] for f in v4["films"])[:top_n] == list(range(1, top_n + 1))
    assert sorted(f["rank_adjusted"] for f in v4["films"])[:top_n] == list(range(1, top_n + 1))
    for film in v4["films"]:
        assert film["revenue"] > money_floor and film["revenue_adj"] > money_floor
        assert year_min <= film["year"] <= year_max

    # View 05: user-defined success
    v5 = views["view05_films.json"]
    assert v5["count"] == financial_count
    assert_columns(
        v5["films"],
        ["id", "title", "year", "genre", "budget", "revenue", "revenue_adj",
         "profit", "roi", "vote_average", "vote_count"],
        v5["count"], "view05.films",
    )
    films5 = v5["films"]
    assert min(films5["budget"]) > money_floor and min(films5["revenue"]) > money_floor
    assert min(films5["year"]) >= year_min and max(films5["year"]) <= year_max
    assert all(0 <= rating <= 10 for rating in films5["vote_average"])
    ids5 = set(films5["id"])
    missing = [f["id"] for f in v4["films"] if f["id"] not in ids5]
    assert not missing, f"view04 ids not in view05: {missing}"
    assert ids5 == set(films["id"]), "views 01 and 05 hold different films"

    # Documented exclusions are really gone from every money view
    excluded = {film["id"] for film in meta["excluded_films"]}
    assert all(film["reason"] for film in meta["excluded_films"]), "exclusion without a reason"
    leaked = excluded & (ids5 | {f["id"] for f in v4["films"]})
    assert not leaked, f"excluded films present in money views: {leaked}"

    check_extension(meta, v5)

    print("All checks passed.\n")
    print(f"{'branch':<10} {'step':<52} {'rows after':>10} {'dropped':>9}")
    for step in meta["steps"]:
        print(f"{step['branch']:<10} {step['step']:<52} "
              f"{step['rows_after']:>10,} {step['dropped']:>9,}")
    print()
    for name, budget in {**SIZE_BUDGETS, **NEW_SIZE_BUDGETS}.items():
        size = (OUT_DIR / name).stat().st_size
        print(f"{name:<22} {size / 1024:>7.1f} KB  (budget {budget / 1024:,.0f} KB)")


if __name__ == "__main__":
    main()
