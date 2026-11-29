"""Offline machine learning on the financial set (scikit-learn). Nothing ships to the browser
except the JSON this module returns.

Setup shared by every model:
  - target: ln(revenue_adj)
  - time split: train = release year <= 2010, test = 2011 and later
  - "honest" features are known before release; "leaky" features add the vote count and
    average rating, which only exist after release
  - every model uses random_state 0, so rebuilds are identical
"""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import brier_score_loss, mean_absolute_error, r2_score, roc_auc_score

from extension import log_step, to_columns

SEED = 0
TRAIN_LAST_YEAR = 2010
GENRE_TOP_N = 8
MAJOR_STUDIO_N = 10
HIT_ROI = 2.0
FLOP_ROI = 1.0
IMPORTANCE_REPEATS = 10
SURPRISES_N = 10
CALIBRATION_BINS = 10
PD_BUDGET_POINTS = 30
PD_RUNTIME_POINTS = 25
PD_YEAR_POINTS = 25
PD_LOW_PCT, PD_HIGH_PCT = 2, 98
PRED_BUDGET_POINTS = 12
PRED_BUDGET_LOW_PCT, PRED_BUDGET_HIGH_PCT = 5, 95
PRED_RUNTIMES = [90, 105, 120, 135, 150]
PRED_MONEY_UNIT = 10_000  # predictor dollars are stored as multiples of this, to fit 300 KB
OTHER = "Other"

REG_PARAMS = {"max_iter": 300, "learning_rate": 0.05, "random_state": SEED}


# ---------------------------------------------------------------------------
# Features
# ---------------------------------------------------------------------------


def top_genres(train: pd.DataFrame) -> list[str]:
    """Top genres by number of training films carrying the tag (any position)."""
    counts = train["genre_list"].explode().value_counts()
    # Ties broken by name so the list repeats.
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [name for name, _ in ranked[:GENRE_TOP_N]]


def major_companies(train: pd.DataFrame) -> list[str]:
    """The 10 companies on the most training films. Computed on the training set only."""
    counts = train["company_list"].map(lambda names: list(dict.fromkeys(names))).explode()
    counts = counts.dropna().value_counts()
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [name for name, _ in ranked[:MAJOR_STUDIO_N]]


def feature_names(genres: list[str]) -> dict[str, list[str]]:
    """Column names and the feature families used for importance."""
    primary = [f"primary_{g}" for g in genres + [OTHER]]
    flags = [f"has_{g}" for g in genres]
    honest = ["log_budget", "year", "month", "runtime", *primary, *flags,
              "n_companies", "major_studio"]
    return {
        "honest": honest,
        "leaky": honest + ["log1p_votes", "vote_average"],
        "families_honest": {
            "budget": ["log_budget"], "year": ["year"], "month": ["month"],
            "runtime": ["runtime"], "genre": primary + flags,
            "studios": ["n_companies", "major_studio"],
        },
        "families_extra": {"votes": ["log1p_votes", "vote_average"]},
    }


def make_features(df: pd.DataFrame, genres: list[str], majors: list[str]) -> pd.DataFrame:
    """One row per film, columns as in feature_names(genres)['leaky']."""
    major_set = set(majors)
    out = pd.DataFrame(index=df.index)
    out["log_budget"] = np.log(df["budget_adj"].astype(float))
    out["year"] = df["year"].astype(float)
    out["month"] = df["release_date"].dt.month.astype(float)
    out["runtime"] = df["runtime"].astype(float)
    for g in genres:
        out[f"primary_{g}"] = (df["genre"] == g).astype(float)
    out[f"primary_{OTHER}"] = (~df["genre"].isin(genres)).astype(float)
    for g in genres:
        out[f"has_{g}"] = df["genre_list"].map(lambda names, g=g: float(g in names))
    out["n_companies"] = df["company_list"].map(lambda c: len(set(c))).astype(float)
    out["major_studio"] = df["company_list"].map(lambda c: float(bool(major_set & set(c))))
    out["log1p_votes"] = np.log1p(df["vote_count"].astype(float))
    out["vote_average"] = df["vote_average"].astype(float)
    return out


# ---------------------------------------------------------------------------
# Metrics
# ---------------------------------------------------------------------------


def regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    return {
        "r2": round(float(r2_score(y_true, y_pred)), 4),
        "mae_log": round(float(mean_absolute_error(y_true, y_pred)), 4),
        "median_abs_pct_error": round(float(np.median(np.abs(np.exp(y_pred - y_true) - 1))), 4),
    }


def dollars(log_values: np.ndarray) -> list[int]:
    return [int(round(v)) for v in np.exp(log_values)]


def points(df: pd.DataFrame, predictions: dict[str, np.ndarray]) -> dict:
    """Columnar per-film output: actual and predicted revenue_adj in dollars."""
    frame = df[["id", "title", "year", "genre", "revenue_adj"]].rename(
        columns={"revenue_adj": "actual"}
    )
    out = to_columns(frame, list(frame.columns))
    for name, values in predictions.items():
        out[name] = dollars(values)
    return out


# ---------------------------------------------------------------------------
# Importance and partial dependence
# ---------------------------------------------------------------------------


def grouped_importance(model, X: pd.DataFrame, y: np.ndarray,
                       families: dict[str, list[str]]) -> list[dict]:
    """Permutation importance by feature family.

    All columns of a family are shuffled with the same row order, so a family such as
    genre is broken as a whole. Value = drop in r2 on the test set, over 10 repeats.
    """
    base = r2_score(y, model.predict(X))
    rng = np.random.RandomState(SEED)
    rows = []
    for family, columns in families.items():
        drops = []
        for _ in range(IMPORTANCE_REPEATS):
            shuffled = X.copy()
            order = rng.permutation(len(X))
            shuffled[columns] = X[columns].to_numpy()[order]
            drops.append(base - r2_score(y, model.predict(shuffled)))
        rows.append({"family": family, "mean": round(float(np.mean(drops)), 4),
                     "std": round(float(np.std(drops)), 4)})
    return sorted(rows, key=lambda r: -r["mean"])


def averaged(model, X: pd.DataFrame, setter, grid: list) -> list[int]:
    """Mean log prediction over X with one setting applied to every row, as dollars."""
    out = []
    for value in grid:
        changed = X.copy()
        setter(changed, value)
        out.append(float(model.predict(changed).mean()))
    return dollars(np.array(out))


def partial_dependence(model, X: pd.DataFrame, genres: list[str]) -> dict:
    """Manual partial dependence of the honest model, averaged over the training set."""
    budget_adj = np.exp(X["log_budget"])
    budgets = np.geomspace(
        np.percentile(budget_adj, PD_LOW_PCT), np.percentile(budget_adj, PD_HIGH_PCT),
        PD_BUDGET_POINTS,
    )
    runtimes = np.linspace(
        np.percentile(X["runtime"], PD_LOW_PCT), np.percentile(X["runtime"], PD_HIGH_PCT),
        PD_RUNTIME_POINTS,
    ).round(1)
    years = np.linspace(X["year"].min(), X["year"].max(), PD_YEAR_POINTS).round(1)
    months = list(range(1, 13))
    primaries = [f"primary_{g}" for g in genres + [OTHER]]

    def set_genre(frame: pd.DataFrame, genre: str) -> None:
        frame[primaries] = 0.0
        frame[f"primary_{genre}"] = 1.0
        if genre in genres:  # keep the all-genre flag in line with the primary genre
            frame[f"has_{genre}"] = 1.0

    return {
        "budget": {"x": [int(round(b)) for b in budgets],
                   "y": averaged(model, X, lambda f, v: f.__setitem__("log_budget", np.log(v)),
                                 list(budgets))},
        "month": {"x": months,
                  "y": averaged(model, X, lambda f, v: f.__setitem__("month", float(v)), months)},
        "runtime": {"x": [float(r) for r in runtimes],
                    "y": averaged(model, X, lambda f, v: f.__setitem__("runtime", v),
                                  list(runtimes))},
        "year": {"x": [float(y) for y in years],
                 "y": averaged(model, X, lambda f, v: f.__setitem__("year", v), list(years))},
        "genre": {"x": genres + [OTHER], "y": averaged(model, X, set_genre, genres + [OTHER])},
    }


# ---------------------------------------------------------------------------
# Classifier
# ---------------------------------------------------------------------------


