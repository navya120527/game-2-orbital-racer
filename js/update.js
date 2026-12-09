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

  function updateInstructions(state, input) {
    const clicked = checkButtons(state, input, [state.uiButtons.backMenu]);
    if (clicked || input.wasKeyJustPressed("Escape") || input.wasKeyJustPressed("Enter")) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.MENU);
    }
  }

  function updateLevelSelect(state, input, audio) {
    const btns = state.uiButtons;
    const clicked = checkButtons(state, input, [btns.lvl1Btn, btns.lvl2Btn, btns.backMenu]);

    if (clicked === btns.lvl1Btn) {
      startRace(state, 1, audio);
    } else if (clicked === btns.lvl2Btn && state.unlockedLevel >= 2) {
      startRace(state, 2, audio);
    } else if (clicked === btns.backMenu || input.wasKeyJustPressed("Escape")) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.MENU);
    }
  }

  function updateCountdown(state, input, dt, audio) {
    const prevCeil = Math.ceil(state.countdownTimer);
    state.countdownTimer -= dt;
    const nextCeil = Math.ceil(state.countdownTimer);

    if (nextCeil !== prevCeil && nextCeil > 0 && audio) {
      audio.playCountdown(false);
    }

    if (state.countdownTimer <= 0) {
      if (audio) audio.playCountdown(true);
      OR.State.setGameStatus(
        state,
        OR.GAME_STATUS.PLAYING,
        state.tutorialMessages[0] || "GO! Maintain your orbital trajectory!"
      );
    }
  }

  function updatePlaying(state, input, dt, audio) {
    const btns = state.uiButtons;

    if (input.wasKeyJustPressed("KeyP") || input.wasKeyJustPressed("Escape")) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.PAUSED, "Race paused.");
      return;
    }
    if (input.wasKeyJustPressed("KeyR")) {
      startRace(state, state.currentLevel, audio);
      return;
    }

    const clickedTop = checkButtons(state, input, [btns.mute, btns.pause, btns.restart]);
    if (clickedTop === btns.mute && audio) {
      audio.toggleMute();
      return;
    } else if (clickedTop === btns.pause) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.PAUSED, "Race paused.");
      return;
    } else if (clickedTop === btns.restart) {
      startRace(state, state.currentLevel, audio);
      return;
    }

    // Timers & flashes
    state.timer = Math.max(0, state.timer - dt);
    if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt * 2.2);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.lapFlash > 0) state.lapFlash = Math.max(0, state.lapFlash - dt * 1.4);

    // Rotate tutorial messages in Level 1
    if (state.tutorialMessages.length > 1) {
      state.tutorialTimer += dt;
      if (state.tutorialTimer >= 5.5) {
        state.tutorialTimer = 0;
        state.tutorialIndex = (state.tutorialIndex + 1) % state.tutorialMessages.length;
        state.statusMessage = state.tutorialMessages[state.tutorialIndex];
      }
    }

    // Physics, hazards, collisions, and lap tracking
    updateHazards(state, dt);
    OR.Physics.updateSpacecraftPhysics(state, input, dt, audio);
    OR.Collision.checkAndResolveHazards(state, dt, audio);
    OR.Physics.updateTrackProgress(state, audio);

    if (state.gameStatus !== OR.GAME_STATUS.PLAYING) return;

    // Failure conditions
    if (state.timer <= 0) {
      state.failureReason = "Time expired before completing all 3 laps!";
      OR.State.setGameStatus(state, OR.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playGameOver();
    } else if (state.collisionCount > state.maxCollisions) {
      state.failureReason = "Too many hull collisions (" + state.collisionCount + "/" + state.maxCollisions + ")!";
      OR.State.setGameStatus(state, OR.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playGameOver();
    }
  }

  function updatePaused(state, input, audio) {
    const btns = state.uiButtons;
    const clicked = checkButtons(state, input, [btns.resume, btns.modalRestart, btns.modalMenu]);

    if (
      clicked === btns.resume ||
      input.wasKeyJustPressed("KeyP") ||
      input.wasKeyJustPressed("Escape")
    ) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.PLAYING, "Race resumed.");
    } else if (clicked === btns.modalRestart || input.wasKeyJustPressed("KeyR")) {
      startRace(state, state.currentLevel, audio);
    } else if (clicked === btns.modalMenu) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.MENU);
    }
  }

  function updateEndModal(state, input, audio) {
    const btns = state.uiButtons;
    const list =
      state.gameStatus === OR.GAME_STATUS.LEVEL_COMPLETE
        ? [btns.nextLevel, btns.modalRestart, btns.modalMenu]
        : [btns.modalRestart, btns.modalMenu];

    const clicked = checkButtons(state, input, list);

    if (
      state.gameStatus === OR.GAME_STATUS.LEVEL_COMPLETE &&
      (clicked === btns.nextLevel || input.wasKeyJustPressed("Enter"))
    ) {
      startRace(state, 2, audio);
    } else if (clicked === btns.modalRestart || input.wasKeyJustPressed("KeyR")) {
      const targetLvl = state.gameStatus === OR.GAME_STATUS.VICTORY ? 1 : state.currentLevel;
      startRace(state, targetLvl, audio);
    } else if (clicked === btns.modalMenu || input.wasKeyJustPressed("Escape")) {
      OR.State.setGameStatus(state, OR.GAME_STATUS.MENU);
    }
  }

  function update(state, input, dt, audio) {
    state.elapsedTime += dt;
    state.hoveredId = null;

    if (state.stars.length === 0) {
      OR.Levels.loadLevel(state, 1);
      state.gameStatus = OR.GAME_STATUS.MENU;
    }

    if (!state.isPaused) {
      updateAmbientSpace(state, dt);
    }

    switch (state.gameStatus) {
      case OR.GAME_STATUS.MENU:
        updateMenu(state, input, audio);
        break;
      case OR.GAME_STATUS.INSTRUCTIONS:
        updateInstructions(state, input);
        break;
      case OR.GAME_STATUS.LEVEL_SELECT:
        updateLevelSelect(state, input, audio);
        break;
      case OR.GAME_STATUS.COUNTDOWN:
        updateCountdown(state, input, dt, audio);
        break;
      case OR.GAME_STATUS.PLAYING:
        updatePlaying(state, input, dt, audio);
        break;
      case OR.GAME_STATUS.PAUSED:
        updatePaused(state, input, audio);
        break;
      case OR.GAME_STATUS.LEVEL_COMPLETE:
      case OR.GAME_STATUS.GAME_OVER:
      case OR.GAME_STATUS.VICTORY:
        updateEndModal(state, input, audio);
        break;
    }
  }

  OR.Update = {
    update: update,
    startRace: startRace
  };
})(window);
