"""Refresh vote counts and ratings of the Kaggle films from the TMDB API.

The Kaggle snapshot counted votes in 2017; the TMDB API films (2017 on) carry votes counted
when they were fetched. Ranked by votes, the recent films won just by having more time
on the counter. This script reads today's vote_count and vote_average for every Kaggle
film id, so build.py can put both sources on the same footing.

Writes data/raw/tmdb_votes.csv: id, vote_count, vote_average, found, fetched_at. found is
False for ids TMDB no longer has (removed or merged films); build.py keeps their Kaggle
values and counts them.

Progress is appended to data/raw/tmdb/votes.jsonl as it goes, so a stopped run resumes
where it left off. Rows older than --max-age-days are fetched again.

Authentication and terms: as fetch_tmdb.py (token in TMDB_API_KEY, never printed or
written; data/raw/ is git ignored; refresh or delete within 6 months).

Usage, from the repo root:
    python data/fetch_votes.py               # every Kaggle film id
    python data/fetch_votes.py --limit 200   # small sample to check it works
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone

import pandas as pd

from fetch_tmdb import CACHE, RAW, Tmdb, now_iso

KAGGLE_CSV = RAW / "movies_metadata.csv"
PROGRESS = CACHE / "votes.jsonl"
OUT_CSV = RAW / "tmdb_votes.csv"
FIELDS = ["id", "vote_count", "vote_average", "found", "fetched_at"]


def kaggle_ids() -> list[int]:
    ids = pd.to_numeric(pd.read_csv(KAGGLE_CSV, usecols=["id"], dtype=str)["id"], errors="coerce")
    return sorted(set(ids.dropna().astype(int)))


def load_progress(max_age_days: float) -> dict[int, dict]:
    """Rows already fetched and still fresh, by id. Later lines win."""
    done: dict[int, dict] = {}
    if not PROGRESS.exists():
        return done
    now = datetime.now(timezone.utc)
    for line in PROGRESS.read_text().splitlines():
        row = json.loads(line)
        age = (now - datetime.fromisoformat(row["fetched_at"])).total_seconds()
        if age < max_age_days * 86400:
            done[row["id"]] = row
    return done


def fetch_votes(api: Tmdb, film_id: int) -> dict:
    data = api.get(f"/movie/{film_id}", missing_ok=True)
    if data is None:
        return {"id": film_id, "vote_count": None, "vote_average": None, "found": False,
                "fetched_at": now_iso()}
    return {"id": film_id, "vote_count": data.get("vote_count"),
            "vote_average": data.get("vote_average"), "found": True, "fetched_at": now_iso()}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--limit", type=int, default=None, help="fetch only the first N ids")
    parser.add_argument("--max-age-days", type=float, default=30, help="refetch rows older than this")
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()

    token = os.environ.get("TMDB_API_KEY", "").strip()
    if not token:
        sys.exit("Set TMDB_API_KEY to your TMDB API Read Access Token first.")
    api = Tmdb(token)
    CACHE.mkdir(parents=True, exist_ok=True)

    ids = kaggle_ids()[: args.limit]
    done = load_progress(args.max_age_days)
    todo = [i for i in ids if i not in done]
    print(f"  {len(ids):,} Kaggle ids, {len(ids) - len(todo):,} already fresh, {len(todo):,} to fetch")

    lock = threading.Lock()
    with PROGRESS.open("a", encoding="utf-8") as log, ThreadPoolExecutor(args.workers) as pool:
        futures = [pool.submit(fetch_votes, api, i) for i in todo]
        for count, future in enumerate(as_completed(futures), 1):
            row = future.result()
            with lock:
                log.write(json.dumps(row) + "\n")
                done[row["id"]] = row
            if count % 1000 == 0 or count == len(futures):
                log.flush()
                print(f"  votes {count:,} / {len(futures):,}", flush=True)

    rows = [done[i] for i in ids if i in done]
    with OUT_CSV.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    missing = sum(1 for r in rows if not r["found"])
    print(f"Wrote {OUT_CSV.relative_to(RAW.parent.parent)}: {len(rows):,} films, "
          f"{missing:,} no longer on TMDB.")


if __name__ == "__main__":
    main()
