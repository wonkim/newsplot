/**
 * W3C Web Push subscription manager backed by Service Worker PushManager
 * and Cloud Firestore (`push_subscriptions/{uid}`).
 */

import { FIREBASE_CONFIG, isFirebaseConfigured } from "./firebase-config.js";
import { VAPID_PUBLIC_KEY } from "./push-config.js";
import { isIosDevice, isStandaloneMode } from "./pwa.js";
import { ensureAnonymousUid, getFirebaseClients } from "./stats-service.js";

/**
 * Convert a base64url-encoded VAPID public key into a Uint8Array for PushManager.
 */
export function urlBase64ToUint8Array(base64String) {
  const cleaned = String(base64String || "").trim();
  const padding = "=".repeat((4 - (cleaned.length % 4)) % 4);
  const base64 = (cleaned + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw =
    typeof atob === "function"
      ? atob(base64)
      : Buffer.from(base64, "base64").toString("binary");
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

/**
 * Extract the Firestore-safe subscription fields from a browser PushSubscription.
 */
export function extractSubscriptionPayload(subscription) {
  if (!subscription) return null;
  const json = typeof subscription.toJSON === "function" ? subscription.toJSON() : subscription;
  const endpoint = String(json?.endpoint || "");
  const p256dh = String(json?.keys?.p256dh || "");
  const auth = String(json?.keys?.auth || "");
  if (!endpoint.startsWith("https://") || !p256dh || !auth) {
    return null;
  }
  return { endpoint, p256dh, auth };
}

async function getSwRegistration() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  const existing = await navigator.serviceWorker.getRegistration("./");
  if (existing) return existing;
  return navigator.serviceWorker.register("./sw.js", { scope: "./" });
}

export async function getPushStatus() {
  if (typeof window === "undefined") {
    return { state: "unsupported", supported: false };
  }
  if (isIosDevice(navigator) && !isStandaloneMode(window)) {
    return { state: "ios-needs-pwa", supported: false };
  }
  const hasApis =
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    Boolean(VAPID_PUBLIC_KEY) &&
    isFirebaseConfigured(FIREBASE_CONFIG);

  if (!hasApis) {
    return { state: "unsupported", supported: false };
  }

  if (Notification.permission === "denied") {
    return { state: "denied", supported: true };
  }

  try {
    const reg = await navigator.serviceWorker.getRegistration("./");
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (sub && Notification.permission === "granted") {
      return { state: "subscribed", supported: true };
    }
  } catch {
    // Fall through to unsubscribed
  }

  return { state: "unsubscribed", supported: true };
}

export async function subscribeDailyPush() {
  if (isIosDevice(navigator) && !isStandaloneMode(window)) {
    return { status: "ios-needs-pwa" };
  }
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { status: "unsupported" };
  }
  if (!VAPID_PUBLIC_KEY || !isFirebaseConfigured(FIREBASE_CONFIG)) {
    return { status: "unconfigured" };
  }

  // Request permission directly inside the user gesture
  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

  if (permission !== "granted") {
    return { status: permission === "denied" ? "denied" : "dismissed" };
  }

  const reg = await getSwRegistration();
  await navigator.serviceWorker.ready;
  if (!reg || !reg.pushManager) {
    return { status: "unsupported" };
  }

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });
  }

  const payload = extractSubscriptionPayload(sub);
  if (!payload) {
    throw new Error("Invalid browser push subscription payload.");
  }

  const clients = await getFirebaseClients();
  const uid = await ensureAnonymousUid(clients);
  const { doc, setDoc, serverTimestamp } = clients.fsMod;

  await setDoc(doc(clients.db, "push_subscriptions", uid), {
    endpoint: payload.endpoint,
    p256dh: payload.p256dh,
    auth: payload.auth,
    updatedAt: serverTimestamp()
  });

  try {
    await reg.showNotification("🔔 NewsPlot 새 뉴스 알림 설정 완료!", {
      body: "매일 아침 새 5라운드가 발행되면 바로 알려드릴게요.",
      icon: "./icons/icon-192.png",
      badge: "./icons/icon-192.png",
      tag: "newsplot-welcome"
    });
  } catch {
    // Some browsers restrict immediate showNotification; subscription is still active
  }

  return { status: "subscribed" };
}

export async function unsubscribeDailyPush() {
  try {
    const reg = await navigator.serviceWorker.getRegistration("./");
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (sub) {
      await sub.unsubscribe();
    }
  } catch {
    // Continue to delete Firestore record
  }

  if (isFirebaseConfigured(FIREBASE_CONFIG)) {
    try {
      const clients = await getFirebaseClients();
      const uid = await ensureAnonymousUid(clients);
      const { doc, deleteDoc } = clients.fsMod;
      await deleteDoc(doc(clients.db, "push_subscriptions", uid));
    } catch {
      // Ignore if doc did not exist
    }
  }

  return { status: "unsubscribed" };
}
