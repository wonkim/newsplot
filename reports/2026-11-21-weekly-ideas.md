# 주간 주요 이슈 & 코딩 솔루션 아이디어 리포트 (2026-11-21)

- **기준 기간**: 2026-11-14 ~ 2026-11-21 (최근 7일)
- **생성 일시**: 2026-11-21 20:02 (Asia/Seoul)
- **수집 소스 및 건수**: 총 170건 (Hacker News 25건, GitHub Trending 25건, GeekNews 20건, Product Hunt 25건, Google 뉴스 한국 25건, Google 뉴스 테크 한국 25건, Google 뉴스 글로벌 25건)

---

## 1. 금주의 핵심 요약 (Top 3 Picks)

1. **1위: VibeSec Guard (`94/100`)** — Lovable 앱 20만+ 비공개 메시지·여권 노출과 Nginx·OpenJDK RCE 제로데이 동시 확산에 대응하는 AI 빌더·1인 개발자용 배포 전 권한·CVE 자동 감사 CLI & 웹 리포트
2. **2위: ModelROI & Shadow Router (`88/100`)** — GPT-6.2·Gemini 4 Neon·Inkling 2 Mini·Qwen4-Max 동시 출시와 Anthropic IPO 급락·Nvidia 14% 폭락(AI ROI 압박) 속에서 실제 로그 리플레이로 최적 모델·비용 절감액을 산출하는 프록시 대시보드
3. **3위: RealDeal Decoy Detector (`87/100`)** — 아마존 블랙프라이데이·사이버먼데이 특가 약 1/3이 '가짜 할인'이라는 조사 결과에서 도출한, 최근 시계열 실거래가 대비 진짜 할인율만 판별하는 크롬 확장 & 알림 도구

> **이번 주 트렌드 인사이트**: 2026년 11월 셋째 주는 **초대형 AI 모델 및 코딩 에이전트 하네스의 폭발적 출시**(GPT-6.2, Gemini 4 Neon, Inkling 2 Mini, Qwen4-Max, DreamCoder, rust-anything)와 **AI 투자 수익성 회의론·보안 사고의 현실화**(Anthropic 상장 직후 급락, Nvidia 14% 하락·SEC 조사 보도, Lovable 앱 데이터 노출, 국내 시험장 AI 스마트안경 커닝)가 정면으로 맞물린 한 주였습니다. 이에 따라 단순 래퍼 앱보다 **보안 검증·LLM 비용 ROI 통제·소비자/실무자 실데이터 판별** 중심의 코딩 솔루션이 가장 높은 평가 점수를 기록했습니다.

---

## 2. 금주의 주요 관심 이슈

