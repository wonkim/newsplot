#!/usr/bin/env python3
"""Deterministic V1-V8 + S1 safety validator for NewsPlot daily edition JSON files."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

VALID_FAKE_CODES = {"M1", "M2", "M3", "M4", "M5", "M6"}
REQUIRED_CLUE_TOOLS = {"source_trace", "cross_check", "fact_ledger", "ai_tone_scan"}
VALID_SIGNALS = {"clean", "caution", "alert"}

SENSITIVE_BLOCKLIST = (
    "자살",
    "극단적 선택",
    "성폭행",
    "성추행",
    "아동학대",
    "살인 혐의",
    "시신 발견",
    "참사 사망자",
    "suicide",
    "sexual assault",
    "child abuse",
)


def validate_edition_data(
    edition: dict[str, Any],
    raw_urls: set[str] | None = None,
) -> list[str]:
    """Validate a DailyEdition dict against rules V1-V8 and safety rule S1."""
    errors: list[str] = []

    if not isinstance(edition, dict):
        return ["Root JSON value must be an object."]

    for req_field in ("edition_id", "title", "source_dataset", "generated_at", "rounds"):
        if not edition.get(req_field):
            errors.append(f"Missing required top-level field '{req_field}'.")

    rounds = edition.get("rounds")
    if not isinstance(rounds, list):
        return errors + ["V1: 'rounds' must be a list."]

    # V1: 5 rounds, real_count + fake_count == 5, real_count in (2, 3)
    if len(rounds) != 5:
        errors.append(f"V1: Expected exactly 5 rounds, found {len(rounds)}.")

    reals = [r for r in rounds if isinstance(r, dict) and r.get("verdict") == "REAL"]
    fakes = [r for r in rounds if isinstance(r, dict) and r.get("verdict") == "FAKE"]

    if edition.get("real_count") != len(reals) or edition.get("fake_count") != len(fakes):
        errors.append(
            f"V1: real_count/fake_count metadata ({edition.get('real_count')}/{edition.get('fake_count')}) "
            f"does not match actual rounds ({len(reals)}/{len(fakes)})."
        )
    if len(reals) + len(fakes) != len(rounds):
        errors.append("V1: Every round verdict must be either 'REAL' or 'FAKE'.")
    if len(rounds) == 5 and len(reals) not in (2, 3):
        errors.append(f"V1: real_count must be 2 or 3 for anti-meta balance (found {len(reals)}).")

    seen_urls: set[str] = set()

    for idx, rnd in enumerate(rounds, start=1):
        if not isinstance(rnd, dict):
            errors.append(f"Round {idx}: must be an object.")
            continue

        rid = rnd.get("round_id") or f"R{idx}"
        verdict = rnd.get("verdict")
        code = rnd.get("manipulation_code")
        card = rnd.get("article_card") or {}
        segments = card.get("segments") or []

        if not isinstance(segments, list) or len(segments) < 2:
            errors.append(f"{rid}: article_card.segments must contain at least 2 segments.")
            seg_map: dict[str, str] = {}
        else:
            seg_map = {}
            for seg in segments:
                sid = seg.get("segment_id")
                txt = seg.get("text")
                if not sid or not isinstance(txt, str) or not txt.strip():
                    errors.append(f"{rid}: Every segment needs non-empty segment_id and text.")
                else:
                    seg_map[sid] = txt

        # S1: Safety blocklist check
        combined_text = " ".join(
            [str(card.get("headline") or ""), *seg_map.values()]
        ).lower()
        for blocked in SENSITIVE_BLOCKLIST:
            if blocked in combined_text:
                errors.append(f"S1 ({rid}): Blocked sensitive keyword detected ('{blocked}').")

        # V2 & V3: REAL vs FAKE schema invariants
        pinpoint = rnd.get("pinpoint")
        diff_spans = rnd.get("diff_spans")
        watermark = card.get("watermark_required")

        if verdict == "REAL":
            if code != "R0":
                errors.append(f"V2 ({rid}): REAL round must use manipulation_code 'R0' (got '{code}').")
            if pinpoint is not None:
                errors.append(f"V2 ({rid}): REAL round must have pinpoint=null.")
            if diff_spans != []:
                errors.append(f"V2 ({rid}): REAL round must have empty diff_spans [].")
            if watermark is not False:
                errors.append(f"V2 ({rid}): REAL round must set watermark_required=false.")
        elif verdict == "FAKE":
            if code not in VALID_FAKE_CODES:
                errors.append(f"V3 ({rid}): FAKE round manipulation_code '{code}' not in {sorted(VALID_FAKE_CODES)}.")
            if not isinstance(pinpoint, dict):
                errors.append(f"V3 ({rid}): FAKE round must include a pinpoint object.")
            else:
                target_sid = pinpoint.get("target_segment_id")
                if target_sid not in seg_map:
                    errors.append(f"V5 ({rid}): pinpoint.target_segment_id '{target_sid}' not found in segments.")
                for acc_sid in pinpoint.get("acceptable_segment_ids") or []:
                    if acc_sid not in seg_map:
                        errors.append(f"V5 ({rid}): acceptable_segment_id '{acc_sid}' not found in segments.")
                if pinpoint.get("expected_code") != code:
                    errors.append(
                        f"V3 ({rid}): pinpoint.expected_code '{pinpoint.get('expected_code')}' != '{code}'."
                    )
            if not isinstance(diff_spans, list) or len(diff_spans) < 1:
                errors.append(f"V3 ({rid}): FAKE round must have at least 1 diff_spans item.")
            else:
                for d_idx, ds in enumerate(diff_spans, start=1):
                    ds_sid = ds.get("segment_id")
                    fake_txt = ds.get("fake_text")
                    real_txt = ds.get("real_text")
                    if ds_sid not in seg_map:
                        errors.append(f"V4 ({rid}): diff_spans[{d_idx}].segment_id '{ds_sid}' missing from segments.")
                    elif not isinstance(fake_txt, str) or not fake_txt.strip() or fake_txt not in seg_map[ds_sid]:
                        errors.append(
                            f"V4 ({rid}): diff_spans[{d_idx}].fake_text '{fake_txt}' is not an exact substring of segment '{ds_sid}'."
                        )
                    if not isinstance(real_txt, str) or not real_txt.strip():
                        errors.append(f"V4 ({rid}): diff_spans[{d_idx}].real_text must be non-empty.")
            if watermark is not True:
                errors.append(f"V3 ({rid}): FAKE round must set watermark_required=true.")

        # V6: All 4 clue tools present with valid signal & finding
        clues = rnd.get("clues")
        if not isinstance(clues, dict):
            errors.append(f"V6 ({rid}): clues must be an object.")
        else:
            missing_tools = REQUIRED_CLUE_TOOLS - set(clues.keys())
            if missing_tools:
                errors.append(f"V6 ({rid}): Missing clue tools: {sorted(missing_tools)}.")
            for tool_key in REQUIRED_CLUE_TOOLS & set(clues.keys()):
                item = clues[tool_key] or {}
                if item.get("signal") not in VALID_SIGNALS:
                    errors.append(f"V6 ({rid}): clue '{tool_key}' has invalid signal '{item.get('signal')}'.")
                if not str(item.get("finding") or "").strip():
                    errors.append(f"V6 ({rid}): clue '{tool_key}' finding must be non-empty.")
                if not str(item.get("label") or "").strip():
                    errors.append(f"V6 ({rid}): clue '{tool_key}' label must be non-empty.")

        # V7 & V8: fact_brief URL grounding and completeness
        brief = rnd.get("fact_brief") or {}
        url = str(brief.get("source_url") or "").strip()
        if not url.startswith("https://"):
            errors.append(f"V7 ({rid}): fact_brief.source_url must start with https:// (got '{url}').")
        else:
            if url in seen_urls:
                errors.append(f"V7 ({rid}): Duplicate source_url reused across rounds in same edition.")
            seen_urls.add(url)
            if raw_urls is not None and url not in raw_urls:
                errors.append(f"V7 ({rid}): fact_brief.source_url not found in raw dataset ({url}).")

        bullets = brief.get("summary_bullets")
        if not isinstance(bullets, list) or len(bullets) != 3 or not all(str(b).strip() for b in bullets):
            errors.append(f"V8 ({rid}): fact_brief.summary_bullets must contain exactly 3 non-empty strings.")
        for field in ("headline", "source_name", "published_date", "literacy_tip", "bias_feedback_on_wrong"):
            if not str(brief.get(field) or "").strip():
                errors.append(f"V8 ({rid}): fact_brief.{field} must be non-empty.")

    return errors


def load_raw_urls(raw_path: Path) -> set[str]:
    payload = json.loads(raw_path.read_text(encoding="utf-8"))
    return {str(it.get("url") or "").strip() for it in payload.get("items", []) if it.get("url")}


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a NewsPlot daily edition JSON file (V1-V8 + S1).")
    parser.add_argument("edition_path", type=Path, help="Path to edition JSON")
    parser.add_argument("--raw-dataset", type=Path, default=None, help="Optional raw issues JSON to verify V7 URL grounding")
    args = parser.parse_args()

    if not args.edition_path.exists():
        print(f"FAIL: Edition file not found: {args.edition_path}", file=sys.stderr)
        return 1

    try:
        edition = json.loads(args.edition_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        print(f"FAIL: Invalid JSON in {args.edition_path}: {exc}", file=sys.stderr)
        return 1

    raw_urls = load_raw_urls(args.raw_dataset) if args.raw_dataset else None
    errors = validate_edition_data(edition, raw_urls=raw_urls)

    if errors:
        for err in errors:
            print(f"FAIL: {err}", file=sys.stderr)
        return 1

    print(
        f"PASS: {args.edition_path} | edition={edition['edition_id']} | "
        f"real={edition['real_count']} | fake={edition['fake_count']} | "
        f"raw_url_check={'ON' if raw_urls is not None else 'OFF'}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
