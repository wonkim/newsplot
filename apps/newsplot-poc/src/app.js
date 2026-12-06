import {
  FAKE_CODES,
  MANIPULATION_META,
  buildShareText,
  buildSocialShareUrls,
  calculateRoundScore,
  computeRadarStats,
  getRankForXp,
  resolveShareUrl
} from "./scoring.js?v=7";
import { soundEngine } from "./audio.js?v=9";
import {
  COLOR_SCHEME_KEY,
  getStoredColorScheme,
  loadState,
  persistColorScheme,
  resetState,
  saveState
} from "./storage.js";
import { renderRadarFigure } from "./radar.js";
import { computeRoundCommunityRate } from "./stats-math.js";
import { fetchEditionStats, submitEditionRun } from "./stats-service.js?v=11";
import { initPwaInstall } from "./pwa.js?v=12";
import {
  getPushStatus,
  subscribeDailyPush,
  unsubscribeDailyPush
} from "./push-service.js?v=11";

const TOOL_ORDER = [
  { key: "source_trace", icon: "🏛️", label: "출처 계보" },
  { key: "cross_check", icon: "📡", label: "교차 보도" },
  { key: "fact_ledger", icon: "🔢", label: "시점·수치 원장" },
  { key: "ai_tone_scan", icon: "🧬", label: "문체 지문" }
];

