/**
 * Pure nationwide percentile & per-round miss-rate math for NewsPlot.
 * Uses a 16-bucket histogram (b0..b15, 100-point intervals) so the client
 * computes nationwide Top X% from a single Firestore document read.
 */

export const BUCKET_KEYS = Array.from({ length: 16 }, (_, i) => `b${i}`);
export const ROUND_KEYS = ["R1", "R2", "R3", "R4", "R5"];

/**
 * Map a numeric score (0..1600) to bucket key b0..b15.
 */
export function scoreToBucket(score) {
  const safe = Math.max(0, Math.min(1600, Math.floor(Number(score) || 0)));
  const idx = Math.min(15, Math.floor(safe / 100));
  return `b${idx}`;
}

/**
 * Build an empty 16-bucket map initialized to 0.
 */
export function createEmptyBuckets() {
  const buckets = {};
  for (const key of BUCKET_KEYS) {
    buckets[key] = 0;
  }
  return buckets;
}

/**
 * Compute nationwide "Top X%" (1..100, smaller is better) from histogram buckets.
 * Example: if 90% of players scored in lower buckets than the player, returns topPercent = 10.
 */
export function computePercentileFromBuckets(scoreBuckets = {}, totalPlays = 0, playerScore = 0) {
  const total = Math.max(0, Number(totalPlays) || 0);
  if (total <= 0) {
    return {
      totalPlays: 0,
      topPercent: null,
      betterThanPct: null,
      playerBucket: scoreToBucket(playerScore),
      buckets: BUCKET_KEYS.map((k, idx) => ({
        key: k,
        min: idx * 100,
        max: idx === 15 ? 1600 : idx * 100 + 99,
        count: 0,
        sharePct: 0
      }))
    };
  }

  const playerBucket = scoreToBucket(playerScore);
  const playerIdx = Number(playerBucket.slice(1));

  let higherCount = 0;
  let sameCount = 0;
  let lowerCount = 0;

  const buckets = BUCKET_KEYS.map((key, idx) => {
    const count = Math.max(0, Number(scoreBuckets[key]) || 0);
    if (idx > playerIdx) higherCount += count;
    else if (idx === playerIdx) sameCount += count;
    else lowerCount += count;
    return {
      key,
      min: idx * 100,
      max: idx === 15 ? 1600 : idx * 100 + 99,
      count,
      sharePct: Math.round((count / total) * 100)
    };
  });

  // Mid-rank percentile within player's bucket so a top-bucket score shows Top 1%..N% smoothly
  const rankAbove = higherCount + Math.max(0, (sameCount - 1) * 0.5);
  const rawTopPct = ((rankAbove + 1) / total) * 100;
  const topPercent = Math.max(1, Math.min(100, Math.round(rawTopPct)));
  const betterThanPct = Math.max(0, Math.min(99, Math.round(((lowerCount + Math.max(0, sameCount - 1) * 0.5) / total) * 100)));

  return {
    totalPlays: total,
    topPercent,
    betterThanPct,
    playerBucket,
    buckets
  };
}

/**
 * Compute community correct rate & fooled ("속은 비율") rate for a single round.
 */
export function computeRoundCommunityRate(roundStat) {
  if (!roundStat) return null;
  const attempts = Math.max(0, Number(roundStat.attempts) || 0);
  if (attempts === 0) return null;
  const correct = Math.max(0, Math.min(attempts, Number(roundStat.correct) || 0));
  const correctPct = Math.round((correct / attempts) * 100);
  const fooledPct = 100 - correctPct;
  return { attempts, correct, correctPct, fooledPct };
}
