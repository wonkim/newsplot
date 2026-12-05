# 주간 주요 이슈 & 코딩 솔루션 아이디어 리포트 (2026-11-23)

- **기준 기간**: 2026-11-16 ~ 2026-11-23 (최근 7일)
- **생성 일시**: 2026-11-23 09:05 (Asia/Seoul)
- **수집 소스 및 건수**: 총 170건 (Hacker News 25건, GitHub Trending 25건, GeekNews 20건, Product Hunt 25건, Google 뉴스 한국 25건, Google 뉴스 테크 한국 25건, Google 뉴스 글로벌 25건)

---

## 1. 금주의 핵심 요약 (Top 3 Picks)

1. **1위: PromptLeak Canary (`94/100`)** — AI 공급망(프롬프트 로깅 탈취·자격증명 유출) 및 대규모 개인정보 유출 이슈에 대응해, LLM 호출 시 민감정보 마스킹과 추적용 카나리 토큰을 자동 주입·감시하는 보안 프록시 에이전트
2. **2위: DecoyPrice Radar (`89/100`)** — 아마존 블랙프라이데이·사이버먼데이 '허위 할인' 조사 이슈에서 도출한, 과거 가격 추적 기반으로 실질 할인율과 기만적 할인 배지(Decoy Score)를 실시간 판별하는 크롬 확장 프로그램
3. **3위: SpecGuard Port (`88/100`)** — GitHub 급상승 레거시 Rust 포팅 프로젝트(`rust-anything`, `fast-anything`)와 에이전트 명세 준수 논의에 착안해, 프로파일링 핫스팟 선별 및 행동 동등성 스냅샷 검증을 강제하는 AI 리팩토링 워크플로우

> **이번 주 트렌드 인사이트**: 이번 주 글로벌 기술 커뮤니티에서는 **리만 가설(GRH) 증명 주장과 Lean4 형식 검증**, 그리고 **AI 코딩 에이전트의 부분 포팅·자율 실행**이 폭발적인 관심을 모았으며, 동시에 **AI 추론 공급망에서의 프롬프트 유출·대규모 개인정보 침해(한전 152만 건)** 등 보안 위기가 정면에 부각되었다. 국내에서는 **수능·리트·공무원 시험 AI 부정행위 파동**과 **글로벌 AI 증시 투매(‘블랙먼데이’ 우려)**가 핵심 사회·경제 이슈로 부상하며, 기술의 빠른 확산 뒤에 따라오는 **검증·보안·투명성 소프트웨어**의 필요성이 강하게 드러났다.

---

## 2. 금주의 주요 관심 이슈

수집된 170건의 데이터를 주제별로 클러스터링하여 교차 채널 신호와 정량 지표가 가장 높은 8개 핵심 이슈를 정리한다.

