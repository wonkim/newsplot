/**
 * Pure scoring, rank, radar analytics, and share-card logic for NewsPlot.
 */

export const MANIPULATION_META = {
  R0: {
    code: "R0",
    label: "현실이 진짜 막장",
    shortLabel: "현실 막장",
    icon: "🟩",
    axisLabel: "현실 수용력",
    description: "황당해 보이지만 복수 언론이 교차 확인한 100% 실제 사건"
  },
  M1: {
    code: "M1",
    label: "수치·단위 왜곡",
    shortLabel: "수치 왜곡",
    icon: "🔢",
    axisLabel: "수치 검증력",
    description: "실제 통계의 자릿수·비율·단위를 과장하거나 분모를 변조"
  },
  M2: {
    code: "M2",
    label: "시공간·맥락 절단",
    shortLabel: "시공간 왜곡",
    icon: "🕰️",
    axisLabel: "맥락 파악력",
    description: "과거 아카이브나 타국 사례를 오늘 국내 사건처럼 시공간 치환"
  },
  M3: {
    code: "M3",
    label: "주체·인용구 날조",
    shortLabel: "인용 날조",
    icon: "💬",
    axisLabel: "출처 감별력",
    description: "실존 기관·인물 이름을 빌려 공식 기록에 없는 발표·발언 삽입"
  },
  M4: {
    code: "M4",
    label: "인과관계 비약",
    shortLabel: "인과 비약",
    icon: "🔗",
    axisLabel: "인과 추론력",
    description: "무관한 두 가지 실제 사실·통계를 억지 인과로 결합"
  },
  M5: {
    code: "M5",
    label: "권위체·출처 모호화",
    shortLabel: "출처 모호",
    icon: "🌫️",
    axisLabel: "문체 감식력",
    description: "구체적 출처 없이 '복수의 관계자' 등 익명 권위로 포장"
  },
  M6: {
    code: "M6",
    label: "완전 허구 창작",
    shortLabel: "완전 창작",
    icon: "🤖",
    axisLabel: "허구 탐지력",
    description: "최신 트렌드 키워드만 조합해 AI가 통째로 창작한 가짜 사건"
  }
};

export const FAKE_CODES = ["M1", "M2", "M3", "M4", "M5", "M6"];
export const RADAR_CODES = ["M1", "M2", "M3", "M4", "M5", "M6", "R0"];

export const RANKS = [
  { name: "수습 인턴", minXp: 0 },
  { name: "주니어 팩트체커", minXp: 500 },
  { name: "심층 검증 기자", minXp: 1500 },
  { name: "데스크 팀장", minXp: 3500 },
  { name: "AI 포렌식 국장", minXp: 7000 },
  { name: "현실 막장 마스터", minXp: 12000 }
];

/**
 * Calculate score breakdown for one round according to GDD Section 5.1.
 */
export function calculateRoundScore({
  verdict,
  actualVerdict,
  pinpointSegmentId = null,
  targetSegmentId = null,
  acceptableSegmentIds = [],
  selectedCode = null,
  actualCode,
  cluesUsed = 0,
  clueBudget = 2,
  streakBefore = 0
}) {
  if (verdict !== actualVerdict) {
    return {
      isCorrect: false,
      verdictPoints: 0,
      pinpointPoints: 0,
      clueBonus: 0,
      multiplier: 1,
      total: 0,
      newStreak: 0,
      hitType: "MISS",
      emoji: "🟥"
    };
  }

  const verdictPoints = 120;
  let pinpointPoints = 0;
  let hitType = "VERDICT_ONLY";
  let emoji = "🟨";

  if (actualVerdict === "REAL") {
    pinpointPoints = 100;
    hitType = "REALITY_CHECK";
    emoji = "🟩";
  } else {
    const validSegs = new Set(
      [targetSegmentId, ...(acceptableSegmentIds || [])].filter(Boolean)
    );
    const segHit = Boolean(pinpointSegmentId && validSegs.has(pinpointSegmentId));
    const codeHit = Boolean(selectedCode && selectedCode === actualCode);
    pinpointPoints = (segHit ? 50 : 0) + (codeHit ? 50 : 0);

    if (pinpointPoints === 100) {
      hitType = "PINPOINT_HIT";
      emoji = "🎯";
    } else if (pinpointPoints === 50) {
      hitType = "PARTIAL_HIT";
      emoji = "🟨";
    } else {
      hitType = "VERDICT_ONLY";
      emoji = "🟨";
    }
  }

  const remainingTokens = Math.max(0, clueBudget - cluesUsed);
  const clueBonus = remainingTokens * 20;
  const newStreak = streakBefore + 1;
  const multiplier = Number((1 + Math.min(newStreak - 1, 4) * 0.05).toFixed(2));
  const total = Math.round((verdictPoints + pinpointPoints + clueBonus) * multiplier);

  return {
    isCorrect: true,
    verdictPoints,
    pinpointPoints,
    clueBonus,
    multiplier,
    total,
    newStreak,
    hitType,
    emoji
  };
}

/**
 * Determine current rank tier and XP progress toward the next rank.
 */
export function getRankForXp(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  let idx = 0;
  for (let i = 0; i < RANKS.length; i += 1) {
    if (safeXp >= RANKS[i].minXp) {
      idx = i;
    }
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  if (!next) {
    return { current, next: null, progressPct: 100 };
  }
  const span = next.minXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round(((safeXp - current.minXp) / span) * 100)));
  return { current, next, progressPct };
}

