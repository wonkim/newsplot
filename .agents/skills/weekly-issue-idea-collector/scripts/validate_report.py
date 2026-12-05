#!/usr/bin/env python3
"""Validate generated weekly issue & coding idea Markdown reports."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

REQUIRED_HEADING_PREFIXES = [
    "## 1. 금주의 핵심 요약",
    "## 2. 금주의 주요 관심 이슈",
    "## 3. 코딩 솔루션 아이디어 종합 순위",
    "## 4. 상위 아이디어 상세 기획",
    "## 5. 제외된 이슈 및 사유",
]


def extract_section(text: str, start_prefix: str, next_prefix: str) -> str:
    """Return text from start_prefix heading up to next_prefix heading."""
    start_match = re.search(rf"^{re.escape(start_prefix)}.*$", text, flags=re.MULTILINE)
    if not start_match:
        return ""
    start_idx = start_match.end()
    next_match = re.search(rf"^{re.escape(next_prefix)}.*$", text[start_idx:], flags=re.MULTILINE)
    if not next_match:
        return text[start_idx:]
    return text[start_idx : start_idx + next_match.start()]


def parse_ranking_table(section_text: str) -> tuple[list[int], list[str]]:
    """Parse the Markdown ranking table and validate row count, score bounds, and sorting."""
    errors: list[str] = []
    table_lines = [line.strip() for line in section_text.splitlines() if line.strip().startswith("|")]
    if len(table_lines) < 3:
        return [], ["Section 3 must contain a Markdown ranking table with header, separator, and data rows."]

    header_cells = [c.strip() for c in table_lines[0].strip("|").split("|")]
    score_col_idx = next((idx for idx, col in enumerate(header_cells) if "총점" in col), None)
    if score_col_idx is None:
        return [], ["Ranking table header must include a '총점' column."]

    scores: list[int] = []
    for row_num, line in enumerate(table_lines[1:], start=1):
        cells = [c.strip() for c in line.strip("|").split("|")]
        if all(re.fullmatch(r":?-{2,}:?", c.replace(" ", "")) for c in cells if c):
            continue
        if len(cells) <= score_col_idx:
            errors.append(f"Ranking table row {row_num} has fewer columns than header.")
            continue
        raw_score = re.sub(r"[*`\s]", "", cells[score_col_idx])
        score_match = re.match(r"^(\d{1,3})(?:/100)?$", raw_score)
        if not score_match:
            errors.append(f"Ranking table row {row_num} has invalid total score '{cells[score_col_idx]}'.")
            continue
        score = int(score_match.group(1))
        if not 0 <= score <= 100:
            errors.append(f"Ranking table row {row_num} total score {score} is out of [0, 100].")
        scores.append(score)

    if len(scores) < 5:
        errors.append(f"Ranking table must contain at least 5 ranked ideas (found {len(scores)}).")
    elif scores != sorted(scores, reverse=True):
        errors.append(f"Ranking table total scores must be sorted descending (found {scores}).")

    return scores, errors


def validate_report(report_path: Path) -> list[str]:
    """Run all structural and content checks on the report file."""
    if not report_path.exists():
        return [f"Report file not found: {report_path}"]

    content = report_path.read_text(encoding="utf-8")
    if not content.strip():
        return [f"Report file is empty: {report_path}"]

    errors: list[str] = []
    for prefix in REQUIRED_HEADING_PREFIXES:
        if not re.search(rf"^{re.escape(prefix)}", content, flags=re.MULTILINE):
            errors.append(f"Missing required heading starting with '{prefix}'.")

    ranking_section = extract_section(
        content,
        "## 3. 코딩 솔루션 아이디어 종합 순위",
        "## 4. 상위 아이디어 상세 기획",
    )
    scores, table_errors = parse_ranking_table(ranking_section)
    errors.extend(table_errors)

    urls = {u.rstrip(".,;:)") for u in re.findall(r"https://[^\s\)\]>\"']+", content)}
    if len(urls) < 5:
        errors.append(f"Report must include at least 5 distinct https:// source links (found {len(urls)}).")

    if not errors:
        print(
            f"PASS: {report_path} | ranked_ideas={len(scores)} | top_score={scores[0]} | links={len(urls)}"
        )
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a weekly issue & coding idea Markdown report.")
    parser.add_argument("report_path", type=Path, help="Path to the generated Markdown report")
    args = parser.parse_args()

    errors = validate_report(args.report_path)
    if errors:
        for err in errors:
            print(f"FAIL: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