### 이슈 1. AI 빌더 앱 개인정보 대량 노출 & Nginx·OpenJDK 치명적 RCE 취약점 연쇄 발생
- **카테고리 / 출처**: 글로벌 테크/보안 · Hacker News, GitHub Trending, Product Hunt, Google 뉴스 글로벌
- **관심도 지표**: HN `1,512 points / 641 comments` (Nginx RCE), `1,180 points / 338 comments` (Java4Shell), `1,009 points / 385 comments` (Lovable 노출), GitHub `FastUnlock (619 stars)`
- **핵심 요약**: AI 코딩 빌더(Lovable)로 제작·배포된 앱에서 권한 설정 오류로 여권 정보와 20만 건 이상의 비공개 메시지가 노출된 연구가 큰 파장을 일으켰습니다. 같은 주 Nginx HTTP/2 원격 코드 실행(`CVE-2026-123633`, `CVE-2026-123007`), OpenJDK Base64 RCE(`Java4Shell`), Windows LockScreen 우회 0day(`FastUnlock`)까지 연달아 공개되고 미 백악관 사이버 국장 교체(연이은 기술 장애 여파)까지 겹치며 배포 전 자동 보안 감사 수요가 급증했습니다.
- **관련 링크**:
  - [Lovable apps expose passport details and more than 200K private messages](https://www.crissyfield.de/research/lovable-en/)
  - [Unauthenticated remote code execution in Nginx (Wiz)](https://www.wiz.io/blog/nginx-http2-rce-vulnerabilities)
  - [Java4Shell: RCE in OpenJDK when processing Base64](https://calif.io/java4shell/)
  - [MSNightmare/FastUnlock (GitHub)](https://github.com/MSNightmare/FastUnlock)
  - [gitroots — Path-level GitHub access for developers and AI agents (Product Hunt)](https://www.producthunt.com/products/gitroots)

### 이슈 2. 차세대 AI 모델 동시다발 출시 & 코딩 에이전트 하네스·추론 최적화 경쟁
- **카테고리 / 출처**: 글로벌/한국 테크 · Hacker News, GitHub Trending, GeekNews, Product Hunt
- **관심도 지표**: HN `GPT-6.2 (1,346 pts / 864 comments)`, `Gemini 4 Neon (1,056 pts / 775 comments)`, `Inkling 2 Mini (1,028 pts / 194 comments)`, `Qwen4-Max (883 pts / 485 comments)`, GitHub `rust-anything (6,977 stars)`, `inference-optimisation-skill (1,405 stars)`
- **핵심 요약**: OpenAI, Google, Thinking Machines, Qwen이 일주일 사이 주요 모델을 잇달아 선보였고, 오픈소스 생태계에서는 기존 앱을 기록된 동작 기반으로 Rust로 점진 이식하는 `rust-anything`과 로컬 LLM 추론 최적화 스킬이 급상승했습니다. GeekNews에서도 코딩 하네스(`DreamCoder`), Rust 코드 탐색 MCP(`codemap-search`), Codex 멀티툴 워크플로우 등 에이전트 실전 인프라 논의가 집중됐습니다.
- **관련 링크**:
  - [GPT-6.2 Astra and Sol (OpenAI)](https://openai.com/index/introducing-gpt-6-2-astra-sol/)
  - [Gemini 4 Neon (Google Blog)](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/)
  - [Inkling 2 Mini (Thinking Machines)](https://thinkingmachines.ai/news/inkling-2-mini/)
  - [Qwen4-Max](https://qwen.ai/blog?id=qwen4-max)
  - [erkamyaman/rust-anything (GitHub)](https://github.com/erkamyaman/rust-anything)
  - [sybil-solutions/inference-optimisation-skill (GitHub)](https://github.com/sybil-solutions/inference-optimisation-skill)
  - [DreamCoder: Mastering Emacs 저자가 만든 코딩 하네스와 IDE (GeekNews)](https://news.hada.io/topic?id=37564&utm_source=geeknews&utm_medium=rss&utm_campaign=news)

### 이슈 3. Anthropic IPO 직후 급락·Nvidia 14% 폭락 & 증시·크립토 동반 패닉
- **카테고리 / 출처**: 글로벌/한국 경제 · Hacker News, GeekNews, Google 뉴스 한국, Google 뉴스 테크 한국, Google 뉴스 글로벌 (5개 채널 동시)
- **관심도 지표**: HN `1,133 points / 2,299 comments` (Anthropic Nasdaq debut), Nasdaq 100 2020년 이후 최악의 주간 하락, 비트코인 5만7,000달러선 붕괴 및 15.3억 달러 강제 청산 보도
- **핵심 요약**: Anthropic이 Nasdaq 상장 직후 주가가 급락(상장 다음 날 약 9% 하락)하고, Nvidia가 SEC 회계 조사 보도 및 젠슨 황 사임 파문과 맞물려 주간 14% 급락하면서 AI 관련주 투매가 글로벌 증시와 가상자산 시장까지 번졌습니다. 시장이 단순 AI 기대감에서 '실질 매출과 비용 대비 ROI 증명'을 요구하는 국면으로 급선회했습니다.
- **관련 링크**:
  - [Anthropic’s Nasdaq debut (Reuters)](https://www.reuters.com/business/finance/anthropics-historic-debut-put-ais-promise-peril-wall-st-test-2026-11-19/)
  - [Anthropic, IPO 직후 주가 급락…Nasdaq은 2026년 상승분 반납 (GeekNews)](https://news.hada.io/topic?id=37557&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Nvidia 회계 처리, SEC가 조사 중이라고 소식통 전해 (GeekNews)](https://news.hada.io/topic?id=37553&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Nasdaq 100 Ends Worst Week Since 2020 (Yahoo Finance)](https://news.google.com/rss/articles/CBMilgFBVV95cUxQQ1hBdGw1anUtLVZ1cFNyVmJmX0liYVYxcGg3WEpaOURrSlJLWHZDSzlIbjFBM3ZaTlllb29CTERST2ZDaWVfWUxnRUJ5b19ybWs2dXp5NFRjUmU5TVlVUHYtYm5maDRxMUlpVFc0WDhyUEJFN1M2MjJGWGY0dXk1V2RHanl3S1pWU3J0Rm5CRDdjRXVJN2c?oc=5)

### 이슈 4. 아마존 블랙프라이데이·사이버먼데이 '가짜 할인(Decoy Deals)' 약 1/3 적발
- **카테고리 / 출처**: 글로벌 소비/커머스 · Hacker News
- **관심도 지표**: HN `973 points / 557 comments`
- **핵심 요약**: Groundwork Collaborative 조사 결과 아마존이 블랙프라이데이와 사이버먼데이에 광고한 특가 상품 중 거의 3분의 1이 실제 가격 절감 효과가 없었고, 약 10개 중 1개는 오히려 평소보다 가격이 올랐던 것으로 나타났습니다. 대형 세일 시즌을 맞아 표시 할인율 이면의 실제 가격 이력을 검증하려는 소비자 수요가 뚜렷합니다.
- **관련 링크**:
  - [Many of Amazon’s Black Friday and Cyber Monday “deals” offered no savings](http://groundworkcollaborative.org/news/amazons-decoy-deals-groundwork-investigation-reveals-nearly-1-in-3-black-friday-and-cyber-monday-deals-advertised-by-amazon-offered-no-savings-to-shoppers-nearly-1-in-10-w/)

### 이슈 5. 국내 논술·국가자격시험 'AI 스마트안경 커닝' 파문 & 신고포상금 1억·시험제도 개편
- **카테고리 / 출처**: 한국 사회/교육 · Google 뉴스 한국, Google 뉴스 테크 한국
- **관심도 지표**: 한국경제, 경향신문, 조선일보, KBS, MBC, JTBC 등 국내 주요 매체 일제 집중 보도
- **핵심 요약**: LEET 만점자 의혹과 세무사 시험 부정 적발에 이어 국가자격시험·대학 논술 현장에서 스마트안경을 이용한 AI 부정행위 및 추가 무효 적발이 잇따르면서, 대통령 지시로 수능 부정 신고포상금 건당 최소 1억 원 상향과 국가시험 전면 개편이 추진되고 있습니다.
- **관련 링크**:
  - [[속보] 李대통령 "수능 부정 신고포상금 건당 최소 1억원" - 한국경제](https://news.google.com/rss/articles/CBMiWkFVX3lxTE1uTlhhNGE3ODFaamRYbkVHTWNfR3N2a1d0N05xb2VnbjJ1MlMzbFdzMmJ4RlNMakMtbnlhUFlEUzh0WXA3RzFSWUtXRmFWSzVUbGZ3X3o0Mktodw?oc=5)
  - [수학문제 풀이 없이 답 적고 안경 ‘만지작’…적발되자 ‘스마트안경’ 감춰 - 경향신문](https://news.google.com/rss/articles/CBMiWkFVX3lxTE9NdU9VakRHQ3YwdkdNZ0VDQTBZcTR1ZmNyZ3hHdm9XcF9jYmRQbnBFenpxS1BHTzZtV1FlelhyVWZqcXdGSlBKQWVXangzV3Z0VFFpNU9zLUJSQdIBX0FVX3lxTE1Ha3ljQ2ZvZnZzbHlqSVJZUjJkMWZWZHZKcVpyeU9VSHFfbkltWWVHT1RlTlBFYy1LTWFLTGlMOEE5WkJEZGFXaGEtRHFqeS1scnplbTY4Rkhia2lhMDVF?oc=5)
  - [달라진 국가자격시험?..."수정테이프·반지까지 꼼꼼히 보더라" - 조선일보](https://news.google.com/rss/articles/CBMikAFBVV95cUxPRzlFWXQtR1pzZk1nOUdPOFNEeE9MWFlJeUFRRE43OTBPM3JiRUxURUEyYmNlY25kdFhMSzllR2FiZ0FUbTROcnRxeUVNZUhhbmV4ZW1VS0s0WDlOLXc0OGExRVc1VG5sTkpQOWJIY29OTWItOG4taC13M3dEdjBNUlMtNlRxRjZLX0hmcnVZV0Q?oc=5)

### 이슈 6. 서울 아파트 '재초환(재건축초과이익환수제)' 20년 만의 첫 실제 부과 쇼크
- **카테고리 / 출처**: 한국 부동산/경제 · Google 뉴스 한국
- **관심도 지표**: 매일경제, 동아일보, 한국경제, 뉴시스, YTN 동시 집중 보도
- **핵심 요약**: 재초환 도입 20년 만에 한강맨션 7억 원, 은마아파트 4.6억 원 등 억대 부담금이 실제로 부과되면서 서울 재건축 조합과 매수 대기자들이 혼란을 겪고 있습니다. 보유 기간·1주택 여부·공사비 변동에 따라 개인별 실제 부담금이 크게 달라져, 신축("얼죽신") 대비 총투자비 손익분기 시뮬레이션 수요가 높아졌습니다.
- **관련 링크**:
  - [“재건축 대신 얼죽신?”…재초환 쇼크에 서울 아파트 매수세 어디로 튈까 - 매일경제](https://news.google.com/rss/articles/CBMiWEFVX3lxTE9PemVCa2JuX3lKaUxvRXQ1Mlh1SmpJQlhLNFRrVEdlZ09FSTh6RzNjdWhCTG9yUE1LRlVaZGdmRjFyUm8tTnlCWHpmR0ljcFBwWXdnQVd1UXM?oc=5)

### 이슈 7. 이벤트 기반 개인 비서 자동화 부상 & AI 검색 요약의 독립 웹 트래픽 잠식('Death by AI')
- **카테고리 / 출처**: 글로벌/한국 테크 · Hacker News, GeekNews, GitHub Trending, Product Hunt
- **관심도 지표**: HN `813 points / 711 comments` (`Death by AI`), GitHub `neonclipping (1,477 stars)`, `PeakCut (1,588 stars)`, `mdldm-maitian (1,760 stars)`
- **핵심 요약**: GeekNews에서는 한국 카드사 결제 문자를 자동 파싱해 가계부와 아침 브리핑을 돌려주는 디스코드 개인 비서(`Show GN`)와 상시 작동 에이전트 아키텍처가 큰 주목을 받았습니다. 한편 HN에서는 AI 요약 검색 때문에 독립 웹사이트 유입과 수익이 급감하는 `All About Berlin` 사례가 700개 넘는 댓글을 모으며, 콘텐츠 크리에이터와 스몰 퍼블리셔의 자동화·인터랙티브 도구 전환 과제가 부각됐습니다.
- **관련 링크**:
  - [Show GN: Claude로 만든 디스코드 개인 비서 — 결제 문자 자동 가계부까지 (GeekNews)](https://news.hada.io/topic?id=37569&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [항상 작동하는 에이전트 구축하기 (GeekNews)](https://news.hada.io/topic?id=37550&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [AI is killing All About Berlin](https://nicolasbouliane.com/blog/death-by-ai)
  - [iamajmeena/neonclipping (GitHub)](https://github.com/iamajmeena/neonclipping)
  - [Fack’d — Fact checks right on YouTube as it plays (Product Hunt)](https://www.producthunt.com/products/fack-d)

### 이슈 8. 카네기멜런대(CMU) CS 강의 무료 YouTube 공개 & MIT 'How to make almost anything' 확산
- **카테고리 / 출처**: 글로벌 교육/개발 · Hacker News
- **관심도 지표**: HN `2,380 points / 333 comments` (CMU CS 강의, 주간 최상위권), `920 points / 149 comments` (MIT 강의)
- **핵심 요약**: 카네기멜런 대학이 컴퓨터과학 핵심 강의를 YouTube에 무료 공개하면서 전 세계 개발자와 학생들의 폭발적인 관심을 모았고, MIT의 제작 강의 공개 페이지도 함께 높은 호응을 얻었습니다. 다만 방대한 영어 영상만으로는 한국어 학습 요약, 복습 퀴즈, 실습 진도 관리를 꾸준히 이어가기 어렵다는 학습 장벽이 남아 있습니다.
- **관련 링크**:
  - [Carnegie Mellon is putting computer science courses on YouTube for free](https://www.cs.cmu.edu/learn/)
  - [How to make almost anything (MIT)](https://pub.cba.mit.edu/863.26/site/)

### 이슈 9. 개발자 OS 텔레메트리 감시 논란 & 초대형 저장소 빌드·장기 구직난 압박
- **카테고리 / 출처**: 글로벌/한국 개발 문화 · Hacker News, GeekNews
- **관심도 지표**: HN `736 points / 624 comments` (Windows 11 코딩 에이전트 텔레메트리), GeekNews Ask HN (경력 15년 2년 실업) & Google ABFS 공개
- **핵심 요약**: Windows 11이 개발자가 사용하는 코딩 에이전트와 개발 도구를 텔레메트리로 수집한다는 분석 글이 HN에서 600개 넘는 댓글 논쟁을 불러일으켰습니다. 동시에 Google은 초대형 Git 저장소의 체크아웃·빌드 속도를 극단적으로 단축하는 `ABFS`를 공개했고, GeekNews에서는 시니어 개발자 구직난 극복 논의가 이어졌습니다.
- **관련 링크**:
  - [Windows 11 is collecting data on which coding agents and developer tools you use](https://xusheng.dev/posts/windows-coding-agent-telemetry/)
  - [초대형 Git 저장소의 개발 속도 높이기 (GeekNews)](https://news.hada.io/topic?id=37552&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Ask HN: 미국에서 경력 15년인데 2년째 실업 상태입니다 (GeekNews)](https://news.hada.io/topic?id=37571&utm_source=geeknews&utm_medium=rss&utm_campaign=news)

### 이슈 10. GTA 6 첫날 5조 원($3.79B) 매출 신기록 · 미 해외 데이터센터 과세 경고 · 테슬라 FSD 국내 제동
- **카테고리 / 출처**: 글로벌/한국 산업 · Google 뉴스 한국, Google 뉴스 테크 한국, Google 뉴스 글로벌
- **관심도 지표**: 한국·글로벌 주요 매체 동시 톱보도 (경향신문, Bloomberg, The Guardian, 전자신문, 매일경제 등)
- **핵심 요약**: 13년 만에 출시된 `GTA 6`가 첫날 37억 9,000만 달러(약 5조 원) 매출과 영국 통신망 최대 트래픽을 기록했습니다. 한편 트럼프 대통령은 미국 기술기업의 해외 데이터센터 구축에 막대한 과세를 경고했고, 국내에서는 테슬라 FSD 도입이 안전성 판단 근거 부족으로 제동이 걸렸습니다.
- **관련 링크**:
  - [“13년을 기다렸는데 질러야지”…‘GTA 6’, 출시 첫날 5조원어치 팔렸다 - 경향신문](https://news.google.com/rss/articles/CBMiWkFVX3lxTE5VdVdQSDdrenpxalRIQV91Qm9CTmFTdUFrOUJwQURIaW5sdmhNMUpad2NSUmVxYUFVSFlYeTFXcUo2M2doX29tY055UWw3ZTZLUHVJR2JmSElnZ9IBX0FVX3lxTE9YeFJrd3BzbTEtb3E2UXVTbGVqUWNmQVpmT0tFWWtoMGxLQm1sSlVyajZjZ1VnTmxxdTdaTDcyRWV0VGtjZThlVHp6V2ZLa2dGT2hWcEJ4SDEtTHRCbGVj?oc=5)
  - [테슬라 FSD 국내 도입 제동 걸렸다…“안전성 판단 근거 부족” - 전자신문](https://news.google.com/rss/articles/CBMiTkFVX3lxTE1LTGNhTkd1TmZPcHd3UEZhXzUzenZlWHZNYnNjSHg1NXZQMUVwTFh5SXMwdi1kaDNtVHJidXBOQWkyZVFlcDRRaVBMOGo5dw?oc=5)
  - [Trump threatens ‘tremendous penalties’ for US tech firms that build datacenters abroad - The Guardian](https://news.google.com/rss/articles/CBMigwFBVV95cUxOWjBqVnVQelBOMS1QWFU4R0t4dEl2UFc0Q2lndlMybUhOcUlnaURLZnNlS2JPV18wckFEWXUtTjZkS1otMURicUFVd3RVX1dEZldsaVZZME1OTzFWTzBJZWtZTDhnNUgxRTJrUFR0Q1dDNXk3OS1pa3Q3Z3VOZnlfODRCTQ?oc=5)

---

## 3. 코딩 솔루션 아이디어 종합 순위

[평가 루브릭](../.agents/skills/weekly-issue-idea-collector/references/scoring_rubric.md)에 따라 도출한 9개 코딩 솔루션 아이디어를 총점 내림차순으로 정렬했습니다.

| 순위 | 아이디어명 | 분야 | 연계 이슈 | 시의성(25) | 적합성(25) | 구현성(20) | 차별성(15) | 임팩트(15) | 총점(100) | 예상 MVP 기간 |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | VibeSec Guard | 크롬 확장/CLI 자동화 | 이슈 1 | 24 | 24 | 18 | 14 | 14 | **94** | 1~2주 |
| 2 | ModelROI & Shadow Router | 데이터 분석/대시보드 | 이슈 2, 3 | 24 | 22 | 17 | 12 | 13 | **88** | 2주 |
| 3 | RealDeal Decoy Detector | 크롬 확장/CLI 자동화 | 이슈 4 | 21 | 23 | 18 | 12 | 13 | **87** | 1~2주 |
| 4 | CardSMS & Inbox Personal Agent | AI 에이전트/워크플로우 | 이슈 7 | 20 | 23 | 17 | 12 | 12 | **84** | 1~2주 |
| 5 | Jaechohwan & Policy Sim | 데이터 분석/대시보드 | 이슈 6 | 20 | 22 | 17 | 12 | 11 | **82** | 1~2주 |
| 6 | CMU OpenCourse Study OS | 웹 앱 | 이슈 8 | 21 | 20 | 18 | 11 | 10 | **80** | 1주 |
| 7 | DevShield Telemetry Firewall | 크롬 확장/CLI 자동화 | 이슈 9 | 19 | 20 | 16 | 12 | 11 | **78** | 2주 |
| 8 | AnswerEngine Survival Monitor | 웹 앱 | 이슈 7 | 19 | 20 | 15 | 12 | 11 | **77** | 2주 |
| 9 | ExamRoom Signal & Proctor Audit | 모바일 앱 | 이슈 5 | 23 | 16 | 13 | 12 | 11 | **75** | 2~3주 |

---

## 4. 상위 아이디어 상세 기획 (Top 5)

### 1위. VibeSec Guard (`94/100`)
- **연계 이슈**: 이슈 1 (Lovable 앱 여권·20만+ 비공개 메시지 노출, Nginx HTTP/2 RCE, OpenJDK Java4Shell RCE)
- **해결하려는 문제 (Problem)**: AI 코딩 빌더(Lovable 등)와 노코드·1인 개발 워크플로우로 앱을 빠르게 배포할 때, DB Row-Level Security(RLS) 미설정, 공개 스토리지 버킷, 클라이언트 JS 번들 내 API 키 노출, 취약한 Nginx/OpenJDK 런타임 버전을 모른 채 서비스가 오픈되어 대규모 개인정보 유출로 직결됩니다.
- **타겟 사용자 (Target User)**: AI 앱 빌더를 쓰는 인디 해커·비전공 창작자, 초기 스타트업 풀스택 개발자, 외주 웹 에이전시
- **핵심 MVP 기능 (Core MVP)**:
  1. **배포 전 원클릭 권한·번들 감사**: Git 저장소나 스테이징 URL을 입력하면 클라이언트 번들 내 비밀키, Supabase/Firebase 공개 테이블 비인증 조회 가능 여부, CORS 와일드카드, 보안 헤더 누락을 자동 탐지.
  2. **긴급 CVE 매칭 경보**: `package.json`, `Dockerfile`, 서버 응답 헤더를 파싱해 OSV.dev·NVD 최신 치명적 CVE(예: Nginx, OpenJDK Base64 RCE) 해당 여부를 즉시 경고.
  3. **복사-붙여넣기용 AI 수정 프롬프트 생성**: 탐지된 취약점을 비전문가도 코딩 에이전트에 바로 붙여넣어 고칠 수 있는 SQL RLS 정책 스니펫과 수정 지시문을 생성.
- **추천 기술 스택 & 데이터 소스**: Python/TypeScript CLI + GitHub Actions, Next.js 웹 리포트, OSV.dev API / NVD CVE 피드, Semgrep 경량 룰셋
- **차별점 및 리스크 대응**: 무거운 엔터프라이즈 SAST 대신 **바이브 코딩 스택(Supabase, Firebase, Vercel, Nginx) 실전 노출 경로와 즉시 적용 가능한 패치 코드**에 집중합니다. 타인 서비스 무단 스캔 오남용을 막기 위해 웹 원격 점검 시 DNS TXT/메타태그 기반 소유권 인증을 필수로 둡니다.

### 2위. ModelROI & Shadow Router (`88/100`)
- **연계 이슈**: 이슈 2 & 3 (GPT-6.2·Gemini 4 Neon·Inkling 2 Mini·Qwen4-Max 동시 출시 + Anthropic 급락·Nvidia 14% 하락으로 불거진 AI ROI 검증 압박)
- **해결하려는 문제 (Problem)**: 매주 신규 파운데이션 모델과 경량 모델이 쏟아지지만, 개발팀은 내 서비스의 실제 프로덕션 프롬프트에 어떤 모델을 배정해야 품질 저하 없이 토큰 비용과 응답 지연(TTFT)을 줄일 수 있는지 체계적 근거 없이 감으로 결정하고 있습니다.
- **타겟 사용자 (Target User)**: LLM API 월 지출을 통제해야 하는 스타트업 CTO, AI 프로덕트 엔지니어, 에이전트 워크플로우 운영자
- **핵심 MVP 기능 (Core MVP)**:
  1. **OpenAI 호환 드롭인 로깅 프록시**: API Base URL만 교체하면 요청 유형(요약/분류/코딩/추출), 토큰 수, 레이턴시, 모델별 비용을 자동 집계.
  2. **신모델 그림자 리플레이(Shadow Replay)**: 최근 프로덕션 요청 샘플 100건을 신규 경량 모델(예: Inkling 2 Mini 등)로 백그라운드 재실행해 응답 일치율·JSON 스키마 통과율·월 예상 절감액을 리포트로 비교.
  3. **동적 라우팅 정책 내보내기**: 프롬프트 길이, 복잡도, 사용자 등급에 따른 자동 폴백·라우팅 규칙을 YAML로 생성.
- **추천 기술 스택 & 데이터 소스**: Rust 또는 Go 경량 프록시, SQLite/ClickHouse, Next.js 대시보드, 공식 API 및 모델 가격표 JSON
- **차별점 및 리스크 대응**: 범용 트레이싱 툴과 달리 **'신모델 출시 당일 내 실제 로그 기준 비용·품질 ROI 시뮬레이션'**에 특화됩니다. 민감 데이터 저장 우려를 해소하기 위해 PII 자동 마스킹과 로컬 Docker 셀프호스팅을 기본 제공합니다.

### 3위. RealDeal Decoy Detector (`87/100`)
- **연계 이슈**: 이슈 4 (아마존 블랙프라이데이·사이버먼데이 특가 약 1/3이 할인 효과 없는 '가짜 할인' 조사)
- **해결하려는 문제 (Problem)**: 대규모 세일 시즌마다 쇼핑몰·셀러가 행사 직전 판매가를 올린 뒤 높은 할인율을 표시하는 '꼼수 할인(Decoy Deals)' 때문에 소비자가 실제 저렴한 가격인지 즉시 분별하기 어렵습니다.
- **타겟 사용자 (Target User)**: 블랙프라이데이·사이버먼데이 및 국내 오픈마켓 기획전에서 가전·생필품을 구매하는 스마트 컨슈머
- **핵심 MVP 기능 (Core MVP)**:
  1. **상품 페이지 실할인율 신호등 배지**: 크롬 확장 프로그램이 판매자 표시 할인율 대신 `최근 90일 중앙값 대비 실질 절감률`을 계산해 '진짜 특가 / 평시 가격 / 직전 인상 후 할인' 배지를 오버레이.
  2. **크라우드소싱 시계열 가격 스냅샷**: 확장 사용자가 조회하는 상품 페이지의 옵션·쿠폰 적용가를 익명 수집해 시계열 가격 추이 차트 제공.
  3. **실질 역대가 도달 알림**: 90일 평균 대비 목표 할인율(예: 20% 이상 하락) 달성 시 브라우저/이메일 푸시 발송.
- **추천 기술 스택 & 데이터 소스**: TypeScript (Chrome Extension MV3), FastAPI + PostgreSQL/TimescaleDB, 쇼핑몰 공개 JSON-LD/메타데이터 파서
- **차별점 및 리스크 대응**: 기존 단일 마켓 가격 그래프 도구와 달리 **'기만적 세일 문구 즉시 판정' UX**와 글로벌·국내 쇼핑몰 통합 지원을 차별점으로 삼습니다. 서버 크롤링 차단 리스크를 피하기 위해 클라이언트 브라우저 추출과 최소 주기 백그라운드 검증을 병행합니다.

### 4위. CardSMS & Inbox Personal Agent (`84/100`)
- **연계 이슈**: 이슈 7 (GeekNews `Claude로 만든 디스코드 개인 비서 — 결제 문자 자동 가계부까지` + `항상 작동하는 에이전트 구축하기`)
- **해결하려는 문제 (Problem)**: 기존 AI 채팅은 매번 사용자가 프롬프트를 입력해야만 동작하는 수동 도구에 머물러 있어, 한국인의 실생활 데이터(카드사 결제 문자, 출퇴근 버스 시간, 이메일·일정 브리핑)를 자동으로 모아 정리해 주는 상시 개인 비서를 구축하려면 복잡한 연동과 서버 설정을 직접 짜야 합니다.
- **타겟 사용자 (Target User)**: 자동 가계부·일정 브리핑을 원하는 2030 직장인, 셀프호스팅을 선호하는 1인 개발자·생산성 매니아
- **핵심 MVP 기능 (Core MVP)**:
  1. **한국 카드사 결제 문자 자동 파서**: 안드로이드 포워딩 숏컷/웹훅으로 전달된 신한·KB·삼성 등 결제 문자를 파싱해 카테고리별 지출 DB에 자동 기록.
  2. **이벤트·타이머 기반 모닝 브리핑**: 매일 정해진 시각에 오늘 일정, 미완료 할 일, 날씨, 정류장 버스 도착 정보를 Discord/Telegram으로 자동 발송.
  3. **원클릭 개인 클라우드/로컬 배포 키트**: 무료 티어 서버나 로컬 PC에서 개인 데이터 유출 없이 바로 실행할 수 있는 Docker/스크립트 템플릿 제공.
- **추천 기술 스택 & 데이터 소스**: Python/TypeScript, Discord/Telegram Bot API, SQLite, 공공데이터포털 버스도착정보/기상청 API, LLM API(BYOK)
- **차별점 및 리스크 대응**: 범용 해외 자동화 툴(Zapier 등)이 약한 **국내 카드 SMS 규격·교통 API·메신저 한국어 상호작용**을 원스톱으로 묶었습니다. 금융 문자 개인정보 유출 우려를 막기 위해 서버 비저장(BYOK + 로컬 DB) 모드를 기본값으로 설계합니다.

### 5위. Jaechohwan & Policy Sim (`82/100`)
- **연계 이슈**: 이슈 6 (재초환 도입 20년 만에 한강맨션 7억·은마 4.6억 등 첫 실제 부과 쇼크)
- **해결하려는 문제 (Problem)**: 재건축초과이익환수제가 20년 만에 실제로 부과되면서 조합원과 매수 검토자가 개시시점·종료시점 가액, 정상 상승분, 1주택 장기보유 감면(최대 70%), 공사비 상승분을 반영한 개인별 실제 부담금을 직관적으로 계산해 비교하기 어렵습니다.
- **타겟 사용자 (Target User)**: 서울·수도권 재건축 단지 조합원, 갈아타기 실수요자, 부동산 공인중개사·프롭테크 분석가
- **핵심 MVP 기능 (Core MVP)**:
  1. **개인 맞춤형 재초환 부담금 시뮬레이터**: 단지·평형 선택 후 보유 기간, 1주택 여부, 연령, 예상 조합원 분양가·평당 공사비를 슬라이더로 조정해 예상 부담금과 감면 후 실납부액을 계산.
  2. **주요 재건축 단지 비교 대시보드**: 국토부 실거래가·공동주택 공시가격 데이터를 연동해 단지별 추정 초과이익과 공사비 민감도 비교.
  3. **신축("얼죽신") vs 재건축 총비용 손익분기 계산기**: 매수가 + 추정 분담금 + 재초환 부담금 합계와 인근 신축 시세를 비교해 매수 의사결정 보조.
- **추천 기술 스택 & 데이터 소스**: Next.js + Recharts/ECharts, Python 데이터 파이프라인, 공공데이터포털 국토교통부 실거래가·공동주택 공시가격 API
- **차별점 및 리스크 대응**: 단편적인 뉴스 기사 평균치와 달리 **보유 조건·공사비 시나리오별 개인 손익분기**를 즉시 확인할 수 있습니다. 법령 해석 차이로 인한 민원·법적 책임을 예방하기 위해 "공시 산식 기반 모의 추정치이며 법률·세무 자문이 아님"을 화면 상단에 고지하고 산출식을 투명 공개합니다.

---

## 5. 제외된 이슈 및 사유

이번 주 수집된 170건의 이슈 중 아래 항목은 코딩 솔루션 아이디어 순위 산정에서 제외했습니다.

- **조희대 대법원장 탄핵 공방 · 민주유공자법 공방 · 미중러 정상회담 및 러·우 종전/이란 협상 보도** (Google 뉴스 한국/글로벌): 순수 정치·외교 정쟁 이슈로 소프트웨어로 해결 가능한 구체적 사용자 문제 부재.
- **경부선 화물열차 탈선 · 해광호 실종 사고** (Google 뉴스 한국): 철도 인프라·해양 관제 영역의 중대 사고로, 1~2주 MVP 수준의 일반 소프트웨어/앱 아이디어로 치환하기 부적합함.
- **리만 가설(GRH) 증명 발표 논쟁 & SpaceX Starship 15차 비행 회수** (Hacker News, GeekNews): 학술적 검증 및 대규모 우주 발사체 하드웨어 성과로 일상적 소프트웨어 제품화 대상에서 제외.
- **연예·가십·운세 단신 (`브아걸 가인 복귀`, `나 홀로 집에 속편`, `Horoscope`, `Thomas Markle`, `Fiona the Hippo`)** (Google 뉴스 한국/글로벌): 일회성 소비성 엔터테인먼트 콘텐츠로 코딩 적합성(25점 만점 기준 7점 미만) 탈락.
- **단순 게임 공략 기사 (`GTA 6 캐릭터 교체 조작법`)** (Google 뉴스 한국): 신작 출시 직후 일회성 검색성 단신으로 지속적 소프트웨어 가치 부족.
