from __future__ import annotations

import argparse
import hashlib
import html
import json
import math
import re
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from build_snapshot import main as build_snapshot


ROOT = Path(__file__).resolve().parents[1]
USER_AGENT = "Mozilla/5.0 (compatible; BlagoevgradStaticSnapshot/1.0)"
BASE = "https://blagoevgrad.bg"


def get(url: str) -> bytes:
    request = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(request, timeout=45) as response:
        return response.read()


def write_url(url: str, path: Path, quiet: bool = False) -> bool:
    path.parent.mkdir(parents=True, exist_ok=True)
    if quiet and path.exists():
        return True
    try:
        body = get(url)
    except HTTPError as exc:
        if not quiet:
            print(f"HTTP {exc.code}: {url}")
        return False
    except URLError as exc:
        if not quiet:
            print(f"Network error: {url} -> {exc.reason}")
        return False
    path.write_bytes(body)
    if not quiet:
        print(f"{url} -> {path} ({len(body)} bytes)")
    return True


def safe_name(url: str) -> str:
    name = "".join(ch if ch.isalnum() or ch in ".-_" else "_" for ch in url.replace(BASE, "").strip("/")) or "index"
    if len(name) > 180:
        digest = hashlib.sha1(url.encode("utf-8")).hexdigest()[:16]
        name = f"{name[:150]}_{digest}"
    return name


def extract_home() -> tuple[str, dict]:
    html_text = (ROOT / "source-home.html").read_text(encoding="utf-8")
    match = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html_text)
    if not match:
        raise RuntimeError("__NEXT_DATA__ not found")
    data = json.loads(html.unescape(match.group(1)))
    return data["buildId"], data


def flatten(items: list[dict]) -> list[dict]:
    out: list[dict] = []

    def visit(item: dict) -> None:
        out.append(item)
        for child in item.get("children") or []:
            visit(child)

    for item in items:
        visit(item)
    return out


def json_meta(path: Path, key: str) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    return data["pageProps"][key]["meta"]


def next_path(build_id: str, path: str, query: str = "") -> Path:
    url = f"{BASE}/_next/data/{build_id}/{path}.json{query}"
    return ROOT / "audit" / "next-data-test" / safe_name(url)


def fetch_next(build_id: str, path: str, query: str = "", quiet: bool = False) -> Path | None:
    url = f"{BASE}/_next/data/{build_id}/{path}.json{query}"
    output = next_path(build_id, path, query)
    return output if write_url(url, output, quiet=quiet) else None


def main() -> None:
    parser = argparse.ArgumentParser(description="Refresh the public Blagoevgrad static snapshot.")
    parser.add_argument("--news-pages", type=int, default=2, help="How many news pages to fetch by default.")
    parser.add_argument("--full-news", action="store_true", help="Fetch every reported news page.")
    parser.add_argument("--all-categories", action="store_true", help="Fetch the first page for every internal menu category.")
    parser.add_argument("--full-categories", action="store_true", help="Fetch every reported page for selected categories.")
    parser.add_argument("--delay", type=float, default=0.12, help="Delay between public requests.")
    args = parser.parse_args()

    write_url(BASE + "/", ROOT / "source-home.html")
    build_id, home = extract_home()
    print(f"Build id: {build_id}")

    write_url(BASE + "/api/categories", ROOT / "audit" / "api-test" / "blagoevgrad.bg_api_categories")

    fetch_next(build_id, "news")
    first_news = ROOT / "audit" / "next-data-test" / safe_name(f"{BASE}/_next/data/{build_id}/news.json")
    news_meta = json_meta(first_news, "newsPerPage")
    news_pages = math.ceil(news_meta["count"] / news_meta["per_page"]) if args.full_news else args.news_pages
    for page in range(2, news_pages + 1):
        fetch_next(build_id, "news", f"?page={page}", quiet=True)
        if page % 50 == 0:
            print(f"Fetched news page {page}/{news_pages}")
        time.sleep(args.delay)

    fetch_next(build_id, "events")
    first_events = ROOT / "audit" / "next-data-test" / safe_name(f"{BASE}/_next/data/{build_id}/events.json")
    events_meta = json_meta(first_events, "eventsPerPage")
    for page in range(2, math.ceil(events_meta["count"] / events_meta["per_page"]) + 1):
        fetch_next(build_id, "events", f"?page={page}", quiet=True)
        time.sleep(args.delay)

    fetch_next(build_id, "contacts-registry")
    fetch_next(build_id, "sitemap")

    categories = json.loads((ROOT / "audit" / "api-test" / "blagoevgrad.bg_api_categories").read_text(encoding="utf-8"))
    wanted = flatten(categories) if args.all_categories else [item for item in flatten(categories) if item.get("id") in {8, 40}]
    for item in wanted:
        if item.get("url") and str(item["url"]).startswith("http"):
            continue
        slug = item.get("slug")
        item_id = item.get("id")
        if not slug or not item_id:
            continue
        path = f"category/{item_id}/{quote(slug)}"
        query = f"?id={item_id}&slug={quote(slug)}"
        first_page = fetch_next(build_id, path, query, quiet=True)
        if args.full_categories and first_page:
            data = json.loads(first_page.read_text(encoding="utf-8"))
            meta = data.get("pageProps", {}).get("data", {}).get("meta") or {}
            pages = math.ceil(meta.get("count", 0) / meta.get("per_page", 25))
            for page in range(2, pages + 1):
                fetch_next(build_id, path, f"{query}&page={page}", quiet=True)
                if page % 25 == 0:
                    print(f"Fetched category {item_id} page {page}/{pages}")
                time.sleep(args.delay)
        time.sleep(args.delay)

    build_snapshot()


if __name__ == "__main__":
    main()
