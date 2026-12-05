# 주간 주요 이슈 & 코딩 솔루션 아이디어 리포트 (2026-11-30)

- **기준 기간**: 2026-11-23 ~ 2026-11-30 (최근 7일)
- **생성 일시**: 2026-11-30 09:03 (Asia/Seoul)
- **수집 소스 및 건수**: 총 145건 (Hacker News 0건[API 타임아웃], GitHub Trending 25건, GeekNews 20건, Product Hunt 25건, Google 뉴스 한국 25건, Google 뉴스 테크 한국 25건, Google 뉴스 글로벌 25건)

---

## 1. 금주의 핵심 요약 (Top 3 Picks)

1. **1위: TokenVault Guard (`93/100`)** — 공개 DB 약 20억 건 인포스틸러 인증정보·세션 토큰 노출 및 College Board AI 해킹 이슈에 대응해, 브라우저 쿠키·세션 토큰 위험 진단과 OAuth/활성 세션 일괄 폐기를 지원하는 로컬 보안 CLI·브라우저 확장
2. **2위: AgentSkill Gatekeeper (`90/100`)** — Claude Code·Cursor 등 AI 코딩 에이전트 스킬·가드레일 생태계 확산(`Skillland`, `Stacktrace`, `100x-engineer-skill`)에 맞춰, 서드파티 스킬 설치 전 정적 분석·샌드박스 권한 감사를 수행하는 에이전트 보안 게이트키퍼
3. **3위: PQC CryptoRadar (`87/100`)** — AI 수학 추론 발전에 따른 암호체계 위협(유럽 은행 8%만 양자내성암호 전환) 및 VLM 가중치 백도어(`TrojanMaxxing`) 연구에 착안한 암호 자산 인벤토리·PQC 전환 및 모델 무결성 감사 대시보드

> **이번 주 트렌드 인사이트**: 이번 주 글로벌·한국 기술계에서는 **AI 에이전트가 공격과 방어의 양면에 동시에 진입**한 점이 두드러졌다. 한편에서는 20억 건 인포스틸러 DB 노출, AI 도구를 동원한 College Board 침해, 안드로이드 펌웨어 백도어(22만 대), VLM 가중치 직접 변조(`TrojanMaxxing`), AI 수학 발전에 따른 암호체계 비상 등 **보안·신뢰성 위기**가 연쇄적으로 터져 나왔고, 다른 한편에서는 코딩 에이전트 관제·스킬 검증·온라인 시험 감독·계정 주권 백업처럼 **AI 시대의 통제와 검증을 자동화하는 실용 소프트웨어** 수요가 집중되었다.

---

## 2. 금주의 주요 관심 이슈

수집된 145건의 데이터를 주제별로 클러스터링하여 교차 채널 신호와 정량 지표가 가장 높은 8개 핵심 이슈를 정리한다.

