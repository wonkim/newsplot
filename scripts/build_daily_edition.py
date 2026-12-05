#!/usr/bin/env python3
"""
Low-cost Option A Daily Edition Builder for "NewsPlot: 현실이 더 막장".

Pipeline:
1. Collect recent public news via existing IdeaCollector script ($0)
2. Rule-based safety filter, deduplication, and top-12 candidate selection ($0)
3. Single-shot Gemini Flash API call with JSON output to build 5 rounds (~$0.002/day)
4. Deterministic Python normalization + V1-V8/S1 validation + corrective retry
5. Static CMS output: editions/<YYYY-MM-DD>.json + editions/index.json + PR summary
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from validate_edition import SENSITIVE_BLOCKLIST, validate_edition_data  # noqa: E402

KST = timezone(timedelta(hours=9))
COLLECTOR_SCRIPT = REPO_ROOT / ".agents/skills/weekly-issue-idea-collector/scripts/collect_weekly_issues.py"

PREFILTER_BLOCKLIST = SENSITIVE_BLOCKLIST + (
    "사망",
    "별세",
    "부고",
    "참사",
    "피살",
    "살해",
    "폭행·스토킹",
    "구속",
    "마약",
    "열애",
    "깜짝 결혼",
    "메이크업",
    "산타걸",
    "화보",
    "박스오피스",
    "cyber monday",
    "black friday",
    "up to 60% off",
    "dies at",
    "injured after",
    "탄핵",
    "제명 무효",
    "법사위",
    "총선",
    "예산 증액",
)

PREFERRED_SOURCES = {
    "google_news_tech_kr": 3.5,
    "geeknews": 3.2,
    "google_news_kr": 2.6,
    "google_news_global": 2.0,
    "hackernews": 1.8,
}

# Approximate Gemini Flash / Flash-Lite public API rates ($ per 1M tokens) for transparent cost logging.
MODEL_PRICING_PER_1M = {
    "gemini-4-hydrogen": (1.50, 7.50),
    "gemini-3.5-flash": (0.75, 3.75),
    "gemini-3.5-flash-lite": (0.30, 2.50),
    "gemini-2.5-flash": (0.30, 2.50),
    "gemini-2.5-flash-lite": (0.10, 0.40),
    "gemini-2.5-pro": (1.25, 10.00),
    "gemini-flash-latest": (0.30, 2.50),
    "gemini-flash-lite-latest": (0.10, 0.40),
}

TOOL_LABELS = {
    "source_trace": "출처 계보",
    "cross_check": "교차 보도",
    "fact_ledger": "시점·수치 원장",
    "ai_tone_scan": "문체 지문",
}


def normalize_tokens(text: str) -> set[str]:
    cleaned = re.sub(r"[^0-9a-zA-Z가-힣\s]", " ", text.lower())
    return {tok for tok in cleaned.split() if len(tok) >= 2}


def jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def has_verifiable_fact_signals(text: str) -> float:
    score = 0.0
    if re.search(r"\d+(?:,\d+)*(?:\.\d+)?\s*(?:%|퍼센트|만|억|조|배|명|건|대|달러|원|년|개월|시간)", text):
        score += 2.5
    if re.search(r"\b(?:19|20)\d{2}\b", text):
        score += 1.0
    if re.search(r"(?:AI|인공지능|보안|해킹|암호|로봇|우주|연구|발표|조사|정부|법안|은행|대학|MIT|구글|애플|삼성|엔비디아|오픈AI)", text, re.I):
        score += 1.5
    return score


def select_candidates(
    items: list[dict[str, Any]],
    used_urls: set[str],
    limit: int = 12,
    max_per_source: int = 4,
) -> list[dict[str, Any]]:
    """Deterministic $0 pre-filter to pick top verifiable, safe, diverse news candidates."""
    scored: list[tuple[float, dict[str, Any], set[str]]] = []

    for item in items:
        source = str(item.get("source") or "")
        if source not in PREFERRED_SOURCES:
            continue
        url = str(item.get("url") or "").strip()
        title = str(item.get("title") or "").strip()
        summary = str(item.get("summary") or "").strip()
        if not url.startswith("https://") or not title or url in used_urls:
            continue

        combined = f"{title} {summary}".lower()
        if any(bad in combined for bad in PREFILTER_BLOCKLIST):
            continue

        score = PREFERRED_SOURCES[source]
        score += has_verifiable_fact_signals(f"{title} {summary}")
        if len(summary) >= 60:
            score += 1.2
        if re.search(r"[가-힣]", title):
            score += 1.4  # Favor native Korean articles for NewsPlot KR edition
        if item.get("score") and int(item["score"]) >= 100:
            score += 0.8

        scored.append((score, item, normalize_tokens(title)))

    scored.sort(key=lambda x: x[0], reverse=True)

    selected: list[dict[str, Any]] = []
    selected_tokens: list[set[str]] = []
    per_source_counts: dict[str, int] = {}

    for score, item, toks in scored:
        src = str(item.get("source"))
        if per_source_counts.get(src, 0) >= max_per_source:
            continue
        if any(jaccard(toks, prev) >= 0.55 for prev in selected_tokens):
            continue
        cid = f"C{len(selected) + 1}"
        selected.append(
            {
                "candidate_id": cid,
                "source": src,
                "category": item.get("category") or "",
                "title": item["title"].strip(),
                "published_at": (item.get("published_at") or "")[:10],
                "summary": (item.get("summary") or "")[:240],
                "url": item["url"].strip(),
                "_filter_score": round(score, 2),
            }
        )
        selected_tokens.append(toks)
        per_source_counts[src] = per_source_counts.get(src, 0) + 1
        if len(selected) >= limit:
            break

    return selected


def determine_daily_ratio(edition_date: str) -> tuple[int, int]:
    """Deterministically alternate between (2 REAL, 3 FAKE) and (3 REAL, 2 FAKE) by date."""
    digest = int(hashlib.sha256(edition_date.encode("utf-8")).hexdigest()[:8], 16)
    real_count = 2 if digest % 2 == 0 else 3
    return real_count, 5 - real_count


def build_generation_prompt(
    edition_date: str,
    candidates: list[dict[str, Any]],
    real_count: int,
    fake_count: int,
) -> str:
    compact_candidates = [
        {k: v for k, v in c.items() if not k.startswith("_")}
        for c in candidates
    ]
    return f"""당신은 한국어 데일리 팩트체크 게임 "NewsPlot: 현실이 더 막장"의 수석 편집자입니다.
