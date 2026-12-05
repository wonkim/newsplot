/**
 * Firebase Web App configuration for NewsPlot nationwide percentile statistics
 * (Project: newsplot-web / #933209445998).
 *
 * Note: Firebase Web SDK config values are public client identifiers.
 * Data write/read security is enforced server-side by firestore.rules.
 */
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDlvJ2g6-qKhHI2RgiuD11e3lty9ufYg0g",
  authDomain: "newsplot-web.firebaseapp.com",
  projectId: "newsplot-web",
  storageBucket: "newsplot-web.firebasestorage.app",
  messagingSenderId: "933209445998",
  appId: "1:933209445998:web:12a50a0fb352edcbf9787f"
};

export function isFirebaseConfigured(config = FIREBASE_CONFIG) {
  return Boolean(
    config &&
      config.apiKey &&
      config.projectId &&
      config.appId &&
      !String(config.apiKey).startsWith("YOUR_")
  );
}
