/**
 * Level Definitions Module — Orbital Racer (G0075)
 * Level 1: First Orbit (Orbital Control Training)
 * Level 2: Asteroid Velocity Challenge (Hazard Orbit)
 */
(function (global) {
  "use strict";

  const OR = (global.OR = global.OR || {});

  const LEVELS = [
    // =========================================================================
    // LEVEL 1: FIRST ORBIT (Orbital Control Training)
    // =========================================================================
    {
      level: 1,
      name: "First Orbit",
      totalLaps: 3,
      timer: 80,
      maxCollisions: 99,
      innerRadius: 150,
      outerRadius: 310,
      tutorialMessages: [
        "Accelerate to build momentum.",
        "Turn carefully to maintain your orbit.",
        "Release acceleration to preserve controlled drifting.",
        "Brake before entering difficult turns.",
        "Complete three laps to finish the race."
      ],
      // Minimal static space rocks near lane edges for training
      asteroids: [
        { orbitAngle: Math.PI * 0.55, orbitRadius: 282, radius: 16, angularSpeed: 0, radialAmp: 0, radialFreq: 0 },
        { orbitAngle: Math.PI * 1.45, orbitRadius: 178, radius: 16, angularSpeed: 0, radialAmp: 0, radialFreq: 0 }
      ],
      barriers: [],
      hazardZones: []
    },

    // =========================================================================
    // LEVEL 2: ASTEROID VELOCITY CHALLENGE (Hazard Orbit)
    // =========================================================================
    {
      level: 2,
      name: "Asteroid Velocity Challenge",
      totalLaps: 3,
      timer: 90,
      maxCollisions: 6,
      innerRadius: 172,
      outerRadius: 298,
      tutorialMessages: [
        "Navigate moving asteroids and rotating energy barriers! Max 6 collisions."
      ],
      asteroids: [
        { orbitAngle: 0.9, orbitRadius: 235, radius: 18, angularSpeed: 0.42, radialAmp: 28, radialFreq: 1.5 },
        { orbitAngle: 2.5, orbitRadius: 215, radius: 20, angularSpeed: -0.36, radialAmp: 22, radialFreq: 1.2 },
        { orbitAngle: 4.1, orbitRadius: 255, radius: 17, angularSpeed: 0.48, radialAmp: 30, radialFreq: 1.8 },
        { orbitAngle: 5.4, orbitRadius: 225, radius: 16, angularSpeed: -0.3, radialAmp: 20, radialFreq: 1.0 }
      ],
      barriers: [
        { angle: Math.PI * 0.5, angularSpeed: 0.55, innerR: 176, outerR: 232 },
        { angle: Math.PI * 1.5, angularSpeed: 0.55, innerR: 238, outerR: 294 }
      ],
      hazardZones: [
        { angle: Math.PI * 0.75, radiusOffset: 235, radius: 34 },
        { angle: Math.PI * 1.75, radiusOffset: 235, radius: 34 }
      ]
    }
  ];

  function createStarfield(w, h) {
    const stars = [];
    for (let i = 0; i < 160; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: 0.7 + Math.random() * 2.0,
        alpha: 0.35 + Math.random() * 0.65,
        twinkleSpeed: 1 + Math.random() * 3
      });
    }
    return stars;
  }

  function createSpaceDust(w, h) {
    const dust = [];
    for (let i = 0; i < 45; i++) {
      dust.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: -18 - Math.random() * 22,
        vy: -6 + Math.random() * 12,
        radius: 1 + Math.random() * 1.8,
        alpha: 0.15 + Math.random() * 0.25
      });
    }
    return dust;
  }

  function loadLevel(state, levelNum) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNum - 1));
    const cfg = LEVELS[idx];
    const cx = OR.CONFIG.ARENA_CX;
    const cy = OR.CONFIG.ARENA_CY;

    state.currentLevel = cfg.level;
    state.levelName = cfg.name;
    state.totalLaps = cfg.totalLaps;
    state.currentLap = 1;
    state.timer = cfg.timer;
    state.maxCollisions = cfg.maxCollisions;
    state.collisionCount = 0;
    state.score = 0;

    state.track = {
      cx: cx,
      cy: cy,
      innerRadius: cfg.innerRadius,
      outerRadius: cfg.outerRadius,
      finishAngle: 0
    };

    const midR = (cfg.innerRadius + cfg.outerRadius) / 2;
    state.playerPosition = { x: cx + midR, y: cy + 28 };
    state.playerVelocity = { x: 0, y: 0 };
    state.playerAcceleration = { x: 0, y: 0 };
    state.playerMomentum = 0;
    state.playerAngle = -Math.PI / 2; // Facing counter-clockwise (upward at 3 o'clock)
    state.playerSpeed = 0;
    state.boostEnergy = 100;
    state.boostActive = false;
    state.offTrack = false;
    state.damageFlash = 0;
    state.invulnTimer = 0;
    state.lapFlash = 0;
    state.failureReason = "";

    // 4 Checkpoints around the counter-clockwise orbit: Top (-PI/2), Left (-PI), Bottom (PI/2)
    // Angle normalized in [0, 2*PI) going counter-clockwise in screen coords:
    // Screen y is down, so counter-clockwise from 0 (right) goes: 3*PI/2 (top) -> PI (left) -> PI/2 (bottom) -> 0 (finish)
    state.checkpoints = [
      { id: 0, angle: (3 * Math.PI) / 2, cleared: false, label: "CP1" },
      { id: 1, angle: Math.PI, cleared: false, label: "CP2" },
      { id: 2, angle: Math.PI / 2, cleared: false, label: "CP3" }
    ];
    state.nextCheckpointIndex = 0;
    state.prevOrbitAngle = Math.atan2(
      state.playerPosition.y - cy,
      state.playerPosition.x - cx
    );

    // Hydrate hazards
    state.asteroids = cfg.asteroids.map(function (a) {
      return {
        baseAngle: a.orbitAngle,
        orbitAngle: a.orbitAngle,
        baseRadius: a.orbitRadius,
        radius: a.radius,
        angularSpeed: a.angularSpeed,
        radialAmp: a.radialAmp,
        radialFreq: a.radialFreq,
        x: cx + Math.cos(a.orbitAngle) * a.orbitRadius,
        y: cy + Math.sin(a.orbitAngle) * a.orbitRadius
      };
    });

    state.barriers = cfg.barriers.map(function (b) {
      return {
        angle: b.angle,
        angularSpeed: b.angularSpeed,
        innerR: b.innerR,
        outerR: b.outerR,
        x1: cx + Math.cos(b.angle) * b.innerR,
        y1: cy + Math.sin(b.angle) * b.innerR,
        x2: cx + Math.cos(b.angle) * b.outerR,
        y2: cy + Math.sin(b.angle) * b.outerR
      };
    });

    state.hazardZones = cfg.hazardZones.map(function (hz) {
      return {
        x: cx + Math.cos(hz.angle) * hz.radiusOffset,
        y: cy + Math.sin(hz.angle) * hz.radiusOffset,
        radius: hz.radius
      };
    });

    state.tutorialMessages = cfg.tutorialMessages.slice();
    state.tutorialIndex = 0;
    state.tutorialTimer = 0;
    state.thrusterParticles = [];

    if (state.stars.length === 0) {
      state.stars = createStarfield(OR.CONFIG.LOGICAL_WIDTH, OR.CONFIG.LOGICAL_HEIGHT);
      state.spaceDust = createSpaceDust(OR.CONFIG.LOGICAL_WIDTH, OR.CONFIG.LOGICAL_HEIGHT);
    }

    state.countdownTimer = 3.0;
    state.statusMessage = state.tutorialMessages[0] || cfg.name;
  }

  OR.Levels = {
    LEVELS: LEVELS,
    loadLevel: loadLevel
  };
})(window);
