"""Download films released 2017 to 2026 from the TMDB API into data/raw/.

Writes data/raw/tmdb_2017_2026.csv with the same columns, and the same Python-literal
format for list columns, as the Kaggle movies_metadata.csv, so build.py could read it
unchanged. The site does not use this file yet: merging it is a separate decision.

Authentication: the TMDB "API Read Access Token" in the TMDB_API_KEY environment
variable. The token is sent as a header and never printed or written to disk.

TMDB terms: cached data must be refreshed or deleted within 6 months, and may not be
redistributed. Everything lands in data/raw/, which git ignores. Each cached response
records when it was fetched; responses older than --max-age-days are fetched again.

Usage, from the repo root:
    python data/fetch_tmdb.py                         # 2017 to 2026, films with 20+ votes
    python data/fetch_tmdb.py --limit-per-year 20     # small sample to check it works
    python data/fetch_tmdb.py --years 2024-2026 --min-votes 50
"""

from __future__ import annotations

import argparse
import csv
import http.client
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

RAW = Path(__file__).resolve().parent / "raw"
CACHE = RAW / "tmdb"
OUT_CSV = RAW / "tmdb_2017_2026.csv"
LOG_JSON = CACHE / "fetch_log.json"
API = "https://api.themoviedb.org/3"

# Same order as the Kaggle file, so the two CSVs line up column for column.
COLUMNS = [
    "adult", "belongs_to_collection", "budget", "genres", "homepage", "id", "imdb_id",
    "original_language", "original_title", "overview", "popularity", "poster_path",
    "production_companies", "production_countries", "release_date", "revenue", "runtime",
    "spoken_languages", "status", "tagline", "title", "video", "vote_average", "vote_count",
]
# Discover returns at most 500 pages of 20 films for one query.
MAX_PAGES = 500
# TMDB allows about 50 requests a second; stay well under it.
MAX_PER_SECOND = 20


class RateLimiter:
    """At most `per_second` calls across all threads."""

    def __init__(self, per_second: int) -> None:
        self.gap = 1.0 / per_second
        self.next_at = 0.0
        self.lock = threading.Lock()

    def wait(self) -> None:
        with self.lock:
            now = time.monotonic()
            delay = self.next_at - now
            self.next_at = max(now, self.next_at) + self.gap
        if delay > 0:
            time.sleep(delay)


class Tmdb:
    def __init__(self, token: str) -> None:
        self.token = token
        self.limiter = RateLimiter(MAX_PER_SECOND)

    def get(
        self, path: str, params: dict[str, str | int] | None = None, missing_ok: bool = False
    ) -> dict | None:
        """The JSON response. With missing_ok, a 404 (film removed from TMDB) returns None."""
        query = f"?{urllib.parse.urlencode(params)}" if params else ""
        request = urllib.request.Request(
            f"{API}{path}{query}",
            headers={"Authorization": f"Bearer {self.token}", "Accept": "application/json"},
        )
        for attempt in range(6):
            self.limiter.wait()
            try:
                with urllib.request.urlopen(request, timeout=30) as response:
                    return json.load(response)
            except urllib.error.HTTPError as err:
                if err.code == 404 and missing_ok:
                    return None
                if err.code == 429 or err.code >= 500:
                    time.sleep(float(err.headers.get("Retry-After", 2 ** attempt)))
                    continue
                raise SystemExit(f"TMDB {path}: HTTP {err.code}. Check the token in TMDB_API_KEY.") from None
            # Network trouble: refused, reset or dropped connections, and timeouts.
            except (urllib.error.URLError, http.client.HTTPException, OSError):
                time.sleep(2 ** attempt)
        raise SystemExit(f"TMDB {path}: gave up after 6 attempts.")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def is_fresh(path: Path, max_age_days: float) -> bool:
    if not path.exists():
        return False
    fetched = datetime.fromisoformat(json.loads(path.read_text())["fetched_at"])
    return (datetime.now(timezone.utc) - fetched).total_seconds() < max_age_days * 86400


def discover_year(api: Tmdb, year: int, min_votes: int, limit: int | None) -> list[int]:
    """Film ids first released in `year` with at least `min_votes` votes, most voted first."""
    ids: list[int] = []
    page, total_pages = 1, 1
    while page <= min(total_pages, MAX_PAGES):
        data = api.get(
            "/discover/movie",
            {
                "primary_release_year": year,
                "sort_by": "vote_count.desc",
                "vote_count.gte": min_votes,
                "include_adult": "false",
                "include_video": "false",
                "page": page,
            },
        )
        total_pages = data.get("total_pages", 1)
        ids.extend(film["id"] for film in data.get("results", []))
        if limit is not None and len(ids) >= limit:
            return ids[:limit]
        page += 1
    if total_pages > MAX_PAGES:
        print(f"  {year}: TMDB capped discover at {MAX_PAGES} pages; raise --min-votes to see all.")
    return ids