아래 실제 수집된 뉴스 후보 {len(compact_candidates)}건 중 서로 다른 5건을 골라, {edition_date} 데일리 에디션(총 5라운드) JSON을 작성하세요.

[필수 편성 규칙]
1. 정확히 5개 라운드를 생성하며, REAL {real_count}개 + FAKE {fake_count}개로 구성하고 순서를 섞으세요.
2. 각 라운드는 반드시 후보 목록의 서로 다른 candidate_id 1개를 선택하고, 해당 후보의 url을 fact_brief.source_url에 **한 글자도 바꾸지 말고 그대로** 복사하세요.
3. 모든 기사 본문과 해설은 자연스러운 한국어로 작성하세요(외신 후보를 선택했다면 한국어로 정확히 번역).
4. 모바일 화면 가독성: article_card.headline은 45자 이내, article_card.segments는 정확히 3개(seg_1, seg_2, seg_3, 총합 150~240자).
5. REAL 라운드:
   - manipulation_code는 "R0", pinpoint는 null, diff_spans는 [], watermark_required는 false.
   - 실제 원문에 없는 사실을 절대 추가하지 마세요.
6. FAKE 라운드:
   - manipulation_code는 M1(수치·단위 왜곡), M2(시공간·맥락 절단), M3(주체·인용구 날조), M4(인과관계 비약), M5(권위체·출처 모호화) 중 라운드마다 서로 다른 유형을 우선 배정하세요.
   - 윤리 가드레일: 실존 개인의 범죄·스캔들을 날조하지 말고 숫자·시점·기관 발표·기술 사양 등 객관적 사실 요소만 교육적으로 변조하세요.
   - watermark_required는 true, pinpoint는 {{"target_segment_id": "seg_X", "expected_code": "M?"}}.
   - **매우 중요(V4 규칙)**: diff_spans[0].segment_id는 pinpoint.target_segment_id와 같아야 하며, diff_spans[0].fake_text는 반드시 해당 segment의 text 안에 **토씨 하나 틀리지 않고 정확히 포함되는 부분 문자열**이어야 합니다!
