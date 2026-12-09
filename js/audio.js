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