/**
 * Compute 7-axis AI literacy radar percentages and identify the weakest attempted axis.
 */
export function computeRadarStats(codeStats = {}) {
  const axes = RADAR_CODES.map((code) => {
    const entry = codeStats[code] || { attempts: 0, correct: 0 };
    const attempts = Number(entry.attempts) || 0;
    const correct = Number(entry.correct) || 0;
    const accuracyPct = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
    const meta = MANIPULATION_META[code];
    return {
      code,
      label: meta.axisLabel,
      shortLabel: meta.shortLabel,
      attempts,
      correct,
      accuracyPct
    };
  });

  const attempted = axes.filter((a) => a.attempts > 0);
  let weakestCode = null;
  if (attempted.length > 0) {
    attempted.sort((a, b) => a.accuracyPct - b.accuracyPct || b.attempts - a.attempts);
    if (attempted[0].accuracyPct < 100) {
      weakestCode = attempted[0].code;
    }
  }

  return { axes, weakestCode };
}

export const DEFAULT_SHARE_URL = "https://wonkim.github.io/newsplot/";

/**
 * Resolve the canonical public URL to embed in shared result cards.
 * Falls back to the production GitHub Pages URL during local development.
 */
export function resolveShareUrl(locationLike = null) {
  if (
    locationLike &&
    (locationLike.protocol === "https:" || locationLike.protocol === "http:") &&
    locationLike.hostname &&
    locationLike.hostname !== "localhost" &&
    locationLike.hostname !== "127.0.0.1" &&
    !locationLike.hostname.endsWith(".local")
  ) {
    const pathname = locationLike.pathname || "/";
    return `${locationLike.origin}${pathname}`;
  }
  return DEFAULT_SHARE_URL;
}

/**
 * Build spoiler-free clipboard share card matching GDD Section 6.2.
 */
export function buildShareText({
  editionId,
  totalScore,
  maxScore = 1500,
  rankName,
  streakDays,
  roundResults = [],
  topPercent = null,
  shareUrl = DEFAULT_SHARE_URL,
  includeUrl = true
}) {
  const grid = roundResults.map((r) => r.emoji || "🟥").join(" ");
  const correctCount = roundResults.filter((r) => r.isCorrect).length;
  const accuracy = roundResults.length > 0 ? Math.round((correctCount / roundResults.length) * 100) : 0;
  const pinpointHits = roundResults.filter((r) => r.hitType === "PINPOINT_HIT").length;
  const fakeTotal = roundResults.filter((r) => r.actualVerdict === "FAKE").length;
  const topSuffix = topPercent !== null && topPercent !== undefined ? ` · 🏆 전국 상위 ${topPercent}%` : "";

  const lines = [
    `📰 NewsPlot: 현실이 더 막장 (#${editionId})`,
    `점수: ${totalScore.toLocaleString("ko-KR")}/${maxScore.toLocaleString("ko-KR")}점 | 등급: ${rankName} 🔥${streakDays}일 연속`,
    grid,
    `판별률 ${accuracy}% · 모순 검거 ${pinpointHits}/${fakeTotal}${topSuffix}`
  ];

  if (includeUrl && shareUrl) {
    lines.push(`👉 오늘 뉴스 감별 도전: ${shareUrl}`);
  }

  return lines.join("\n");
}

const THREADS_TEXT_SYMBOL_MAP = new Map([
  ["📰", "■"],
  ["🔥", "✦"],
  ["🟩", "●"],
  ["🎯", "★"],
  ["🟨", "▲"],
  ["🟥", "✕"],
  ["🏆", "★"],
  ["👉", "→"]
]);

/**
 * Threads Web Intent composer replaces any non-ASCII Unicode Emoji (`\p{Emoji}`)
 * in the `?text=` query param with U+FFFD ('\uFFFD'). Map them to crisp non-emoji
 * Unicode text symbols (`Emoji=false`) so Threads posts render 100% intact.
 */
export function sanitizeForThreadsIntent(text) {
  let out = "";
  for (const ch of String(text || "")) {
    if (THREADS_TEXT_SYMBOL_MAP.has(ch)) {
      out += THREADS_TEXT_SYMBOL_MAP.get(ch);
    } else if (ch.codePointAt(0) <= 0x7f || !/\p{Emoji}/u.test(ch)) {
      out += ch;
    }
  }
  return out;
}

/**
 * Build official Web Intent URLs for posting directly to Threads and X.
 * Uses dedicated `url` params so each platform renders an Open Graph preview card
 * without duplicating the link inside the prefilled text.
 */
export function buildSocialShareUrls({
  text,
  shareUrl = DEFAULT_SHARE_URL,
  hashtags = ["NewsPlot", "현실이더막장", "팩트체크"]
}) {
  const threadsText = sanitizeForThreadsIntent(`${text}\n→ 오늘 뉴스 감별 도전하기`);
  const threadsUrl =
    `https://www.threads.com/intent/post?text=${encodeURIComponent(threadsText)}` +
    `&url=${encodeURIComponent(shareUrl)}`;

  const xParams = new URLSearchParams({
    text: `${text}\n👉 나도 도전하기:`,
    url: shareUrl
  });
  if (Array.isArray(hashtags) && hashtags.length > 0) {
    xParams.set("hashtags", hashtags.join(","));
  }

  return {
    threads: threadsUrl,
    x: `https://x.com/intent/post?${xParams.toString()}`
  };
}
