/**
 * Audio Management Module — Orbital Racer
 * Procedural Web Audio API synthesizer for countdowns, boost, checkpoints,
 * lap completion, collisions, and victory/game-over cues.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  function createAudioManager() {
    let ctx = null;
    let muted = false;
    const volume = 0.45;

    function ensureContext() {
      if (muted) return null;
      if (!ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function playTone(freq, endFreq, duration, type, gainPeak, delay) {
      const audio = ensureContext();
      if (!audio) return;

      const start = audio.currentTime + (delay || 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, endFreq),
          start + duration
        );
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime((gainPeak || 0.2) * volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    return {
      isMuted: function () {
        return muted;
      },
      toggleMute: function () {
        muted = !muted;
        return muted;
      },
      playCountdown: function (isGo) {
        if (isGo) {
          playTone(880, 1174, 0.25, "triangle", 0.26, 0);
        } else {
          playTone(440, 440, 0.14, "sine", 0.2, 0);
        }
      },
      playCheckpoint: function () {
        playTone(587.33, 880, 0.12, "sine", 0.18, 0);
      },
      playLap: function () {
        playTone(523.25, 523.25, 0.12, "triangle", 0.22, 0);
        playTone(659.25, 659.25, 0.12, "triangle", 0.22, 0.09);
        playTone(783.99, 1046.5, 0.25, "triangle", 0.24, 0.18);
      },
      playBoost: function () {
        playTone(180, 480, 0.2, "sawtooth", 0.12, 0);
      },
      playCollision: function () {
        playTone(150, 45, 0.24, "sawtooth", 0.3, 0);
      },
      playVictory: function () {
        playTone(523.25, 523.25, 0.14, "triangle", 0.22, 0);
        playTone(659.25, 659.25, 0.14, "triangle", 0.22, 0.12);
        playTone(783.99, 783.99, 0.16, "triangle", 0.22, 0.24);
        playTone(1046.5, 1046.5, 0.4, "sine", 0.26, 0.36);
      },
      playGameOver: function () {
        playTone(240, 90, 0.35, "sawtooth", 0.24, 0);
        playTone(160, 65, 0.45, "triangle", 0.22, 0.15);
      }
    };
  }

  OR.Audio = {
    createAudioManager: createAudioManager
  };
})(window);
