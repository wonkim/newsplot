/**
 * PWA Service Worker registration & Android/iOS install flow.
 * Follows Modern Web Guidance (`install-web-app`):
 * - Prefers `navigator.install()` when available, falling back to `beforeinstallprompt`.
 * - Provides a clean 2-step Add-to-Home-Screen dialog on iOS Safari when not standalone.
 * - Keeps the install button hidden when already installed or unsupported.
 */

export function isStandaloneMode(win = typeof window !== "undefined" ? window : null) {
  if (!win) return false;
  const mqStandalone =
    typeof win.matchMedia === "function" &&
    win.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = Boolean(win.navigator && win.navigator.standalone === true);
  return mqStandalone || iosStandalone;
}

export function isIosDevice(nav = typeof navigator !== "undefined" ? navigator : null) {
  if (!nav) return false;
  const ua = String(nav.userAgent || "");
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  // iPadOS 13+ reports MacIntel with multi-touch
  return nav.platform === "MacIntel" && Number(nav.maxTouchPoints || 0) > 1;
}

export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const isLocal =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  if (window.location.protocol !== "https:" && !isLocal) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./" })
      .catch((err) => {
        console.warn("[NewsPlot PWA] Service worker registration failed:", err);
      });
  });
}

export function initPwaInstall({ installButton, iosDialog, onStatus }) {
  registerServiceWorker();

  if (!installButton || typeof window === "undefined") return;
  if (isStandaloneMode(window)) {
    installButton.hidden = true;
    return;
  }

  const supportsWebInstall =
    typeof Navigator !== "undefined" &&
    typeof Navigator.prototype.install === "function";
  const iosDevice = isIosDevice(navigator);
  let deferredInstallPrompt = null;

  const updateVisibility = () => {
    if (isStandaloneMode(window)) {
      installButton.hidden = true;
      return;
    }
    installButton.hidden = !(supportsWebInstall || deferredInstallPrompt || iosDevice);
  };

  updateVisibility();

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateVisibility();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installButton.hidden = true;
    if (typeof onStatus === "function") {
      onStatus("📲 NewsPlot 앱이 홈 화면에 설치되었습니다!");
    }
  });

  installButton.addEventListener("click", async () => {
    if (installButton.getAttribute("aria-disabled") === "true") return;

    if (supportsWebInstall) {
      installButton.setAttribute("aria-disabled", "true");
      try {
        await navigator.install();
        installButton.hidden = true;
        if (typeof onStatus === "function") {
          onStatus("📲 NewsPlot 앱 설치가 완료되었습니다!");
        }
      } catch (error) {
        if (error?.name === "AbortError") {
          if (typeof onStatus === "function") {
            onStatus("앱 설치가 취소되었습니다. 원할 때 다시 설치할 수 있습니다.");
          }
        } else {
          console.error("[NewsPlot PWA] navigator.install failed:", error);
          if (typeof onStatus === "function") {
            onStatus("앱 설치를 시작하지 못했습니다. 브라우저 메뉴에서 '홈 화면에 추가'를 이용해 주세요.");
          }
        }
      } finally {
        installButton.removeAttribute("aria-disabled");
      }
      return;
    }

    if (deferredInstallPrompt) {
      installButton.setAttribute("aria-disabled", "true");
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      try {
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === "accepted") {
          installButton.hidden = true;
          if (typeof onStatus === "function") {
            onStatus("📲 NewsPlot 앱이 홈 화면에 추가되었습니다!");
          }
        } else if (typeof onStatus === "function") {
          onStatus("앱 설치를 취소했습니다.");
        }
      } catch (error) {
        console.error("[NewsPlot PWA] beforeinstallprompt failed:", error);
      } finally {
        installButton.removeAttribute("aria-disabled");
        if (!deferredInstallPrompt && !iosDevice) {
          installButton.hidden = true;
        }
      }
      return;
    }

    if (iosDevice && iosDialog && typeof iosDialog.showModal === "function") {
      iosDialog.showModal();
    }
  });
}