def calibration(prob: np.ndarray, hit: np.ndarray) -> list[dict]:
    """10 equal-width bins on predicted probability (the last includes 1.0); empty ones omitted."""
    index = np.minimum((prob * CALIBRATION_BINS).astype(int), CALIBRATION_BINS - 1)
    rows = []
    for b in range(CALIBRATION_BINS):
        mask = index == b
        if mask.any():
            rows.append({"bin_lo": round(b / CALIBRATION_BINS, 1),
                         "bin_hi": round((b + 1) / CALIBRATION_BINS, 1),
                         "mean_predicted": round(float(prob[mask].mean()), 3),
                         "observed_rate": round(float(hit[mask].mean()), 3),
                         "n": int(mask.sum())})
    return rows


def surprise_rows(df: pd.DataFrame, prob: np.ndarray) -> list[dict]:
    frame = df[["id", "title", "year", "genre", "roi", "budget_adj", "revenue_adj"]].copy()
    frame["prob_hit"] = np.round(prob, 3)
    return frame[["id", "title", "year", "genre", "prob_hit", "roi", "budget_adj",
                  "revenue_adj"]].to_dict("records")


def build_hit(test: pd.DataFrame, y_hit_train: np.ndarray, y_hit_test: np.ndarray,
              clf, X_test: pd.DataFrame) -> dict:
    prob = clf.predict_proba(X_test)[:, 1]
    predicted = prob >= 0.5
    majority = float(max(y_hit_test.mean(), 1 - y_hit_test.mean()))

    # Predicted hit that lost money, most confident first; predicted flop that was a hit,
    # least confident first. Ties broken by id.
    ordered = test.assign(_p=prob).sort_values(["_p", "id"], ascending=[False, True])
    false_hits = ordered[(ordered["_p"] >= 0.5) & (ordered["roi"] < FLOP_ROI)].head(SURPRISES_N)
    ordered = ordered.sort_values(["_p", "id"], ascending=[True, True])
    missed = ordered[(ordered["_p"] < 0.5) & (ordered["roi"] >= HIT_ROI)].head(SURPRISES_N)

    return {
        "hit_roi": HIT_ROI,
        "base_rate_train": round(float(y_hit_train.mean()), 4),
        "base_rate_test": round(float(y_hit_test.mean()), 4),
        "accuracy_test": round(float((predicted == y_hit_test).mean()), 4),
        "majority_accuracy_test": round(majority, 4),
        "roc_auc_test": round(float(roc_auc_score(y_hit_test, prob)), 4),
        "brier_test": round(float(brier_score_loss(y_hit_test, prob)), 4),
        "calibration": calibration(prob, y_hit_test),
        "surprises": {
            "predicted_hit_but_flopped": surprise_rows(false_hits, false_hits["_p"].to_numpy()),
            "predicted_flop_but_hit": surprise_rows(missed, missed["_p"].to_numpy()),
        },
    }


# ---------------------------------------------------------------------------
# Predictor grid ("try a film")
# ---------------------------------------------------------------------------


