import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SHARE_URL,
  buildShareText,
  buildSocialShareUrls,
  calculateRoundScore,
  computeRadarStats,
  getRankForXp,
  resolveShareUrl,
  sanitizeForThreadsIntent
} from "../src/scoring.js";
import {
  computePercentileFromBuckets,
  computeRoundCommunityRate,
  createEmptyBuckets,
  scoreToBucket
} from "../src/stats-math.js";
import { isIosDevice, isStandaloneMode } from "../src/pwa.js";
import { VAPID_PUBLIC_KEY } from "../src/push-config.js";
import {
  extractSubscriptionPayload,
  urlBase64ToUint8Array
} from "../src/push-service.js";

test("calculateRoundScore: REAL correct with 0, 1, 2 clues and combo multiplier", () => {
  const r0 = calculateRoundScore({
    verdict: "REAL",
    actualVerdict: "REAL",
    actualCode: "R0",
    cluesUsed: 0,
    clueBudget: 2,
    streakBefore: 0
  });
  assert.equal(r0.isCorrect, true);
  assert.equal(r0.verdictPoints, 120);
  assert.equal(r0.pinpointPoints, 100);
  assert.equal(r0.clueBonus, 40);
  assert.equal(r0.multiplier, 1);
  assert.equal(r0.total, 260);
  assert.equal(r0.emoji, "🟩");

  const r1 = calculateRoundScore({
    verdict: "REAL",
    actualVerdict: "REAL",
    actualCode: "R0",
    cluesUsed: 1,
    clueBudget: 2,
    streakBefore: 4
  });
  // (120 + 100 + 20) * 1.20 = 288
  assert.equal(r1.multiplier, 1.2);
  assert.equal(r1.total, 288);
  assert.equal(r1.newStreak, 5);
});

test("calculateRoundScore: FAKE pinpoint hit, partial hit, verdict only, and miss", () => {
  const fullHit = calculateRoundScore({
    verdict: "FAKE",
    actualVerdict: "FAKE",
    pinpointSegmentId: "seg_2",
    targetSegmentId: "seg_2",
    selectedCode: "M1",
    actualCode: "M1",
    cluesUsed: 1,
    clueBudget: 2,
    streakBefore: 1
  });
  // (120 + 100 + 20) * 1.05 = 252
  assert.equal(fullHit.hitType, "PINPOINT_HIT");
  assert.equal(fullHit.emoji, "🎯");
  assert.equal(fullHit.total, 252);

  const partial = calculateRoundScore({
    verdict: "FAKE",
    actualVerdict: "FAKE",
    pinpointSegmentId: "seg_2",
    targetSegmentId: "seg_2",
    selectedCode: "M3",
    actualCode: "M1",
    cluesUsed: 2,
    clueBudget: 2,
    streakBefore: 0
  });
  assert.equal(partial.hitType, "PARTIAL_HIT");
  assert.equal(partial.pinpointPoints, 50);
  assert.equal(partial.total, 170);
  assert.equal(partial.emoji, "🟨");

  const miss = calculateRoundScore({
    verdict: "REAL",
    actualVerdict: "FAKE",
    actualCode: "M2",
    cluesUsed: 0,
    clueBudget: 2,
    streakBefore: 3
  });
  assert.equal(miss.isCorrect, false);
  assert.equal(miss.total, 0);
  assert.equal(miss.newStreak, 0);
  assert.equal(miss.emoji, "🟥");
});

test("getRankForXp returns expected tier boundaries", () => {
  assert.equal(getRankForXp(0).current.name, "수습 인턴");
  assert.equal(getRankForXp(500).current.name, "주니어 팩트체커");
  assert.equal(getRankForXp(1500).current.name, "심층 검증 기자");
  assert.equal(getRankForXp(3500).current.name, "데스크 팀장");
  assert.equal(getRankForXp(7000).current.name, "AI 포렌식 국장");
  const top = getRankForXp(12500);
  assert.equal(top.current.name, "현실 막장 마스터");
  assert.equal(top.next, null);
  assert.equal(top.progressPct, 100);
});

test("computeRadarStats computes 7 axes and detects weakest code", () => {
  const { axes, weakestCode } = computeRadarStats({
    M1: { attempts: 2, correct: 2 },
    M2: { attempts: 2, correct: 1 },
    R0: { attempts: 3, correct: 1 }
  });
  assert.equal(axes.length, 7);
  assert.equal(weakestCode, "R0"); // 33% < 50% < 100%
});

