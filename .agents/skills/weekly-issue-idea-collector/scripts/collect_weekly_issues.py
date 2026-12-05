#!/usr/bin/env python3
"""Collect trending issues and tech signals from the past N days across 7 public sources."""

from __future__ import annotations

import argparse
import email.utils
import html
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable

ATOM_NS = "{http://www.w3.org/2005/Atom}"
USER_AGENT = "IdeaCollector/1.0 (+https://local.skill/weekly-issue-idea-collector)"
DEFAULT_TIMEOUT = 15


def strip_html(raw: str | None, max_len: int = 280) -> str:
    """Decode HTML entities, strip tags, collapse whitespace, and truncate cleanly."""
    if not raw:
        return ""
    text = html.unescape(raw)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > max_len:
        return text[: max_len - 3].rstrip() + "..."
    return text


def parse_datetime(raw: str | None) -> datetime | None:
    """Parse ISO-8601 or RFC-2822 timestamp into a timezone-aware UTC datetime."""
    if not raw:
        return None
    val = raw.strip()
    if not val:
        return None
    try:
        dt = datetime.fromisoformat(val.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        pass
    try:
        dt = email.utils.parsedate_to_datetime(val)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except (TypeError, ValueError):
        return None


def fetch_bytes(url: str, accept: str | None = None, timeout: int = DEFAULT_TIMEOUT) -> bytes:
    """Fetch raw bytes from a public HTTP(S) endpoint."""
    headers = {"User-Agent": USER_AGENT}
    if accept:
        headers["Accept"] = accept
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def make_item(
    *,
    source: str,
    category: str,
    title: str,
    url: str,
    published_dt: datetime | None,
    score: int | None = None,
    comments: int | None = None,
    summary: str = "",
) -> dict[str, Any]:
    """Build a normalized issue item dictionary."""
    return {
        "source": source,
        "category": category,
        "title": title.strip(),
        "url": url.strip(),
        "published_at": published_dt.isoformat() if published_dt else None,
        "score": score,
        "comments": comments,
        "summary": summary,
    }


def collect_hackernews(cutoff_dt: datetime, limit: int) -> list[dict[str, Any]]:
    """Fetch top Hacker News stories within the lookback window via Algolia API."""
    cutoff_ts = int(cutoff_dt.timestamp())
    url = (
        "https://hn.algolia.com/api/v1/search"
        f"?tags=story&numericFilters=created_at_i>{cutoff_ts}&hitsPerPage={limit}"
    )
    payload = json.loads(fetch_bytes(url, accept="application/json").decode("utf-8"))
    items: list[dict[str, Any]] = []
    for hit in payload.get("hits", [])[:limit]:
        title = (hit.get("title") or "").strip()
        if not title:
            continue
        object_id = str(hit.get("objectID") or "")
        story_url = (hit.get("url") or "").strip() or f"https://news.ycombinator.com/item?id={object_id}"
        pub_dt = parse_datetime(hit.get("created_at"))
        if pub_dt is None and hit.get("created_at_i"):
            pub_dt = datetime.fromtimestamp(int(hit["created_at_i"]), tz=timezone.utc)
        points = int(hit.get("points") or 0)
        num_comments = int(hit.get("num_comments") or 0)
        summary = strip_html(hit.get("story_text")) or f"HN discussion ({points} points, {num_comments} comments)"
        items.append(
            make_item(
                source="hackernews",
                category="global_tech",
                title=title,
                url=story_url,
                published_dt=pub_dt,
                score=points,
                comments=num_comments,
                summary=summary,
            )
        )
    return items


def collect_github_trending(cutoff_dt: datetime, limit: int) -> list[dict[str, Any]]:
    """Fetch rapidly starred GitHub repositories created within the lookback window."""
    cutoff_date = cutoff_dt.strftime("%Y-%m-%d")
    query = urllib.parse.quote(f"created:>={cutoff_date}")
    url = (
        f"https://api.github.com/search/repositories"
        f"?q={query}&sort=stars&order=desc&per_page={limit}"
    )
    payload = json.loads(
        fetch_bytes(url, accept="application/vnd.github+json").decode("utf-8")
    )
    items: list[dict[str, Any]] = []
    for repo in payload.get("items", [])[:limit]:
        full_name = (repo.get("full_name") or "").strip()
        if not full_name:
            continue
        desc = (repo.get("description") or "").strip()
        title = f"{full_name}: {desc[:90]}" if desc else full_name
        lang = repo.get("language") or "Unknown"
        topics = repo.get("topics") or []
        topic_str = f" | topics: {', '.join(topics[:5])}" if topics else ""
        summary_raw = f"[{lang}] {desc}{topic_str}".strip()
        items.append(
            make_item(
                source="github_trending",
                category="open_source",
                title=title,
                url=repo.get("html_url") or "",
                published_dt=parse_datetime(repo.get("created_at")),
                score=int(repo.get("stargazers_count") or 0),
                comments=int(repo.get("forks_count") or 0),
                summary=strip_html(summary_raw),
            )
        )
    return items


def parse_atom_feed(
    *,
    source: str,
    category: str,
    feed_url: str,
    cutoff_dt: datetime,
    limit: int,
) -> list[dict[str, Any]]:
    """Parse an Atom XML feed and return items published on or after cutoff_dt."""
    xml_bytes = fetch_bytes(feed_url, accept="application/atom+xml, application/xml, text/xml")
    root = ET.fromstring(xml_bytes)
    items: list[dict[str, Any]] = []
    for entry in root.findall(f"{ATOM_NS}entry"):
        title_el = entry.find(f"{ATOM_NS}title")
        title = strip_html(title_el.text if title_el is not None else "", max_len=200)
        if not title:
            continue

        link_href = ""
        for link_el in entry.findall(f"{ATOM_NS}link"):
            rel = link_el.attrib.get("rel", "alternate")
            href = (link_el.attrib.get("href") or "").strip()
            if rel == "alternate" and href:
                link_href = href
                break
            if not link_href and href:
                link_href = href

        pub_el = entry.find(f"{ATOM_NS}published")
        upd_el = entry.find(f"{ATOM_NS}updated")
        pub_dt = parse_datetime(
            (pub_el.text if pub_el is not None else None)
            or (upd_el.text if upd_el is not None else None)
        )
        if pub_dt is not None and pub_dt < cutoff_dt:
            continue

        content_el = entry.find(f"{ATOM_NS}content")
        summary_el = entry.find(f"{ATOM_NS}summary")
        raw_body = (
            (content_el.text if content_el is not None else None)
            or (summary_el.text if summary_el is not None else None)
            or ""
        )
        items.append(
            make_item(
                source=source,
                category=category,
                title=title,
                url=link_href,
                published_dt=pub_dt,
                summary=strip_html(raw_body),
            )
        )
        if len(items) >= limit:
            break
    return items


def parse_rss_feed(
    *,
    source: str,
    category: str,
    feed_url: str,
    cutoff_dt: datetime,
    limit: int,
) -> list[dict[str, Any]]:
    """Parse an RSS 2.0 XML feed and return items published on or after cutoff_dt."""
    xml_bytes = fetch_bytes(feed_url, accept="application/rss+xml, application/xml, text/xml")
    root = ET.fromstring(xml_bytes)
    items: list[dict[str, Any]] = []
    for item_el in root.findall("./channel/item"):
        title_el = item_el.find("title")
        title = strip_html(title_el.text if title_el is not None else "", max_len=220)
        if not title:
            continue

        link_el = item_el.find("link")
        link = (link_el.text or "").strip() if link_el is not None else ""

        pub_el = item_el.find("pubDate")
        pub_dt = parse_datetime(pub_el.text if pub_el is not None else None)
        if pub_dt is not None and pub_dt < cutoff_dt:
            continue

        desc_el = item_el.find("description")
        src_el = item_el.find("source")
        publisher = (src_el.text or "").strip() if src_el is not None else ""
        desc = strip_html(desc_el.text if desc_el is not None else "")
        summary = f"[{publisher}] {desc}".strip() if publisher and desc else (desc or publisher)

        items.append(
            make_item(
                source=source,
                category=category,
                title=title,
                url=link,
                published_dt=pub_dt,
                summary=summary[:280],
            )
        )
        if len(items) >= limit:
            break
    return items


SOURCE_REGISTRY: dict[str, Callable[[datetime, int], list[dict[str, Any]]]] = {
    "hackernews": collect_hackernews,
    "github_trending": collect_github_trending,
    "geeknews": lambda cutoff, limit: parse_atom_feed(
        source="geeknews",
        category="kr_tech",
        feed_url="https://news.hada.io/rss/news",
        cutoff_dt=cutoff,
        limit=limit,
    ),
    "producthunt": lambda cutoff, limit: parse_atom_feed(
        source="producthunt",
        category="product_launch",
        feed_url="https://www.producthunt.com/feed",
        cutoff_dt=cutoff,
        limit=limit,
    ),
    "google_news_kr": lambda cutoff, limit: parse_rss_feed(
        source="google_news_kr",
        category="kr_news",
        feed_url="https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko",
        cutoff_dt=cutoff,
        limit=limit,
    ),
    "google_news_tech_kr": lambda cutoff, limit: parse_rss_feed(
        source="google_news_tech_kr",
        category="kr_tech",
        feed_url="https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=ko&gl=KR&ceid=KR:ko",
        cutoff_dt=cutoff,
        limit=limit,
    ),
    "google_news_global": lambda cutoff, limit: parse_rss_feed(
        source="google_news_global",
        category="global_news",
        feed_url="https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en",
        cutoff_dt=cutoff,
        limit=limit,
    ),
}


def run_collection(days: int, max_per_source: int, source_names: list[str]) -> dict[str, Any]:
    """Execute collection across requested sources and assemble the output payload."""
    now_utc = datetime.now(timezone.utc)
    cutoff_dt = now_utc - timedelta(days=days)
    all_items: list[dict[str, Any]] = []
    sources_meta: dict[str, dict[str, Any]] = {}

    for name in source_names:
        collector = SOURCE_REGISTRY.get(name)
        if collector is None:
            sources_meta[name] = {
                "status": "error",
                "count": 0,
                "error": f"Unknown source '{name}'",
            }
            continue
        try:
            items = collector(cutoff_dt, max_per_source)
            all_items.extend(items)
            sources_meta[name] = {"status": "ok", "count": len(items)}
        except (urllib.error.URLError, urllib.error.HTTPError, ET.ParseError, json.JSONDecodeError, OSError, ValueError) as exc:
            sources_meta[name] = {
                "status": "error",
                "count": 0,
                "error": f"{type(exc).__name__}: {exc}",
            }

    return {
        "generated_at": now_utc.isoformat(),
        "window_days": days,
        "cutoff_date": cutoff_dt.strftime("%Y-%m-%d"),
        "total_items": len(all_items),
        "sources_meta": sources_meta,
        "items": all_items,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Collect trending weekly issues from public feeds and APIs.")
    parser.add_argument("--days", type=int, default=7, help="Lookback window in days (default: 7)")
    parser.add_argument("--max-per-source", type=int, default=25, help="Max items per source (default: 25)")
    parser.add_argument("--output", type=str, default="", help="Output JSON path (prints to stdout if omitted)")
    parser.add_argument(
        "--sources",
        type=str,
        default="",
        help=f"Comma-separated source list (default: all: {','.join(SOURCE_REGISTRY)})",
    )
    args = parser.parse_args()

    if args.days <= 0:
        print("--days must be a positive integer", file=sys.stderr)
        return 1

    if args.sources.strip():
        selected_sources = [s.strip() for s in args.sources.split(",") if s.strip()]
    else:
        selected_sources = list(SOURCE_REGISTRY.keys())

    result = run_collection(args.days, args.max_per_source, selected_sources)
    encoded = json.dumps(result, ensure_ascii=False, indent=2)

    if args.output:
        out_path = Path(args.output)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(encoded + "\n", encoding="utf-8")
        print(
            f"Saved {result['total_items']} items across {len(selected_sources)} sources to {out_path}",
            file=sys.stderr,
        )
    else:
        print(encoded)

    ok_count = sum(1 for meta in result["sources_meta"].values() if meta["status"] == "ok")
    return 0 if ok_count > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