def fetch_film(api: Tmdb, film_id: int, max_age_days: float) -> dict:
    path = CACHE / "movie" / f"{film_id}.json"
    if is_fresh(path, max_age_days):
        return json.loads(path.read_text())["data"]
    data = api.get(f"/movie/{film_id}")
    path.write_text(json.dumps({"fetched_at": now_iso(), "data": data}))
    return data


def to_row(film: dict) -> dict[str, object]:
    """One CSV row in the Kaggle file's format: list and dict columns as Python literals."""

    def names(items: list[dict], keys: tuple[str, ...]) -> str:
        return repr([{k: item.get(k) for k in keys} for item in items or []])

    collection = film.get("belongs_to_collection")
    return {
        "adult": film.get("adult"),
        "belongs_to_collection": repr(collection) if collection else "",
        "budget": film.get("budget") or 0,
        "genres": names(film.get("genres"), ("id", "name")),
        "homepage": film.get("homepage") or "",
        "id": film["id"],
        "imdb_id": film.get("imdb_id") or "",
        "original_language": film.get("original_language") or "",
        "original_title": film.get("original_title") or "",
        "overview": film.get("overview") or "",
        "popularity": film.get("popularity"),
        "poster_path": film.get("poster_path") or "",
        "production_companies": names(film.get("production_companies"), ("name", "id")),
        "production_countries": names(film.get("production_countries"), ("iso_3166_1", "name")),
        "release_date": film.get("release_date") or "",
        "revenue": film.get("revenue") or 0,
        "runtime": film.get("runtime") or 0,
        "spoken_languages": names(film.get("spoken_languages"), ("iso_639_1", "name")),
        "status": film.get("status") or "",
        "tagline": film.get("tagline") or "",
        "title": film.get("title") or "",
        "video": film.get("video"),
        "vote_average": film.get("vote_average"),
        "vote_count": film.get("vote_count"),
    }


def parse_years(text: str) -> list[int]:
    first, _, last = text.partition("-")
    return list(range(int(first), int(last or first) + 1))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--years", default="2017-2026", help="year or range, e.g. 2017-2026")
    parser.add_argument("--min-votes", type=int, default=20, help="skip films with fewer TMDB votes")
    parser.add_argument("--limit-per-year", type=int, default=None, help="fetch only the N most voted films a year")
    parser.add_argument("--max-age-days", type=float, default=30, help="refetch cached films older than this")
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()

    token = os.environ.get("TMDB_API_KEY", "").strip()
    if not token:
        sys.exit("Set TMDB_API_KEY to your TMDB API Read Access Token first.")
    api = Tmdb(token)
    (CACHE / "movie").mkdir(parents=True, exist_ok=True)

    years = parse_years(args.years)
    per_year: dict[int, list[int]] = {}
    for year in years:
        per_year[year] = discover_year(api, year, args.min_votes, args.limit_per_year)
        print(f"  {year}: {len(per_year[year])} films with {args.min_votes}+ votes")
    ids = list(dict.fromkeys(i for year in years for i in per_year[year]))

    films: list[dict] = []
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(fetch_film, api, i, args.max_age_days) for i in ids]
        for done, future in enumerate(as_completed(futures), 1):
            films.append(future.result())
            if done % 500 == 0 or done == len(futures):
                print(f"  details {done} / {len(futures)}")

    films.sort(key=lambda f: (f.get("release_date") or "", f["id"]))
    with OUT_CSV.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(to_row(f) for f in films)

    with_money = sum(1 for f in films if (f.get("budget") or 0) > 1000 and (f.get("revenue") or 0) > 1000)
    LOG_JSON.write_text(
        json.dumps(
            {
                "fetched_at": now_iso(),
                "years": [years[0], years[-1]],
                "min_votes": args.min_votes,
                "limit_per_year": args.limit_per_year,
                "films": len(films),
                "films_with_budget_and_revenue": with_money,
                "per_year": {str(y): len(v) for y, v in per_year.items()},
            },
            indent=2,
        )
    )
    print(f"Wrote {OUT_CSV.relative_to(RAW.parent.parent)}: {len(films)} films, {with_money} with budget and revenue above $1,000.")


if __name__ == "__main__":
    main()
