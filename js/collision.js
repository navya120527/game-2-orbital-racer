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
