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
