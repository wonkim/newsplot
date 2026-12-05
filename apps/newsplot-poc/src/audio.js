/**
 * Procedural Web Audio API sound effects (zero external audio files).
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  canPlay() {
    if (!this.enabled) return false;
    if (typeof window === "undefined") return false;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return false;
    }
    return Boolean(window.AudioContext || window.webkitAudioContext);
  }

  ensureContext() {
    if (!this.canPlay()) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone({ freq = 440, endFreq = null, duration = 0.1, type = "sine", gain = 0.08, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    vol.gain.setValueAtTime(0.001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.012);
    vol.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  paperSlide() {
    this.tone({ freq: 260, endFreq: 180, duration: 0.07, type: "triangle", gain: 0.04 });
  }

  forensicPing() {
    this.tone({ freq: 740, endFreq: 980, duration: 0.09, type: "sine", gain: 0.06 });
  }

  stampThud() {
    this.tone({ freq: 170, endFreq: 65, duration: 0.12, type: "square", gain: 0.07 });
  }

  deskBell() {
    this.tone({ freq: 587, duration: 0.11, type: "triangle", gain: 0.07, delay: 0 });
    this.tone({ freq: 880, duration: 0.18, type: "triangle", gain: 0.08, delay: 0.08 });
  }

  partialChime() {
    // Distinct "half-hit / close" cue: mid-high note stepping down with a muted resolve
    this.tone({ freq: 523, duration: 0.11, type: "triangle", gain: 0.08, delay: 0 });
    this.tone({ freq: 392, endFreq: 370, duration: 0.24, type: "triangle", gain: 0.08, delay: 0.11 });
    this.tone({ freq: 196, duration: 0.2, type: "sine", gain: 0.045, delay: 0.11 });
  }

  wrongBuzz() {
    this.tone({ freq: 210, endFreq: 150, duration: 0.18, type: "sawtooth", gain: 0.05 });
  }
}

export const soundEngine = new SoundEngine();