test("buildShareText creates spoiler-free grid without fake headlines", () => {
  const text = buildShareText({
    editionId: "2026-11-30",
    totalScore: 1280,
    maxScore: 1500,
    rankName: "데스크 팀장",
    streakDays: 4,
    roundResults: [
      { isCorrect: true, actualVerdict: "REAL", hitType: "REALITY_CHECK", emoji: "🟩" },
      { isCorrect: true, actualVerdict: "FAKE", hitType: "PINPOINT_HIT", emoji: "🎯" },
      { isCorrect: true, actualVerdict: "REAL", hitType: "REALITY_CHECK", emoji: "🟩" },
      { isCorrect: true, actualVerdict: "FAKE", hitType: "PINPOINT_HIT", emoji: "🎯" },
      { isCorrect: true, actualVerdict: "FAKE", hitType: "PARTIAL_HIT", emoji: "🟨" }
    ]
  });
  assert.match(text, /#2026-11-30/);
  assert.match(text, /🟩 🎯 🟩 🎯 🟨/);
  assert.match(text, /모순 검거 2\/3/);
  assert.match(text, /https:\/\/wonkim\.github\.io\/newsplot\//);
  assert.doesNotMatch(text, /2,200만/);

  const withoutUrl = buildShareText({
    editionId: "2026-11-30",
    totalScore: 1280,
    maxScore: 1500,
    rankName: "데스크 팀장",
    streakDays: 4,
    roundResults: [
      { isCorrect: true, actualVerdict: "REAL", hitType: "REALITY_CHECK", emoji: "🟩" }
    ],
    topPercent: 8,
    includeUrl: false
  });
  assert.match(withoutUrl, /전국 상위 8%/);
  assert.doesNotMatch(withoutUrl, /https:\/\//);
});

test("resolveShareUrl and buildSocialShareUrls produce valid Threads and X intents", () => {
  assert.equal(resolveShareUrl({ protocol: "http:", hostname: "localhost", origin: "http://localhost:8766", pathname: "/" }), DEFAULT_SHARE_URL);
  assert.equal(resolveShareUrl({ protocol: "http:", hostname: "127.0.0.1", origin: "http://127.0.0.1:8766", pathname: "/" }), DEFAULT_SHARE_URL);
  assert.equal(
    resolveShareUrl({ protocol: "https:", hostname: "wonkim.github.io", origin: "https://wonkim.github.io", pathname: "/newsplot/" }),
    "https://wonkim.github.io/newsplot/"
  );

  const intents = buildSocialShareUrls({
    text: "📰 NewsPlot (#2026-12-05)\n🟩 🎯 🟨 🟥 · 🏆 전국 상위 10% 🔥3일 연속",
    shareUrl: DEFAULT_SHARE_URL
  });
  const threadsUrl = new URL(intents.threads);
  assert.equal(threadsUrl.origin, "https://www.threads.com");
  assert.equal(threadsUrl.pathname, "/intent/post");
  assert.equal(threadsUrl.searchParams.get("url"), DEFAULT_SHARE_URL);
  const threadsText = threadsUrl.searchParams.get("text") || "";
  assert.match(threadsText, /#2026-12-05/);
  assert.match(threadsText, /● ★ ▲ ✕/);
  assert.match(threadsText, /✦3일 연속/);
  assert.match(threadsText, /→ 오늘 뉴스 감별 도전하기/);
  for (const ch of threadsText) {
    const cp = ch.codePointAt(0);
    assert.ok(
      cp <= 0x7f || !/\p{Emoji}/u.test(ch),
      `Expected non-emoji char for Threads, got ${ch} (U+${cp.toString(16)})`
    );
  }
  assert.equal(sanitizeForThreadsIntent("📰 테스트 🚀✅"), "■ 테스트 ");

  const xUrl = new URL(intents.x);
  assert.equal(xUrl.origin, "https://x.com");
  assert.equal(xUrl.pathname, "/intent/post");
  assert.equal(xUrl.searchParams.get("url"), DEFAULT_SHARE_URL);
  assert.match(xUrl.searchParams.get("hashtags") || "", /NewsPlot/);
});

test("stats-math: scoreToBucket, nationwide percentile, and round community rate", () => {
  assert.equal(scoreToBucket(0), "b0");
  assert.equal(scoreToBucket(99), "b0");
  assert.equal(scoreToBucket(1280), "b12");
  assert.equal(scoreToBucket(1550), "b15");
  assert.equal(scoreToBucket(1900), "b15");

  const buckets = createEmptyBuckets();
  buckets.b4 = 20;
  buckets.b8 = 50;
  buckets.b12 = 25;
  buckets.b14 = 5;

  const topPlayer = computePercentileFromBuckets(buckets, 100, 1450);
  assert.equal(topPlayer.playerBucket, "b14");
  assert.ok(topPlayer.topPercent >= 1 && topPlayer.topPercent <= 5);
  assert.ok(topPlayer.betterThanPct >= 95);

  const midPlayer = computePercentileFromBuckets(buckets, 100, 820);
  assert.equal(midPlayer.playerBucket, "b8");
  assert.ok(midPlayer.topPercent >= 40 && midPlayer.topPercent <= 65);

  const roundRate = computeRoundCommunityRate({ attempts: 50, correct: 18 });
  assert.equal(roundRate.correctPct, 36);
  assert.equal(roundRate.fooledPct, 64);
});

test("pwa helpers: standalone mode and iOS device detection", () => {
  assert.equal(
    isStandaloneMode({
      matchMedia: () => ({ matches: true }),
      navigator: {}
    }),
    true
  );
  assert.equal(
    isStandaloneMode({
      matchMedia: () => ({ matches: false }),
      navigator: { standalone: true }
    }),
    true
  );
  assert.equal(
    isStandaloneMode({
      matchMedia: () => ({ matches: false }),
      navigator: { standalone: false }
    }),
    false
  );
  assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" }), true);
  assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (Macintosh)", platform: "MacIntel", maxTouchPoints: 5 }), true);
  assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9)", platform: "Linux armv8l", maxTouchPoints: 5 }), false);
});

test("push-service helpers: VAPID public key decoding and subscription extraction", () => {
  const bytes = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
  assert.equal(bytes.length, 65);
  assert.equal(bytes[0], 0x04); // Uncompressed EC P-256 point marker

  const valid = extractSubscriptionPayload({
    toJSON: () => ({
      endpoint: "https://fcm.googleapis.com/fcm/send/sample-endpoint-123456",
      keys: { p256dh: "BOr7sampleKey1234567890", auth: "sampleAuthSecret" }
    })
  });
  assert.equal(valid.endpoint, "https://fcm.googleapis.com/fcm/send/sample-endpoint-123456");
  assert.equal(valid.p256dh, "BOr7sampleKey1234567890");
  assert.equal(valid.auth, "sampleAuthSecret");

  assert.equal(
    extractSubscriptionPayload({
      endpoint: "http://insecure.example.com/push",
      keys: { p256dh: "BOr7sampleKey", auth: "sampleAuth" }
    }),
    null
  );
});
