/**
 * Game Initialization & Main Loop Module — Orbital Racer (G0075)
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  function initGame() {
    const canvas = document.getElementById("game-canvas");
    const stageContainer = document.getElementById("stage-container");
    if (!canvas || !stageContainer) {
      throw new Error("Required canvas or stage container element not found.");
    }

    const ctx = canvas.getContext("2d");
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT, MAX_DT } = OR.CONFIG;

    const state = OR.State.createInitialState();
    const audio = OR.Audio.createAudioManager();
    const input = OR.Input.createInputManager(canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const renderer = OR.Renderer.createRenderer(LOGICAL_WIDTH, LOGICAL_HEIGHT);

    function handleResize() {
      const padding = 24;
      const availW = Math.max(320, global.innerWidth - padding);
