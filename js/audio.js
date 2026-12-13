/* KRONOS CHESS — Web Audio API Synthesized Sound Engine (Zero external files) */
window.KronosAudio = (function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function woodThud(freqStart, freqEnd, duration, gainPeak) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function tone(freq, startOffset, duration, gainPeak, type = "sine") {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    setEnabled(val) { enabled = !!val; },
    isEnabled() { return enabled; },
    playMove() { woodThud(220, 95, 0.075, 0.28); },
    playCapture() {
      woodThud(340, 110, 0.09, 0.36);
      tone(520, 0.01, 0.05, 0.08, "square");
    },
    playCastle() {
      woodThud(210, 90, 0.07, 0.25);
      setTimeout(() => woodThud(250, 105, 0.075, 0.27), 85);
    },
    playCheck() {
      tone(587.3, 0, 0.12, 0.14, "triangle");
      tone(880, 0.07, 0.16, 0.14, "triangle");
    },
    playPromote() {
      tone(523.25, 0, 0.1, 0.12);
      tone(659.25, 0.07, 0.1, 0.12);
      tone(783.99, 0.14, 0.18, 0.15);
    },
    playGameEnd() {
      tone(392, 0, 0.18, 0.14);
      tone(493.88, 0.12, 0.18, 0.14);
      tone(587.33, 0.24, 0.32, 0.16);
    }
  };
})();