def build_predictor(X_train: pd.DataFrame, genres: list[str], reg, clf,
                    q10, q90, names: list[str]) -> tuple[dict, dict]:
    budget_adj = np.exp(X_train["log_budget"])
    budgets = np.geomspace(
        np.percentile(budget_adj, PRED_BUDGET_LOW_PCT),
        np.percentile(budget_adj, PRED_BUDGET_HIGH_PCT), PRED_BUDGET_POINTS,
    )
    budgets = [int(round(b)) for b in budgets]
    genre_axis = genres + [OTHER]
    months = list(range(1, 13))
    majors = [0, 1]

    # Flat grid, index order: budget, genre, month, runtime, major_studio (last varies fastest).
    grid = np.array(
        [(b, g, m, r, s) for b in range(len(budgets)) for g in range(len(genre_axis))
         for m in range(12) for r in range(len(PRED_RUNTIMES)) for s in majors]
    )
    frame = pd.DataFrame(0.0, index=range(len(grid)), columns=names)
    frame["log_budget"] = np.log(np.array(budgets, dtype=float))[grid[:, 0]]
    frame["year"] = float(TRAIN_LAST_YEAR)
    frame["month"] = grid[:, 2] + 1.0
    frame["runtime"] = np.array(PRED_RUNTIMES, dtype=float)[grid[:, 3]]
    frame["n_companies"] = float(X_train["n_companies"].median())
    frame["major_studio"] = grid[:, 4].astype(float)
    for gi, genre in enumerate(genre_axis):
        on = grid[:, 1] == gi
        frame.loc[on, f"primary_{genre}"] = 1.0
        if genre in genres:  # all-genre flags: just the primary genre
            frame.loc[on, f"has_{genre}"] = 1.0

    stack = np.column_stack([q10.predict(frame), reg.predict(frame), q90.predict(frame)])
    # Independent quantile models can cross; sort each cell so p10 <= median <= p90.
    crossings = int((np.diff(stack, axis=1) < 0).any(axis=1).sum())
    stack = np.sort(stack, axis=1)
    unit = PRED_MONEY_UNIT
    money = lambda col: [int(round(v / unit)) for v in np.exp(stack[:, col])]
    payload = {
        "index_order": ["budget", "genre", "month", "runtime", "major_studio"],
        "axes": {"budget": budgets, "genre": genre_axis, "month": months,
                 "runtime": PRED_RUNTIMES, "major_studio": majors},
        "fixed": {"year": TRAIN_LAST_YEAR,
                  "n_companies": float(X_train["n_companies"].median())},
        "money_unit": unit,
        "cells": len(grid),
        "p10": money(0),
        "median": money(1),
        "p90": money(2),
        "hit_prob": [round(float(p), 3) for p in clf.predict_proba(frame)[:, 1]],
    }
    return payload, {"quantile_crossings_fixed": crossings}


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------