7. 돋보기 단서(clues) 4종(source_trace, cross_check, fact_ledger, ai_tone_scan):
   - 각 도구의 signal은 "clean" | "caution" | "alert" 중 하나.
   - 플레이어가 최대 2개 토큰만 열어도 합리적으로 추론할 수 있게 작성하되, "이것은 가짜입니다/진짜입니다"처럼 정답을 직접 스포일러하거나 원문의 정확한 정답 수치를 단서에 그대로 적어 주지 말고 불일치 방향·범위·맥락 단서로 제시하세요.
8. fact_brief:
   - summary_bullets는 실제 원문 기반 정확한 3줄 요약(배열 길이 정확히 3).
   - literacy_tip(AI 시대 실생활 팩트체크 팁 1문장)과 bias_feedback_on_wrong(오답 시 인지 편향 진단 1문장) 필수.

[반환 JSON 스키마 예시]
{{
  "edition_id": "{edition_date}",
  "title": "NewsPlot 데일리 에디션 #{edition_date}",
  "real_count": {real_count},
  "fake_count": {fake_count},
  "clue_budget_per_round": 2,
  "rounds": [
    {{
      "round_number": 1,
      "round_id": "{edition_date}-R1",
      "candidate_id": "C1",
      "category_tag": "테크/보안",
      "difficulty": 2,
      "classroom_safe": true,
      "verdict": "FAKE",
      "manipulation_code": "M1",
      "article_card": {{
        "display_date": "{edition_date}",
        "headline": "45자 이내 헤드라인",
        "segments": [
          {{"segment_id": "seg_1", "text": "문장 1"}},
          {{"segment_id": "seg_2", "text": "문장 2 (여기에 fake_text 정확히 포함)"}},
          {{"segment_id": "seg_3", "text": "문장 3"}}
        ],
        "watermark_required": true
      }},
      "clues": {{
        "source_trace": {{"tool": "source_trace", "label": "출처 계보", "signal": "clean", "finding": "..."}},
        "cross_check": {{"tool": "cross_check", "label": "교차 보도", "signal": "caution", "finding": "..."}},
        "fact_ledger": {{"tool": "fact_ledger", "label": "시점·수치 원장", "signal": "alert", "finding": "..."}},
        "ai_tone_scan": {{"tool": "ai_tone_scan", "label": "문체 지문", "signal": "caution", "finding": "..."}}
      }},
      "pinpoint": {{"target_segment_id": "seg_2", "expected_code": "M1"}},
      "diff_spans": [
        {{"segment_id": "seg_2", "fake_text": "세그먼트 text 내 정확한 부분 문자열", "real_text": "실제 원문 문구", "reason": "변조 이유 1줄"}}
      ],
      "fact_brief": {{
        "headline": "실제 원문 제목 (언론사)",
        "summary_bullets": ["요약 1", "요약 2", "요약 3"],
        "source_name": "언론사명",
        "source_url": "후보의 원본 https:// URL 그대로",
        "published_date": "YYYY-MM-DD",
        "literacy_tip": "실생활 판별 팁 1문장",
        "bias_feedback_on_wrong": "오답 시 인지 편향 진단 1문장"
      }}
    }}
  ]
}}

