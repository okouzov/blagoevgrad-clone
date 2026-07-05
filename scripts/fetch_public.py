from __future__ import annotations

import argparse
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen


USER_AGENT = "Mozilla/5.0 (compatible; BlagoevgradStaticAudit/1.0)"


def safe_name(url: str) -> str:
    parsed = urlparse(url)
    path = (parsed.netloc + parsed.path).strip("/")
    if parsed.query:
        path += "_" + parsed.query
    name = "".join(ch if ch.isalnum() or ch in ".-_" else "_" for ch in path)
    return name or "index.html"


def fetch(url: str, output_dir: Path) -> tuple[bool, str]:
    output_dir.mkdir(parents=True, exist_ok=True)
    request = Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urlopen(request, timeout=30) as response:
            body = response.read()
            status = getattr(response, "status", 200)
            content_type = response.headers.get("content-type", "")
    except HTTPError as exc:
        return False, f"{url} -> HTTP {exc.code}"
    except URLError as exc:
        return False, f"{url} -> {exc.reason}"

    suffix = ".txt"
    if "javascript" in content_type:
        suffix = ".js"
    elif "json" in content_type:
        suffix = ".json"
    elif "html" in content_type:
        suffix = ".html"
    elif "css" in content_type:
        suffix = ".css"

    name = safe_name(url)
    if "." not in Path(name).name:
        name += suffix
    path = output_dir / name
    path.write_bytes(body)
    return True, f"{url} -> {path} ({status}, {len(body)} bytes)"


def main() -> int:
    parser = argparse.ArgumentParser(description="Download public site resources.")
    parser.add_argument("--out", required=True, help="Directory for downloaded resources")
    parser.add_argument("urls", nargs="+", help="Public URLs to fetch")
    args = parser.parse_args()

    output_dir = Path(args.out)
    failures = 0
    for url in args.urls:
        ok, message = fetch(url, output_dir)
        print(message)
        failures += 0 if ok else 1
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
