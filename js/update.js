/**
 * Game Update Module — Orbital Racer (G0075)
 * Manages all 9 game states, hazard motion, countdowns, timers, and UI buttons.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  function startRace(state, levelNum, audio) {
    OR.Levels.loadLevel(state, levelNum);
    OR.State.setGameStatus(state, OR.GAME_STATUS.COUNTDOWN, "Engines priming...");
    if (audio) audio.playCountdown(false);
  }

  function updateAmbientSpace(state, dt) {
    const w = OR.CONFIG.LOGICAL_WIDTH;
    const h = OR.CONFIG.LOGICAL_HEIGHT;

    for (let i = 0; i < state.spaceDust.length; i++) {
      const d = state.spaceDust[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < 0) d.x = w;
      if (d.y < 0) d.y = h;
      if (d.y > h) d.y = 0;
    }

    for (let i = state.thrusterParticles.length - 1; i >= 0; i--) {
      const p = state.thrusterParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        state.thrusterParticles.splice(i, 1);
      }
    }
  }

  function updateHazards(state, dt) {
    const cx = state.track.cx;
    const cy = state.track.cy;

    for (let i = 0; i < state.asteroids.length; i++) {
      const a = state.asteroids[i];
      a.orbitAngle += a.angularSpeed * dt;
      const radialOffset = Math.sin(state.elapsedTime * a.radialFreq) * a.radialAmp;
      const r = a.baseRadius + radialOffset;
      a.x = cx + Math.cos(a.orbitAngle) * r;
      a.y = cy + Math.sin(a.orbitAngle) * r;
    }

    for (let i = 0; i < state.barriers.length; i++) {
      const b = state.barriers[i];
      b.angle += b.angularSpeed * dt;
      b.x1 = cx + Math.cos(b.angle) * b.innerR;
      b.y1 = cy + Math.sin(b.angle) * b.innerR;
      b.x2 = cx + Math.cos(b.angle) * b.outerR;
      b.y2 = cy + Math.sin(b.angle) * b.outerR;
    }
  }

  function checkButtons(state, input, btnList) {
    const hit = OR.Collision.pointInRect;
    for (let i = 0; i < btnList.length; i++) {
      const b = btnList[i];
      if (hit(input.mouse.x, input.mouse.y, b)) {
        state.hoveredId = b.id;
        if (input.mouse.justPressed) {
          return b;
        }
      }
    }
    return null;
  }

  function updateMenu(state, input, audio) {
    const btns = state.uiButtons;
    const clicked = checkButtons(state, input, [
      btns.startGame,
      btns.levelSelect,
      btns.instructions
    ]);

    if (clicked === btns.startGame || input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Enter")) {
      startRace(state, 1, audio);
    } else if (clicked === btns.levelSelect) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.LEVEL_SELECT);
    } else if (clicked === btns.instructions) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.INSTRUCTIONS);
    }
  }