const SIGNAL_LABEL = {
  clean: "정상 신호",
  caution: "주의 신호",
  alert: "경고 신호"
};

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "className") {
      node.className = String(v);
    } else if (k === "textContent") {
      node.textContent = String(v);
    } else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v === true) {
      node.setAttribute(k, "");
    } else {
      node.setAttribute(k, String(v));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

class NewsPlotApp {
  constructor() {
    this.editionIndex = null;
    this.edition = null;
    this.communityStats = null;
    this.nationwideResult = null;
    this.pushState = "loading";
    this.pushBusy = false;
    this.pwaController = null;
    this.state = loadState();
    soundEngine.setEnabled(this.state.settings.soundEnabled);

    this.screen = "BRIEFING"; // BRIEFING | INSPECTING | PINPOINTING | DIFF_REVEAL | SUMMARY | SURVIVAL
    this.activeRounds = [];
    this.roundIndex = 0;
    this.revealedTools = [];
    this.selectedSegmentId = null;
    this.selectedCode = null;
    this.sessionStreak = 0;
    this.roundResults = [];
    this.lastRoundOutcome = null;

    this.survival = null;
    this.survivalTimerId = null;
    this.toastTimerId = null;
    this.priorFocusBeforeToast = null;

    this.viewRoot = document.getElementById("view-root");
    this.almanacDialog = document.getElementById("almanac-dialog");
    this.settingsDialog = document.getElementById("settings-dialog");
    this.iosInstallDialog = document.getElementById("ios-install-dialog");
    this.installAppRow = document.getElementById("install-app-settings-row");
    this.installAppBtn = document.getElementById("install-app-btn");
    this.toastEl = document.getElementById("app-toast");
    this.toastTextEl = document.getElementById("app-toast-text");
    this.toastCloseBtn = document.getElementById("toast-close-btn");
    this.srAnnouncer = document.getElementById("sr-announcer");
  }

  async init() {
    this.setupModalsAndChrome();
    this.pwaController = initPwaInstall({
      installRow: this.installAppRow,
      installButton: this.installAppBtn,
      iosDialog: this.iosInstallDialog,
      onStatus: (msg) => this.showToast(msg),
      onAvailabilityChange: () => {
        if (this.screen === "BRIEFING") {
          this.render();
        }
      }
    });
    this.refreshPushState();
    this.setupThemeControls();
    this.setupToast();
    this.updateHeaderChrome();

    try {
      await this.loadEditionsCatalog();
      this.render();
    } catch (err) {
      this.viewRoot.replaceChildren(
        el("div", { className: "paper-card stack-sm" }, [
          el("h1", { className: "hero-title", textContent: "에디션을 불러올 수 없습니다" }),
          el("p", {
            className: "hero-lead",
            textContent: `로컬 웹 서버(http://localhost)를 통해 실행해 주세요. (${err.message})`
          })
        ])
      );
    }
  }

  async loadEditionsCatalog() {
    try {
      const idxResp = await fetch("./data/editions/index.json", { cache: "no-cache" });
      if (idxResp.ok) {
        this.editionIndex = await idxResp.json();
      }
    } catch {
      this.editionIndex = null;
    }

    if (this.editionIndex && Array.isArray(this.editionIndex.editions) && this.editionIndex.editions.length > 0) {
      const latestId = this.editionIndex.latest || this.editionIndex.editions[0].edition_id;
      await this.loadEditionById(latestId);
      return;
    }

    const fallbackResp = await fetch("./data/edition-2026-11-30.json");
    if (!fallbackResp.ok) throw new Error(`HTTP ${fallbackResp.status}`);
    this.edition = await fallbackResp.json();
    document.getElementById("edition-badge").textContent = `#${this.edition.edition_id}`;
  }

  async loadEditionById(editionId) {
    const entry = this.editionIndex?.editions?.find((e) => e.edition_id === editionId);
    const fileUrl = entry ? entry.file : `./data/editions/${editionId}.json`;
    const resp = await fetch(fileUrl);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    this.edition = await resp.json();
    this.communityStats = null;
    this.nationwideResult = null;
    document.getElementById("edition-badge").textContent = `#${this.edition.edition_id}`;
    fetchEditionStats(this.edition.edition_id).then((res) => {
      if (res.status === "ok" && res.stats && this.edition?.edition_id === res.stats.editionId) {
        this.communityStats = res.stats;
      }
    });
  }

  scrollToTopForTransition() {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    const mainEl = document.getElementById("main-content");
    if (mainEl) mainEl.focus({ preventScroll: true });
  }

  setupModalsAndChrome() {
    document.getElementById("home-brand-btn").addEventListener("click", () => {
      this.stopSurvivalTimer();
      this.screen = "BRIEFING";
      this.render();
    });

    document.getElementById("open-almanac-btn").addEventListener("click", () => {
      this.renderAlmanac();
      this.almanacDialog.showModal();
    });

    document.getElementById("open-settings-btn").addEventListener("click", () => {
      this.syncSettingsDialogControls();
      this.settingsDialog.showModal();
    });

    for (const dlg of [this.almanacDialog, this.settingsDialog, this.iosInstallDialog]) {
      if (!dlg) continue;
      dlg.addEventListener("close", () => {
        dlg.returnValue = "";
      });
    }

    // Fallback light dismiss when <dialog closedby="any"> is unsupported
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener("pointerdown", (e) => {
          pressedOutside = outside(e, dialog);
        });
        dialog.addEventListener("pointerup", (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      }
    }

    document.getElementById("setting-sound").addEventListener("change", (e) => {
      this.state.settings.soundEnabled = e.target.checked;
      soundEngine.setEnabled(this.state.settings.soundEnabled);
      saveState(this.state);
      if (this.state.settings.soundEnabled) soundEngine.forensicPing();
    });

    document.getElementById("setting-classroom").addEventListener("change", (e) => {
      this.state.settings.classroomSafeOnly = e.target.checked;
      saveState(this.state);
      if (this.screen === "BRIEFING") {
        this.render();
      }
    });

    const pushToggle = document.getElementById("setting-push");
    if (pushToggle) {
      pushToggle.addEventListener("change", async (e) => {
        const wantEnable = e.target.checked;
        await this.handleTogglePush(wantEnable);
      });
    }

    document.getElementById("reset-progress-btn").addEventListener("click", () => {
      this.state = resetState();
      soundEngine.setEnabled(this.state.settings.soundEnabled);
      this.syncSettingsDialogControls();
      this.updateHeaderChrome();
      this.settingsDialog.close();
      this.screen = "BRIEFING";
      this.render();
      this.showToast("저장된 플레이 기록을 초기화했습니다.");
    });
  }

  setupThemeControls() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const systemLabel = document.getElementById("system-scheme-label");
    const mql = window.matchMedia("(prefers-color-scheme: dark)");

    const updateSystemLabel = () => {
      systemLabel.textContent = mql.matches
        ? "시스템 설정 따르기 (현재 다크)"
        : "시스템 설정 따르기 (현재 라이트)";
    };
    updateSystemLabel();
    mql.addEventListener("change", updateSystemLabel);

    const applyChoice = (choice) => {
      meta.content = choice === "light" || choice === "dark" ? choice : "light dark";
    };

    for (const radio of document.querySelectorAll('input[name="color-scheme"]')) {
      radio.addEventListener("change", (e) => {
        const choice = e.target.value;
        persistColorScheme(choice);
        applyChoice(choice);
      });
    }

    window.addEventListener("storage", (e) => {
      if (e.key === COLOR_SCHEME_KEY) {
        const synced = getStoredColorScheme();
        applyChoice(synced);
        this.syncSettingsDialogControls();
      }
    });
  }

  syncSettingsDialogControls() {
    const scheme = getStoredColorScheme();
    for (const radio of document.querySelectorAll('input[name="color-scheme"]')) {
      radio.checked = radio.value === scheme;
    }
    document.getElementById("setting-sound").checked = Boolean(this.state.settings.soundEnabled);
    document.getElementById("setting-classroom").checked = Boolean(this.state.settings.classroomSafeOnly);
    this.syncPushSettingControl();
  }

  async refreshPushState() {
    const info = await getPushStatus();
    this.pushState = info.state;
    this.syncPushSettingControl();
    if (this.screen === "BRIEFING" || this.screen === "SUMMARY") {
      this.render();
    }
  }

  syncPushSettingControl() {
    const toggle = document.getElementById("setting-push");
    const hint = document.getElementById("setting-push-hint");
    if (!toggle || !hint) return;
    toggle.checked = this.pushState === "subscribed";
    toggle.disabled = this.pushBusy || this.pushState === "unsupported";
    if (this.pushState === "subscribed") {
      hint.textContent = "✅ 매일 아침 새 뉴스가 발행되면 알림을 받습니다.";
    } else if (this.pushState === "denied") {
      hint.textContent = "브라우저에서 알림이 차단되어 있습니다. 사이트 설정에서 알림을 허용해 주세요.";
    } else if (this.pushState === "ios-needs-pwa") {
      hint.textContent = "아이폰은 먼저 홈 화면에 앱 설치(📲) 후 실행해야 알림을 받을 수 있습니다.";
    } else if (this.pushState === "unsupported") {
      hint.textContent = "현재 브라우저에서는 웹 푸시 알림을 지원하지 않습니다.";
    } else {
      hint.textContent = "새 데일리 에디션이 발행되면 푸시 알림 수신";
    }
  }

  async handleTogglePush(wantEnable) {
    if (this.pushBusy) return;
    if (wantEnable && this.pushState === "ios-needs-pwa") {
      this.syncPushSettingControl();
      if (this.iosInstallDialog?.showModal) {
        this.iosInstallDialog.showModal();
      }
      this.showToast("아이폰은 홈 화면에 앱을 먼저 설치한 뒤 알림을 켤 수 있습니다.");
      return;
    }

    this.pushBusy = true;
    this.syncPushSettingControl();
    try {
      if (wantEnable) {
        const res = await subscribeDailyPush();
        if (res.status === "subscribed") {
          this.pushState = "subscribed";
          this.showToast("🔔 매일 새 뉴스 푸시 알림이 켜졌습니다!");
        } else if (res.status === "denied") {
          this.pushState = "denied";
          this.showToast("알림 권한이 거부되었습니다. 브라우저 설정에서 허용할 수 있습니다.");
        } else if (res.status === "ios-needs-pwa") {
          this.pushState = "ios-needs-pwa";
          if (this.iosInstallDialog?.showModal) this.iosInstallDialog.showModal();
        } else {
          this.showToast("알림 설정이 취소되었습니다.");
        }
      } else {
        await unsubscribeDailyPush();
        this.pushState = "unsubscribed";
        this.showToast("🔕 새 뉴스 푸시 알림을 해제했습니다.");
      }
    } catch (err) {
      console.error("[NewsPlot Push] toggle failed:", err);
      this.showToast("알림 설정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      this.pushBusy = false;
      this.syncPushSettingControl();
      if (this.screen === "BRIEFING" || this.screen === "SUMMARY") {
        this.render();
      }
    }
  }

  renderInstallBanner() {
    if (!this.pwaController || !this.pwaController.canInstall()) {
      return null;
    }
    // Avoid showing duplicate iOS install prompt if push banner already shows iOS install guide
    if (this.pushState === "ios-needs-pwa") {
      return null;
    }
    return el("div", { className: "push-optin-banner is-install-banner" }, [
      el("div", { className: "push-optin-copy" }, [
        el("strong", { textContent: "📲 홈 화면에 앱으로 설치" }),
        el("small", {
          textContent: this.pwaController.isIos()
            ? "아이폰 홈 화면에 추가해 전체화면으로 즐기세요."
            : "주소창 없이 원클릭으로 매일 바로 열 수 있어요."
        })
      ]),
      el("button", {
        type: "button",
        className: "push-optin-btn is-install",
        textContent: "앱 설치",
        onClick: (e) => this.pwaController.triggerInstall(e.currentTarget)
      })
    ]);
  }

  renderPushOptInBanner() {
    if (this.pushState === "unsubscribed") {
      return el("div", { className: "push-optin-banner" }, [
        el("div", { className: "push-optin-copy" }, [
          el("strong", { textContent: "🔔 매일 새 뉴스 알림 받기" }),
          el("small", { textContent: "새 5라운드가 발행되면 바로 알려드립니다." })
        ]),
        el("button", {
          type: "button",
          className: "push-optin-btn",
          disabled: this.pushBusy,
          textContent: this.pushBusy ? "설정 중…" : "알림 켜기",
          onClick: () => this.handleTogglePush(true)
        })
      ]);
    }
    if (this.pushState === "ios-needs-pwa") {
      return el("div", { className: "push-optin-banner" }, [
        el("div", { className: "push-optin-copy" }, [
          el("strong", { textContent: "🔔 아이폰 새 뉴스 알림 안내" }),
          el("small", { textContent: "홈 화면에 앱 설치 후 푸시 알림을 켤 수 있어요." })
        ]),
        el("button", {
          type: "button",
          className: "push-optin-btn",
          textContent: "설치 방법",
          onClick: () => {
            if (this.iosInstallDialog?.showModal) this.iosInstallDialog.showModal();
          }
        })
      ]);
    }
    return null;
  }

  setupToast() {
    const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
    this.toastCloseBtn.addEventListener("click", () => {
      this.hideToast(true);
    });
    if (supportsPopover) {
      this.toastEl.addEventListener("toggle", (e) => {
        if (e.newState === "closed" && this.toastTimerId) {
          clearTimeout(this.toastTimerId);
          this.toastTimerId = null;
        }
      });
    }
  }

  announce(message) {
    if (typeof document.ariaNotify === "function") {
      document.ariaNotify(message);
      return;
    }
    if (this.srAnnouncer) {
      this.srAnnouncer.textContent = "";
      requestAnimationFrame(() => {
        this.srAnnouncer.textContent = message;
      });
    }
  }

  showToast(message) {
    // Do not surface toast notifications while a modal dialog is open
    if (document.querySelector("dialog[open]")) {
      this.announce(message);
      return;
    }
    this.priorFocusBeforeToast = document.activeElement;
    this.toastTextEl.textContent = message;
    this.announce(message);

    const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
    if (supportsPopover) {
      try {
        if (!this.toastEl.matches(":popover-open")) {
          this.toastEl.showPopover();
        }
      } catch {
        this.toastEl.classList.add(":popover-open");
      }
    } else {
      this.toastEl.classList.add(":popover-open");
    }

    if (this.toastTimerId) clearTimeout(this.toastTimerId);
    const scheduleDismiss = () => {
      this.toastTimerId = setTimeout(() => {
        if (this.toastEl.contains(document.activeElement)) {
          scheduleDismiss();
          return;
        }
        this.hideToast(false);
      }, 3600);
    };
    scheduleDismiss();
  }

  hideToast(restoreFocus) {
    if (this.toastTimerId) {
      clearTimeout(this.toastTimerId);
      this.toastTimerId = null;
    }
    const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
    if (supportsPopover) {
      try {
        if (this.toastEl.matches(":popover-open")) {
          this.toastEl.hidePopover();
        }
      } catch {
        this.toastEl.classList.remove(":popover-open");
      }
    } else {
      this.toastEl.classList.remove(":popover-open");
    }

    if (restoreFocus && this.priorFocusBeforeToast && typeof this.priorFocusBeforeToast.focus === "function") {
      this.priorFocusBeforeToast.focus();
    }
  }

  updateHeaderChrome() {
    const rank = getRankForXp(this.state.xp);
    document.getElementById("header-rank-label").textContent = rank.current.name;
    document.getElementById("header-xp-label").textContent = `${this.state.xp.toLocaleString("ko-KR")} XP`;
    document.getElementById("header-streak-label").textContent = `🔥 ${this.state.streakDays}일 연속`;
    document.getElementById("almanac-count-badge").textContent = String(
      Object.keys(this.state.almanac || {}).length
    );
  }

  getPlayableRounds() {
    if (!this.edition) return [];
    if (this.state.settings.classroomSafeOnly) {
      const safe = this.edition.rounds.filter((r) => r.classroom_safe);
      if (safe.length > 0) return safe;
    }
    return this.edition.rounds;
  }

  startDailyPlay() {
    this.stopSurvivalTimer();
    this.activeRounds = this.getPlayableRounds();
    this.roundIndex = 0;
    this.revealedTools = [];
    this.selectedSegmentId = null;
    this.selectedCode = null;
    this.sessionStreak = 0;
    this.roundResults = [];
    this.lastRoundOutcome = null;
    this.screen = "INSPECTING";
    soundEngine.paperSlide();
    this.render();
    this.scrollToTopForTransition();
  }

  startSurvivalPlay() {
    this.stopSurvivalTimer();
    const pool = shuffle(this.getPlayableRounds());
    this.survival = {
      queue: pool,
      cursor: 0,
      timeLeft: 60,
      credibility: 70,
      hype: 70,
      score: 0,
      processed: 0,
      hintRevealed: false,
      lastActionFeedback: null,
      endedReason: null
    };
    this.screen = "SURVIVAL";
    soundEngine.paperSlide();
    this.survivalTimerId = setInterval(() => {
      if (!this.survival || this.screen !== "SURVIVAL") return;
      this.survival.timeLeft -= 1;
      this.survival.hype = Math.max(0, Number((this.survival.hype - 1.2).toFixed(1)));
      if (this.survival.hype <= 0) {
        this.finishSurvival("화제성이 0이 되어 뉴스룸이 폐간되었습니다!");
      } else if (this.survival.timeLeft <= 0) {
        this.finishSurvival("60초 긴급 데스크 근무를 무사히 마쳤습니다!");
      } else {
        this.updateSurvivalMetersDom();
      }
    }, 1000);
    this.render();
  }

  stopSurvivalTimer() {
    if (this.survivalTimerId) {
      clearInterval(this.survivalTimerId);
      this.survivalTimerId = null;
    }
  }

  finishSurvival(reason) {
    this.stopSurvivalTimer();
    if (!this.survival) return;
    this.survival.endedReason = reason;
    if (this.survival.score > (this.state.bestSurvivalScore || 0)) {
      this.state.bestSurvivalScore = this.survival.score;
    }
    this.state.xp += Math.round(this.survival.score / 5);
    saveState(this.state);
    this.updateHeaderChrome();
    this.render();
  }

  updateSurvivalMetersDom() {
    const timerEl = document.getElementById("survival-timer");
    const credLabel = document.getElementById("survival-cred-val");
    const credFill = document.getElementById("survival-cred-fill");
    const hypeLabel = document.getElementById("survival-hype-val");
    const hypeFill = document.getElementById("survival-hype-fill");
    if (timerEl) timerEl.textContent = `⏱️ ${this.survival.timeLeft}초`;
    if (credLabel) credLabel.textContent = `${Math.round(this.survival.credibility)}/100`;
    if (credFill) credFill.style.width = `${Math.round(this.survival.credibility)}%`;
    if (hypeLabel) hypeLabel.textContent = `${Math.round(this.survival.hype)}/100`;
    if (hypeFill) hypeFill.style.width = `${Math.round(this.survival.hype)}%`;
  }

  currentRound() {
    return this.activeRounds[this.roundIndex];
  }

  handleRevealTool(toolKey) {
    const round = this.currentRound();
    if (!round) return;
    if (this.revealedTools.includes(toolKey)) return;
    const budget = this.edition.clue_budget_per_round ?? 2;
    if (this.revealedTools.length >= budget) {
      this.showToast("이번 라운드 돋보기 토큰(2개)을 모두 사용했습니다.");
      return;
    }
    this.revealedTools.push(toolKey);
    soundEngine.forensicPing();
    this.render();
  }

  submitRealVerdict() {
    const round = this.currentRound();
    if (!round) return;
    soundEngine.stampThud();
    this.finalizeRound({
      verdict: "REAL",
      pinpointSegmentId: null,
      selectedCode: null
    });
  }

  enterPinpointMode() {
    soundEngine.stampThud();
    this.selectedSegmentId = null;
    this.selectedCode = null;
    this.screen = "PINPOINTING";
    this.render();
    this.scrollToTopForTransition();
  }

  submitFakePinpoint() {
    if (!this.selectedSegmentId || !this.selectedCode) {
      this.showToast("조작된 문장과 조작 유형을 모두 선택해 주세요.");
      return;
    }
    this.finalizeRound({
      verdict: "FAKE",
      pinpointSegmentId: this.selectedSegmentId,
      selectedCode: this.selectedCode
    });
  }

  finalizeRound({ verdict, pinpointSegmentId, selectedCode }) {
    const round = this.currentRound();
    const outcome = calculateRoundScore({
      verdict,
      actualVerdict: round.verdict,
      pinpointSegmentId,
      targetSegmentId: round.pinpoint ? round.pinpoint.target_segment_id : null,
      acceptableSegmentIds: round.pinpoint ? round.pinpoint.acceptable_segment_ids : [],
      selectedCode,
      actualCode: round.manipulation_code,
      cluesUsed: this.revealedTools.length,
      clueBudget: this.edition.clue_budget_per_round ?? 2,
      streakBefore: this.sessionStreak
    });

    this.sessionStreak = outcome.newStreak;
    this.lastRoundOutcome = {
      ...outcome,
      playerVerdict: verdict,
      actualVerdict: round.verdict,
      actualCode: round.manipulation_code,
      selectedSegmentId: pinpointSegmentId,
      selectedCode,
      round
    };
    this.roundResults.push({
      roundId: round.round_id,
      actualVerdict: round.verdict,
      actualCode: round.manipulation_code,
      ...outcome
    });

    // Update persistent stats
    const code = round.manipulation_code;
    const prevStat = this.state.codeStats[code] || { attempts: 0, correct: 0 };
    const statHit =
      round.verdict === "REAL"
        ? outcome.isCorrect
        : outcome.isCorrect && selectedCode === round.manipulation_code;

    this.state.codeStats[code] = {
      attempts: prevStat.attempts + 1,
      correct: prevStat.correct + (statHit ? 1 : 0)
    };

    // Unlock real news card into Almanac regardless of right/wrong (news absorption goal)
    this.state.almanac[round.round_id] = {
      roundId: round.round_id,
      categoryTag: round.category_tag,
      factBrief: round.fact_brief
    };

    this.state.xp += Math.max(15, Math.round(outcome.total / 4));
    saveState(this.state);
    this.updateHeaderChrome();

    if (outcome.hitType === "PINPOINT_HIT" || outcome.hitType === "REALITY_CHECK") {
      soundEngine.deskBell();
    } else if (outcome.isCorrect) {
      soundEngine.partialChime();
    } else {
      soundEngine.wrongBuzz();
    }

    this.screen = "DIFF_REVEAL";
    this.render();
    this.scrollToTopForTransition();
  }

  advanceFromReveal() {
    if (this.roundIndex + 1 < this.activeRounds.length) {
      this.roundIndex += 1;
      this.revealedTools = [];
      this.selectedSegmentId = null;
      this.selectedCode = null;
      this.lastRoundOutcome = null;
      this.screen = "INSPECTING";
      soundEngine.paperSlide();
      this.render();
      this.scrollToTopForTransition();
    } else {
      // Complete daily edition
      const editionId = this.edition.edition_id;
      if (this.state.lastPlayedEdition !== editionId) {
        this.state.streakDays += 1;
        this.state.lastPlayedEdition = editionId;
      }
      const totalScore = this.roundResults.reduce((acc, r) => acc + r.total, 0);
      this.state.dailyRuns[editionId] = {
        totalScore,
        playedAt: new Date().toISOString(),
        roundResults: this.roundResults
      };
      saveState(this.state);
      this.updateHeaderChrome();
      this.nationwideResult = { status: "loading", percentile: null, stats: null };
      this.screen = "SUMMARY";
      this.render();
      this.scrollToTopForTransition();

      submitEditionRun({
        editionId,
        score: totalScore,
        roundResults: this.roundResults
      }).then((res) => {
        this.nationwideResult = res;
        if (res.stats) this.communityStats = res.stats;
        if (this.screen === "SUMMARY" && this.edition?.edition_id === editionId) {
          this.render();
        }
      });
    }
  }

  render() {
    if (!this.edition) return;
    if (this.screen === "BRIEFING") this.renderBriefing();
    else if (this.screen === "INSPECTING") this.renderInspecting();
    else if (this.screen === "PINPOINTING") this.renderPinpointing();
    else if (this.screen === "DIFF_REVEAL") this.renderDiffReveal();
    else if (this.screen === "SUMMARY") this.renderSummary();
    else if (this.screen === "SURVIVAL") this.renderSurvival();
  }

  renderBriefing() {
    const playable = this.getPlayableRounds();
    const priorRun = this.state.dailyRuns[this.edition.edition_id];
    const rank = getRankForXp(this.state.xp);

    const editionsList = this.editionIndex?.editions || [];
    const editionPicker =
      editionsList.length > 1
        ? el("div", { className: "edition-picker" }, [
            el("label", { for: "edition-select", textContent: "📅 에디션 아카이브 선택" }),
            el(
              "select",
              {
                id: "edition-select",
                className: "edition-select",
                onChange: async (e) => {
                  const chosenId = e.target.value;
                  try {
                    await this.loadEditionById(chosenId);
                    this.render();
                    this.showToast(`#${chosenId} 에디션을 불러왔습니다.`);
                  } catch {
                    this.showToast("선택한 에디션을 불러오지 못했습니다.");
                  }
                }
              },
              editionsList.map((edItem, idx) => {
                const run = this.state.dailyRuns[edItem.edition_id];
                const suffix = run
                  ? ` · ✓ 완료 (${run.totalScore.toLocaleString("ko-KR")}점)`
                  : idx === 0
                    ? " · NEW 최신"
                    : " · 미플레이";
                return el("option", {
                  value: edItem.edition_id,
                  selected: edItem.edition_id === this.edition.edition_id ? true : null,
                  textContent: `#${edItem.edition_id} (진짜 ${edItem.real_count} / AI ${edItem.fake_count})${suffix}`
                });
              })
            )
          ])
        : null;

    const card = el("div", { className: "stack-md" }, [
      el("article", { className: "paper-card stack-sm" }, [
        el("div", { className: "row-between" }, [
          el("span", { className: "tag-pill", textContent: `📅 ${this.edition.edition_id} 데스크` }),
          this.state.settings.classroomSafeOnly
            ? el("span", { className: "tag-pill is-amber", textContent: `🎓 순한 맛 (${playable.length}R)` })
            : el("span", { className: "tag-pill", textContent: `${playable.length}라운드 · 약 3분` })
        ]),
        el("h1", { className: "hero-title", textContent: "현실이 더 막장일까, AI가 더 교묘할까?" }),
        el("p", {
          className: "hero-lead",
          textContent:
            "오늘 도착한 실제 뉴스와 AI가 교묘하게 비튼 조작 뉴스를 돋보기로 감정하고 결정적 모순을 찔러 검거하세요."
        }),
        editionPicker,
        el("div", { className: "pillar-grid" }, [
          el("div", { className: "pillar-chip" }, [
            el("strong", { textContent: "📰 뉴스 습득" }),
            el("span", { textContent: "3줄 요약·원문 제공" })
          ]),
          el("div", { className: "pillar-chip" }, [
            el("strong", { textContent: "🔍 팩트 수사" }),
            el("span", { textContent: "돋보기 2회·모순 찌르기" })
          ]),
          el("div", { className: "pillar-chip" }, [
            el("strong", { textContent: "🧠 AI 감별" }),
            el("span", { textContent: "7대 조작 패턴 훈련" })
          ])
        ])
      ]),

      el("section", { className: "paper-card stack-sm" }, [
        el("div", { className: "row-between" }, [
          el("strong", { textContent: `내 직급: ${rank.current.name}` }),
          el("span", {
            className: "tag-pill",
            textContent: rank.next ? `다음 직급까지 ${rank.next.minXp - this.state.xp} XP` : "최고 직급 달성!"
          })
        ]),
        el("div", { className: "xp-bar-track", role: "progressbar", "aria-valuenow": rank.progressPct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": "직급 경험치 진행률" }, [
          el("div", { className: "xp-bar-fill", style: `width: ${rank.progressPct}%` })
        ]),
        priorRun
          ? el("p", {
              className: "dialog-subtitle",
              textContent: `오늘의 에디션 최고 기록: ${priorRun.totalScore.toLocaleString("ko-KR")}점 (연습 모드로 다시 플레이 가능)`
            })
          : null,
        el("button", {
          type: "button",
          className: "primary-cta",
          textContent: priorRun ? "🔁 오늘의 데스크 다시 도전하기" : "📰 오늘의 5분 데스크 시작하기",
          onClick: () => this.startDailyPlay()
        }),
        el("button", {
          type: "button",
          className: "secondary-cta",
          textContent: `⚡ 60초 뉴스룸 서바이벌 (최고 ${this.state.bestSurvivalScore || 0}점)`,
          onClick: () => this.startSurvivalPlay()
        }),
        this.renderInstallBanner(),
        this.renderPushOptInBanner()
      ])
    ]);

    this.viewRoot.replaceChildren(card);
  }

  renderRoundHud() {
    const currentScore = this.roundResults.reduce((acc, r) => acc + r.total, 0);
    const dots = this.activeRounds.map((_, idx) => {
      let cls = "round-dot";
      if (idx < this.roundResults.length) {
        cls += this.roundResults[idx].isCorrect ? " is-win" : " is-miss";
      } else if (idx === this.roundIndex) {
        cls += " is-current";
      }
      return el("span", { className: cls, "aria-hidden": "true" });
    });

    return el("div", { className: "round-hud" }, [
      el("span", { textContent: `R${this.roundIndex + 1}/${this.activeRounds.length}` }),
      el("div", { className: "round-dots", "aria-label": `진행률 ${this.roundIndex + 1} / ${this.activeRounds.length}라운드` }, dots),
      el("span", { textContent: `${currentScore}점 · 🔥${this.sessionStreak}` })
    ]);
  }

  renderInspecting() {
    const round = this.currentRound();
    const budget = this.edition.clue_budget_per_round ?? 2;
    const remaining = Math.max(0, budget - this.revealedTools.length);
    const stars = "★".repeat(round.difficulty) + "☆".repeat(3 - round.difficulty);

    const toolButtons = TOOL_ORDER.map((tool) => {
      const isOpened = this.revealedTools.includes(tool.key);
      const isDisabled = !isOpened && remaining === 0;
      return el("button", {
        type: "button",
        className: "tool-btn",
        "aria-pressed": isOpened ? "true" : "false",
        "aria-disabled": isDisabled ? "true" : null,
        onClick: () => this.handleRevealTool(tool.key)
      }, [
        el("span", { textContent: `${tool.icon} ${tool.label}` }),
        el("span", { textContent: isOpened ? "열람됨" : remaining > 0 ? "🔍" : "잠김" })
      ]);
    });

    const clueCards = this.revealedTools.map((key) => {
      const clue = round.clues[key];
      return el("div", { className: `clue-card signal-${clue.signal}` }, [
        el("div", {
          className: "clue-card-title",
          textContent: `${clue.label} · ${SIGNAL_LABEL[clue.signal] || clue.signal}`
        }),
        el("div", { textContent: clue.finding })
      ]);
    });

    const node = el("div", { className: "stack-md" }, [
      this.renderRoundHud(),
      el("article", { className: "paper-card stack-sm" }, [
        el("div", { className: "article-meta-bar" }, [
          el("span", { className: "tag-pill", textContent: round.category_tag }),
          el("span", { textContent: `${round.article_card.display_date} 발행 · 난이도 ${stars}` })
        ]),
        el("h1", { className: "article-headline", textContent: round.article_card.headline }),
        el(
          "div",
          { className: "article-body" },
          round.article_card.segments.map((seg) => el("p", { textContent: seg.text }))
        ),

        el("div", { className: "tools-panel" }, [
          el("div", { className: "tools-header" }, [
            el("span", { textContent: "🔍 돋보기 수사 도구" }),
            el("span", {
              className: "tag-pill",
              textContent: `남은 토큰 ${"🔍".repeat(remaining)}${remaining === 0 ? "0" : ` (${remaining}/${budget})`}`
            })
          ]),
          el("div", { className: "tools-grid" }, toolButtons),
          clueCards.length > 0 ? el("div", { className: "clue-feed" }, clueCards) : null
        ])
      ]),

      el("div", { className: "verdict-bar" }, [
        el("button", {
          type: "button",
          className: "stamp-btn is-real",
          onClick: () => this.submitRealVerdict()
        }, [
          el("span", { textContent: "✅ 진짜 현실" }),
          el("small", { textContent: "REAL (+220 기본)" })
        ]),
        el("button", {
          type: "button",
          className: "stamp-btn is-fake",
          onClick: () => this.enterPinpointMode()
        }, [
          el("span", { textContent: "🚨 AI 조작" }),
          el("small", { textContent: "FAKE (모순 찌르기)" })
        ])
      ]),
      this.revealedTools.length === 0
        ? el("p", {
            className: "verdict-hint",
            textContent: "💡 돋보기를 아끼면 최대 +40점 보너스! 애매하다면 단서를 먼저 열어 확인하세요."
          })
        : null
    ]);

    this.viewRoot.replaceChildren(node);
  }

  renderPinpointing() {
    const round = this.currentRound();

    const segButtons = round.article_card.segments.map((seg, idx) =>
      el("button", {
        type: "button",
        className: "segment-btn",
        "aria-pressed": this.selectedSegmentId === seg.segment_id ? "true" : "false",
        onClick: () => {
          this.selectedSegmentId = seg.segment_id;
          soundEngine.paperSlide();
          this.render();
        }
      }, [
        el("span", { className: "segment-num-badge", textContent: `${idx + 1}번` }),
        seg.text
      ])
    );

    const selectedSegIdx = round.article_card.segments.findIndex(
      (s) => s.segment_id === this.selectedSegmentId
    );

    const codeButtons = FAKE_CODES.map((code) => {
      const meta = MANIPULATION_META[code];
      return el("button", {
        type: "button",
        className: "code-chip-btn",
        "aria-pressed": this.selectedCode === code ? "true" : "false",
        onClick: () => {
          this.selectedCode = code;
          soundEngine.forensicPing();
          this.render();
        }
      }, [
        el("span", { textContent: `${meta.icon} ${meta.shortLabel} (${code})` }),
        el("small", { textContent: meta.description })
      ]);
    });

    const isReadyToSubmit = Boolean(this.selectedSegmentId && this.selectedCode);

    const node = el("div", { className: "stack-md" }, [
      this.renderRoundHud(),
      el("section", { className: "paper-card stack-sm" }, [
        el("h1", { className: "article-headline", textContent: "🎯 어느 문장이 AI 조작인가요?" }),
        el("div", { className: "pinpoint-status-row" }, [
          el("span", {
            className: `step-pill ${this.selectedSegmentId ? "is-done" : ""}`,
            textContent: selectedSegIdx >= 0 ? `1. ${selectedSegIdx + 1}번 문장 선택 ✓` : "1. 의심 문장 탭 ○"
          }),
          el("span", {
            className: `step-pill ${this.selectedCode ? "is-done" : ""}`,
            textContent: this.selectedCode ? `2. 수법 선택 (${this.selectedCode}) ✓` : "2. 조작 유형 탭 ○"
          })
        ]),
        el("div", { className: "stack-sm" }, segButtons),

        el("div", { className: "tools-panel stack-sm" }, [
          el("strong", { textContent: "AI 조작 유형 선택 (6종)", style: "font-size: 0.85rem;" }),
          el("div", { className: "code-grid" }, codeButtons)
        ]),

        el("button", {
          type: "button",
          className: `primary-cta ${isReadyToSubmit ? "" : "is-incomplete"}`,
          textContent: isReadyToSubmit ? "⚡ 모순 찌르기 확정!" : "문장과 조작 유형을 모두 선택하세요",
          onClick: () => this.submitFakePinpoint()
        }),
        el("button", {
          type: "button",
          className: "secondary-cta",
          textContent: "← 판결 다시 고르기",
          onClick: () => {
            this.screen = "INSPECTING";
            this.render();
          }
        })
      ])
    ]);

    this.viewRoot.replaceChildren(node);
  }

  renderDiffReveal() {
    const out = this.lastRoundOutcome;
    const round = out.round;
    const isNextLast = this.roundIndex + 1 >= this.activeRounds.length;
    const meta = MANIPULATION_META[round.manipulation_code];

    const segments = round.article_card.segments || [];
    const findSegInfo = (segId) => {
      const idx = segments.findIndex((s) => s.segment_id === segId);
      if (idx < 0) return null;
      return { num: idx + 1, text: segments[idx].text, segmentId: segId };
    };

    const isFakeRoundChecked =
      out.playerVerdict === "FAKE" && round.verdict === "FAKE" && Boolean(round.pinpoint);
    const validSegs = isFakeRoundChecked
      ? new Set([
          round.pinpoint.target_segment_id,
          ...(round.pinpoint.acceptable_segment_ids || [])
        ])
      : new Set();
    const segOk = isFakeRoundChecked ? validSegs.has(out.selectedSegmentId) : false;
    const codeOk = isFakeRoundChecked ? out.selectedCode === round.manipulation_code : false;
    const pickedSeg = isFakeRoundChecked ? findSegInfo(out.selectedSegmentId) : null;
    const targetSeg = isFakeRoundChecked ? findSegInfo(round.pinpoint.target_segment_id) : null;

    let bannerClass = "is-miss";
    let bannerTitle = "🟥 아쉽게 속았습니다!";
    if (out.hitType === "PINPOINT_HIT") {
      bannerClass = "is-win";
      bannerTitle = "🎯 검거 성공! PINPOINT HIT";
    } else if (out.hitType === "REALITY_CHECK") {
      bannerClass = "is-win";
      bannerTitle = "🟩 현실 감각 적중! REAL";
    } else if (out.hitType === "PARTIAL_HIT") {
      bannerClass = "is-partial";
      bannerTitle = segOk
        ? "🟨 부분 적중 · 문장 일치 / 수법 불일치"
        : "🟨 부분 적중 · 수법 일치 / 문장 위치 불일치";
    } else if (out.hitType === "VERDICT_ONLY") {
      bannerClass = "is-partial";
      bannerTitle = "🟨 가짜 판별만 적중 (문장·수법 불일치)";
    }

    const diffSection =
      round.diff_spans.length > 0
        ? el("div", { className: "diff-box" }, [
            el("strong", { textContent: `원문 vs AI 변조 Diff (${meta.icon} ${meta.label})` }),
            ...round.diff_spans.flatMap((ds) => [
              el("div", { className: "diff-line-fake", textContent: `- ${ds.fake_text} (AI 변조)` }),
              el("div", { className: "diff-line-real", textContent: `+ ${ds.real_text} (실제 원문)` }),
              el("small", { textContent: ds.reason, style: "color: var(--ink-muted);" })
            ])
          ])
        : el("div", { className: "diff-box" }, [
            el("strong", { textContent: `🟩 판별 결과: ${meta.label}` }),
            el("small", { textContent: meta.description, style: "color: var(--ink-muted);" })
          ]);

    const pinpointFeedbackRow = isFakeRoundChecked
      ? (() => {
          const pickedCodeMeta = out.selectedCode ? MANIPULATION_META[out.selectedCode] : null;
          const pickedNumLabel = pickedSeg ? `${pickedSeg.num}번` : "미선택";
          const targetNumLabel = targetSeg ? `${targetSeg.num}번` : round.pinpoint.target_segment_id;
          return el("div", { className: "pinpoint-check-row" }, [
            el("span", {
              className: `tag-pill ${segOk ? "is-real" : "is-fake"}`,
              textContent: segOk
                ? `🖍️ 문장 위치 적중 (${targetNumLabel} 문장, +50)`
                : `❌ 문장 불일치 (내 선택: ${pickedNumLabel} → 정답: ${targetNumLabel}, +0)`
            }),
            el("span", {
              className: `tag-pill ${codeOk ? "is-real" : "is-fake"}`,
              textContent: codeOk
                ? `🏷️ 수법 유형 적중 (${round.manipulation_code}, +50)`
                : `❌ 수법 불일치 (내 선택: ${pickedCodeMeta ? `${out.selectedCode} ${pickedCodeMeta.shortLabel}` : "없음"} → 정답: ${round.manipulation_code} ${meta.shortLabel}, +0)`
            })
          ]);
        })()
      : null;

    const pinpointMismatchBox =
      isFakeRoundChecked && !segOk && pickedSeg && targetSeg
        ? el("div", { className: "pinpoint-mismatch-box" }, [
            el("div", { className: "mismatch-item is-picked" }, [
              el("strong", {
                textContent: `❌ 내가 지목한 ${pickedSeg.num}번 문장은 실제 사실이었습니다`
              }),
              el("p", { textContent: `"${pickedSeg.text}"` })
            ]),
            el("div", { className: "mismatch-item is-target" }, [
              el("strong", {
                textContent: `🎯 실제 AI 조작은 ${targetSeg.num}번 문장에 있었습니다`
              }),
              el("p", { textContent: `"${targetSeg.text}"` })
            ])
          ])
        : null;

    const isFullHit = out.hitType === "PINPOINT_HIT" || out.hitType === "REALITY_CHECK";

    const node = el("div", { className: "stack-md" }, [
      this.renderRoundHud(),
      el("div", { className: `result-banner ${bannerClass}` }, [
        el("span", { className: "result-banner-title", textContent: bannerTitle }),
        el("span", { className: "result-score-pill", textContent: `+${out.total}점` })
      ]),

      el("article", { className: "paper-card stack-sm" }, [
        round.article_card.watermark_required
          ? el("div", {
              className: "watermark-banner",
              textContent: "⚠️ 게임용 AI 변조 예시 — 실제 기사가 아닙니다"
            })
          : null,

        out.isCorrect
          ? el("div", {
              className: `tag-pill ${isFullHit ? "is-real" : "is-amber"}`,
              textContent: `기본 +${out.verdictPoints} · 모순/현실 +${out.pinpointPoints} · 돋보기절약 +${out.clueBonus} · 콤보 ×${out.multiplier}`
            })
          : el("div", {
              className: "bias-box is-warning",
              textContent: round.fact_brief.bias_feedback_on_wrong
            }),

        pinpointFeedbackRow,
        pinpointMismatchBox,

        (() => {
          const rk = `R${round.round_number}`;
          const rate = computeRoundCommunityRate(this.communityStats?.roundStats?.[rk]);
          if (!rate) return null;
          return el("div", {
            className: "community-stat-pill",
            textContent: `👥 전국 통계 (${rate.attempts.toLocaleString("ko-KR")}명): 정답률 ${rate.correctPct}% · ${rate.fooledPct}%가 이 라운드에서 속았습니다!`
          });
        })(),

        diffSection,

        el("div", { className: "tools-panel stack-sm" }, [
          el("h1", {
            className: "article-headline",
            style: "font-size: 1.05rem; margin: 0;",
            textContent: `📌 실제 뉴스 3줄 요약 — ${round.fact_brief.headline}`
          }),
          el(
            "ul",
            { className: "brief-list" },
            round.fact_brief.summary_bullets.map((b) => el("li", { textContent: b }))
          ),
          el("div", { className: "bias-box is-tip", textContent: `💡 AI 리터러시 팁: ${round.fact_brief.literacy_tip}` }),
          el("a", {
            href: round.fact_brief.source_url,
            target: "_blank",
            rel: "noopener noreferrer",
            className: "source-link-btn",
            textContent: `🔗 ${round.fact_brief.source_name} 원문 기사 보기 (${round.fact_brief.published_date})`
          })
        ])
      ]),

      el("button", {
        type: "button",
        className: "primary-cta",
        textContent: isNextLast ? "📊 오늘의 데스크 최종 리포트 보기" : `다음 라운드 R${this.roundIndex + 2} ▶`,
        onClick: () => this.advanceFromReveal()
      })
    ]);

    this.viewRoot.replaceChildren(node);
  }

  renderSummary() {
    const totalScore = this.roundResults.reduce((acc, r) => acc + r.total, 0);
    const maxScore = this.activeRounds.length * 300;
    const rank = getRankForXp(this.state.xp);
    const { axes, weakestCode } = computeRadarStats(this.state.codeStats);
    const weakestMeta = weakestCode ? MANIPULATION_META[weakestCode] : null;

    const emojiCells = this.roundResults.map((r, i) =>
      el("div", { className: "emoji-cell" }, [
        el("span", { className: "emoji-icon", textContent: r.emoji }),
        el("span", { textContent: `R${i + 1}` }),
        el("div", { textContent: `${r.total}점`, style: "font-family: var(--font-mono); font-weight: 700;" })
      ])
    );

    const nw = this.nationwideResult;
    const topPercent = nw?.percentile?.topPercent ?? null;
    const shareUrl = resolveShareUrl(window.location);

    const sharePayload = {
      editionId: this.edition.edition_id,
      totalScore,
      maxScore,
      rankName: rank.current.name,
      streakDays: this.state.streakDays,
      roundResults: this.roundResults,
      topPercent,
      shareUrl
    };
    const shareTextWithUrl = buildShareText({ ...sharePayload, includeUrl: true });
    const shareTextBody = buildShareText({ ...sharePayload, includeUrl: false });
    const socialUrls = buildSocialShareUrls({ text: shareTextBody, shareUrl });

    const handleCopyShare = async () => {
      try {
        await navigator.clipboard.writeText(shareTextWithUrl);
        this.showToast("링크가 포함된 결과 카드가 클립보드에 복사되었습니다!");
      } catch {
        const ta = el("textarea", {
          className: "visually-hidden",
          textContent: shareTextWithUrl
        });
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        this.showToast("결과 카드를 복사했습니다!");
      }
    };

    const handleNativeShare = async () => {
      try {
        await navigator.share({
          title: `NewsPlot: 현실이 더 막장 (#${this.edition.edition_id})`,
          text: shareTextBody,
          url: shareUrl
        });
      } catch (err) {
        if (err?.name !== "AbortError") {
          await handleCopyShare();
        }
      }
    };

    const socialButtons = [
      el("a", {
        className: "share-btn is-threads",
        href: socialUrls.threads,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": "Threads에 결과 카드와 링크 바로 올리기",
        textContent: "🧵 Threads 올리기"
      }),
      el("a", {
        className: "share-btn is-x",
        href: socialUrls.x,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": "X에 결과 카드와 링크 바로 올리기",
        textContent: "𝕏 X에 올리기"
      })
    ];

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      socialButtons.push(
        el("button", {
          type: "button",
          className: "share-btn is-native",
          "aria-label": "카카오톡 등 설치된 앱으로 바로 공유",
          textContent: "📤 카톡·앱 공유",
          onClick: handleNativeShare
        })
      );
    }

    const node = el("div", { className: "stack-md" }, [
      el("section", { className: "paper-card stack-sm" }, [
        el("div", { className: "row-between" }, [
          el("span", { className: "tag-pill", textContent: `📰 #${this.edition.edition_id} 결산` }),
          el("span", { className: "tag-pill is-real", textContent: rank.current.name })
        ]),
        el("h1", {
          className: "summary-score-big",
          textContent: `${totalScore.toLocaleString("ko-KR")} / ${maxScore.toLocaleString("ko-KR")}점`
        }),
        el("div", { className: "emoji-strip" }, emojiCells),
        el("div", { className: "xp-bar-track", role: "progressbar", "aria-valuenow": rank.progressPct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": "누적 직급 진행률" }, [
          el("div", { className: "xp-bar-fill", style: `width: ${rank.progressPct}%` })
        ]),
        el("small", {
          style: "color: var(--ink-muted);",
          textContent: `누적 ${this.state.xp} XP · 연속 출석 ${this.state.streakDays}일 · 도감 해금 ${Object.keys(this.state.almanac).length}건`
        }),
        this.renderNationwideCard(nw),
        el("div", { className: "share-panel" }, [
          el("button", {
            type: "button",
            className: "primary-cta",
            textContent: "📋 카톡/SNS 결과 카드 복사 (링크 포함)",
            onClick: handleCopyShare
          }),
          el("div", { className: "share-social-row" }, socialButtons)
        ]),
        this.renderPushOptInBanner()
      ]),

      el("section", { className: "paper-card stack-sm" }, [
        el("h2", { style: "margin: 0; font-size: 1rem;", textContent: "🧠 나의 7대 AI 판별 능력치" }),
        renderRadarFigure(axes),
        weakestMeta
          ? el("div", {
              className: "bias-box is-warning",
              textContent: `📌 집중 훈련 추천: '${weakestMeta.label}(${weakestMeta.code})' — ${weakestMeta.description}`
            })
          : el("div", {
              className: "bias-box is-tip",
              textContent: "✨ 현재까지 시도한 모든 판별 축에서 높은 정확도를 유지하고 있습니다!"
            })
      ]),

      el("div", { className: "stack-sm" }, [
        el("button", {
          type: "button",
          className: "secondary-cta",
          textContent: "⚡ 60초 뉴스룸 서바이벌 도전하기",
          onClick: () => this.startSurvivalPlay()
        }),
        el("button", {
          type: "button",
          className: "secondary-cta",
          textContent: "🔁 오늘의 데스크 다시 연습하기",
          onClick: () => this.startDailyPlay()
        })
      ])
    ]);

    this.viewRoot.replaceChildren(node);
  }

  renderNationwideCard(nw) {
    if (!nw || nw.status === "loading") {
      return el("div", {
        className: "community-stat-pill",
        textContent: "📊 전국 백분위 통계를 집계하는 중입니다…"
      });
    }
    if (nw.status === "unconfigured") {
      return el("div", {
        className: "community-stat-pill",
        textContent: "📊 전국 백분위 준비됨 · Firebase 웹 앱 설정(firebase-config.js) 연결 시 실시간 상위 %가 표시됩니다."
      });
    }
    if (nw.status === "error") {
      return el("div", {
        className: "community-stat-pill",
        textContent: "📊 일시적으로 전국 통계를 불러오지 못했습니다. (로컬 기록은 정상 저장됨)"
      });
    }
    if (!nw.percentile || nw.percentile.totalPlays === 0) {
      return null;
    }

    const p = nw.percentile;
    const maxCount = Math.max(1, ...p.buckets.map((b) => b.count));
    const bars = p.buckets.map((b) => {
      const hPct = b.count > 0 ? Math.max(12, Math.round((b.count / maxCount) * 100)) : 6;
      return el("div", {
        className: `hist-bar ${b.key === p.playerBucket ? "is-player" : ""}`,
        style: `height: ${hPct}%`,
        title: `${b.min}~${b.max}점: ${b.count}명 (${b.sharePct}%)`
      });
    });

    const headlineText =
      p.totalPlays === 1
        ? "🏆 오늘의 첫 번째 감별사! (총 1명 참여)"
        : `🏆 오늘 전국 상위 ${p.topPercent}% (총 ${p.totalPlays.toLocaleString("ko-KR")}명 참여)`;
    const subText =
      p.totalPlays === 1
        ? "첫 번째 기록이 실시간 반영되었습니다! 다른 플레이어가 참여하면 전국 백분위가 자동 갱신됩니다."
        : nw.alreadySubmitted
          ? `전체 참여자의 ${p.betterThanPct}%보다 높은 점수입니다 · 초회 기록 기준 집계`
          : `전체 참여자의 ${p.betterThanPct}%보다 높은 점수입니다 · 내 기록이 실시간 반영되었습니다!`;

    return el("div", { className: "percentile-banner" }, [
      el("strong", { textContent: headlineText }),
      el("small", { textContent: subText }),
      el("div", { className: "hist-chart", role: "img", "aria-label": "오늘의 전국 점수 분포 막대 그래프" }, bars),
      el("div", { className: "hist-axis" }, [
        el("span", { textContent: "0점" }),
        el("span", { textContent: "750점" }),
        el("span", { textContent: "1,500점+" })
      ])
    ]);
  }

  handleSurvivalJudge(playerVerdict) {
    const sv = this.survival;
    if (!sv || sv.endedReason) return;
    const cardRound = sv.queue[sv.cursor % sv.queue.length];
    const correct = playerVerdict === cardRound.verdict;

    sv.processed += 1;
    if (correct) {
      sv.credibility = Math.min(100, sv.credibility + 5);
      sv.hype = Math.min(100, sv.hype + 10);
      sv.score += 100;
      sv.lastActionFeedback = {
        ok: true,
        text: `✅ 정확! (${cardRound.verdict === "REAL" ? "특종 승인" : "오보 차단"}) +100점`
      };
      soundEngine.deskBell();
    } else {
      if (cardRound.verdict === "FAKE" && playerVerdict === "REAL") {
        sv.credibility = Math.max(0, sv.credibility - 25);
        sv.lastActionFeedback = { ok: false, text: "🚨 오보 발행! 신뢰도 -25" };
      } else {
        sv.hype = Math.max(0, sv.hype - 20);
        sv.lastActionFeedback = { ok: false, text: "📉 진짜 특종 반려! 화제성 -20" };
      }
      soundEngine.wrongBuzz();
    }

    if (sv.credibility <= 0) {
      this.finishSurvival("신뢰도가 바닥나 오보 사태로 데스크에서 해고되었습니다!");
      return;
    }
    if (sv.hype <= 0) {
      this.finishSurvival("화제성이 0이 되어 구독자 이탈로 폐간되었습니다!");
      return;
    }

    sv.cursor += 1;
    sv.hintRevealed = false;
    this.render();
  }

  renderSurvival() {
    const sv = this.survival;
    if (sv.endedReason) {
      const endCard = el("section", { className: "paper-card stack-md" }, [
        el("span", { className: "tag-pill is-amber", textContent: "⚡ 뉴스룸 서바이벌 종료" }),
        el("h1", { className: "hero-title", textContent: `${sv.score.toLocaleString("ko-KR")}점` }),
        el("p", { className: "hero-lead", textContent: sv.endedReason }),
        el("p", {
          style: "margin: 0; font-size: 0.9rem;",
          textContent: `처리한 속보 ${sv.processed}건 · 최종 신뢰도 ${Math.round(sv.credibility)} · 최고 기록 ${this.state.bestSurvivalScore}점`
        }),
        el("button", {
          type: "button",
          className: "primary-cta",
          textContent: "🔁 서바이벌 다시 도전",
          onClick: () => this.startSurvivalPlay()
        }),
        el("button", {
          type: "button",
          className: "secondary-cta",
          textContent: "🏠 데일리 브리핑으로 돌아가기",
          onClick: () => {
            this.screen = "BRIEFING";
            this.render();
          }
        })
      ]);
      this.viewRoot.replaceChildren(endCard);
      return;
    }

    const cardRound = sv.queue[sv.cursor % sv.queue.length];
    const leadText = cardRound.article_card.segments.map((s) => s.text).join(" ");

    const node = el("div", { className: "stack-md" }, [
      el("div", { className: "round-hud" }, [
        el("span", { id: "survival-timer", textContent: `⏱️ ${sv.timeLeft}초` }),
        el("span", { textContent: `처리 ${sv.processed}건 · ${sv.score}점` })
      ]),

      el("div", { className: "meter-pair" }, [
        el("div", { className: "meter-box" }, [
          el("div", { className: "meter-label" }, [
            el("span", { textContent: "🏛️ 신뢰도" }),
            el("span", { id: "survival-cred-val", textContent: `${Math.round(sv.credibility)}/100` })
          ]),
          el("div", { className: "meter-track" }, [
            el("div", { id: "survival-cred-fill", className: "meter-fill-cred", style: `width: ${sv.credibility}%` })
          ])
        ]),
        el("div", { className: "meter-box" }, [
          el("div", { className: "meter-label" }, [
            el("span", { textContent: "🔥 화제성" }),
            el("span", { id: "survival-hype-val", textContent: `${Math.round(sv.hype)}/100` })
          ]),
          el("div", { className: "meter-track" }, [
            el("div", { id: "survival-hype-fill", className: "meter-fill-hype", style: `width: ${sv.hype}%` })
          ])
        ])
      ]),

      sv.lastActionFeedback
        ? el("div", {
            className: `tag-pill ${sv.lastActionFeedback.ok ? "is-real" : "is-fake"}`,
            textContent: sv.lastActionFeedback.text
          })
        : null,

      el("article", { className: "paper-card stack-sm" }, [
        el("div", { className: "article-meta-bar" }, [
          el("span", { className: "tag-pill", textContent: cardRound.category_tag }),
          el("span", { textContent: cardRound.article_card.display_date })
        ]),
        el("h1", { className: "article-headline", textContent: cardRound.article_card.headline }),
        el("p", { style: "margin: 0; font-size: 0.92rem;", textContent: leadText }),
        sv.hintRevealed
          ? el("div", {
              className: `clue-card signal-${cardRound.clues.fact_ledger.signal}`,
              textContent: `🔢 ${cardRound.clues.fact_ledger.finding}`
            })
          : el("button", {
              type: "button",
              className: "tool-btn",
              textContent: "💡 긴급 수치·시점 조회 (화제성 -5)",
              onClick: () => {
                sv.hype = Math.max(0, sv.hype - 5);
                sv.hintRevealed = true;
                soundEngine.forensicPing();
                this.render();
              }
            })
      ]),

      el("div", { className: "verdict-bar" }, [
        el("button", {
          type: "button",
          className: "stamp-btn is-real",
          onClick: () => this.handleSurvivalJudge("REAL")
        }, [
          el("span", { textContent: "✅ 승인 발행" }),
          el("small", { textContent: "REAL (+5 신뢰 / +10 화제)" })
        ]),
        el("button", {
          type: "button",
          className: "stamp-btn is-fake",
          onClick: () => this.handleSurvivalJudge("FAKE")
        }, [
          el("span", { textContent: "🗑️ 반려 폐기" }),
          el("small", { textContent: "FAKE (오보 차단)" })
        ])
      ])
    ]);

    this.viewRoot.replaceChildren(node);
  }

  renderAlmanac() {
    const container = document.getElementById("almanac-list");
    const entries = Object.values(this.state.almanac || {});
    if (entries.length === 0) {
      container.replaceChildren(
        el("p", {
          className: "dialog-subtitle",
          textContent: "아직 해금된 뉴스가 없습니다. 오늘의 데스크를 플레이하면 실제 뉴스 카드가 여기에 수집됩니다."
        })
      );
      return;
    }

    const items = entries.map((entry) =>
      el("article", { className: "almanac-item" }, [
        el("span", { className: "tag-pill", textContent: entry.categoryTag }),
        el("h2", { textContent: entry.factBrief.headline }),
        el(
          "ul",
          { className: "brief-list" },
          entry.factBrief.summary_bullets.map((b) => el("li", { textContent: b }))
        ),
        el("a", {
          href: entry.factBrief.source_url,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "source-link-btn",
          textContent: `🔗 ${entry.factBrief.source_name} 원문 보기`
        })
      ])
    );

    container.replaceChildren(...items);
  }
}

const app = new NewsPlotApp();
app.init();
