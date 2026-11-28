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

    print("All checks passed.\n")
    print(f"{'branch':<10} {'step':<52} {'rows after':>10} {'dropped':>9}")
    for step in meta["steps"]:
        print(f"{step['branch']:<10} {step['step']:<52} "
              f"{step['rows_after']:>10,} {step['dropped']:>9,}")
    print()
    for name in SIZE_BUDGETS:
        size = (OUT_DIR / name).stat().st_size
        print(f"{name:<22} {size / 1024:>7.1f} KB  (budget {SIZE_BUDGETS[name] / 1024:,.0f} KB)")


if __name__ == "__main__":
    main()
