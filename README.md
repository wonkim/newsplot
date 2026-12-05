# IdeaCollector

지난 7일간 국내외에서 가장 주목받은 주요 이슈를 자동 수집·분석하고, **코딩(웹 앱, 모바일 앱, 데이터 분석, 자동화, AI 에이전트)**으로 해결할 수 있는 소프트웨어 아이디어를 도출해 100점 루브릭으로 순위를 정리하는 Antigravity 자동화 워크스페이스입니다.

## 디렉터리 구조

```text
IdeaCollector/
├── README.md
├── .agents/
│   └── skills/
│       └── weekly-issue-idea-collector/
│           ├── SKILL.md                          # 스킬 정의 및 6단계 워크플로우
│           ├── scripts/
│           │   ├── collect_weekly_issues.py      # 7개 공개 소스 최근 7일 이슈 수집기
│           │   └── validate_report.py            # 주간 리포트 구조·점수·링크 검증기
│           ├── references/
│           │   └── scoring_rubric.md             # 100점 만점 정량 평가 루브릭
│           └── resources/
│               └── report_template.md            # 표준 한국어 리포트 템플릿
├── .github/
│   └── workflows/
│       ├── daily-newsplot.yml                    # 매일 06:00 KST 데일리 에디션 자동 생성·커밋·Pages 무인 게시
│       └── deploy-pages.yml                      # apps/newsplot-poc GitHub Pages 무료 정적 배포
├── apps/
│   └── newsplot-poc/                             # "NewsPlot: 현실이 더 막장" 플레이어블 웹 PoC
├── data/
│   ├── YYYY-MM-DD-raw-issues.json                # 수집된 원시 이슈 JSON
│   └── used-urls.json                            # NewsPlot 기출 기사 URL 중복 방지 이력
├── docs/
│   └── newsplot/
│       ├── game-design-document.md               # "NewsPlot: 현실이 더 막장" 마스터 GDD
│       ├── content-pipeline-and-schema.md        # IdeaCollector 연동 파이프라인 및 스키마 명세
│       └── sample-edition-2026-11-30.json        # 실제 수집 뉴스 기반 5라운드 샘플 에디션
├── firebase.json                                 # Cloud Firestore 보안 규칙 배포 설정
├── firestore.rules                               # 익명 인증 1인 1회 제출·원자적 백분위 집계 보안 규칙
├── reports/
│   └── YYYY-MM-DD-weekly-ideas.md                # 검증 완료된 주간 아이디어 리포트
└── scripts/
    ├── build_daily_edition.py                    # 안 A 데일리 에디션 생성기 (기본 모델: gemini-4-hydrogen)
    ├── validate_edition.py                       # V1~V8 + S1 에디션 자동 검증기
    └── tests/
        └── test_pipeline.py                      # 파이프라인·검증기 단위 테스트
```

## 수집 소스 (7개 공개 채널)

`collect_weekly_issues.py`는 인증 키 없이 동작하는 Python 표준 라이브러리 기반 수집기로 다음 소스를 조회합니다.

1. **Hacker News** (Algolia API — 최근 7일 상위 포인트·댓글 스토리)
2. **GitHub Trending** (GitHub Search API — 최근 7일 신규 생성 급상승 리포지토리)
3. **GeekNews** (`news.hada.io` Atom 피드 — 한국 개발/기술/스타트업 뉴스)
4. **Product Hunt** (Atom 피드 — 신규 글로벌 프로덕트 런칭)
5. **Google 뉴스 한국 주요 뉴스** (RSS 2.0)
6. **Google 뉴스 한국 테크** (RSS 2.0)
7. **Google 뉴스 글로벌(US)** (RSS 2.0)

## 실행 방법

### 1. 에이전트에서 수동 실행
Antigravity 채팅에서 아래와 같이 요청하면 `weekly-issue-idea-collector` 스킬이 활성화됩니다.
- `"지난 일주일 주요 이슈 정리하고 코딩 아이디어 순위 뽑아줘"`
- `"weekly-issue-idea-collector 스킬 실행해서 이번 주 리포트 만들어줘"`

### 2. CLI로 수집 및 리포트 검증 직접 실행
```bash
# 최근 7일 원시 데이터 수집
python3 .agents/skills/weekly-issue-idea-collector/scripts/collect_weekly_issues.py \
  --days 7 \
  --max-per-source 25 \
  --output data/2026-11-21-raw-issues.json

# 작성된 리포트 형식/점수/링크 검증
python3 .agents/skills/weekly-issue-idea-collector/scripts/validate_report.py \
  reports/2026-11-21-weekly-ideas.md

# NewsPlot PoC 웹 게임 로컬 실행 (http://localhost:8765)
python3 -m http.server 8765 --directory apps/newsplot-poc

# NewsPlot 안 A 데일리 에디션 자동 생성 (GEMINI_API_KEY 필요, --dry-run은 무료 사전필터만 실행)
python3 scripts/build_daily_edition.py --date 2026-12-05 --days 2
python3 scripts/validate_edition.py apps/newsplot-poc/data/editions/2026-12-05.json --raw-dataset data/2026-12-05-raw-issues.json
```

## 주간 스케줄 자동화 (`Weekly Issue & Coding Idea Collector`)

- **실행 주기**: 매주 월요일 오전 9:00 (`Asia/Seoul`)
- **동작 방식**: 독립된 새 에이전트 대화를 시작해 `weekly-issue-idea-collector` 스킬을 실행하고 `reports/YYYY-MM-DD-weekly-ideas.md`를 생성·검증합니다.
- **활성화 및 수정**: Antigravity의 **Automations** 대시보드에서 `Weekly Issue & Coding Idea Collector`를 활성화하거나 실행 주기·권한을 조정할 수 있습니다.
