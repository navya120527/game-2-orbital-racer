/**
 * Game State Management Module — Orbital Racer (G0075)
 * Defines all required player, racing, timer, and UI state variables.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  const CONFIG = Object.freeze({
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    ARENA_CX: 640,
    ARENA_CY: 382,
    GAME_TITLE: "ORBITAL RACER",
    GAME_ID: "G0075",
    MAX_DT: 0.05,
    MAX_LEVELS: 2
  });

  const GAME_STATUS = Object.freeze({
    MENU: "menu",
    INSTRUCTIONS: "instructions",
    LEVEL_SELECT: "levelSelect",
    COUNTDOWN: "countdown",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "levelComplete",
    GAME_OVER: "gameOver",
    VICTORY: "victory"
  });

  function createInitialState() {
    return {
      // --- Required Core State Variables ---
      playerPosition: { x: CONFIG.ARENA_CX + 230, y: CONFIG.ARENA_CY },
      playerVelocity: { x: 0, y: 0 },
      playerAcceleration: { x: 0, y: 0 },
      playerMomentum: 0,
      playerAngle: -Math.PI / 2,
      playerSpeed: 0,
      currentLap: 1,
      totalLaps: 3,
      score: 0,
      timer: 75,
      collisionCount: 0,
      currentLevel: 1,
      gameStatus: GAME_STATUS.MENU,
      isPaused: false,

      // --- Progression & Session Records ---
      unlockedLevel: 1,
      bestScore: 0,
      maxCollisions: 99,
      levelName: "First Orbit",
      countdownTimer: 3,

      // --- Spacecraft & Boost ---
      playerRadius: 15,
      boostEnergy: 100,
      boostActive: false,
      offTrack: false,
      damageFlash: 0,
      invulnTimer: 0,
      lapFlash: 0,

      // --- Track & Checkpoint Progress ---
      track: {
        cx: CONFIG.ARENA_CX,
        cy: CONFIG.ARENA_CY,
        innerRadius: 155,
        outerRadius: 305,
        finishAngle: 0 // Right side (3 o'clock), racing counter-clockwise
      },
      checkpoints: [],
      nextCheckpointIndex: 0,
      prevOrbitAngle: 0,

      // --- Level Hazards & Visual Particles ---
      asteroids: [],
      barriers: [],
      hazardZones: [],
      stars: [],
      spaceDust: [],
      thrusterParticles: [],
      tutorialMessages: [],
      tutorialIndex: 0,
      tutorialTimer: 0,

      // --- Status & Failure Info ---
      elapsedTime: 0,
      statusMessage: "Ready for launch.",
      failureReason: "",
      hoveredId: null,

      // --- UI Button Hitboxes (1280x720 logical space) ---
      uiButtons: {
        startGame: { id: "btn-start", x: 490, y: 360, width: 300, height: 54, label: "START GAME" },
        levelSelect: { id: "btn-levels", x: 490, y: 428, width: 300, height: 48, label: "LEVEL SELECT" },