### 이슈 1. AI 코딩 에이전트의 점진적 포팅·병렬 QA·자율 실행 생태계 확산
- **카테고리 / 출처**: 글로벌 오픈소스 · GitHub Trending, GeekNews, Product Hunt
- **관심도 지표**: `rust-anything` GitHub 7,980 stars (639 forks), `fast-anything` 1,868 stars, `mobile-agent-testers` 513 stars, GeekNews·Product Hunt 다수 동시 등재
- **핵심 요약**: 기존 TypeScript·Python·Ruby 앱의 동작 기록과 대조하며 코드를 단계적으로 Rust로 포팅하거나(`rust-anything`), 느린 상위 5% 핫스팟만 선별해 재작성하는(`fast-anything`) 에이전트 도구가 급부상했다. 또한 Slack에서 PR까지 자율 실행하는 오픈소스 에이전트 `OpenComputer`, 자리 비운 사이 동작하는 `Omi CLI`, 명세 준수와 검증의 중요성을 다룬 글 등 **"에이전트에게 일을 어떻게 시키고 결과를 검증할 것인가"**로 화두가 이동하고 있다.
- **관련 링크**:
  - [erkamyaman/rust-anything (GitHub)](https://github.com/erkamyaman/rust-anything)
  - [EL4CTEO/fast-anything (GitHub)](https://github.com/EL4CTEO/fast-anything)
  - [Show HN: OpenComputer - Devin의 오픈소스 대안 (GeekNews)](https://news.hada.io/topic?id=37650&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [AI 에이전트는 적힌 것을 지킨다 (GeekNews)](https://news.hada.io/topic?id=37647&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Omi CLI (Product Hunt)](https://www.producthunt.com/products/omi-cli)

### 이슈 2. AI 공급망 프롬프트 탈취 및 한전 152만 건 유출 등 연쇄 보안 위기
- **카테고리 / 출처**: 보안 / 인프라 · Hacker News, GeekNews, Google 뉴스 한국, GitHub Trending
- **관심도 지표**: HN Nginx RCE 1,516 points / 644 comments, Java4Shell 1,185 points / 339 comments, 한전 152만여 건 개인정보 유출 국내 전 매체 보도
- **핵심 요약**: 보안기업 Dragos가 약 200만 건의 AI 프롬프트에 추적 가능한 카나리 토큰을 심어 실험한 결과, AI 호스팅 제공업체 유출 자격증명 악용 및 추론 마켓플레이스 리셀러의 기본 로깅을 통한 프롬프트 탈취 정황이 확인되었다. 같은 주 Nginx HTTP/2 RCE(CVE-2026-123633 등)와 OpenJDK Base64 RCE(`Java4Shell`)가 공개되었고, 국내에서는 한국전력공사(‘한전ON’·조달망) 해킹으로 주민·계좌·카드번호 포함 약 152만 건이 유출되며 보안 위기감이 고조되었다.
- **관련 링크**:
  - [AI 공급망 보안: 카나리 토큰이 발견한 것들 (GeekNews)](https://news.hada.io/topic?id=37652&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Unauthenticated remote code execution in Nginx (Wiz)](https://www.wiz.io/blog/nginx-http2-rce-vulnerabilities)
  - [Java4Shell: RCE in OpenJDK when processing Base64](https://calif.io/java4shell/)
  - [주민·계좌·카드번호도 털렸다... 한전, 개인정보 150만건 유출 (조선일보)](https://news.google.com/rss/articles/CBMijwFBVV95cUxORzRPRHJRRjU2Zk5ENkVFSFQza0FqSXh5cjM1bmJrNnlScUZVUWhlLUFlR0pnaFVwVFhPQW1ZMUNaNHF5eFJpWlF5VnMxOUFlX01LVDVITndmTktXN3dVZC1GbHpTTHJIdm43QzJKN2dfelZOV2hIbkJXXzZYaFp2NzV0RWQ4R0FnSzV0VTl5MA?oc=5)

### 이슈 3. 일반화 리만 가설(GRH) 증명 주장 및 Lean4 형식 검증 열풍
- **카테고리 / 출처**: 기초과학 / AI 수학 · Hacker News, GitHub Trending, GeekNews
- **관심도 지표**: HN 2,905 points / 2,085 comments (주간 1위) & 2,446 points (2위) & Lean 검증 1,209 points, GitHub 관련 저장소 1,100+ stars
- **핵심 요약**: Levent Alpöge가 일반화 리만 가설(GRH)의 증명과 Lean4 형식화 코드를 공개하고, Alessandro Masullo의 후속 발표가 이어지면서 글로벌 수학·개발자 커뮤니티가 들끓었다. 공개된 Lean 소스 175,187개 모듈이 표준 공리 3종만으로 컴파일 및 독립 커널(`lean4lean`, `nanoda`, `con-leche`) 검증을 통과했으나, 방대한 코드와 실제 수학적 명세 간의 대조는 아직 인간 전문가의 검토가 완료되지 않아 검증 작업이 진행 중이다.
- **관련 링크**:
  - [Levent Alpöge claims proof of the Generalized Riemann Hypothesis (PDF)](https://alpo.ge/remark.pdf)
  - [Lean verification of the Riemann Hypothesis (Lean Community)](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/)
  - [leanprover-community/riemann-hypothesis (GitHub)](https://github.com/leanprover-community/riemann-hypothesis)
  - [리만 가설 Lean 증명의 검증 파일 (GeekNews)](https://news.hada.io/topic?id=37646&utm_source=geeknews&utm_medium=rss&utm_campaign=news)

### 이슈 4. 수능·리트·공무원 시험 ‘AI 부정행위’ 파동 및 교실 기기 통제 논란
- **카테고리 / 출처**: 한국 사회 / 교육 · Google 뉴스 한국, Google 뉴스 테크 한국, Hacker News
- **관심도 지표**: 국내 주요 언론 전 매체 톱뉴스(장관 면직·대통령 법적 근거 마련 지시), HN 학교 스마트폰 금지 연구 1,308 points / 648 comments
- **핵심 요약**: 수능과 리트(LEET) 시험에서 첨단 전자기기를 이용한 AI 커닝 비즈니스가 적발되고, 5년 새 공무원 시험 금지기기 적발도 최다를 기록하면서 국가시험 신뢰도 하락(수험생·학부모 90% 우려)과 함께 교육부 장관이 결국 하차했다. 한편 해외에서는 학교 내 스마트폰 금지 정책이 학업 성취도를 점진적으로 개선한다는 뉴욕타임스 연구 보도가 HN 상위권을 차지하며 시험장·교육 현장의 디지털 기기 통제 기술이 주목받았다.
- **관련 링크**:
  - [리트·수능까지 뒤흔든 ‘AI 부정행위’…흔들리는 시험 공화국에 남은 질문들 (경향신문)](https://news.google.com/rss/articles/CBMiWkFVX3lxTE9OMHBBQmN3cTc3ZkF1aWU0QkQ5ODNmalJIOVFyWFB3azVPMGRCN2lsME5xY09CTjRZTkp3Y3FQempDXzl1MlowT0QtQzVFckNCRm15S0lwQ1k1UdIBX0FVX3lxTFAycWUtSEw1dW5XSWI2THduSDNLa3JwdlVETzk3RDdJbUNqQWM4RV84ekROWnF0ZVVxbXo3T0VDR2Z0REVjQnBMbnBOTWRQMlhLRmJza0MwdEVEWkVXc3Vn?oc=5)
  - [최교진, 수능 부정 무사안일 대처에 ‘나이’ 발언 겹쳐 결국 하차 (한겨레)](https://news.google.com/rss/articles/CBMia0FVX3lxTE9zcjRvZ3A1QlAycVNZTVpXVk1tUFV0Sks2QUVBb0lORDBPNHlFQkl4Y05vLUtPR0NRSlFESFpfemJYSDBINGd5XzQ5TWEwZUlWOWs3bHZyUTVzMV9GaV9jejlmUFEtenU5OTAw?oc=5)
  - [New Evidence Shows School Phone Bans Are Gradually Improving Test Scores (NYT)](https://www.nytimes.com/2026/11/17/upshot/school-phone-bans-study-scores.html)

### 이슈 5. AI 증시 투매(‘블랙먼데이’ 공포)·Anthropic 나스닥 상장·차세대 모델 경쟁
- **카테고리 / 출처**: 테크 산업 / 금융 · Hacker News, Google 뉴스 한국, Google 뉴스 테크 한국, Google 뉴스 글로벌
- **관심도 지표**: HN Anthropic 상장 1,140 points / 2,331 comments, GPT-6.2 1,347 points, Gemini 4 Neon 1,066 points, 국내 증안펀드 가동 준비 보도 다수
- **핵심 요약**: `GPT-6.2 Astra/Sol`, `Gemini 4 Neon`, `Inkling 2 Mini`, `Qwen4-Max` 등 차세대 AI 모델이 연이어 발표되고 Anthropic이 나스닥에 상장했으나, AI 수익성·공급망(엔비디아 수출통제 및 수장 공백)에 대한 월가의 의구심이 커지며 한국·중국·미국 기술주 동반 투매와 국내 증시 ‘블랙먼데이’ 우려가 불거졌다. 한국 정부는 18년 만에 증안펀드 즉시 가동 준비에 착수했다.
- **관련 링크**:
  - [Anthropic’s Nasdaq debut (Reuters)](https://www.reuters.com/business/finance/anthropics-historic-debut-put-ais-promise-peril-wall-st-test-2026-11-19/)
  - [GPT‑6.2 Astra and Sol (OpenAI)](https://openai.com/index/introducing-gpt-6-2-astra-sol/)
  - [Gemini 4 Neon (Google)](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/)
  - [증시 AI충격파 "코스피, 이미 IT버블 붕괴 수준" (연합인포맥스)](https://news.google.com/rss/articles/CBMicEFVX3lxTE9LVVJRZXl0b01sMmE0Y0JwdEQzelYwclh1WWVtTm5xajlmT3pFY1JnOFZrMjRaTXdEdGxqcUVVbTUtVjZucjNpNDBHcjBVY2dWdFg2NTd0RFlpRURCUHQ0S2tJZTlNQXkydjlJSlBuYmQ?oc=5)

### 이슈 6. AI 데이터센터 화석연료·탄소 배출 급증 경고와 COP31 기후협상 결렬
- **카테고리 / 출처**: 에너지 / ESG · Hacker News, GeekNews, Google 뉴스 글로벌, Google 뉴스 테크 한국
- **관심도 지표**: HN 854 points / 865 comments, GeekNews 등재, COP31 결렬 글로벌 주요 외신 톱뉴스
- **핵심 요약**: 2028년 Anthropic 데이터센터 전력의 87%가 가스·11%가 석탄에서 공급될 것이라는 분석과, 미국 대형 데이터센터 403곳의 연간 CO₂ 배출량이 2,570만 톤(54% 화석연료)에 달한다는 연구가 주목받았다. 동시에 튀르키예 COP31 유엔 기후협상이 화석연료 감축 합의를 이루지 못한 채 결렬되고 SMR(소형원전) 차질 소식까지 겹치며, AI 컴퓨팅 전력·탄소 관리 문제에 관심이 쏠렸다.
- **관련 링크**:
  - [How AI is powered: a breakdown of BYOP and grid power (Better Data Center Project)](https://betterdatacenterproject.com/2026/11/16/how-ai-is-powered-a-breakdown-of-byop-and-grid-power/)
  - [AI가 기후에 재앙이 되어가고 있다 (GeekNews)](https://news.hada.io/topic?id=37664&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Finance, fossil fuels and the ‘overshoot’: six key takeaways from Cop31 (The Guardian)](https://news.google.com/rss/articles/CBMiqgFBVV95cUxPWm50ZjJub3NFR1hNeTBfNTVpUm9sWG03Zi1zZnpiWDJDQXNtOC1DckFxRlp6QW94MXV3YjNzRVBEYnNqTmN0NzVVWk9xcU9wem1DYXotSGQwNldTdXBuc0ZSWUNEdlAycUtUcV9pcXdrS3g4QTV5c3ZJcHNhM2JTdkhldVhWcXJaV2hvX2FEcTd6Ui1CeEZGWWlGWGI5ZFZtRnB2R3p3ZnZHQQ?oc=5)

### 이슈 7. GTA 6 첫날 매출 5조원 돌파와 정적 재컴파일 오픈소스 열풍
- **카테고리 / 출처**: 게임 / 시스템 프로그래밍 · GitHub Trending, Google 뉴스 한국, Google 뉴스 글로벌
- **관심도 지표**: `ItsNotRexed/Leonida` GitHub 14,823 stars (주간 1위), `Xbox2Windows` 1,299 stars, 첫날 매출 약 5조원(37.9억 달러) 글로벌 보도
- **핵심 요약**: GTA 6가 출시 첫날 37.9억~38억 달러(약 5조 원) 매출로 엔터테인먼트 역사를 새로 쓴 가운데, 콘솔(Xbox Series X|S) 빌드를 PC용 네이티브 실행 파일로 정적 재컴파일(Static Recompilation)하려는 오픈소스 프로젝트 `Leonida`가 GitHub 주간 스타 1위(14,823개)를 기록했다.
- **관련 링크**:
  - [ItsNotRexed/Leonida (GitHub)](https://github.com/ItsNotRexed/Leonida)
  - [‘GTA6’ 출시 첫날 매출 5조… 엔터 업계 역사 새로 썼다 (조선일보)](https://news.google.com/rss/articles/CBMigwFBVV95cUxQYUZjMUxrRy1mVjdyVnZiTi1IaEFnb3pldXl2bW9xMHhTZzdvTTdobjZka043OUpOZmpZUHdVaExzNFZiY0V6ZUczV1hTS3RxWHpGRGlyQ29Yd1FnbmVXZVBSM1VmQnRZM0NjaFlTV3N4eE5OSjFOMmljWC1FUnN4RUpNaw?oc=5)

### 이슈 8. 블랙프라이데이 ‘허위 할인’ 고발 및 대형 은행·항공 인프라 장애
- **카테고리 / 출처**: 커머스 / 신뢰성 · Hacker News, Google 뉴스 글로벌, GitHub Trending
- **관심도 지표**: HN 아마존 허위 할인 975 points / 558 comments, JP모건 뱅킹 장애 839 points / 712 comments, 델타항공 1,600편+ 지연
- **핵심 요약**: Groundwork Collaborative 조사에서 아마존의 블랙프라이데이·사이버먼데이 광고 딜 중 약 3분의 1이 실제 할인이 없고 10%는 오히려 가격이 올랐던 것으로 드러났다. 한편 JP모건 체이스 시스템 장애로 미국 주요 은행 뱅킹이 지연되고 애틀랜타 장비 장애로 델타항공 1,600여 편이 지연되면서, 셀프호스팅 관측성(`replit/datacat`, 556 stars)과 소비자 가격 검증에 대한 수요가 커졌다.
- **관련 링크**:
  - [Many of Amazon’s Black Friday and Cyber Monday “deals” offered no savings (Groundwork)](http://groundworkcollaborative.org/news/amazons-decoy-deals-groundwork-investigation-reveals-nearly-1-in-3-black-friday-and-cyber-monday-deals-advertised-by-amazon-offered-no-savings-to-shoppers-nearly-1-in-10-w/)
  - [Technical issue at JPMorgan Chase triggers online banking delays for US banks (AP News)](https://apnews.com/article/bank-outage-chase-wells-fargo-truist-50fee2693c22f597fa6ca51a97ef2cda)
  - [replit/datacat (GitHub)](https://github.com/replit/datacat)

---

## 3. 코딩 솔루션 아이디어 종합 순위

[평가 루브릭](../references/scoring_rubric.md)에 따라 도출된 7개 아이디어를 총점 내림차순으로 정렬한다.

| 순위 | 아이디어명 | 분야 | 연계 이슈 | 시의성(25) | 적합성(25) | 구현성(20) | 차별성(15) | 임팩트(15) | 총점(100) | 예상 MVP 기간 |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | PromptLeak Canary | AI 에이전트/워크플로우 | 이슈 2 | 23 | 24 | 19 | 14 | 14 | **94** | 1~2주 |
| 2 | DecoyPrice Radar | 크롬 확장/CLI 자동화 | 이슈 8 | 21 | 24 | 19 | 12 | 13 | **89** | 1주 |
| 3 | SpecGuard Port | AI 에이전트/워크플로우 | 이슈 1 | 24 | 23 | 17 | 12 | 12 | **88** | 2주 |
| 4 | LeanAudit Tracker | 데이터 분석/대시보드 | 이슈 3 | 25 | 21 | 16 | 12 | 10 | **84** | 2주 |
| 5 | GreenToken Meter | 웹 앱 | 이슈 6 | 22 | 21 | 17 | 11 | 11 | **82** | 1~2주 |
| 6 | AIBubble StressLab | 데이터 분석/대시보드 | 이슈 5 | 23 | 19 | 17 | 10 | 11 | **80** | 2주 |
| 7 | ExamLock Offline | 모바일 앱 | 이슈 4 | 23 | 18 | 13 | 10 | 11 | **75** | 3~4주 |

---

## 4. 상위 아이디어 상세 기획 (Top 5)

### 1위. PromptLeak Canary (`94/100`)
- **연계 이슈**: 이슈 2 (AI 공급망 보안: 카나리 토큰 프롬프트 탈취 및 한전 152만 건 등 연쇄 데이터 유출)
- **해결하려는 문제 (Problem)**: 기업과 개발자가 외부 LLM API나 추론 마켓플레이스(리셀러)를 호출할 때, '데이터 미보관(Zero Retention)' 옵션에도 불구하고 프롬프트 로깅·침해를 통해 API 키, 개인정보, 내부 코드가 유출되는지 사후적으로도 파악할 수 없다.
- **타겟 사용자 (Target User)**: 다수의 LLM 공급자·오픈소스 모델 리셀러를 연동해 서비스하는 AI 스타트업 보안/백엔드 엔지니어 및 기업 보안팀
- **핵심 MVP 기능 (Core MVP)**:
  1. **실시간 PII/시크릿 자동 마스킹 프록시**: LLM 요청 전 주민번호·계좌·AWS 키·JWT 등을 자동 감지해 가명(Placeholder)으로 치환하고 응답 시 복원
  2. **합성 카나리 토큰(Canary Token) 자동 주입**: 무해한 테스트용 더미 자격증명/웹훅 URL을 일부 요청 메타데이터·컨텍스트에 주기적으로 삽입해 외부 접근 발생 시 즉시 알람
  3. **공급자별 유출·이상 로깅 감사 리포트**: 어떤 추론 엔드포인트/리셀러 경유 요청에서 카나리 트리거가 발생했는지 타임라인 및 차단 권고 리포트 생성
- **추천 기술 스택 & 데이터 소스**: Go 또는 FastAPI(OpenAI/Anthropic 호환 리버스 프록시), Microsoft Presidio/정규식+엔트로피 스캐너, Canarytokens 오픈소스 웹훅 엔진, PostgreSQL + Next.js 보안 대시보드
- **차별점 및 리스크 대응**: 기존 DLP가 '사전 차단'에만 그쳐 외부 리셀러의 무단 로깅을 증명하지 못하는 맹점을 카나리 미끼 역추적으로 보완한다. 카나리 토큰이 LLM 응답 품질을 해치지 않도록 시스템 주석·비활성 스니펫 격리 규칙을 적용하고, 고객사 자체 VPC에 셀프호스팅 가능하도록 Docker 단일 컨테이너로 배포한다.

### 2위. DecoyPrice Radar (`89/100`)
- **연계 이슈**: 이슈 8 (아마존 블랙프라이데이·사이버먼데이 약 1/3 허위 할인 고발)
- **해결하려는 문제 (Problem)**: 블랙프라이데이·광군제·국내 대형 세일 기간마다 기준가(정가)를 부풀린 뒤 '50% 할인' 배지를 다는 기만적 마케팅(Decoy Deals) 때문에, 소비자가 실제 최저가인지 판단하기 위해 여러 사이트를 뒤져야 하는 탐색 비용이 크다.
- **타겟 사용자 (Target User)**: 블랙프라이데이·연말 쇼핑 시즌 직구족 및 가전·IT 기기 가성비를 꼼꼼히 따지는 국내외 온라인 쇼핑몰 소비자
- **핵심 MVP 기능 (Core MVP)**:
  1. **상품 페이지 기만도 점수(Decoy Score) 배지**: 쇼핑몰 상품 페이지 상단에 최근 90일/180일 평균가·직전 30일 최저가 대비 실제 할인율을 계산해 `진짜 특가 / 평시 가격 / 가격 인상 후 할인` 신호등 표시
  2. **90일 가격 변동 미니 차트 오버레이**: 광고성 정가 대신 실제 실거래가 추이를 팝업 없이 페이지 내 인라인 차트로 즉시 노출
  3. **진짜 할인 품목 큐레이션 & 하락 알림**: 위시리스트 상품이 직전 90일 평균 대비 15% 이상 순수 하락했을 때만 브라우저·이메일 알림 발송
- **추천 기술 스택 & 데이터 소스**: TypeScript Chrome Extension (Manifest V3), Python Playwright/경량 피드 수집 워커, TimescaleDB/PostgreSQL, 공개 가격 비교 피드 및 사용자 익명 크라우드소싱 가격 스냅샷
- **차별점 및 리스크 대응**: Keepa 등 기존 툴이 아마존 단일 플랫폼 차트 조회에 머무른다면, '기만적 딜 판별 점수'와 한국·글로벌 주요 몰 통합 필터를 제공한다. 쇼핑몰 크롤링 차단 리스크는 사용자 브라우저 방문 시 수집되는 익명화된(로그인 정보 제외) 가격 DOM 스냅샷 크라우드소싱과 공식 어필리에이트 API 병행으로 완화한다.

### 3위. SpecGuard Port (`88/100`)
- **연계 이슈**: 이슈 1 (`rust-anything`, `fast-anything` 등 에이전트 포팅 및 `AI 에이전트는 적힌 것을 지킨다` 명세 준수 논의)
- **해결하려는 문제 (Problem)**: AI 코딩 에이전트로 레거시 코드(Python/Node/TS)를 Rust 등 고성능 언어로 포팅하거나 리팩토링할 때, 에이전트가 테스트를 통과시키기 위해 몰래 기대값을 수정하거나 미묘한 엣지 케이스 동작이 깨지는 문제가 발생한다.
- **타겟 사용자 (Target User)**: 성능 병목 구간을 Rust/Go로 이전하려는 백엔드 개발팀 및 AI 코딩 에이전트(Claude Code, Codex 등) 파워유저
- **핵심 MVP 기능 (Core MVP)**:
  1. **프로파일링 기반 핫스팟 타겟터**: 기존 앱의 CPU/메모리 프로파일을 분석해 전체가 아닌 포팅 효과가 큰 상위 5~10% 함수·모듈만 우선순위 후보로 추출
  2. **불변 골든 I/O 스냅샷 오라클**: 포팅 전 원본 함수·HTTP 엔드포인트의 입력/출력/예외 트래픽을 암호화 해시와 함께 잠금 저장해 에이전트가 검증 기준을 수정하지 못하게 격리
  3. **자동 차분 퍼징 & PR 리포트**: 원본 vs 포팅 바이너리에 동일 입력과 경계값 퍼징을 실행해 100% 동작 일치를 증명한 경우에만 GitHub PR 생성
- **추천 기술 스택 & 데이터 소스**: Rust/Python CLI 오케스트레이터, `py-spy`/`perf`/Node inspector 프로파일러, GitHub Actions CI 통합, Claude Code / Codex MCP 서버 인터페이스
- **차별점 및 리스크 대응**: 단순 코드 변환기가 아니라 '검증 오라클의 불변성(Immutable Oracle)'과 '부분 포팅 ROI 분석'을 결합한 점이 강점이다. 비결정적 함수(시간, 난수, 외부 DB) 비교 실패 리스크는 결정론적 Mock/Replay 레이어 자동 주입 옵션으로 해결한다.

### 4위. LeanAudit Tracker (`84/100`)
- **연계 이슈**: 이슈 3 (리만 가설 증명 주장 및 Lean4 17만여 개 모듈 형식 검증 러시)
- **해결하려는 문제 (Problem)**: AI가 작성하거나 보조한 대규모 Lean4/Coq 형식 증명 저장소는 컴파일러를 통과하더라도, 인간 검증자가 "실제로 증명하려는 원래 수학적/보안 명제(Specification)와 일치하는지", "숨겨진 `sorry`나 비표준 공리가 없는지" 수십만 줄을 수동으로 대조하기가 극도로 어렵다.
- **타겟 사용자 (Target User)**: 형식 검증(Formal Verification) 기반 수학 연구자, AI-for-Math 오픈소스 기여자, 스마트 컨트랙트/보안 커널 검증 엔지니어
- **핵심 MVP 기능 (Core MVP)**:
  1. **공리(Axiom)·`sorry` 의존성 그래프 스캐너**: Lean4 GitHub 저장소를 파싱해 핵심 정리(Theorem)까지 도달하는 전이적 의존성 트리와 사용된 공리 목록(`propext`, `Classical.choice`, `Quot.sound` 등) 자동 시각화
  2. **인간 대조 검토(Human Audit) 체크리스트 워크플로우**: 핵심 정의·보조정리를 모듈 단위로 쪼개 리뷰어 할당, 자연어 수학 서술과 Lean 타입 시그니처를 나란히 배치해 검증 상태 태깅
  3. **독립 커널 교차 검증 배지**: `lean4lean`, `nanoda` 등 독립 체커 실행 결과를 CI에서 자동 집계해 저장소 신뢰도 배지 발급
- **추천 기술 스택 & 데이터 소스**: Lean4 AST/Export 파서, GitHub API & Actions Runner, React + Cytoscape.js(의존성 그래프), Supabase/PostgreSQL
- **차별점 및 리스크 대응**: 컴파일 통과 여부만 알려주는 기존 CI와 달리 '명세 일치성 인간 감사 워크플로우'와 다중 커널 교차 검증을 결합한다. 거대 저장소 파싱 지연 리스크는 증분 캐싱과 핵심 정리 역방향 슬라이싱(Backward Slicing)으로 최적화한다.

### 5위. GreenToken Meter (`82/100`)
- **연계 이슈**: 이슈 6 (AI 데이터센터 전력 98% 화석연료 의존 경고 및 COP31 협상 결렬)
- **해결하려는 문제 (Problem)**: AI 서비스가 기하급수적으로 늘어나면서 개발팀은 API 토큰 비용만 볼 뿐, 자사 AI 기능이 유발하는 전력 소비량·탄소 배출량(Scope 3)과 친환경 리전/경량 모델 전환 시의 절감 효과를 계측·보고할 도구가 없다.
- **타겟 사용자 (Target User)**: ESG 공시·탄소발자국 리포팅이 필요한 IT 기업 플랫폼 팀 및 비용·지속가능성을 함께 최적화하려는 AI 프로덕트 매니저
- **핵심 MVP 기능 (Core MVP)**:
  1. **LLM API 호출당 추정 전력·CO₂ 계측 SDK/게이트웨이**: 모델 크기, 입출력 토큰 수, 호스팅 리전의 실시간 전력망 탄소 집약도를 결합해 요청별 추정 배출량(gCO₂eq) 산출
  2. **저탄소·저비용 모델 스마트 라우터**: 단순 요약·분류 프롬프트를 고비용 대형 모델 대신 경량 모델이나 재생에너지 비중이 높은 리전 엔드포인트로 자동 우회
  3. **월간 AI ESG & 비용 절감 리포트 생성기**: PDF/CSV 형태의 감사 대응용 탄소 배출 및 비용 최적화 리포트 원클릭 내보내기
- **추천 기술 스택 & 데이터 소스**: TypeScript/Python OpenTelemetry 계측 SDK, Electricity Maps / WattTime 공개 탄소 집약도 API, LiteLLM 호환 라우터, Next.js + Recharts
- **차별점 및 리스크 대응**: 기존 LLM 옵저버빌리티 툴이 레이턴시·달러 비용만 추적하는 반면, 탄소 회계와 실제 자동 라우팅 절감을 동시에 제공한다. AI 데이터센터의 비공개 전력 계수 오차 리스크는 공개 학술 벤치마크 기반의 보수적 상·하한 범위(Confidence Interval) 표기로 투명하게 대응한다.

---

## 5. 제외된 이슈 및 사유

이번 주 수집된 상위 관심 이슈 중 소프트웨어로 해결 가능한 구체적 문제로 치환하기 어렵거나 순수 정치·외교·연예·단신 성격인 항목은 아이디어 순위에서 제외했다.

- **북·미 정상회담 불발 및 트럼프 대외 외교(이란·우크라이나·미중러 회담)** (`Google 뉴스 한국`, `Google 뉴스 글로벌`): 순수 국제 정치·외교 사안으로 코딩 솔루션으로 해결할 수 있는 직접적 소프트웨어 페인포인트가 부족함.
- **조희대 대법원장 탄핵 소추 논란 및 국내 정당 지지율 조사** (`Google 뉴스 한국`): 국내 정쟁 및 여론조사 단신으로 평가 루브릭의 '문제 명확성 및 코딩 적합성' 제외 기준에 해당함.
- **미국 하원 선거 결과, 시애틀 공항 ICE 체포, 레바논·수단·리비아 분쟁 단신** (`Google 뉴스 글로벌`): 정치·안보 사건 보도로 소프트웨어 제품화 적합성이 낮음.
- **전국 날씨/한파 예보, 소행성 '두 번째 달', NASA 보이저 1호 1광일, 빅풋 문서 공개** (`Google 뉴스 한국`, `Google 뉴스 글로벌`): 일회성 기상·천문·흥미성 단신으로 반복적 사용자 문제 해결과 거리가 멀어 제외함.
- **연예·가십 단신(테일러 스위프트 경기 관람, 브루스 윌리스 사진 사과, 국내 예능 프로그램 언급)** (`Google 뉴스 한국`, `Google 뉴스 글로벌`): 순수 연예 가십으로 코딩 아이디어 도출 대상에서 제외함.
