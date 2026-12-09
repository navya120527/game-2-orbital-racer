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