### 이슈 1. 20억 건 인포스틸러 인증정보 노출 & AI 해킹·펌웨어 공급망 보안 위기
- **카테고리 / 출처**: 보안 / 프라이버시 · GeekNews, Google 뉴스 글로벌, Google 뉴스 테크 한국, GitHub Trending
- **관심도 지표**: 공개 DB 약 20억 건 인증정보·세션 토큰 노출(GeekNews·다수 외신), 안드로이드 펌웨어 악성코드 '키나두(Keenadu)' 10개월간 22만 대 감염(보안뉴스), `gary23w/f-ck_data_brokers` GitHub 1,935 stars
- **핵심 요약**: 비밀번호 보호·암호화가 없는 공개 데이터베이스에서 이메일·평문 비밀번호뿐 아니라 브라우저 쿠키·세션 토큰·기기 정보까지 포함된 약 20억 건의 인포스틸러 로그가 발견되었다. 미국 College Board는 해커들이 AI 도구를 활용해 계정 등록 페이지를 공략하면서 CSS Profile 등 신규 계정 생성을 일시 중단했고, 국내에서도 출고 단계부터 심어진 펌웨어 악성코드 '키나두'가 22만 대를 감염시킨 사실과 가족 사칭 대비 TOTP 2단계 인증 공유법이 주목받았다.
- **관련 링크**:
  - [공개 접근 가능한 데이터베이스에서 약 20억 건의 인증 정보 노출 (GeekNews)](https://news.hada.io/topic?id=38083&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [College Board says hackers likely used AI to access student accounts (NPR)](https://news.google.com/rss/articles/CBMimAFBVV95cUxQOUhKVzlmekh0dWt3VE5SWXM1SWpiRUxvRkJYbEExTkNtSzVTM3BTamFRa0FweERkdC1RdVRXWjhWVTRvTHJaWFh4bmkxTHR0R3k4TlJGcDVNR1FhXzl1MVp3S0xERXNvQnA5a00yek5TYUJiX2ROdGNDRU1jZ3VMRHVkUkNJbnVPeWpkNHJSV3RaNU44LW85MA?oc=5)
  - [새로 산 폰에 이미 들어 있었다... 펌웨어 악성코드 ‘키나두’, 10개월 새 22만 대 감염 (보안뉴스)](https://news.google.com/rss/articles/CBMia0FVX3lxTE5sV21ZZF9ZcWxXd285ZGVDakVOSWpZakZHTmY0NnlmdE5TZWdCVmhkc290THkyQXhMTXdxYzhQNDlYaDF3ZmxVcTNQZUlITGR5aEh0dWszaENmMGpEX1NXMzZkMmhOa0Y3UllB?oc=5)
  - [gary23w/f-ck_data_brokers (GitHub)](https://github.com/gary23w/f-ck_data_brokers)
  - [가족끼리 공유하는 2단계 인증 코드가 필요한 이유 (GeekNews)](https://news.hada.io/topic?id=38070&utm_source=geeknews&utm_medium=rss&utm_campaign=news)

### 이슈 2. AI 코딩 에이전트의 제어·검증·멀티플레이어 관제 생태계 급부상
- **카테고리 / 출처**: 개발자 도구 / AI 에이전트 · GitHub Trending, Product Hunt, GeekNews
- **관심도 지표**: `nexu-io/opengame` GitHub 3,532 stars, `100x-engineer-skill` 2,304 stars, Product Hunt 동시 출시 다수(`Skillland`, `Stacktrace`, `airoom`, `OpenCrawl`, `Cognition SWE-2.1`, `gutcheck`)
- **핵심 요약**: Claude Code·Cursor·Codex 등 코딩 에이전트가 일상화되면서 개발 생태계의 중심이 "코드 생성"에서 "에이전트 제어·검증·관제"로 이동했다. 에이전트 스킬 설치 전 점수를 매기는 `Skillland`, 실시간 가드레일·스티어링을 제공하는 `Stacktrace`, 오픈소스 에이전트 컨트롤 룸 `airoom`, 멀티플레이어 협업 `OpenCrawl`, 형식 검증 기반 코드 생성 스킬 `100x-engineer-skill`이 동시에 부상했으며, "소프트웨어는 죽었는가"(Claude Apps 기반 개인용 앱 제작) 논쟁과 에이전트용 고속 코드 검색 CLI `Lancet`도 화제를 모았다.
- **관련 링크**:
  - [DeadInternetStudios/100x-engineer-skill (GitHub)](https://github.com/DeadInternetStudios/100x-engineer-skill)
  - [nexu-io/opengame (GitHub)](https://github.com/nexu-io/opengame)
  - [Skillland (Product Hunt)](https://www.producthunt.com/products/skillland)
  - [Stacktrace (Product Hunt)](https://www.producthunt.com/products/stacktrace)
  - [airoom (Product Hunt)](https://www.producthunt.com/products/airoom)
  - [Show GN: Lancet – 코드·문서 통합 Rust CLI (GeekNews)](https://news.hada.io/topic?id=38075&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [소프트웨어는 죽었거나, 죽어가거나, 사망 예고를 받았다 (GeekNews)](https://news.hada.io/topic?id=38084&utm_source=geeknews&utm_medium=rss&utm_campaign=news)

### 이슈 3. AI 시험 부정행위 단속과 AI 감독관·대학 평가 체제 전환
- **카테고리 / 출처**: 한국 사회 / 에듀테크 · Google 뉴스 한국, Google 뉴스 테크 한국
- **관심도 지표**: 보건의료인 국가시험 전파탐지기 단속 3건 적발(뉴스1·YTN·문화일보), AI 감독관 이상행동 포착(동아일보), MIT 시험 폐지 검토(한겨레) 국내 주요 언론 집중 보도
- **핵심 요약**: 최근 국가·입시 시험의 AI 부정행위 파동에 이어, 11월 28일 치러진 보건의료인 국가시험에서는 전파탐지기 검색으로 태블릿PC·무선이어폰 미제출 3건이 적발되어 시험 무효 처리 및 의사·간호사 국시로의 단속 확대가 발표되었다. 온라인 시험에서는 "키보드는 치는데 화면 입력이 없는" 비정상 패턴을 잡아내는 AI 감독관이 주목받았고, MIT의 시험 폐지 검토 소식까지 겹치며 평가 신뢰성 검증과 AI 시대 학습 인증 방식의 전환이 핵심 의제로 떠올랐다.
- **관련 링크**:
  - [‘의사·간호냥이 꿈도 꾸지마’…복지부, 내년 국시에 칼 빼들었다 (뉴스1)](https://news.google.com/rss/articles/CBMiUkFVX3lxTE43Y3hjZDdXaXJ5LVFXTVRIeDctU2ZYTnJvWXoyRmZuU0RJRDI2Z1JwbndCLW9HQVUteEpMYXFweklwWUYzMUlVSXJpOG5URHh1VGc?oc=5)
  - [“키보드는 치는데 화면은 그대로”…AI 감독관이 잡아낸 수상한 행동 (동아일보)](https://news.google.com/rss/articles/CBMidkFVX3lxTE9QVThyanJfb0VSTndSM2NqYnhxQ2J1bGxDeFlId0t5djJGeUdBeFBPNnBPbEF3N1Q2a29NdEVMbVFqUlVVWUFyUzFyOVB4ZFZHZk5HbFZsYXFQellsTndLQXF5LU5BdVVpa1BJdEdTRG9ybHlsT2fSAWZBVV95cUxOWnhFbXJGcWFDcE00V1YtWFZKclhyLTBvT3FjX2NQU29pY18yVGQ0V25Mc2FhM0otSG8tX0l5X1I5SUwzSldqUDRjdzVDdXJqeDQ0SS1qUWxzYTV1bGV4WlE3ZnZyc2c?oc=5)
  - [MIT가 ‘시험 폐지’까지 검토하는 이유 (한겨레)](https://news.google.com/rss/articles/CBMiZkFVX3lxTE8yRVBjWG1JSXd2VmtaRUw3UktTeFdTQ0RnRElhbEc5N2RBZ1l1WHlIQUpEcnNLS0xCa3BiWU83OW5aUGVON1UzbHNiMTVXTjMzelgyd3MzandLaVJsMFoybDlEQ3VLQQ?oc=5)

### 이슈 4. AI 수학 추론 급진전과 암호체계(PQC) 전환 비상 & 가중치 백도어(`TrojanMaxxing`)
- **카테고리 / 출처**: AI 보안 / 암호학 · Google 뉴스 테크 한국, GeekNews
- **관심도 지표**: 유럽 은행 8%만 양자내성암호 전환 중(한겨레·BeInCrypto), `TrojanMaxxing` VLM 가중치 백도어 모더레이션 공격 성공률 93~100%·OCR 78~100%(GeekNews)
- **핵심 요약**: AI의 수학 추론 능력이 빠르게 고도화되면서 양자컴퓨터 상용화 이전에도 기존 암호체계가 뚫릴 수 있다는 경고가 나왔지만, 유럽 은행 중 양자내성암호(PQC) 전환 계획을 실제 실행 중인 곳은 8%에 불과한 것으로 조사되었다. 아울러 `TrojanMaxxing` 연구에서는 LLM 에이전트가 학습 없이 VLM 가중치의 극히 일부(0.0003% 수준)만 직접 수정해 시각적 백도어를 심을 수 있음이 드러나, 암호 자산과 오픈소스 AI 모델 가중치의 사전 감사 도구가 시급해졌다.
- **관련 링크**:
  - [AI 수학능력 발전에 암호체계 ‘비상’…유럽 은행 8%만 “전환 중” (한겨레)](https://news.google.com/rss/articles/CBMib0FVX3lxTFAyWjl6TktXZnptTTRYZHVXTGtLTTFZUHpwYjR1STJNZTIxUWc2NnhDTEx0bHlKaXRzWGhXOXU3RHRtUlBvanhNS1Q5djdndzJlaUhYMEFCemVkV3JUdTBjRWkyN2VsOFdlVC1qYXRodw?oc=5)
  - [TrojanMaxxing: 가중치 공간 프로그래밍으로 VLM 백도어를 한 번에 주입하기 (GeekNews)](https://news.hada.io/topic?id=38078&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [왜 21명 암호전문가, 암호화 위기 준비하나? (BeInCrypto)](https://news.google.com/rss/articles/CBMihAFBVV95cUxPSURzV19DeWpIU2F3NnRwYUNpOGdFNi1hZDhBV0VlaWFPdjYxeUNwMXE2Wk9wNXluZDJZbDE2R2gycEktQTNlN0FSdUlEYlFIUlY2TGVlREtDcER0SlZ3cGR5Y25KcDA5UWlEdllHR3JVTWJYeldlV3RCdHhvOVpVcUFDNFY?oc=5)

### 이슈 5. GTA 6 Xbox→PC 호환성 레이어 오픈소스 열풍 (`VIctory`, `ScarlettPort`, `XSEmu`)
- **카테고리 / 출처**: 시스템 / 게임 오픈소스 · GitHub Trending, Google 뉴스 글로벌
- **관심도 지표**: `Marvisak/VIctory` 14,385 stars(주간 1위), `VIctory-NVIDIA` 9,353 stars(2위), `ProjectLeonida/mandy` 3,534 stars(4위), `fxceless/victory-fork` 3,400 stars(6위), `ScarlettPort` 1,721 stars, `XSEmu` 1,379 stars
- **핵심 요약**: 콘솔 전용 GTA 6를 PC에서 실행하기 위한 Xbox Series X|S 호환성·재컴파일 레이어 오픈소스 프로젝트(`VIctory` 및 NVIDIA RTX용 DLSS 튜닝 포크 등 6개 저장소)가 GitHub Trending 상위권을 휩쓸었다. Rust·Python 기반 CPU/RDNA2 셰이더 변환과 D3D12.X 매핑 구현이 수십 개 포크로 빠르게 파편화되면서, GPU·드라이버·패치 조합별 실행 호환성과 성능 벤치마크를 비교·검증하려는 수요가 급증했다.
- **관련 링크**:
  - [Marvisak/VIctory (GitHub)](https://github.com/Marvisak/VIctory)
  - [trustno1-coder/VIctory-NVIDIA (GitHub)](https://github.com/trustno1-coder/VIctory-NVIDIA)
  - [ZigZagBoi1/ScarlettPort (GitHub)](https://github.com/ZigZagBoi1/ScarlettPort)
  - [zortos293/XSEmu (GitHub)](https://github.com/zortos293/XSEmu)
  - [GTA 6 PS5 Pro jailbreak unlocks 4K/120 fps gameplay (Notebookcheck)](https://news.google.com/rss/articles/CBMiwwFBVV95cUxPTF91R05VS2kzWlczcXFzSklpVjUyZFFrTzFxdFJuaEdZYjFWSEs5YjFxWF9lWkxwa1pGR0tCMzV1dUdkSVNIYTkzSm15U2F1eWZXVXdxaERXQWZGaWZ1dGU2em1FM0hJSV9pUlRZVE55UDJ2NDhWUlhWTktsWUJNV3dTOFUwdzJDMUlVaUhXY21zeUw0S1lPRFk4MjRtb19Pa19ORlNicDA1a19Vbm1sZEtQNVktdWJzbm5UeTlfQ0lmX28?oc=5)

### 이슈 6. 엔비디아 AI 칩 밀수 경로 폭로 및 국내 AI 데이터센터·휴머노이드 투자 가속
- **카테고리 / 출처**: 반도체 / AI 인프라 · GeekNews, Google 뉴스 한국, Google 뉴스 테크 한국, Google 뉴스 글로벌
- **관심도 지표**: 9억 7,400만 달러 규모 미 연방 기소 4건(GeekNews·NBC·YTN·KBS 등 한·미 동시 보도), 국내 증안펀드 가동 채비(연합인포맥스), 현대차 GPU 1.2조·강원 동해 AI 데이터센터·삼성 휴머노이드 공장 투입
- **핵심 요약**: 미국 연방 검찰 사건 4건을 통해 위장 회사와 동남아 경유로 약 9억 7,400만 달러 규모의 Nvidia B200/H200 칩·서버가 중국으로 유입된 경로가 드러나고 미 의회 청문회 압박과 NVIDIA 저작권(불법 도서 토렌트·Adobe 제공 의혹) 소송까지 겹쳤다. 한편 국내에서는 증안펀드 가동 준비와 별개로 동해 아시아 최대 AI 데이터센터 착공, 현대차 1.2조 원 GPU 확보, 삼성전자 휴머노이드 내년 하반기 공장 투입 등 AI 인프라와 피지컬 AI 투자가 동시다발적으로 진행되었다.
- **관련 링크**:
  - [미 연방 사건 4건으로 드러난 9억 7,400만 달러 규모 Nvidia 칩과 서버의 중국 유입 경로 (GeekNews)](https://news.hada.io/topic?id=38086&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Rep. Ro Khanna says he plans to press Nvidia CEO on how China acquired AI chips (NBC News)](https://news.google.com/rss/articles/CBMiuwFBVV95cUxOclE5WEE1WmQyd09ld054RHJoTFg5T0dOejRuN3BfV0xlRVhpTjJHc2NfRWJ4WG9zSGdxc2d5bUg1SUpUOHRja0lSU1BKcHQ1NkZyS1QzYnY0Zjc1VS1RRlFBYkV2Y3hhR19relhESUVRVFg0d0VySEtPclFxNkp3VzZidDV1QTB6Qy1HTkNBVTREOHhRYmgwM3pGNWh1TThXZk9sNUFMY2FuWkxRR0NhNERKZVFTX3RpMEIw?oc=5)
  - [NVIDIA 저작권 소송에 불법 복제 도서의 토렌트 배포와 Adobe 제공 의혹 추가 (GeekNews)](https://news.hada.io/topic?id=38077&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [[단독] 삼성전자 휴머노이드, 내년 하반기부터 공장 투입…두뇌는 엔비디아 칩 (한겨레)](https://news.google.com/rss/articles/CBMiakFVX3lxTE5XbFJjNFBJZUxrQzNJV0doVDByWFlrbmZhNE0yQU9XQXNjaV92dUFLTVkzclRnYjdGazBQcEhXV3JqazRiLV9Bc19kNUVpTDE0V3pMR3U5bkVxbTgzV2ctZGNuZ25DZTcwWnc?oc=5)
  - [해뜨는 ‘동해’가 AI 거점으로... GS, 아시아 최대 데이터센터 첫 삽 (조선일보)](https://news.google.com/rss/articles/CBMigAFBVV95cUxOUjd0NC15b2Rjb0otTmdRaC1TelM4b1RTUFI1UVFoY3JIa2g3dkFQdjRJTkFTZkxEZUlKNmYzbW5Vc1Y1SGVoLXVfS1dxbTAzQVBWUW9hWFBLcXUySnl2d3NOYVdCUGJyU2w3bG5LdUJKMEsyVkxfdnRSOE9QVHU3TA?oc=5)

### 이슈 7. 빅테크 플랫폼 계정 차단 공포와 유럽/오픈소스 디지털 주권·프라이버시 대안
- **카테고리 / 출처**: 클라우드 / 규제 · GeekNews, Product Hunt
- **관심도 지표**: Google 20년 계정 Gemini 오탐 정지 불안(GeekNews), EU NIS2 규제로 1유로 이메일 출시 보류(GeekNews), `Nextcloud Office Desktop`·`Munito AI`·`Yalqen Browser` Product Hunt 동시 등재
- **핵심 요약**: 20년간 Gmail과 Google 생태계를 써온 사용자가 Gemini 정책 오탐으로 계정 전체(메일·가족 공유·생계 수단)가 차단될 수 있다는 불안을 호소한 글이 큰 공감을 얻었다. 동시에 유럽에서는 NIS2 국가별 등록 의무 때문에 소규모 사업자가 월 1유로 이메일 출시를 보류하면서, 오픈소스 오피스(`Nextcloud Office Desktop`), EU 프라이빗 추론 API(`Munito AI`), 오픈소스 브라우저(`Yalqen Browser`) 등 플랫폼 종속 회피와 개인 데이터 백업 수요가 부각되었다.
- **관련 링크**:
  - [Gemini 사용으로 Google 계정 차단 (GeekNews)](https://news.hada.io/topic?id=38067&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [내가 월 1유로짜리 이메일 사서함을 팔 수 없는 이유 (GeekNews)](https://news.hada.io/topic?id=38081&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [Nextcloud Office Desktop (Product Hunt)](https://www.producthunt.com/products/nextcloud)
  - [Munito AI (Product Hunt)](https://www.producthunt.com/products/munito-ai)

### 이슈 8. 초경량 온디바이스 AI 런타임 & 프로덕션 페일오버 상시 검증
- **카테고리 / 출처**: 시스템 엔지니어링 / 인프라 · GitHub Trending, GeekNews, Google 뉴스 테크 한국, Google 뉴스 글로벌
- **관심도 지표**: `alesha-pro/llm.asm` GitHub 3,689 stars, `Reukix/Reloc` 3,285 stars, `Unkernel`(Linux→Wasm), GeekNews 페일오버 훈련, 영국 DWP 사이버공격 장애(BBC)
- **핵심 요약**: 순수 x86-64 어셈블리 12KB로 Qwen3-0.6B 추론을 구현한 `llm.asm`(3,689 stars)과 리눅스 커널을 WebAssembly로 컴파일하는 `Unkernel`처럼 극한 경량화·격리 기술이 주목받았다. 한편 영국 연금·고용부(DWP)가 사이버 공격으로 일부 시스템을 복구하지 못한 채 오프라인 상태를 겪는 가운데, "웜 스탠바이는 상태 점검만 통과하고 실제 전환 시 자격증명 만료로 실패한다"며 평소 실제 트래픽으로 페일오버를 훈련하라는 엔지니어링 글이 호응을 얻었다.
- **관련 링크**:
  - [alesha-pro/llm.asm (GitHub)](https://github.com/alesha-pro/llm.asm)
  - [Unkernel: 실제 Linux 커널을 WebAssembly로 컴파일 (Google 뉴스/GeekNews)](https://news.google.com/rss/articles/CBMiS0FVX3lxTE4zQXdKaEg1QUJhYk9MbWRhZEYyanh4YTZLMEtjMmkxQlpFa0otM3E4ZDNacXJ5TDhicG1aZGljNnBPN1JzVWtMS25NSQ?oc=5)
  - [페일오버가 잘 작동하길 원한다면 자주 사용하라 (GeekNews)](https://news.hada.io/topic?id=38080&utm_source=geeknews&utm_medium=rss&utm_campaign=news)
  - [DWP deploys extra staff with services still offline after cyber attack (BBC)](https://news.google.com/rss/articles/CBMiW0FVX3lxTE1xVzViVlU5R3RibUcxdm1aSVdPcWlWVGxrZTU0UGlrc0xjRElSU2JYMEI2OHdXQzBoU2tEUkZiempmcEVHYTQwZWJRMFFPTXJuc3oyX1pZWmk1WFk?oc=5)

---

## 3. 코딩 솔루션 아이디어 종합 순위

[평가 루브릭](../.agents/skills/weekly-issue-idea-collector/references/scoring_rubric.md)에 따라 도출된 7개 아이디어를 총점 내림차순으로 정렬한다.

| 순위 | 아이디어명 | 분야 | 연계 이슈 | 시의성(25) | 적합성(25) | 구현성(20) | 차별성(15) | 임팩트(15) | 총점(100) | 예상 MVP 기간 |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | TokenVault Guard | 크롬 확장/CLI 자동화 | 이슈 1 | 23 | 24 | 18 | 14 | 14 | **93** | 1~2주 |
| 2 | AgentSkill Gatekeeper | AI 에이전트/워크플로우 | 이슈 2 | 23 | 23 | 18 | 13 | 13 | **90** | 1~2주 |
| 3 | PQC CryptoRadar | 데이터 분석/대시보드 | 이슈 4 | 21 | 22 | 17 | 13 | 14 | **87** | 2주 |
| 4 | ExamPulse Integrity | 웹 앱 | 이슈 3 | 22 | 22 | 16 | 12 | 12 | **84** | 2주 |
| 5 | AccountExit Vault | 크롬 확장/CLI 자동화 | 이슈 7 | 20 | 22 | 17 | 11 | 11 | **81** | 1~2주 |
| 6 | Failover DrillBot | AI 에이전트/워크플로우 | 이슈 8 | 18 | 21 | 15 | 12 | 12 | **78** | 2~3주 |
| 7 | CompatMatrix Hub | 데이터 분석/대시보드 | 이슈 5 | 23 | 18 | 16 | 10 | 8 | **75** | 1~2주 |

---

## 4. 상위 아이디어 상세 기획 (Top 5)

### 1위. TokenVault Guard (`93/100`)
- **연계 이슈**: 이슈 1. 20억 건 인포스틸러 인증정보 노출 & AI 해킹·펌웨어 공급망 보안 위기
- **해결하려는 문제 (Problem)**: 인포스틸러 악성코드로 탈취된 20억 건 규모 DB에는 비밀번호뿐 아니라 **브라우저 쿠키·세션 토큰·OAuth 리프레시 토큰**이 포함돼 있어, 비밀번호만 변경해도 MFA를 우회한 계정 탈취가 이어진다. 일반 사용자와 소규모 팀은 내 기기나 계정에 오래 살아남은 세션 토큰과 데이터 브로커 노출 여부를 한눈에 점검·회수할 수단이 부족하다.
- **타겟 사용자 (Target User)**: 다수의 SaaS·개발 계정을 관리하는 개발자, 보안에 민감한 일반 사용자 및 중소기업 IT 관리자
- **핵심 MVP 기능 (Core MVP)**:
  1. **로컬 브라우저 세션/쿠키 수명 감사**: Chrome/Edge/Firefox 프로필의 장기 만료 인증 쿠키·저장된 자동완성 비밀번호 위험도를 로컬에서 분석(원본 비밀값은 외부 전송 금지)
  2. **유출 대조 및 세션 폐기 가이드**: Have I Been Pwned k-익명성 API로 유출 도메인·계정을 대조하고, Google/GitHub/Microsoft/AWS 등 주요 서비스의 '모든 세션 로그아웃·OAuth 앱 권한 해제' 딥링크 체크리스트 제공
  3. **가족 사칭 방지 TOTP & 브로커 삭제 연동**: 가족 간 전화·메신저 사칭 확인용 공유 TOTP QR 생성 및 오픈소스 데이터 브로커 옵트아웃 스크립트(`f-ck_data_brokers`) 워크플로우 연동
- **추천 기술 스택 & 데이터 소스**: TypeScript (Chrome Extension MV3) + Python/Rust 로컬 CLI, WebCrypto/SQLite, Have I Been Pwned Pwned Passwords/Breach API (k-anonymity), 주요 SaaS 세션 관리 엔드포인트 카탈로그
- **차별점 및 리스크 대응**: 기존 비밀번호 관리자가 '비밀번호 재사용'만 경고하는 데 비해, 인포스틸러의 핵심 표적인 **세션 토큰·쿠키 잔존 위험**과 **즉시 세션 무효화**에 초점을 둔다. 브라우저 로컬 SQLite/Keychain 접근 시 OS 권한 안내 및 완전 오프라인 해시 검증으로 2차 유출 리스크를 차단한다.

### 2위. AgentSkill Gatekeeper (`90/100`)
- **연계 이슈**: 이슈 2. AI 코딩 에이전트의 제어·검증·멀티플레이어 관제 생태계 급부상
- **해결하려는 문제 (Problem)**: 개발자들이 Claude Code, Cursor, Codex용 서드파티 스킬(`.md` 지침, MCP 서버, 훅 스크립트)을 빠르게 가져다 쓰지만, 악성 프롬프트 인젝션이나 과도한 파일/셸/네트워크 접근 권한이 숨어 있어도 설치 전 안전성을 검증할 표준 도구가 없다.
- **타겟 사용자 (Target User)**: AI 코딩 에이전트를 실무에 도입한 소프트웨어 엔지니어, 사내 DevSecOps 및 플랫폼 엔지니어링 팀
- **핵심 MVP 기능 (Core MVP)**:
  1. **스킬·MCP 정적 위험 스캐너**: `SKILL.md` 내 숨겨진 명령 유출 지시, 셸 스크립트·MCP 도구의 `curl`/환경변수(`.env`, `~/.ssh`) 접근 패턴을 AST·규칙 기반으로 탐지
  2. **권한 매니페스트 & 행동 Diff 리포트**: 설치 전후 에이전트가 요구하는 파일시스템·네트워크·도구 권한을 요약하고 0~100점 신뢰 점수 및 경고 사유 출력
  3. **CI/PR 게이트웨이 및 실행 가드레일**: 팀 공용 `.agents/`·`.cursor/` 변경 PR 시 위험 스킬 머지를 차단하고, 로컬 실행 시 허용 경로/도메인 화이트리스트 래퍼 생성
- **추천 기술 스택 & 데이터 소스**: Rust 또는 Python CLI (GitHub Actions 연동) + Next.js 웹 리포트, Tree-sitter AST 파서, Semgrep 커스텀 룰셋, LLM 기반 시맨틱 프롬프트 인젝션 분류기(선택적 로컬 모델)
- **차별점 및 리스크 대응**: 에이전트 마켓플레이스(`Skillland`)가 웹 카탈로그 점수에 집중한다면, 본 도구는 **개발자 로컬 터미널과 기업 Git PR 파이프라인 내부에서 직접 차단**하는 실행형 게이트키퍼다. 오탐 피로를 줄이기 위해 규칙 위반 라인과 구체적 공격 시나리오를 함께 제시하고, 팀별 예외 허용 목록(`allowlist`)을 지원한다.

### 3위. PQC CryptoRadar (`87/100`)
- **연계 이슈**: 이슈 4. AI 수학 추론 급진전과 암호체계(PQC) 전환 비상 & 가중치 백도어(`TrojanMaxxing`)
- **해결하려는 문제 (Problem)**: AI 수학 능력 발전으로 기존 RSA/ECC 암호체계와 오픈소스 AI 모델 가중치의 안전성이 동시에 위협받고 있으나, 실제 금융·기업 현장의 양자내성암호(PQC) 전환율은 극히 낮다(유럽 은행 8%). 대부분 조직이 자사 코드베이스·TLS 엔드포인트·서드파티 AI 모델 어디에 취약 암호와 미검증 가중치가 쓰이는지 목록(CBOM)조차 파악하지 못하고 있다.
- **타겟 사용자 (Target User)**: 핀테크·금융·SaaS 기업의 보안 아키텍트, CTO, AI 인프라 엔지니어
- **핵심 MVP 기능 (Core MVP)**:
  1. **코드베이스·TLS 암호 자산 자동 스캔(CBOM)**: GitHub 저장소와 운영 도메인을 스캔해 RSA-2048, ECDSA, SHA-1 등 취약 알고리즘 사용 위치와 의존 라이브러리를 자동 식별
  2. **NIST PQC 전환 우선순위 로드맵**: 데이터 보존 수명(Harvest Now, Decrypt Later 위험)과 외부 노출도를 반영해 ML-KEM/ML-DSA 하이브리드 전환 순서와 패치 가이드를 생성
  3. **오픈 웨이트 모델 무결성 체크**: 배포 예정인 VLM/LLM 체크포인트의 Hugging Face SHA-256·Safetensors 메타데이터 및 이상 레이어 편차를 비교해 비인가 가중치 변조(`TrojanMaxxing` 유형) 경보 제공
- **추천 기술 스택 & 데이터 소스**: Python/Go 스캐너(OpenSSL 3.x / liboqs 메타데이터 참조) + React/Next.js 대시보드, NIST PQC 표준(FIPS 203/204/205) 룰 데이터베이스, Tree-sitter 코드 스캐너
- **차별점 및 리스크 대응**: 기존 취약점 스캐너(Snyk/Dependabot)가 CVE 패치에 머무르는 반면, **암호 알고리즘 수명 주기(CBOM)와 AI 모델 가중치 무결성**을 단일 컴플라이언스 대시보드로 묶는다. 실제 암호 키나 모델 학습 데이터를 수집하지 않고 메타데이터·코드 구문만 분석해 엔터프라이즈 도입 장벽을 낮춘다.

### 4위. ExamPulse Integrity (`84/100`)
- **연계 이슈**: 이슈 3. AI 시험 부정행위 단속과 AI 감독관·대학 평가 체제 전환
- **해결하려는 문제 (Problem)**: 국가시험·대학·기업 코딩 테스트에서 스마트기기 및 AI 대리 작성 부정행위가 급증하고 있지만, 고가의 침습적 웹캠/화면 녹화 감독 솔루션은 프라이버시 반발이 크고 "타이핑은 하는데 화면 입력이 없는" 비정상 텔레메트리를 정교하게 판별하지 못한다.
- **타겟 사용자 (Target User)**: 대학교 교양·전공 시험 담당자, 부트캠프·자격증 기관, 주니어 개발자 채용 평가 담당자
- **핵심 MVP 기능 (Core MVP)**:
  1. **비침습 키스트로크·포커스 이상 탐지**: 웹캠 상시 녹화 대신 에디터 내 입력 리듬, 대량 붙여넣기(Paste), 키 입력과 DOM 반영 불일치, 창 전환 패턴만 경량 이벤트로 수집해 이상 점수 산출
  2. **단계별 AI 허용 정책 모드**: 시험 문항별로 'AI 완전 금지', '문법 힌트만 허용', '오픈 AI + 프롬프트 로그 제출 필수' 모드를 설정해 MIT식 평가 전환 수요까지 포용
  3. **구술/사후 검증 2문항 자동 생성**: 제출 답안의 핵심 로직·논거를 바탕으로 응시자 본인 이해도를 2분 내 확인하는 맞춤형 후속 질문 자동 생성
- **추천 기술 스택 & 데이터 소스**: Next.js + CodeMirror/Monaco Editor + WebSocket 이벤트 파이프라인, PostgreSQL(TimescaleDB 시계열 이벤트), LLM 기반 사후 검증 질문 생성 API
- **차별점 및 리스크 대응**: 단순 적발·처벌 중심의 감시 웹캠 툴과 달리, **프라이버시 침해를 최소화한 행동 텔레메트리**와 **AI 허용형 평가·사후 이해도 검증**을 결합한다. 접근성 보조기기(스크린리더 등) 사용자의 오탐 방지를 위해 자동 플래그 시 즉시 실격 대신 '사후 구술 확인'으로 연결한다.

### 5위. AccountExit Vault (`81/100`)
- **연계 이슈**: 이슈 7. 빅테크 플랫폼 계정 차단 공포와 유럽/오픈소스 디지털 주권·프라이버시 대안
- **해결하려는 문제 (Problem)**: 이메일, 클라우드 문서, 사진, 2FA, 가족 공유가 하나의 빅테크 계정에 묶여 있어, AI 정책 오탐 한 번으로 수십 년치 디지털 자산과 연락처가 동시에 차단될 위험이 커졌다. 기존 수동 백업(Google Takeout 등)은 용량이 크고 일회성에 그쳐 정기적 동기화와 대안 서비스 이관이 번거롭다.
- **타겟 사용자 (Target User)**: 단일 빅테크 계정에 업무·생활이 의존된 프리랜서, 크리에이터, 1인 개발자 및 가족 계정 관리자
- **핵심 MVP 기능 (Core MVP)**:
  1. **증분 로컬 아카이브 파이프라인**: IMAP/OAuth·CalDAV·CardDAV 및 Takeout 내보내기를 주기적으로 파싱해 이메일·연락처·캘린더·문서를 로컬 암호화 볼트(SQLite/Maildir)에 증분 저장
  2. **오픈소스 대안 원클릭 미러링**: 백업된 메일·문서·연락처를 Nextcloud, Proton/자체 도메인 IMAP 서버 또는 S3 호환 스토리지로 포맷 변환해 동기화
  3. **계정 정지 비상 복구 키트(Exit Kit)**: 2차 비상 이메일, 도메인 이전 체크리스트, 주요 구독/금융 서비스의 로그인 연동(OAuth → 독립 이메일 전환) 현황판 제공
- **추천 기술 스택 & 데이터 소스**: Go 또는 Rust 단일 바이너리 CLI + Electron/Tauri 경량 UI, `rclone`/IMAP/CalDAV 표준 프로토콜, Age/AES-256 로컬 암호화
- **차별점 및 리스크 대응**: 단순 클라우드 백업 툴과 달리 **계정 정지 직후에도 즉시 대체 메일·오피스 환경(Nextcloud 등)에서 업무를 재개할 수 있는 이관 중심 설계**가 강점이다. OAuth 정책 변경 및 API 할당량 제한에 대비해 표준 IMAP/Takeout 아카이브 파서를 기본 경로로 유지한다.

---

## 5. 제외된 이슈 및 사유

이번 주 상위 관심 이슈 중 코딩 솔루션으로 연결하기 부적합해 제외된 항목과 사유를 기록한다.

- **조희대 대법원장 탄핵 추진·법관대표회의 및 여야·당내(한동훈 제명 소송 등) 갈등** (Google 뉴스 한국): 순수 사법·정당 정치 이슈로 소프트웨어로 해결 가능한 구체적 사용자 문제 부족.
- **북중 정상회담 임박·스페인 총선·이스라엘 연정 무산·스위스 무기수출 국민투표 등 지정학 뉴스** (Google 뉴스 한국, Google 뉴스 글로벌): 외교·선거 결과 보도로 코딩 솔루션 도출 대상에서 제외.
- **갓세븐 마크 결혼 발표·전현무·에스파 카리나 등 연예 단신 및 콘서트 안전사고·캘리포니아 지진/폭풍·인물 부고** (Google 뉴스 한국, Google 뉴스 글로벌): 단순 연예 가십, 흥행, 재난 속보 및 인물 부고로 소프트웨어 솔루션 연계가 억지스러워 제외.
- **사이버먼데이 일반 할인 홍보 기사** (Google 뉴스 글로벌): 단순 리테일 프로모션 안내 기사로 구체적 사용자 문제 정의가 불분명해 제외.
