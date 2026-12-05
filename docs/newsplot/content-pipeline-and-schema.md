# NewsPlot 콘텐츠 파이프라인 & 데이터 스키마 명세

- **버전**: v1.0
- **작성일**: 2026-12-02
- **연계 문서**: [game-design-document.md](./game-design-document.md) · [sample-edition-2026-11-30.json](./sample-edition-2026-11-30.json)
- **상류 데이터 소스**: [collect_weekly_issues.py](file:///Users/wonil/Workspace/IdeaCollector/.agents/skills/weekly-issue-idea-collector/scripts/collect_weekly_issues.py) 출력(`data/YYYY-MM-DD-raw-issues.json`)

---

## 1. 엔드투엔드 콘텐츠 파이프라인 (IdeaCollector 연동)

`NewsPlot`은 기존 `IdeaCollector`가 수집하는 7개 공개 채널의 원시 이슈 JSON(`data/YYYY-MM-DD-raw-issues.json`)을 입력으로 받아, 매일 오전 07:00(KST) 발행할 5라운드 데일리 에디션(`daily-edition-YYYY-MM-DD.json`)을 반자동으로 생성·검수한다.

```mermaid
flowchart TD
    A["1. 원시 이슈 수집\ncollect_weekly_issues.py\n(data/YYYY-MM-DD-raw-issues.json)"] --> B["2. 안전성·소재 1차 필터링\n사망·참사·미성년·정쟁 제외\n검증 가능 사실(수치/시점/출처) 선별"]
    B --> C["3. 이슈 클러스터링 & 팩트 추출\n원문 제목·언론사·발행일·핵심 수치·교차보도 수 구조화"]
    C --> D["4. 데일리 5라운드 편성\nREAL(R0) 2~3건 유지 +\nFAKE(M1~M6) 2~3건 변조 생성"]
    D --> E["5. 돋보기 단서(4종) & Diff Span 생성\nsegment_id 매칭 · 편향 진단 문구 작성"]
    E --> F["6. 자동 스키마·팩트 무결성 검증\n원문 URL 존재 확인 · Diff 텍스트 정확 매칭 · 안전 룰 체크"]
    F --> G["7. 휴먼 에디터 5분 최종 검수\n명예훼손·오해 소지 최종 승인"]
    G --> H["8. 데일리 에디션 배포\ndaily-edition-YYYY-MM-DD.json"]
```

### 파이프라인 단계별 입출력 요약
1. **원시 입력 (`RawIssueItem`)**: `collect_weekly_issues.py`가 생성한 `source`, `category`, `title`, `url`, `published_at`, `score`, `comments`, `summary`를 그대로 소비한다.
2. **안전성·적합성 필터 (`Safety & Playability Gate`)**:
   - **제외 대상**: 사망·자살·참사·전쟁 피해자 희화화, 미성년 범죄, 진행 중 형사사건 실명 조작, 단순 판촉 광고, 가치 판단형 정치 논평.
   - **우선 채택 대상**: ① 복수 언론이 교차 보도한 놀라운 실제 사건(`R0` 후보), ② 명확한 숫자·비율·단위·시점·기관명이 포함된 테크·경제·사회·과학 기사(`M1`~`M5` 변조 후보).
3. **비율 랜덤화 (`Anti-Meta Balancing`)**:
   - 데일리 5라운드에서 `REAL`과 `FAKE`의 개수를 매일 `2:3` 또는 `3:2`로 랜덤 배치하고, 라운드 순서도 섞어 플레이어가 남은 문제 수로 정답을 역산하지 못하게 한다.
4. **자동 검증 (`Automated QA Gate`)**:
   - 모든 라운드의 `fact_brief.source_url`이 실제 `data/YYYY-MM-DD-raw-issues.json` 원시 데이터(또는 검증된 1차 출처)에 존재하는지 대조한다.
   - `FAKE` 라운드의 `pinpoint.target_segment_id`가 `article_card.segments`에 실제 존재하고, `diff_spans[].fake_text`가 해당 세그먼트 텍스트의 부분 문자열인지 자동 검증한다.

---

## 2. 데이터 스키마 명세 (TypeScript Interfaces)

프론트엔드(Next.js/React)와 백엔드 파이프라인(Python/Node)이 공유하는 표준 데이터 계약이다.

```typescript
export type Verdict = "REAL" | "FAKE";

export type ManipulationCode =
  | "R0" // 현실이 진짜 막장 (Real Plot Twist)
  | "M1" // 수치·단위 왜곡 (Metric Inflation)
  | "M2" // 시공간·맥락 절단 (Time/Context Warp)
  | "M3" // 주체·인용구 날조 (Hallucinated Quote)
  | "M4" // 인과관계 비약 (Causal Leap)
  | "M5" // 권위체·출처 모호화 (Synthetic Slop)
  | "M6"; // 완전 허구 창작 (Pure Fabrication)

export type ClueToolType =
  | "source_trace" // 🏛️ 출처 계보
  | "cross_check"  // 📡 교차 보도
  | "fact_ledger"  // 🔢 시점·수치 원장
  | "ai_tone_scan"; // 🧬 문체 지문

export interface ArticleSegment {
  segment_id: string; // 예: "seg_1", "seg_2" (Pinpoint 탭 단위)
  text: string;
}

export interface ClueItem {
  tool: ClueToolType;
  label: string;        // UI 표시명 (예: "시점·수치 원장")
  signal: "clean" | "caution" | "alert"; // 단서 위험도 신호등
  finding: string;      // 돋보기 클릭 시 공개되는 단서 텍스트 (1~2문장)
}

export interface DiffSpan {
  segment_id: string;
  fake_text: string;    // 기사 카드에 표시된 변조 문구 (세그먼트 내 정확 일치 필수)
  real_text: string;    // 실제 원문 기반 정정 문구
  reason: string;       // 무엇이 어떻게 왜곡되었는지 1줄 설명
}

export interface PinpointConfig {
  target_segment_id: string;           // 정답 구절 segment_id
  acceptable_segment_ids?: string[];   // 복수 정답 허용 시 추가 ID
  expected_code: Exclude<ManipulationCode, "R0">;
}

export interface FactBrief {
  headline: string;             // 실제 원문 기반 정확한 제목
  summary_bullets: string[];    // 실제 뉴스 핵심 3줄 요약 (정확히 3개 권장)
  source_name: string;          // 언론사/플랫폼명 (예: "보안뉴스", "GeekNews")
  source_url: string;           // 실제 수집된 원문 https:// 링크
  published_date: string;       // YYYY-MM-DD
  literacy_tip: string;         // AI 시대 실생활 판별 팁 1문장
  bias_feedback_on_wrong: string; // 플레이어가 오답 시 노출할 인지 편향 피드백
}

export interface NewsRound {
  round_number: number;         // 1 ~ 5
  round_id: string;             // 예: "2026-11-30-R1"
  category_tag: string;         // 예: "글로벌/사회", "테크/보안", "교육/AI"
  difficulty: 1 | 2 | 3;        // 1성 ~ 3성
  classroom_safe: boolean;      // 교육용(순한 맛) 프리셋 포함 가능 여부
  verdict: Verdict;
  manipulation_code: ManipulationCode;
  article_card: {
    display_date: string;       // 카드 상단 표기 날짜 (M2 시점 왜곡 시 변조 가능)
    headline: string;
    segments: ArticleSegment[]; // 3~5개 클릭 가능한 문장/구절 세그먼트
    watermark_required: boolean; // FAKE일 때 항상 true
  };
  clues: Record<ClueToolType, ClueItem>;
  pinpoint: PinpointConfig | null; // REAL이면 null, FAKE이면 필수
  diff_spans: DiffSpan[];          // REAL이면 빈 배열 [], FAKE이면 최소 1개
  fact_brief: FactBrief;
}

export interface DailyEdition {
  edition_id: string;           // 예: "2026-11-30"
  title: string;                // 예: "NewsPlot 데일리 에디션 #2026-11-30"
  source_dataset: string;       // 예: "data/2026-11-30-raw-issues.json"
  generated_at: string;         // ISO-8601 (Asia/Seoul)
  real_count: number;
  fake_count: number;
  clue_budget_per_round: number; // 기본값 2
  rounds: NewsRound[];           // 정확히 5개
}
```

---

## 3. AI 변조 라운드 생성 프롬프트 가드레일

LLM으로 `FAKE` 라운드 초안을 생성할 때 아래 제약 조건을 시스템 프롬프트에 강제한다.

1. **원문 근거 필수 (Grounded Mutation)**:
   - `M1`~`M4` 변조는 반드시 입력된 실제 뉴스 아이템 1~2건을 원본으로 삼고, 변조 지점을 `diff_spans`에 정확히 기록해야 한다.
   - `fact_brief`의 모든 문장과 `source_url`은 **오직 원시 데이터에 실제로 존재하는 사실과 URL만** 사용한다. 절대 URL이나 원문 통계를 지어내지 않는다.
2. **공정한 단서 설계 (Fair Solvability Rule)**:
   - 플레이어가 돋보기 토큰 2개 이내를 합리적으로 선택했을 때, **외부 검색 없이 카드와 단서만으로 정답을 논리적으로 도출**할 수 있어야 한다.
   - `clues` 4종 중 최소 2개는 판결에 결정적인 단서(`alert` 또는 `clean` 교차 검증)를 포함하되, 단서 문구에 "이것은 가짜입니다"처럼 정답을 직접 스포일러하는 표현은 금지한다.
3. **명예훼손·2차 오보 원천 차단 (Safety Guard)**:
   - 실존 개인에게 범죄 혐의, 비위, 사생활 스캔들을 새로 창작해 덧붙이지 않는다.
   - 숫자·시점·기관 공동성명·기술 사양처럼 **객관적 검증 대상이 뚜렷하고 교육적 가치가 높은 요소**만 변조한다.
4. **세그먼트 길이 제약 (Mobile UX Fit)**:
   - `article_card.headline`은 45자 이내, `segments`는 3~4개(총합 120~200자 이내)로 작성해 모바일 390×844 화면에서 스크롤 없이 한눈에 읽히도록 맞춘다.

---

## 4. 자동 무결성 검증 체크리스트 (Validation Rules)

에디션 JSON 배포 전 아래 검증 규칙이 모두 통과(Exit Code 0)해야 한다.

| 검사 ID | 규칙 설명 | 실패 시 조치 |
| :---: | :--- | :--- |
| `V1` | `rounds` 길이가 정확히 5이고 `real_count + fake_count == 5`, `real_count ∈ {2, 3}` | 재편성 |
| `V2` | `verdict == "REAL"`이면 `manipulation_code == "R0"`, `pinpoint == null`, `diff_spans == []`, `watermark_required == false` | 스키마 수정 |
| `V3` | `verdict == "FAKE"`이면 `manipulation_code ∈ {M1..M6}`, `pinpoint != null`, `len(diff_spans) >= 1`, `watermark_required == true` | 스키마 수정 |
| `V4` | 모든 `diff_spans`의 `segment_id`가 `article_card.segments`에 존재하고, `fake_text`가 해당 세그먼트 `text`에 정확히 포함됨 | Diff 재정렬 |
| `V5` | `pinpoint.target_segment_id`가 `article_card.segments`에 존재함 | 세그먼트 ID 수정 |
| `V6` | 모든 라운드가 4개 돋보기 도구(`source_trace`, `cross_check`, `fact_ledger`, `ai_tone_scan`)를 빠짐없이 보유함 | 누락 단서 보완 |
| `V7` | 모든 `fact_brief.source_url`이 `https://`로 시작하며 `source_dataset` 원시 JSON 내 실제 수집 URL과 일치함 | 출처 재검증 |
| `V8` | `fact_brief.summary_bullets`가 3개이며 `literacy_tip` 및 `bias_feedback_on_wrong`이 비어 있지 않음 | 해설 보완 |
