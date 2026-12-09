/**
 * Rendering Engine Module — Orbital Racer (G0075)
 * Futuristic deep-space Canvas 2D renderer with neon orbital track,
 * spacecraft, hazards, animated gauges, and full UI state screens.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  const PALETTE = Object.freeze({
    bgDeep: "#040712",
    bgMid: "#0a132c",
    cyan: "#00e5ff",
    electricBlue: "#2979ff",
    purple: "#9d4edd",
    magenta: "#ff2a85",
    gold: "#ffd166",
    green: "#2ceaa3",
    danger: "#ff4757",
    text: "#e6f7ff",
    textMuted: "#8ab4d4",
    panelBg: "rgba(8, 16, 38, 0.86)"
  });

  function createRenderer(logicalWidth, logicalHeight) {
    function drawButton(ctx, btn, hoveredId, accent, disabled) {
      const isHover = !disabled && hoveredId === btn.id;
      ctx.save();
      ctx.fillStyle = disabled
        ? "rgba(30, 40, 62, 0.7)"
        : isHover
        ? accent || PALETTE.electricBlue
        : "rgba(14, 28, 60, 0.92)";
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);

      ctx.strokeStyle = disabled
        ? "#3d4d6b"
        : isHover
        ? "#ffffff"
        : accent || PALETTE.cyan;
      ctx.lineWidth = isHover ? 2.5 : 1.5;
      ctx.strokeRect(btn.x, btn.y, btn.width, btn.height);

      ctx.fillStyle = disabled ? "#7888a6" : "#ffffff";
      ctx.font = "bold " + (btn.height > 40 ? 16 : 12) + "px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);
      ctx.restore();
    }

    function drawSpaceBackground(ctx, state) {
      const grad = ctx.createRadialGradient(
        state.track.cx,
        state.track.cy,
        60,
        state.track.cx,
        state.track.cy,
        logicalWidth * 0.72
      );
      grad.addColorStop(0, "#101b3d");
      grad.addColorStop(0.55, PALETTE.bgMid);
      grad.addColorStop(1, PALETTE.bgDeep);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      // Twinkling stars
      for (let i = 0; i < state.stars.length; i++) {
        const s = state.stars[i];
        const twinkle = 0.65 + 0.35 * Math.sin(state.elapsedTime * s.twinkleSpeed + i);
        ctx.fillStyle = "rgba(220, 242, 255, " + s.alpha * twinkle + ")";
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }

      // Distant ringed planet in the orbital core
      const px = state.track.cx;
      const py = state.track.cy;
      const pGrad = ctx.createRadialGradient(px - 18, py - 18, 10, px, py, 68);
      pGrad.addColorStop(0, "#7b2cbf");
      pGrad.addColorStop(0.65, "#3c096c");
      pGrad.addColorStop(1, "#10002b");
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, 64, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.32);
      ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 106, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Animated space dust
      for (let i = 0; i < state.spaceDust.length; i++) {
        const d = state.spaceDust[i];
        ctx.fillStyle = "rgba(0, 229, 255, " + d.alpha + ")";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawCircularTrack(ctx, state) {
      const { cx, cy, innerRadius, outerRadius } = state.track;
      const midRadius = (innerRadius + outerRadius) / 2;
      const trackWidth = outerRadius - innerRadius;

      // Glowing orbital lane surface
      ctx.save();
      ctx.strokeStyle = "rgba(22, 48, 96, 0.48)";
      ctx.lineWidth = trackWidth;
      ctx.beginPath();
      ctx.arc(cx, cy, midRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Center dashed racing line
      ctx.setLineDash([16, 18]);
      ctx.strokeStyle = "rgba(0, 229, 255, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, midRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner & Outer glowing boundaries
      ctx.shadowColor = PALETTE.cyan;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = state.offTrack ? PALETTE.danger : PALETTE.cyan;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = state.offTrack ? PALETTE.danger : PALETTE.electricBlue;
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Checkpoints
      state.checkpoints.forEach(function (cp, idx) {
        const isNext = idx === state.nextCheckpointIndex;
        const x1 = cx + Math.cos(cp.angle) * innerRadius;
        const y1 = cy + Math.sin(cp.angle) * innerRadius;
        const x2 = cx + Math.cos(cp.angle) * outerRadius;
        const y2 = cy + Math.sin(cp.angle) * outerRadius;

        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = cp.cleared
          ? PALETTE.green
          : isNext
          ? PALETTE.gold
          : "rgba(138, 180, 212, 0.35)";
        ctx.lineWidth = isNext ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      });

      // Finish / Start Line (angle = 0)
      const fx1 = cx + innerRadius;
      const fx2 = cx + outerRadius;
      const segments = 10;
      const segW = (fx2 - fx1) / segments;
      for (let i = 0; i < segments; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#ffffff" : PALETTE.cyan;
        ctx.fillRect(fx1 + i * segW, cy - 5, segW, 5);
        ctx.fillStyle = i % 2 === 0 ? PALETTE.cyan : "#ffffff";
        ctx.fillRect(fx1 + i * segW, cy, segW, 5);
      }

      ctx.fillStyle = PALETTE.gold;
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("START / FINISH", (fx1 + fx2) / 2, cy + 20);
    }

    function drawHazards(ctx, state) {
      // Hazard zones
      state.hazardZones.forEach(function (hz) {
        const pulse = 0.65 + 0.35 * Math.sin(state.elapsedTime * 5);
        ctx.save();
        ctx.fillStyle = "rgba(255, 42, 133, " + (0.14 + pulse * 0.1) + ")";
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.magenta;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.restore();
      });

      // Rotating Energy Barriers
      state.barriers.forEach(function (b) {
        ctx.save();
        ctx.shadowColor = PALETTE.magenta;
        ctx.shadowBlur = 14;
        ctx.strokeStyle = PALETTE.magenta;
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
      });

      // Asteroids & Space Rocks
      state.asteroids.forEach(function (a) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.fillStyle = "#4d5b78";
        ctx.strokeStyle = "#8ca2c8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const pts = 8;
        for (let i = 0; i < pts; i++) {
          const ang = (i / pts) * Math.PI * 2;
          const r = a.radius * (i % 2 === 0 ? 1 : 0.82);
          const x = Math.cos(ang) * r;
          const y = Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    function drawSpacecraft(ctx, state) {
      // Thruster particles
      state.thrusterParticles.forEach(function (p) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.isBoost
          ? "rgba(255, 209, 102, " + alpha + ")"
          : "rgba(0, 229, 255, " + alpha + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.isBoost ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();
      });

      const { x, y } = state.playerPosition;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(state.playerAngle);

      // Damage shield flash
      if (state.damageFlash > 0) {
        ctx.strokeStyle = "rgba(255, 71, 87, " + state.damageFlash + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, state.playerRadius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Futuristic delta-wing hull
      ctx.shadowColor = state.boostActive ? PALETTE.gold : PALETTE.cyan;
      ctx.shadowBlur = state.boostActive ? 18 : 10;
      ctx.fillStyle = "#e6f7ff";
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-13, -12);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-13, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit canopy
      ctx.fillStyle = PALETTE.electricBlue;
      ctx.beginPath();
      ctx.ellipse(3, 0, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawHud(ctx, state, audio) {
      // Top header bar
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(16, 12, logicalWidth - 32, 44);
      ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(16, 12, logicalWidth - 32, 44);

      ctx.fillStyle = PALETTE.cyan;
      ctx.font = "bold 16px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        "LVL " + state.currentLevel + ": " + state.levelName.toUpperCase(),
        30,
        34
      );

      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold 15px 'Segoe UI', sans-serif";
      ctx.fillText("LAP: " + state.currentLap + " / " + state.totalLaps, 360, 34);

      ctx.fillStyle = state.timer <= 15 ? PALETTE.danger : PALETTE.gold;
      ctx.fillText("TIME: " + state.timer.toFixed(1) + "s", 490, 34);

      ctx.fillStyle = PALETTE.green;
      ctx.fillText("SCORE: " + state.score, 625, 34);

      ctx.fillStyle = state.collisionCount >= state.maxCollisions - 1 ? PALETTE.danger : PALETTE.textMuted;
      const colText =
        state.maxCollisions < 90
          ? "HITS: " + state.collisionCount + "/" + state.maxCollisions
          : "HITS: " + state.collisionCount;
      ctx.fillText(colText, 775, 34);

      // Top buttons
      const btns = state.uiButtons;
      btns.mute.label = audio && audio.isMuted() ? "MUTED" : "SOUND";
      drawButton(ctx, btns.mute, state.hoveredId, PALETTE.purple);
      drawButton(ctx, btns.pause, state.hoveredId, PALETTE.electricBlue);
      drawButton(ctx, btns.restart, state.hoveredId, PALETTE.magenta);

      // Left Telemetry Panel (Speed gauge, Momentum bar, Boost bar)
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(16, 72, 210, 340);
      ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
      ctx.strokeRect(16, 72, 210, 340);

      // Speedometer arc
      const gx = 121;
      const gy = 158;
      const gr = 56;
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();

      const speedPct = Math.min(1, state.playerSpeed / 480);
      ctx.strokeStyle = state.boostActive ? PALETTE.gold : PALETTE.cyan;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * (0.75 + speedPct * 1.5));
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(Math.round(state.playerSpeed), gx, gy - 2);
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.fillText("KM/S ORBITAL", gx, gy + 20);

      // Momentum Bar
      ctx.textAlign = "left";
      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.fillText("MOMENTUM (" + state.playerMomentum + "%)", 32, 248);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(32, 260, 178, 14);
      ctx.fillStyle = PALETTE.electricBlue;
      ctx.fillRect(32, 260, 178 * (state.playerMomentum / 100), 14);

      // Boost Bar
      ctx.fillStyle = PALETTE.text;
      ctx.fillText("BOOST (" + Math.round(state.boostEnergy) + "%)", 32, 302);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(32, 314, 178, 14);
      ctx.fillStyle = state.boostActive ? PALETTE.gold : PALETTE.green;
      ctx.fillRect(32, 314, 178 * (state.boostEnergy / 100), 14);

      // Status / Off-track indicator
      ctx.fillStyle = state.offTrack ? PALETTE.danger : PALETTE.green;
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.fillText(
        state.offTrack ? "WARNING: OFF TRACK!" : "ORBITAL LOCK: NOMINAL",
        32,
        362
      );
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "11px 'Segoe UI', sans-serif";
      ctx.fillText("BEST SCORE: " + state.bestScore, 32, 388);

      // Bottom tutorial / status banner
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(16, logicalHeight - 44, logicalWidth - 32, 30);
      ctx.fillStyle = PALETTE.text;
      ctx.font = "13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.statusMessage, logicalWidth / 2, logicalHeight - 29);

      // Lap flash
      if (state.lapFlash > 0) {
        ctx.fillStyle = "rgba(44, 234, 163, " + state.lapFlash * 0.16 + ")";
        ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      }
      if (state.damageFlash > 0) {
        ctx.fillStyle = "rgba(255, 71, 87, " + state.damageFlash * 0.22 + ")";
        ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      }
    }

    function drawMenu(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = "bold 56px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(OR.CONFIG.GAME_TITLE, cx, 175);

      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "bold 18px 'Segoe UI', sans-serif";
      ctx.fillText("G0075  |  MOMENTUM-BASED ORBITAL RACING", cx, 230);

      ctx.fillStyle = PALETTE.gold;
      ctx.font = "15px 'Segoe UI', sans-serif";
      ctx.fillText("SESSION BEST SCORE: " + state.bestScore, cx, 275);

      const btns = state.uiButtons;
      drawButton(ctx, btns.startGame, state.hoveredId, PALETTE.electricBlue);
      drawButton(ctx, btns.levelSelect, state.hoveredId, PALETTE.purple);
      drawButton(ctx, btns.instructions, state.hoveredId, PALETTE.cyan);
    }

    function drawInstructions(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(240, 100, 800, 460);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2;
      ctx.strokeRect(240, 100, 800, 460);

      ctx.fillStyle = PALETTE.cyan;
      ctx.font = "bold 32px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FLIGHT MANUAL & CONTROLS", cx, 150);

      const lines = [
        "W / Arrow Up  —  Accelerate (build orbital velocity)",
        "S / Arrow Down  —  Brake (gradually reduce momentum)",
        "A / D or Left / Right  —  Steer spacecraft heading",
        "SPACE  —  Activate temporary thrusters boost",
        "P / ESC  —  Pause / Resume  |  R  —  Restart Race",
        "",
        "• Release W to drift naturally around the circular orbit.",
        "• Stay inside the glowing track boundaries to avoid speed penalties.",
        "• Pass all checkpoints in order and complete 3 laps before time expires!"
      ];
      ctx.fillStyle = PALETTE.text;
      ctx.font = "17px 'Segoe UI', sans-serif";
      lines.forEach(function (line, i) {
        ctx.fillText(line, cx, 215 + i * 34);
      });

      drawButton(ctx, state.uiButtons.backMenu, state.hoveredId, PALETTE.electricBlue);
    }

    function drawLevelSelect(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = "bold 36px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SELECT ORBITAL CIRCUIT", cx, 190);

      const btns = state.uiButtons;
      drawButton(ctx, btns.lvl1Btn, state.hoveredId, PALETTE.electricBlue, false);
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "14px 'Segoe UI', sans-serif";
      ctx.fillText("First Orbit (Training)", btns.lvl1Btn.x + 130, btns.lvl1Btn.y + 108);

      const lvl2Locked = state.unlockedLevel < 2;
      drawButton(ctx, btns.lvl2Btn, state.hoveredId, PALETTE.magenta, lvl2Locked);
      ctx.fillStyle = lvl2Locked ? "#7888a6" : PALETTE.textMuted;
      ctx.fillText(
        lvl2Locked ? "Locked (Beat Level 1)" : "Asteroid Velocity Challenge",
        btns.lvl2Btn.x + 130,
        btns.lvl2Btn.y + 108
      );

      drawButton(ctx, btns.backMenu, state.hoveredId, PALETTE.purple);
    }

    function drawCountdown(ctx, state) {
      ctx.fillStyle = "rgba(4, 7, 18, 0.45)";
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      const num = Math.max(1, Math.ceil(state.countdownTimer));
      ctx.fillStyle = PALETTE.gold;
      ctx.font = "bold 110px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(num.toString(), logicalWidth / 2, logicalHeight / 2);
    }

    function drawModal(ctx, title, subtitle, buttons, hoveredId, accent) {
      ctx.fillStyle = "rgba(4, 7, 18, 0.72)";
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(360, 175, 560, 365);
      ctx.strokeStyle = accent || PALETTE.cyan;
      ctx.lineWidth = 3;
      ctx.strokeRect(360, 175, 560, 365);

      ctx.fillStyle = accent || PALETTE.cyan;
      ctx.font = "bold 34px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, logicalWidth / 2, 235);

      ctx.fillStyle = PALETTE.text;
      ctx.font = "16px 'Segoe UI', sans-serif";
      ctx.fillText(subtitle, logicalWidth / 2, 285);

      buttons.forEach(function (b) {
        drawButton(ctx, b, hoveredId, accent);
      });
    }

    return {
      render: function (ctx, state, audio) {
        drawSpaceBackground(ctx, state);

        if (state.gameStatus === OR.GAME_STATUS.MENU) {
          drawMenu(ctx, state);
          return;
        }
        if (state.gameStatus === OR.GAME_STATUS.INSTRUCTIONS) {
          drawInstructions(ctx, state);
          return;
        }
        if (state.gameStatus === OR.GAME_STATUS.LEVEL_SELECT) {
          drawLevelSelect(ctx, state);
          return;
        }

        drawCircularTrack(ctx, state);
        drawHazards(ctx, state);
        drawSpacecraft(ctx, state);
        drawHud(ctx, state, audio);

        const btns = state.uiButtons;
        if (state.gameStatus === OR.GAME_STATUS.COUNTDOWN) {
          drawCountdown(ctx, state);
        } else if (state.gameStatus === OR.GAME_STATUS.PAUSED) {
          drawModal(
            ctx,
            "RACE PAUSED",
            "Score: " + state.score + "  |  Lap: " + state.currentLap + "/" + state.totalLaps,
            [btns.resume, btns.modalRestart, btns.modalMenu],
            state.hoveredId,
            PALETTE.cyan
          );
        } else if (state.gameStatus === OR.GAME_STATUS.LEVEL_COMPLETE) {
          drawModal(
            ctx,
            "LEVEL 1 COMPLETE!",
            "Final Score: " + state.score + "  |  Time Left: " + state.timer.toFixed(1) + "s",
            [btns.nextLevel, btns.modalMenu],
            state.hoveredId,
            PALETTE.green
          );
        } else if (state.gameStatus === OR.GAME_STATUS.GAME_OVER) {
          drawModal(
            ctx,
            "RACE FAILED",
            state.failureReason || "Orbit lost!",
            [btns.modalRestart, btns.modalMenu],
            state.hoveredId,
            PALETTE.danger
          );
        } else if (state.gameStatus === OR.GAME_STATUS.VICTORY) {
          drawModal(
            ctx,
            "ORBITAL CHAMPION!",
            "Both levels cleared! Score: " + state.score + "  |  Best: " + state.bestScore,
            [btns.modalRestart, btns.modalMenu],
            state.hoveredId,
            PALETTE.gold
          );
        }
      }
    };
  }

  OR.Renderer = {
    createRenderer: createRenderer
  };
})(window);
