---
name: weekly-issue-idea-collector
description: >-
  Collect and analyze the past 7 days' most talked-about global and Korean issues,
  derive actionable coding solution ideas (web apps, mobile apps, data analysis,
  automation/CLI, AI agents), score them against a 100-point rubric, and generate
  a ranked Korean weekly report. Use whenever the user asks to research weekly
  trending issues and rank software/coding ideas from them. 일주일간 주요 이슈를
  조사·정리하고 코딩으로 해결할 수 있는 아이디어를 도출·순위화할 때 사용합니다.
---

# Weekly Issue & Coding Idea Collector

지난 7일간 국내외에서 가장 많은 관심을 받은 주요 이슈를 수집·클러스터링하고, 그중 **코딩(앱, 웹, 데이터 분석, 자동화, AI 에이전트)**으로 해결할 수 있는 실질적 소프트웨어 아이디어를 도출해 100점 루브릭으로 순위를 매기는 워크플로우다.

## Workflow Steps

### 1. 최근 7일 이슈 데이터 수집
아래 스크립트를 실행해 7개 공개 소스(Hacker News, GitHub Trending, GeekNews, Product Hunt, Google 뉴스 한국/테크/글로벌)에서 최근 7일 데이터를 수집하고 오늘 날짜(`YYYY-MM-DD`) 기준으로 저장한다.

```bash
python3 .agents/skills/weekly-issue-idea-collector/scripts/collect_weekly_issues.py \
  --days 7 \
  --max-per-source 25 \
  --output data/YYYY-MM-DD-raw-issues.json
```

- `sources_meta`에서 소스별 성공 여부(`ok`/`error`)와 수집 건수를 확인한다.
- 특정 소스가 일시 오류를 반환하더라도 나머지 정상 소스로 분석을 진행하고, 리포트 메타데이터에 실제 수집 건수만 정확히 반영한다.

### 2. 이슈 클러스터링 및 교차 검증
수집된 JSON(`data/YYYY-MM-DD-raw-issues.json`)을 분석해 중복·유사 주제를 하나의 이슈 클러스터로 묶는다.
- **교차 채널 신호** (예: Hacker News + GeekNews + Google 뉴스 동시 등장)와 **정량 지표** (HN points/comments, GitHub stars)를 우선 반영해 **상위 7~10개 핵심 이슈**를 선정한다.
- 추가 맥락 확인이 필요한 이슈는 `search_web` 등으로 팩트만 보강하되, **수집 데이터나 실제 조회 결과에 없는 URL·수치·사실은 절대 지어내지 않는다**.

### 3. 코딩 솔루션 아이디어 도출
선정된 핵심 이슈마다 "소프트웨어로 줄일 수 있는 페인포인트가 무엇인가?"를 질문해 **코딩 솔루션 아이디어**를 도출한다.
- **분야**: `웹 앱`, `모바일 앱`, `데이터 분석/대시보드`, `크롬 확장/CLI 자동화`, `AI 에이전트/워크플로우`
- 단순 뉴스 소비·정쟁·가십성 이슈는 억지로 아이디어를 만들지 않고 제외 목록으로 분리한다.

### 4. 루브릭 기반 정량 평가 및 순위화
[scoring_rubric.md](./references/scoring_rubric.md)의 5개 항목(총 100점: 시의성 25 + 적합성 25 + 구현성 20 + 차별성 15 + 임팩트 15)을 적용해 최소 5개(권장 7~8개) 아이디어를 채점하고 총점 내림차순으로 정렬한다.

### 5. 주간 리포트 작성
[report_template.md](./resources/report_template.md)의 섹션 구조와 제목을 그대로 준수해 `reports/YYYY-MM-DD-weekly-ideas.md`에 한국어 리포트를 저장한다.
- 상위 5개 아이디어(`Top 5`)는 문제 정의, 타겟 사용자, MVP 핵심 기능, 추천 기술 스택, 데이터/API 출처, 차별점 및 리스크 대응까지 구체적으로 작성한다.

### 6. 리포트 구조·무결성 검증
리포트 작성 후 반드시 검증 스크립트를 실행해 exit code `0`(`PASS`)을 확인한다.

```bash
python3 .agents/skills/weekly-issue-idea-collector/scripts/validate_report.py \
  reports/YYYY-MM-DD-weekly-ideas.md
```

- 검증 실패 시 누락된 섹션, 순위표 정렬/점수 형식, 외부 링크(`https://` 최소 5개) 요건을 수정한 뒤 재검증한다.
- 최종 응답에서는 생성된 리포트 파일 링크와 Top 3~5 순위 요약을 간결히 보고한다.
