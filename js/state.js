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
