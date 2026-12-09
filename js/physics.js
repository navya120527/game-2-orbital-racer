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

