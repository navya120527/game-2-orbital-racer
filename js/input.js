/**
 * Player Input Module — Orbital Racer
 * Tracks keyboard and mouse input mapped to the 1280x720 logical Canvas space.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  function createInputManager(canvas, logicalWidth, logicalHeight) {
    const keysDown = new Set();
    const keysJustPressed = new Set();

    const mouse = {
      x: logicalWidth / 2,
      y: logicalHeight / 2,
      isDown: false,
      justPressed: false
    };

    function toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return { x: mouse.x, y: mouse.y };
      }
      return {
        x: (clientX - rect.left) * (logicalWidth / rect.width),
        y: (clientY - rect.top) * (logicalHeight / rect.height)
      };
    }

    function onKeyDown(e) {
      if (
        e.code === "Space" ||
        e.code === "ArrowUp" ||
