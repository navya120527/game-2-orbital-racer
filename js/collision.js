/**
 * Collision Detection & Response Module — Orbital Racer
 * Handles UI hit-testing, asteroid/rock bounding-circle collisions,
 * rotating energy barrier segment collisions, and hazard zone overlaps.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function pointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.width &&
      py >= rect.y &&
      py <= rect.y + rect.height
    );
  }

  function circleSegmentCollision(cx, cy, cr, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq === 0 ? 0 : clamp(((cx - x1) * dx + (cy - y1) * dy) / lenSq, 0, 1);
    const closestX = x1 + t * dx;
    const closestY = y1 + t * dy;
    const distX = cx - closestX;
    const distY = cy - closestY;
    const distSq = distX * distX + distY * distY;

    if (distSq >= cr * cr) {
      return null;
    }

    const dist = Math.sqrt(distSq) || 0.0001;
    return {
      nx: distX / dist,
      ny: distY / dist,
      overlap: cr - dist
    };
  }

  function applyCollisionImpact(state, nx, ny, overlap, audio, label) {
    // Always separate spacecraft position so it never gets stuck
    state.playerPosition.x += nx * (overlap + 2);
    state.playerPosition.y += ny * (overlap + 2);

    // Reflect velocity along normal & reduce speed
    const vx = state.playerVelocity.x;
    const vy = state.playerVelocity.y;
    const dot = vx * nx + vy * ny;
    if (dot < 0) {
      state.playerVelocity.x = (vx - 1.6 * dot * nx) * 0.62;
      state.playerVelocity.y = (vy - 1.6 * dot * ny) * 0.62;
    } else {
      state.playerVelocity.x *= 0.65;
      state.playerVelocity.y *= 0.65;
    }

    if (state.invulnTimer <= 0) {
      state.collisionCount += 1;
      state.score = Math.max(0, state.score - 120);
      state.damageFlash = 1.0;
      state.invulnTimer = 0.45;
      state.statusMessage = label + " collision! Speed & score reduced.";
      if (audio) audio.playCollision();
    }
  }

  function checkAndResolveHazards(state, dt, audio) {
    const px = state.playerPosition.x;
    const py = state.playerPosition.y;
    const pr = state.playerRadius;

    // 1. Asteroids & Space Rocks (circle-circle)
    for (let i = 0; i < state.asteroids.length; i++) {
      const a = state.asteroids[i];
      const dx = px - a.x;
      const dy = py - a.y;
      const minDist = pr + a.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.0001;
        applyCollisionImpact(
          state,
          dx / dist,
          dy / dist,
          minDist - dist,
          audio,
          "Asteroid"
        );
      }