def build_ml(fin: pd.DataFrame) -> tuple[dict[str, dict], dict]:
    """Return ({filename: payload}, meta["ml"])."""
    steps: list[dict] = []
    fin = fin.sort_values("id").reset_index(drop=True)
    train = fin[fin["year"] <= TRAIN_LAST_YEAR]
    test = fin[fin["year"] > TRAIN_LAST_YEAR]
    log_step(steps, f"ML train set (release year <= {TRAIN_LAST_YEAR})", len(fin), len(train))
    log_step(steps, f"ML test set (release year > {TRAIN_LAST_YEAR})", len(fin), len(test))

    genres = top_genres(train)
    majors = major_companies(train)
    names = feature_names(genres)
    honest_cols, leaky_cols = names["honest"], names["leaky"]
    features = make_features(fin, genres, majors)
    Xtr, Xte = features.loc[train.index], features.loc[test.index]
    ytr = np.log(train["revenue_adj"].to_numpy(dtype=float))
    yte = np.log(test["revenue_adj"].to_numpy(dtype=float))

    honest = HistGradientBoostingRegressor(**REG_PARAMS).fit(Xtr[honest_cols], ytr)
    leaky = HistGradientBoostingRegressor(**REG_PARAMS).fit(Xtr[leaky_cols], ytr)
    baseline = LinearRegression().fit(Xtr[["log_budget"]], ytr)

    p = {
        "leaky_train": leaky.predict(Xtr[leaky_cols]), "leaky_test": leaky.predict(Xte[leaky_cols]),
        "honest_train": honest.predict(Xtr[honest_cols]),
        "honest_test": honest.predict(Xte[honest_cols]),
        "baseline_test": baseline.predict(Xte[["log_budget"]]),
    }
    targets = {"leaky_train": ytr, "honest_train": ytr}
    metrics = {k: regression_metrics(targets.get(k, yte), v) for k, v in p.items()}

    revenue = {
        "train_count": len(train), "test_count": len(test), "metrics": metrics,
        "misleading_points": points(train, {"predicted": p["leaky_train"]}),
        "honest_points": points(
            test, {"predicted": p["honest_test"], "predicted_leaky": p["leaky_test"],
                   "predicted_baseline": p["baseline_test"]}),
    }

    families_honest = names["families_honest"]
    families_leaky = {**families_honest, **names["families_extra"]}
    drivers = {
        "importance_honest": grouped_importance(honest, Xte[honest_cols], yte, families_honest),
        "importance_leaky": grouped_importance(leaky, Xte[leaky_cols], yte, families_leaky),
        "partial_dependence": partial_dependence(honest, Xtr[honest_cols], genres),
    }

    # Classifier: hit = roi >= 2, honest features, same split.
    hit_train = (train["roi"] >= HIT_ROI).to_numpy()
    hit_test = (test["roi"] >= HIT_ROI).to_numpy()
    clf = HistGradientBoostingClassifier(random_state=SEED).fit(Xtr[honest_cols], hit_train)
    hit = build_hit(test, hit_train, hit_test, clf, Xte[honest_cols])
    hit = {"train_count": len(train), "test_count": len(test), **hit}

    q10 = HistGradientBoostingRegressor(loss="quantile", quantile=0.1, **REG_PARAMS)
    q90 = HistGradientBoostingRegressor(loss="quantile", quantile=0.9, **REG_PARAMS)
    q10.fit(Xtr[honest_cols], ytr)
    q90.fit(Xtr[honest_cols], ytr)
    predictor, predictor_info = build_predictor(
        Xtr[honest_cols], genres, honest, clf, q10, q90, honest_cols)

    meta = {
        "steps": steps,
        "split": {"train_last_year": TRAIN_LAST_YEAR, "train_count": len(train),
                  "test_count": len(test), "test_first_year": int(test["year"].min()),
                  "test_last_year": int(test["year"].max()),
                  "rule": "Time-based: train on films released up to and including "
                  f"{TRAIN_LAST_YEAR}, test on 2011 and later. The test set is never used "
                  "for fitting, genre or studio lists."},
        "seed": SEED,
        "target": "ln(revenue_adj)",
        "models": {
            "regressor": {"type": "HistGradientBoostingRegressor", **REG_PARAMS},
            "classifier": {"type": "HistGradientBoostingClassifier", "random_state": SEED,
                           "label": f"hit = roi >= {HIT_ROI:g}"},
            "quantiles": {"type": "HistGradientBoostingRegressor", "loss": "quantile",
                          "quantiles": [0.1, 0.9], **REG_PARAMS},
            "baseline": {"type": "LinearRegression", "features": ["log_budget"]},
        },
        "features": {
            "honest": honest_cols, "leaky": leaky_cols,
            "top_genres": genres, "major_companies": majors,
            "definition": "Honest features are known before release. Leaky features add "
            "log1p(vote_count) and vote_average, which only exist after release.",
            "major_studio": f"1 if the film lists any of the {MAJOR_STUDIO_N} companies with "
            "the most films in the training set, else 0.",
            "genre": "primary_* is a one-hot of the first listed genre (top "
            f"{GENRE_TOP_N} training genres, else Other); has_* flags every listed genre "
            f"among the top {GENRE_TOP_N}.",
        },
        "importance": {
            "method": "Permutation importance, own implementation so a family's columns "
            "are shuffled jointly (same row order). Value is the drop in test r2, mean and "
            f"std over {IMPORTANCE_REPEATS} repeats, RandomState({SEED}).",
        },
        "partial_dependence": "Manual averaging over the training set: one setting is "
        "applied to every training film, the log predictions are averaged, then "
        "exponentiated to dollars. Genre sets the primary one-hot and that genre's flag; "
        "other flags stay as observed.",
        "hit": {"threshold_roi": HIT_ROI, "flop_roi": FLOP_ROI,
                "probability_threshold": 0.5, "calibration_bins": CALIBRATION_BINS,
                "surprises_n": SURPRISES_N},
        "predictor": {
            "fixed_year": TRAIN_LAST_YEAR,
            "year_note": "Tree models cannot extrapolate past the years they were trained "
            f"on, so year is fixed at {TRAIN_LAST_YEAR}, the last training year. Predictions "
            "are in 2024 dollars for a film released that year.",
            "genre_rule": "Genre flags are just the primary genre. Other = no top genre.",
            "company_count": "Training median.",
            "money_unit": PRED_MONEY_UNIT,
            "money_note": f"p10, median and p90 are stored as multiples of ${PRED_MONEY_UNIT:,} "
            "to keep the file under 300 KB.",
            "quantiles": "p10 and p90 come from separate quantile models. Where the three "
            "values crossed, each cell was sorted so p10 <= median <= p90.",
            **predictor_info,
        },
    }
    return {"ml_revenue.json": revenue, "ml_drivers.json": drivers, "ml_hit.json": hit,
            "ml_predictor.json": predictor}, meta
