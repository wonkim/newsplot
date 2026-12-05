/**
 * Safe localStorage persistence wrapper for NewsPlot PoC.
 */

const STATE_KEY = "newsplot:v1:state";
export const COLOR_SCHEME_KEY = "newsplot:color-scheme";

function defaultState() {
  return {
    xp: 0,
    streakDays: 0,
    lastPlayedEdition: null,
    codeStats: {},
    almanac: {},
    dailyRuns: {},
    bestSurvivalScore: 0,
    settings: {
      soundEnabled: true,
      classroomSafeOnly: false
    }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      ...defaultState(),
      ...parsed,
      settings: {
        ...defaultState().settings,
        ...(parsed.settings || {})
      },
      codeStats: parsed.codeStats || {},
      almanac: parsed.almanac || {},
      dailyRuns: parsed.dailyRuns || {}
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or privacy mode; ignore gracefully.
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STATE_KEY);
  } catch {
    // Ignore gracefully.
  }
  return defaultState();
}

export function getStoredColorScheme() {
  try {
    const v = localStorage.getItem(COLOR_SCHEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function persistColorScheme(choice) {
  try {
    if (choice === "light" || choice === "dark") {
      localStorage.setItem(COLOR_SCHEME_KEY, choice);
    } else {
      localStorage.removeItem(COLOR_SCHEME_KEY);
    }
  } catch {
    // Ignore gracefully.
  }
}
