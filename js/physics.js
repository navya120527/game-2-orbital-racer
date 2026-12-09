/**
 * Orbital Physics & Circular Lap Tracking Module — Orbital Racer
 * Implements momentum-based spacecraft movement, drifting, off-track penalties,
 * checkpoint progression, and counter-clockwise lap detection.
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  function normalizeAngle(a) {
    const twoPi = Math.PI * 2;
    return ((a % twoPi) + twoPi) % twoPi;
  }

  function angularDistance(a, b) {
    const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
    return Math.min(diff, Math.PI * 2 - diff);
  }

  function updateSpacecraftPhysics(state, input, dt, audio) {
    const clamp = OR.Collision.clamp;
    const turnSpeed = 3.2; // rad/s
    const baseThrust = 410;
    const boostThrust = 660;
    const maxNormalSpeed = 370;
    const maxBoostSpeed = 510;

    // 1. Rotational steering (does not instantly snap velocity!)
    let steer = 0;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) steer -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) steer += 1;
    state.playerAngle += steer * turnSpeed * dt;

    // 2. Boost management
    const wantsBoost = input.isKeyDown("Space");
    if (wantsBoost && state.boostEnergy > 4) {
      if (!state.boostActive && audio) audio.playBoost();
      state.boostActive = true;
      state.boostEnergy = Math.max(0, state.boostEnergy - 38 * dt);
    } else {
      state.boostActive = false;
      state.boostEnergy = Math.min(100, state.boostEnergy + 16 * dt);
    }

    // 3. Thrust & Braking
    const thrusting = input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp");
    const braking = input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown");

    let ax = 0;
    let ay = 0;

    if (thrusting || state.boostActive) {
      const power = state.boostActive ? boostThrust : baseThrust;
      ax = Math.cos(state.playerAngle) * power;
      ay = Math.sin(state.playerAngle) * power;

      // Spawn thruster exhaust particle
      if (state.thrusterParticles.length < 90) {
        state.thrusterParticles.push({
          x: state.playerPosition.x - Math.cos(state.playerAngle) * 14,
          y: state.playerPosition.y - Math.sin(state.playerAngle) * 14,
          vx: -Math.cos(state.playerAngle) * 90 + (Math.random() - 0.5) * 40,
          vy: -Math.sin(state.playerAngle) * 90 + (Math.random() - 0.5) * 40,
          life: 0.32,
          maxLife: 0.32,
          isBoost: state.boostActive
        });
      }
    }

    state.playerAcceleration.x = ax;
    state.playerAcceleration.y = ay;

    // Integrate velocity
    state.playerVelocity.x += ax * dt;
    state.playerVelocity.y += ay * dt;

    // Gradual braking
    if (braking) {
      const brakeFactor = Math.pow(0.18, dt);
      state.playerVelocity.x *= brakeFactor;
      state.playerVelocity.y *= brakeFactor;
    }

    // Natural space drag (preserves momentum when coasting)
    const spaceDrag = Math.pow(0.68, dt);
    state.playerVelocity.x *= spaceDrag;
    state.playerVelocity.y *= spaceDrag;

    // 4. Track boundary detection & off-track speed penalty
    const cx = state.track.cx;
    const cy = state.track.cy;
    const distFromCenter = Math.hypot(
      state.playerPosition.x - cx,
      state.playerPosition.y - cy
    );

    const onTrack =
      distFromCenter >= state.track.innerRadius + state.playerRadius * 0.5 &&
      distFromCenter <= state.track.outerRadius - state.playerRadius * 0.5;
    state.offTrack = !onTrack;

    let speedCap = state.boostActive ? maxBoostSpeed : maxNormalSpeed;
    if (state.offTrack) {
      speedCap *= 0.55;
      const offDrag = Math.pow(0.32, dt);
      state.playerVelocity.x *= offDrag;
      state.playerVelocity.y *= offDrag;
      state.score = Math.max(0, state.score - Math.round(18 * dt));
    }

    // Clamp maximum speed
    let speed = Math.hypot(state.playerVelocity.x, state.playerVelocity.y);
    if (speed > speedCap) {
      const ratio = speedCap / speed;
      state.playerVelocity.x *= ratio;
      state.playerVelocity.y *= ratio;
      speed = speedCap;
    }
    state.playerSpeed = speed;

    // 5. Integrate position & keep within single-screen arena bounds
    state.playerPosition.x = clamp(
      state.playerPosition.x + state.playerVelocity.x * dt,
      260,
      OR.CONFIG.LOGICAL_WIDTH - 40
    );
    state.playerPosition.y = clamp(
      state.playerPosition.y + state.playerVelocity.y * dt,
      78,
      OR.CONFIG.LOGICAL_HEIGHT - 30
    );

    // 6. Compute orbital momentum & award clean high-speed racing points
    state.playerMomentum = Math.min(100, Math.round((speed / maxNormalSpeed) * 100));
    if (!state.offTrack && speed > 140) {
      state.score += Math.round((speed / 100) * 12 * dt);
    }
  }

  function updateTrackProgress(state, audio) {
