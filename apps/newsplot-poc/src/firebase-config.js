/**
 * Firebase Web App configuration for NewsPlot nationwide percentile statistics.
 *
 * Replace the placeholder values below with your Firebase Web App config
 * (Firebase Console -> Project Settings -> Your apps -> Web app).
 * Until configured, NewsPlot runs cleanly in offline/local-only mode.
 */
export const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  appId: ""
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
