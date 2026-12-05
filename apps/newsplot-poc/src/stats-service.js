/**
 * Nationwide percentile & per-round community stats client backed by
 * Firebase Anonymous Auth + Cloud Firestore (Standard Edition).
 *
 * Gracefully degrades to { status: "unconfigured" } when firebase-config.js
 * has not been populated yet, causing zero network errors in local/offline mode.
 */

import { FIREBASE_CONFIG, isFirebaseConfigured } from "./firebase-config.js";
import {
  ROUND_KEYS,
  computePercentileFromBuckets,
  createEmptyBuckets,
  scoreToBucket
} from "./stats-math.js";

const FB_CDN = "https://www.gstatic.com/firebasejs/11.6.0";

let sdkPromise = null;

async function getFirebaseClients() {
  if (!isFirebaseConfigured(FIREBASE_CONFIG)) {
    return null;
  }
  if (!sdkPromise) {
    sdkPromise = (async () => {
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`${FB_CDN}/firebase-app.js`),
        import(`${FB_CDN}/firebase-auth.js`),
        import(`${FB_CDN}/firebase-firestore.js`)
      ]);
      const fbApp =
        appMod.getApps().length > 0
          ? appMod.getApp()
          : appMod.initializeApp(FIREBASE_CONFIG);
      const auth = authMod.getAuth(fbApp);
      const db = fsMod.getFirestore(fbApp);
      return { auth, db, authMod, fsMod };
    })();
  }
  return sdkPromise;
}

async function ensureAnonymousUid(clients) {
  if (clients.auth.currentUser?.uid) {
    return clients.auth.currentUser.uid;
  }
  const cred = await clients.authMod.signInAnonymously(clients.auth);
  return cred.user.uid;
}

/**
 * Fetch aggregate edition stats (1 single Firestore document read).
 */
export async function fetchEditionStats(editionId) {
  if (!isFirebaseConfigured(FIREBASE_CONFIG)) {
    return { status: "unconfigured", stats: null };
  }
  try {
    const clients = await getFirebaseClients();
    const { doc, getDoc } = clients.fsMod;
    const snap = await getDoc(doc(clients.db, "edition_stats", editionId));
    if (!snap.exists()) {
      return { status: "empty", stats: null };
    }
    return { status: "ok", stats: snap.data() };
  } catch (err) {
    return { status: "error", stats: null, error: err?.message || String(err) };
  }
}

/**
 * Atomically submit one completed 5-round edition run and compute nationwide percentile.
 * Enforces the exact firestore.rules contract:
 *  - edition_submissions/{editionId}_{uid} (write-once per anonymous UID)
 *  - edition_stats/{editionId} (atomic +1 increment coupled via existsAfter/getAfter)
 */
export async function submitEditionRun({ editionId, score, roundResults }) {
  if (!isFirebaseConfigured(FIREBASE_CONFIG)) {
    return { status: "unconfigured", percentile: null, stats: null };
  }
  if (!Array.isArray(roundResults) || roundResults.length !== 5) {
    // Only full 5-round standard editions enter the nationwide histogram
    const fetched = await fetchEditionStats(editionId);
    const percentile = fetched.stats
      ? computePercentileFromBuckets(fetched.stats.scoreBuckets, fetched.stats.totalPlays, score)
      : null;
    return { status: "skipped_partial", percentile, stats: fetched.stats };
  }

  try {
    const clients = await getFirebaseClients();
    const uid = await ensureAnonymousUid(clients);
    const { doc, increment, runTransaction, serverTimestamp } = clients.fsMod;

    const safeScore = Math.max(0, Math.min(1600, Math.round(Number(score) || 0)));
    const bucket = scoreToBucket(safeScore);
    const roundOutcomes = {};
    ROUND_KEYS.forEach((key, idx) => {
      roundOutcomes[key] = Boolean(roundResults[idx]?.isCorrect);
    });

    const subRef = doc(clients.db, "edition_submissions", `${editionId}_${uid}`);
    const statsRef = doc(clients.db, "edition_stats", editionId);

    let alreadySubmitted = false;
    let finalStats = null;

    await runTransaction(clients.db, async (tx) => {
      const [subSnap, statsSnap] = await Promise.all([tx.get(subRef), tx.get(statsRef)]);
      if (subSnap.exists()) {
        alreadySubmitted = true;
        finalStats = statsSnap.exists() ? statsSnap.data() : null;
        return;
      }

      tx.set(subRef, {
        editionId,
        uid,
        score: safeScore,
        bucket,
        roundOutcomes,
        createdAt: serverTimestamp()
      });

      if (!statsSnap.exists()) {
        const buckets = createEmptyBuckets();
        buckets[bucket] = 1;
        const roundStats = {};
        for (const rk of ROUND_KEYS) {
          roundStats[rk] = {
            attempts: 1,
            correct: roundOutcomes[rk] ? 1 : 0
          };
        }
        const initialDoc = {
          editionId,
          totalPlays: 1,
          scoreBuckets: buckets,
          roundStats,
          updatedAt: serverTimestamp()
        };
        tx.set(statsRef, initialDoc);
        finalStats = {
          editionId,
          totalPlays: 1,
          scoreBuckets: buckets,
          roundStats
        };
      } else {
        const current = statsSnap.data();
        const updates = {
          totalPlays: increment(1),
          [`scoreBuckets.${bucket}`]: increment(1),
          updatedAt: serverTimestamp()
        };
        for (const rk of ROUND_KEYS) {
          updates[`roundStats.${rk}.attempts`] = increment(1);
          if (roundOutcomes[rk]) {
            updates[`roundStats.${rk}.correct`] = increment(1);
          }
        }
        tx.update(statsRef, updates);

        // Compute optimistic post-transaction view locally without an extra read
        const nextBuckets = { ...(current.scoreBuckets || createEmptyBuckets()) };
        nextBuckets[bucket] = (Number(nextBuckets[bucket]) || 0) + 1;
        const nextRoundStats = {};
        for (const rk of ROUND_KEYS) {
          const prev = current.roundStats?.[rk] || { attempts: 0, correct: 0 };
          nextRoundStats[rk] = {
            attempts: (Number(prev.attempts) || 0) + 1,
            correct: (Number(prev.correct) || 0) + (roundOutcomes[rk] ? 1 : 0)
          };
        }
        finalStats = {
          editionId,
          totalPlays: (Number(current.totalPlays) || 0) + 1,
          scoreBuckets: nextBuckets,
          roundStats: nextRoundStats
        };
      }
    });

    const percentile = finalStats
      ? computePercentileFromBuckets(finalStats.scoreBuckets, finalStats.totalPlays, safeScore)
      : null;

    return {
      status: "ok",
      alreadySubmitted,
      stats: finalStats,
      percentile
    };
  } catch (err) {
    return {
      status: "error",
      percentile: null,
      stats: null,
      error: err?.message || String(err)
    };
  }
}