[실제 수집 뉴스 후보 목록]
{json.dumps(compact_candidates, ensure_ascii=False, indent=2)}
"""


def call_gemini_json(
    prompt: str,
    model: str,
    api_key: str,
) -> tuple[dict[str, Any], dict[str, int]]:
    """Call Gemini REST API via SSE streaming so large reasoning JSON responses never idle-timeout."""
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse"
    gen_config: dict[str, Any] = {
        "responseMimeType": "application/json",
        "temperature": 0.35,
        "maxOutputTokens": 16384,
    }
    if model.startswith(("gemini-3", "gemini-4")):
        gen_config["thinkingConfig"] = {"thinkingLevel": "LOW"}

    payload = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": gen_config,
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        endpoint,
        data=body,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    chunks_text: list[str] = []
    usage: dict[str, Any] = {}
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            for raw_line in resp:
                line = raw_line.decode("utf-8", errors="replace").strip()
                if not line.startswith("data:"):
                    continue
                data_str = line[5:].strip()
                if not data_str or data_str == "[DONE]":
                    continue
                event = json.loads(data_str)
                if event.get("usageMetadata"):
                    usage = event["usageMetadata"]
                for cand in event.get("candidates") or []:
                    for part in cand.get("content", {}).get("parts", []):
                        if part.get("thought"):
                            continue
                        if part.get("text"):
                            chunks_text.append(str(part["text"]))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")[:400]
        raise RuntimeError(f"Gemini API HTTP {exc.code}: {err_body}") from exc

    text = "".join(chunks_text).strip()
    if not text:
        raise RuntimeError("Gemini SSE stream returned empty text.")
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.S).strip()

    parsed = json.loads(text)
    tokens = {
        "prompt": int(usage.get("promptTokenCount") or 0),
        "output": int(usage.get("candidatesTokenCount") or 0) + int(usage.get("thoughtsTokenCount") or 0),
        "total": int(usage.get("totalTokenCount") or 0),
    }
    return parsed, tokens


def normalize_edition(
    edition: dict[str, Any],
    *,
    edition_date: str,
    source_dataset_rel: str,
    candidate_map: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """Deterministically normalize mechanical fields and ground candidate URLs."""
    rounds = edition.get("rounds") or []
    reals = 0
    fakes = 0

    for idx, rnd in enumerate(rounds, start=1):
        rnd["round_number"] = idx
        rnd["round_id"] = f"{edition_date}-R{idx}"

        cid = rnd.pop("candidate_id", None)
        if cid and cid in candidate_map:
            brief = rnd.setdefault("fact_brief", {})
            brief["source_url"] = candidate_map[cid]["url"]
            if not brief.get("published_date") and candidate_map[cid].get("published_at"):
                brief["published_date"] = candidate_map[cid]["published_at"]

        card = rnd.setdefault("article_card", {})
        if rnd.get("verdict") == "REAL":
            reals += 1
            rnd["manipulation_code"] = "R0"
            rnd["pinpoint"] = None
            rnd["diff_spans"] = []
            card["watermark_required"] = False
        elif rnd.get("verdict") == "FAKE":
            fakes += 1
            card["watermark_required"] = True

        clues = rnd.get("clues")
        if isinstance(clues, dict):
            for tkey, label in TOOL_LABELS.items():
                if tkey in clues and isinstance(clues[tkey], dict):
                    clues[tkey]["tool"] = tkey
                    clues[tkey].setdefault("label", label)

        diff = rnd.get("difficulty")
        if diff not in (1, 2, 3):
            rnd["difficulty"] = 2

    edition["edition_id"] = edition_date
    edition["title"] = f"NewsPlot 데일리 에디션 #{edition_date}"
    edition["source_dataset"] = source_dataset_rel
    edition["generated_at"] = datetime.now(KST).isoformat(timespec="seconds")
    edition["real_count"] = reals
    edition["fake_count"] = fakes
    edition["clue_budget_per_round"] = 2
    return edition


def rebuild_editions_index(editions_dir: Path) -> Path:
    """Scan YYYY-MM-DD.json editions and write sorted index.json."""
    entries: list[dict[str, Any]] = []
    for path in sorted(editions_dir.glob("????-??-??.json"), reverse=True):
        try:
            ed = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        rounds = ed.get("rounds") or []
        entries.append(
            {
                "edition_id": ed["edition_id"],
                "title": ed.get("title") or f"NewsPlot 데일리 에디션 #{ed['edition_id']}",
                "file": f"./data/editions/{path.name}",
                "generated_at": ed.get("generated_at") or "",
                "real_count": ed.get("real_count", 0),
                "fake_count": ed.get("fake_count", 0),
                "classroom_safe_count": sum(1 for r in rounds if r.get("classroom_safe")),
            }
        )

    index_payload = {
        "updated_at": datetime.now(KST).isoformat(timespec="seconds"),
        "latest": entries[0]["edition_id"] if entries else None,
        "editions": entries,
    }
    index_path = editions_dir / "index.json"
    index_path.write_text(json.dumps(index_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return index_path


def estimate_cost_usd(model: str, prompt_tokens: int, output_tokens: int) -> float:
    in_rate, out_rate = MODEL_PRICING_PER_1M.get(model, (0.30, 2.50))
    return (prompt_tokens / 1_000_000) * in_rate + (output_tokens / 1_000_000) * out_rate


def write_pr_summary(
    path: Path,
    *,
    edition: dict[str, Any],
    model: str,
    total_tokens: dict[str, int],
    attempts: int,
) -> None:
    cost = estimate_cost_usd(model, total_tokens["prompt"], total_tokens["output"])
    lines = [
        f"## 📰 NewsPlot 데일리 에디션 자동 생성 리포트 (`#{edition['edition_id']}`)",
        "",
        f"- **모델**: `{model}` (시도 {attempts}회)",
        f"- **토큰 사용량**: 입력 `{total_tokens['prompt']:,}` / 출력 `{total_tokens['output']:,}` / 합계 `{total_tokens['total']:,}` (추정 비용: `\\${cost:.5f}`)",
        f"- **편성**: `REAL {edition['real_count']}건` / `FAKE {edition['fake_count']}건` · `V1–V8 + S1` 검증 **PASS**",
        "",
        "| 라운드 | 판정 | 유형 | 카테고리 | 헤드라인 | 출처 |",
        "| :---: | :---: | :---: | :--- | :--- | :--- |",
    ]
    for r in edition["rounds"]:
        b = r["fact_brief"]
        lines.append(
            f"| R{r['round_number']} | `{r['verdict']}` | `{r['manipulation_code']}` | {r['category_tag']} | "
            f"{r['article_card']['headline']} | [{b['source_name']}]({b['source_url']}) |"
        )
    lines.append("")
    lines.append("> ⚠️ 머지 전 30초 검수 체크: 실존 개인 명예훼손 여부, Diff 원문 일치 여부, 3줄 요약 자연스러움 확인")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build a daily NewsPlot edition via Option A low-cost pipeline.")
    parser.add_argument("--date", default=datetime.now(KST).strftime("%Y-%m-%d"), help="Edition date (YYYY-MM-DD)")
    parser.add_argument("--days", type=int, default=2, help="Lookback days for RSS collection")
    parser.add_argument("--raw-input", type=Path, default=None, help="Reuse existing raw issues JSON")
    parser.add_argument("--model", default=os.environ.get("GEMINI_MODEL", "gemini-4-hydrogen"), help="Gemini model ID")
    parser.add_argument("--max-retries", type=int, default=2, help="Max corrective retries on V1-V8 failure")
    parser.add_argument("--editions-dir", type=Path, default=REPO_ROOT / "apps/newsplot-poc/data/editions")
    parser.add_argument("--history-file", type=Path, default=REPO_ROOT / "data/used-urls.json")
    parser.add_argument("--pr-summary-output", type=Path, default=None)
    parser.add_argument("--dry-run", action="store_true", help="Run collection & prefilter only without LLM API call")
    parser.add_argument("--allow-reuse", action="store_true", help="Allow reusing previously published URLs")
    parser.add_argument("--no-record-history", action="store_true", help="Do not update data/used-urls.json")
    args = parser.parse_args()

    # 1. Collect or load raw issues
    if args.raw_input:
        raw_path = args.raw_input.resolve()
    else:
        raw_path = REPO_ROOT / "data" / f"{args.date}-raw-issues.json"
        cmd = [
            sys.executable,
            str(COLLECTOR_SCRIPT),
            "--days",
            str(args.days),
            "--max-per-source",
            "25",
            "--output",
            str(raw_path),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if res.returncode != 0:
            print(f"ERROR: Collector failed:\n{res.stderr}", file=sys.stderr)
            return 1
        print(f"[1/5] Collected raw issues -> {raw_path.relative_to(REPO_ROOT)}")

    raw_payload = json.loads(raw_path.read_text(encoding="utf-8"))
    raw_items = raw_payload.get("items") or []
    raw_urls = {str(it.get("url") or "").strip() for it in raw_items if it.get("url")}

    # 2. Rule-based $0 prefilter
    used_urls: set[str] = set()
    if not args.allow_reuse and args.history_file.exists():
        try:
            used_urls = set(json.loads(args.history_file.read_text(encoding="utf-8")).get("urls", []))
        except json.JSONDecodeError:
            used_urls = set()

    candidates = select_candidates(raw_items, used_urls, limit=12)
    if len(candidates) < 5:
        print(f"ERROR: Only {len(candidates)} safe candidates available (need >= 5).", file=sys.stderr)
        return 1

    real_count, fake_count = determine_daily_ratio(args.date)
    print(
        f"[2/5] Pre-filtered {len(raw_items)} items -> {len(candidates)} safe candidates "
        f"(target: {real_count} REAL / {fake_count} FAKE)"
    )

    if args.dry_run:
        for c in candidates:
            print(f"  - {c['candidate_id']} [{c['source']}] ({c['_filter_score']}) {c['title']}")
        print("[DRY-RUN] Skipping Gemini API call. Estimated cost: ~$0.002/day.")
        return 0

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY environment variable is required.", file=sys.stderr)
        return 1

    # 3. Single-shot Gemini JSON generation + V1-V8 corrective retry loop
    candidate_map = {c["candidate_id"]: c for c in candidates}
    try:
        source_dataset_rel = str(raw_path.relative_to(REPO_ROOT))
    except ValueError:
        source_dataset_rel = str(raw_path)

    base_prompt = build_generation_prompt(args.date, candidates, real_count, fake_count)
    prompt = base_prompt
    total_tokens = {"prompt": 0, "output": 0, "total": 0}
    edition: dict[str, Any] | None = None
    last_errors: list[str] = []
    attempts = 0

    for attempt in range(1, args.max_retries + 2):
        attempts = attempt
        print(f"[3/5] Calling Gemini ({args.model}) attempt {attempt}/{args.max_retries + 1}...")
        generated, usage = call_gemini_json(prompt, args.model, api_key)
        for k in total_tokens:
            total_tokens[k] += usage[k]

        edition = normalize_edition(
            generated,
            edition_date=args.date,
            source_dataset_rel=source_dataset_rel,
            candidate_map=candidate_map,
        )
        last_errors = validate_edition_data(edition, raw_urls=raw_urls)
        if not last_errors:
            break

        print(f"[4/5] Validation found {len(last_errors)} issue(s); preparing corrective retry...")
        for err in last_errors:
            print(f"      - {err}")

        prompt = (
            "아래 JSON은 NewsPlot 자동 검증(V1~V8)에서 다음 오류가 발생했습니다.\n"
            + "\n".join(f"- {e}" for e in last_errors)
            + "\n\n오류 항목만 정확히 수정하여 완전한 DailyEdition JSON 전체를 다시 출력하세요. "
            "특히 V4 오류의 경우 diff_spans[].fake_text가 해당 segment.text에 토씨 하나 틀리지 않고 정확히 포함되도록 수정하고, "
            "V7 오류의 경우 아래 후보 URL 중 하나를 그대로 사용하세요.\n\n"
            f"[후보 URL 목록]\n{json.dumps({c['candidate_id']: c['url'] for c in candidates}, ensure_ascii=False)}\n\n"
            f"[수정 대상 JSON]\n{json.dumps(edition, ensure_ascii=False)}"
        )

    if last_errors or edition is None:
        print("ERROR: Edition failed V1-V8 validation after all retries:", file=sys.stderr)
        for err in last_errors:
            print(f"  FAIL: {err}", file=sys.stderr)
        return 1

    cost_usd = estimate_cost_usd(args.model, total_tokens["prompt"], total_tokens["output"])
    print(
        f"[4/5] V1-V8 + S1 validation PASSED | tokens={total_tokens['total']:,} "
        f"(in={total_tokens['prompt']:,}, out={total_tokens['output']:,}) | est_cost=${cost_usd:.5f}"
    )

    # 5. Write static CMS edition + index.json + history + PR summary
    args.editions_dir.mkdir(parents=True, exist_ok=True)
    edition_path = args.editions_dir / f"{args.date}.json"
    edition_path.write_text(json.dumps(edition, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    index_path = rebuild_editions_index(args.editions_dir)

    if not args.no_record_history:
        new_urls = [r["fact_brief"]["source_url"] for r in edition["rounds"]]
        merged = sorted(used_urls | set(new_urls))
        args.history_file.parent.mkdir(parents=True, exist_ok=True)
        args.history_file.write_text(
            json.dumps({"updated_at": edition["generated_at"], "urls": merged}, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    if args.pr_summary_output:
        write_pr_summary(
            args.pr_summary_output,
            edition=edition,
            model=args.model,
            total_tokens=total_tokens,
            attempts=attempts,
        )

    print(f"[5/5] Saved edition -> {edition_path.relative_to(REPO_ROOT)} & updated {index_path.relative_to(REPO_ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
