/**
 * Neon Pinball — Pure Physics, Table Geometry, Rules & Persistence Core
 * Zero DOM dependencies — runs identically in Browser and Node.js unit tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = factory();
  } else {
    root.PinballCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TABLE_WIDTH = 450;
  const TABLE_HEIGHT = 720;
  const PLAYFIELD_RIGHT = 398;
  const PLUNGER_X = 416;
  const PLUNGER_REST_Y = 668;
  const BALL_RADIUS = 10;
  const GRAVITY = 680;
  const MAX_SPEED = 1350;
  const SUB_STEPS = 8;
  const DRAIN_Y = 716;
  const STORAGE_KEY = 'rc_pinball_save_v1';

  const ASSET_MANIFEST = {
    images: [
      'assets/pinball-assets/page-1/page-1-bg.jpg',
      'assets/pinball-assets/page-1/emblem.svg',
      'assets/pinball-assets/page-2/plunger-guide.svg',
      'assets/pinball-assets/page-2/flipper-guide.svg',
      'assets/pinball-assets/page-2/bumper-guide.svg',
      'assets/pinball-assets/page-2/multiball-guide.svg',
      'assets/pinball-assets/page-4/table-backdrop.jpg'
    ],
    audio: [
      'assets/pinball-assets/audio/menu-bgm.wav',
      'assets/pinball-assets/audio/game-bgm.wav',
      'assets/pinball-assets/audio/launch.wav',
      'assets/pinball-assets/audio/flipper.wav',
      'assets/pinball-assets/audio/bumper.wav',
      'assets/pinball-assets/audio/slingshot.wav',
      'assets/pinball-assets/audio/target.wav',
      'assets/pinball-assets/audio/ramp.wav',
      'assets/pinball-assets/audio/multiball.wav',
      'assets/pinball-assets/audio/drain.wav',
      'assets/pinball-assets/audio/win.wav',
      'assets/pinball-assets/audio/gameover.wav'
    ]
  };

  const BALL_SKINS = [
    { id: 'chrome', name: 'Chrome Steel', unlockStars: 0, core: '#f8fafc', rim: '#67e8f9', trail: 'rgba(103, 232, 249, 0.45)' },
    { id: 'plasma', name: 'Plasma Cyan', unlockStars: 3, core: '#a5f3fc', rim: '#00f0ff', trail: 'rgba(0, 240, 255, 0.55)' },
    { id: 'solar', name: 'Solar Gold', unlockStars: 7, core: '#fef08a', rim: '#f59e0b', trail: 'rgba(251, 191, 36, 0.55)' },
    { id: 'hyper', name: 'Hyper Magenta', unlockStars: 12, core: '#fbcfe8', rim: '#ec4899', trail: 'rgba(236, 72, 153, 0.55)' }
  ];

  const LEVELS = [
    {
      id: 1,
      title: 'Neon Warmup',
      sector: 'Sector 01 • Entry Grid',
      targetScore: 5000,
      star2Score: 8000,
      star3Score: 13000,
      balls: 3,
      ballSaveSec: 12,
      gravityScale: 0.94,
      bumperBoost: 500,
      extraBumper: false,
      accent: '#00f0ff'
    },
    {
      id: 2,
      title: 'Cyber Bumper Arena',
      sector: 'Sector 02 • Pulse Core',
      targetScore: 11000,
      star2Score: 17000,
      star3Score: 25000,
      balls: 3,
      ballSaveSec: 11,
      gravityScale: 0.98,
      bumperBoost: 530,
      extraBumper: true,
      accent: '#38bdf8'
    },
    {
      id: 3,
      title: 'Hyper Orbit',
      sector: 'Sector 03 • Spinner Ring',
      targetScore: 18000,
      star2Score: 28000,
      star3Score: 40000,
      balls: 3,
      ballSaveSec: 10,
      gravityScale: 1.0,
      bumperBoost: 550,
      extraBumper: true,
      accent: '#a855f7'
    },
    {
      id: 4,
      title: 'Gravity Core',
      sector: 'Sector 04 • Flux Chamber',
      targetScore: 28000,
      star2Score: 42000,
      star3Score: 60000,
      balls: 3,
      ballSaveSec: 9,
      gravityScale: 1.04,
      bumperBoost: 570,
      extraBumper: true,
      accent: '#ec4899'
    },
    {
      id: 5,
      title: 'Plasma Reactor',
      sector: 'Sector 05 • High Voltage',
      targetScore: 40000,
      star2Score: 60000,
      star3Score: 85000,
      balls: 3,
      ballSaveSec: 8,
      gravityScale: 1.07,
      bumperBoost: 590,
      extraBumper: true,
      accent: '#f59e0b'
    },
    {
      id: 6,
      title: 'Overdrive Championship',
      sector: 'Sector 06 • Apex Vault',
      targetScore: 55000,
      star2Score: 82000,
      star3Score: 115000,
      balls: 3,
      ballSaveSec: 7,
      gravityScale: 1.1,
      bumperBoost: 610,
      extraBumper: true,
      accent: '#10b981'
    }
  ];

  function getLevelConfig(levelId) {
    if (levelId === 'endless') {
      return {
        id: 'endless',
        title: 'Endless Overdrive',
        sector: 'Endless Arcade Mode',
        targetScore: 25000,
        star2Score: 50000,
        star3Score: 90000,
        balls: 3,
        ballSaveSec: 10,
        gravityScale: 1.04,
        bumperBoost: 560,
        extraBumper: true,
        accent: '#ffd32a'
      };
    }
    return LEVELS.find((l) => l.id === Number(levelId)) || LEVELS[0];
  }

  function buildStaticWalls() {
    const walls = [];
    // Top semicircular arch from (16, 225) over (225, 16) to (434, 225)
    const cx = 225;
    const cy = 225;
    const r = 209;
    const arcSteps = 28;
    for (let i = 0; i < arcSteps; i++) {
      const a0 = Math.PI + (i / arcSteps) * Math.PI;
      const a1 = Math.PI + ((i + 1) / arcSteps) * Math.PI;
      walls.push({
        x1: cx + Math.cos(a0) * r,
        y1: cy + Math.sin(a0) * r,
        x2: cx + Math.cos(a1) * r,
        y2: cy + Math.sin(a1) * r,
        restitution: 0.55
      });
    }

    // Left outer wall + angled guide down to left flipper pivot (128, 632)
    walls.push({ x1: 16, y1: 225, x2: 16, y2: 545, restitution: 0.55 });
    walls.push({ x1: 16, y1: 545, x2: 128, y2: 632, restitution: 0.42 });

    // Right outer wall (plunger lane outer boundary) + plunger floor
    walls.push({ x1: 434, y1: 225, x2: 434, y2: 690, restitution: 0.5 });
    walls.push({ x1: 398, y1: 690, x2: 434, y2: 690, restitution: 0.25 });

    // Divider wall between playfield and plunger lane + right guide to right flipper (286, 632)
    walls.push({ x1: 398, y1: 195, x2: 398, y2: 690, restitution: 0.55 });
    walls.push({ x1: 398, y1: 545, x2: 286, y2: 632, restitution: 0.42 });

    // Upper rollover lane dividers (creating 3 top lanes: Q, C, STAR)
    walls.push({ x1: 177, y1: 72, x2: 177, y2: 118, restitution: 0.6 });
    walls.push({ x1: 237, y1: 72, x2: 237, y2: 118, restitution: 0.6 });

    // Subtle upper deflector shoulders so balls feed cleanly into bumpers
    walls.push({ x1: 16, y1: 230, x2: 42, y2: 202, restitution: 0.6 });
    walls.push({ x1: 398, y1: 230, x2: 372, y2: 202, restitution: 0.6 });

    return walls;
  }

  function buildSlingshots() {
    // Left and right triangular kickers above the inlanes
    return [
      {
        id: 'sling-left',
        points: [
          { x: 54, y: 482 },
          { x: 54, y: 536 },
          { x: 102, y: 572 }
        ],
        kickerSegment: { x1: 54, y1: 482, x2: 102, y2: 572 },
        kickNormal: { x: 0.78, y: -0.62 },
        flash: 0
      },
      {
        id: 'sling-right',
        points: [
          { x: 360, y: 482 },
          { x: 360, y: 536 },
          { x: 312, y: 572 }
        ],
        kickerSegment: { x1: 360, y1: 482, x2: 312, y2: 572 },
        kickNormal: { x: -0.78, y: -0.62 },
        flash: 0
      }
    ];
  }

  function buildBumpers(cfg) {
    const bumpers = [
      { id: 'bmp-1', x: 145, y: 206, radius: 22, points: 150, boost: cfg.bumperBoost, flash: 0, color: '#00f0ff' },
      { id: 'bmp-2', x: 269, y: 206, radius: 22, points: 150, boost: cfg.bumperBoost, flash: 0, color: '#ec4899' },
      { id: 'bmp-3', x: 207, y: 276, radius: 24, points: 200, boost: cfg.bumperBoost + 30, flash: 0, color: '#ffd32a' }
    ];
    if (cfg.extraBumper) {
      bumpers.push({
        id: 'bmp-4',
        x: 207,
        y: 152,
        radius: 18,
        points: 250,
        boost: cfg.bumperBoost + 20,
        flash: 0,
        color: '#a855f7'
      });
    }
    return bumpers;
  }

  function buildDropTargets() {
    return [
      // Left Bank
      { id: 'dt-l1', bank: 'left', x: 30, y: 278, radius: 10, active: true, flash: 0, points: 250 },
      { id: 'dt-l2', bank: 'left', x: 30, y: 316, radius: 10, active: true, flash: 0, points: 250 },
      { id: 'dt-l3', bank: 'left', x: 30, y: 354, radius: 10, active: true, flash: 0, points: 250 },
      // Right Bank
      { id: 'dt-r1', bank: 'right', x: 384, y: 278, radius: 10, active: true, flash: 0, points: 250 },
      { id: 'dt-r2', bank: 'right', x: 384, y: 316, radius: 10, active: true, flash: 0, points: 250 },
      { id: 'dt-r3', bank: 'right', x: 384, y: 354, radius: 10, active: true, flash: 0, points: 250 }
    ];
  }

  function buildRollovers() {
    return [
      { id: 'ro-1', label: 'R', x: 148, y: 94, radius: 13, lit: false, cooldown: 0 },
      { id: 'ro-2', label: 'C', x: 207, y: 94, radius: 13, lit: false, cooldown: 0 },
      { id: 'ro-3', label: '★', x: 266, y: 94, radius: 13, lit: false, cooldown: 0 }
    ];
  }

  function createFlipper(side) {
    const isLeft = side === 'left';
    const restAngle = isLeft ? (26 * Math.PI) / 180 : ((180 - 26) * Math.PI) / 180;
    const activeAngle = isLeft ? (-30 * Math.PI) / 180 : ((180 + 30) * Math.PI) / 180;
    return {
      side,
      pivotX: isLeft ? 128 : 286,
      pivotY: 632,
      length: 64,
      baseRadius: 9,
      tipRadius: 6,
      restAngle,
      activeAngle,
      angle: restAngle,
      prevAngle: restAngle,
      angularVelocity: 0,
      pressed: false
    };
  }

  function createBall(inPlunger) {
    return {
      x: inPlunger ? PLUNGER_X : 207,
      y: inPlunger ? PLUNGER_REST_Y - BALL_RADIUS - 2 : 165,
      vx: inPlunger ? 0 : (Math.random() - 0.5) * 180,
      vy: inPlunger ? 0 : 120,
      radius: BALL_RADIUS,
      inPlunger: !!inPlunger,
      enteredPlayfield: !inPlunger,
      stuckTimer: 0,
      trail: []
    };
  }

  function createGameState(levelId) {
    const cfg = getLevelConfig(levelId);
    return {
      levelId: cfg.id,
      config: cfg,
      status: 'ready', // ready | playing | paused | won | gameover
      score: 0,
      multiplier: 1,
      ballsRemaining: cfg.balls,
      ballsLaunched: 0,
      ballSaveTimer: 0,
      multiballHits: 0,
      multiballTarget: { x: 207, y: 365, radius: 17, flash: 0, cooldown: 0 },
      spinner: { x: 64, y: 185, radius: 18, spinEnergy: 0, cooldown: 0 },
      tiltHeat: 0,
      tilted: false,
      nudgeCooldown: 0,
      nudgeShake: 0,
      plungerCharge: 0,
      plungerCharging: false,
      elapsedSec: 0,
      comboCount: 0,
      comboTimer: 0,
      walls: buildStaticWalls(),
      slingshots: buildSlingshots(),
      bumpers: buildBumpers(cfg),
      dropTargets: buildDropTargets(),
      rollovers: buildRollovers(),
      flippers: {
        left: createFlipper('left'),
        right: createFlipper('right')
      },
      balls: [createBall(true)],
      floatingTexts: [],
      particles: []
    };
  }

  function addScore(state, basePoints) {
    const gained = Math.round(basePoints * state.multiplier);
    state.score += gained;
    state.comboCount += 1;
    state.comboTimer = 2.0;
    return gained;
  }

  function pushPopup(state, x, y, text, color) {
    state.floatingTexts.push({ x, y, text, color: color || '#00f0ff', life: 0.9, maxLife: 0.9 });
    if (state.floatingTexts.length > 18) state.floatingTexts.shift();
  }

  function emitParticles(state, x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: color || '#00f0ff',
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 2 + Math.random() * 2.5
      });
    }
    if (state.particles.length > 90) {
      state.particles.splice(0, state.particles.length - 90);
    }
  }

  function setFlipperPressed(state, side, pressed) {
    const f = state.flippers[side];
    if (!f) return false;
    const prev = f.pressed;
    f.pressed = !state.tilted && !!pressed;
    return !prev && f.pressed;
  }

  function startPlungerCharge(state) {
    const plungerBall = state.balls.find((b) => b.inPlunger);
    if (!plungerBall) return false;
    state.plungerCharging = true;
    return true;
  }

  function releasePlunger(state, explicitPower) {
    const plungerBall = state.balls.find((b) => b.inPlunger);
    if (!plungerBall) {
      state.plungerCharging = false;
      state.plungerCharge = 0;
      return false;
    }
    const power = typeof explicitPower === 'number'
      ? Math.max(0.25, Math.min(1, explicitPower))
      : Math.max(0.45, Math.min(1, state.plungerCharge || 0.85));

    plungerBall.inPlunger = false;
    plungerBall.vx = -12 + (Math.random() - 0.5) * 20;
    plungerBall.vy = -(860 + power * 420);
    state.plungerCharging = false;
    state.plungerCharge = 0;
    state.ballsLaunched += 1;
    state.ballSaveTimer = Math.max(state.ballSaveTimer, state.config.ballSaveSec);
    if (state.status === 'ready') {
      state.status = 'playing';
    }
    emitParticles(state, plungerBall.x, plungerBall.y + 8, '#ffd32a', 10);
    return true;
  }

  function nudgeTable(state, dirX) {
    if (state.status !== 'playing' || state.nudgeCooldown > 0 || state.tilted) return { nudged: false, tilted: state.tilted };
    state.nudgeCooldown = 0.35;
    state.tiltHeat += 1.05;
    state.nudgeShake = 0.22;

    if (state.tiltHeat >= 3.0) {
      state.tilted = true;
      state.flippers.left.pressed = false;
      state.flippers.right.pressed = false;
      pushPopup(state, 207, 420, 'TILT!', '#ff1744');
      return { nudged: false, tilted: true };
    }

    const impulseX = (typeof dirX === 'number' ? dirX : (Math.random() > 0.5 ? 1 : -1)) * 120;
    for (const ball of state.balls) {
      if (!ball.inPlunger) {
        ball.vx += impulseX;
        ball.vy -= 130;
      }
    }
    pushPopup(state, 207, 460, 'NUDGE!', '#ffd32a');
    return { nudged: true, tilted: false };
  }

  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-8) return { x: x1, y: y1, t: 0 };
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return { x: x1 + t * dx, y: y1 + t * dy, t };
  }

  function resolveSegmentCollision(ball, x1, y1, x2, y2, restitution, thickness) {
    const cp = closestPointOnSegment(ball.x, ball.y, x1, y1, x2, y2);
    const dx = ball.x - cp.x;
    const dy = ball.y - cp.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.radius + (thickness || 0);
    if (dist >= minDist || dist < 1e-6) return false;

    const nx = dx / dist;
    const ny = dy / dist;
    ball.x = cp.x + nx * (minDist + 0.05);
    ball.y = cp.y + ny * (minDist + 0.05);

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vy -= (1 + restitution) * vn * ny;
      return true;
    }
    return false;
  }

  function resolveFlipperCollision(ball, flipper) {
    const tipX = flipper.pivotX + Math.cos(flipper.angle) * flipper.length;
    const tipY = flipper.pivotY + Math.sin(flipper.angle) * flipper.length;
    const cp = closestPointOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, tipX, tipY);
    const flipperRadius = flipper.baseRadius + (flipper.tipRadius - flipper.baseRadius) * cp.t;

    const dx = ball.x - cp.x;
    const dy = ball.y - cp.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.radius + flipperRadius;
    if (dist >= minDist || dist < 1e-6) return false;

    const nx = dx / dist;
    const ny = dy / dist;
    ball.x = cp.x + nx * (minDist + 0.1);
    ball.y = cp.y + ny * (minDist + 0.1);

    // Surface velocity due to flipper rotation around pivot
    const rx = cp.x - flipper.pivotX;
    const ry = cp.y - flipper.pivotY;
    const surfVx = -flipper.angularVelocity * ry;
    const surfVy = flipper.angularVelocity * rx;

    const relVx = ball.vx - surfVx;
    const relVy = ball.vy - surfVy;
    const relVn = relVx * nx + relVy * ny;

    if (relVn < 0) {
      const bounce = Math.abs(flipper.angularVelocity) > 1 ? 0.72 : 0.42;
      ball.vx -= (1 + bounce) * relVn * nx;
      ball.vy -= (1 + bounce) * relVn * ny;
      // Extra upward crispness on active swing
      if (Math.abs(flipper.angularVelocity) > 2) {
        ball.vx += surfVx * 0.25;
        ball.vy += surfVy * 0.25;
      }
      return true;
    }
    return false;
  }

  function updateFlipper(flipper, dt) {
    flipper.prevAngle = flipper.angle;
    const target = flipper.pressed ? flipper.activeAngle : flipper.restAngle;
    const diff = target - flipper.angle;
    const maxStep = (flipper.pressed ? 24 : 16) * dt;
    if (Math.abs(diff) <= maxStep) {
      flipper.angle = target;
    } else {
      flipper.angle += Math.sign(diff) * maxStep;
    }
    flipper.angularVelocity = dt > 0 ? (flipper.angle - flipper.prevAngle) / dt : 0;
  }

  function clampBallSpeed(ball) {
    const spd = Math.hypot(ball.vx, ball.vy);
    if (spd > MAX_SPEED) {
      const s = MAX_SPEED / spd;
      ball.vx *= s;
      ball.vy *= s;
    }
  }

  function stepSimulation(state, dt) {
    const events = [];
    if (state.status === 'paused' || state.status === 'won' || state.status === 'gameover') {
      return events;
    }

    const safeDt = Math.min(dt, 1 / 30);
    if (state.status === 'playing') {
      state.elapsedSec += safeDt;
    }

    if (state.plungerCharging) {
      state.plungerCharge = Math.min(1, state.plungerCharge + safeDt * 1.45);
    }
    if (state.ballSaveTimer > 0) {
      state.ballSaveTimer = Math.max(0, state.ballSaveTimer - safeDt);
    }
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - safeDt);
      if (state.comboTimer === 0) state.comboCount = 0;
    }
    if (state.tiltHeat > 0) {
      state.tiltHeat = Math.max(0, state.tiltHeat - safeDt * 0.55);
    }
    if (state.nudgeCooldown > 0) {
      state.nudgeCooldown = Math.max(0, state.nudgeCooldown - safeDt);
    }
    if (state.nudgeShake > 0) {
      state.nudgeShake = Math.max(0, state.nudgeShake - safeDt);
    }

    // Decay visual flashes & cooldowns
    for (const b of state.bumpers) if (b.flash > 0) b.flash = Math.max(0, b.flash - safeDt * 4.5);
    for (const s of state.slingshots) if (s.flash > 0) s.flash = Math.max(0, s.flash - safeDt * 5);
    for (const d of state.dropTargets) if (d.flash > 0) d.flash = Math.max(0, d.flash - safeDt * 4);
    for (const r of state.rollovers) if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - safeDt);
    if (state.multiballTarget.flash > 0) state.multiballTarget.flash = Math.max(0, state.multiballTarget.flash - safeDt * 4);
    if (state.multiballTarget.cooldown > 0) state.multiballTarget.cooldown = Math.max(0, state.multiballTarget.cooldown - safeDt);
    if (state.spinner.spinEnergy > 0) state.spinner.spinEnergy = Math.max(0, state.spinner.spinEnergy - safeDt * 3);
    if (state.spinner.cooldown > 0) state.spinner.cooldown = Math.max(0, state.spinner.cooldown - safeDt);

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 28 * safeDt;
      ft.life -= safeDt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.life -= safeDt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    const subDt = safeDt / SUB_STEPS;
    const gravity = GRAVITY * state.config.gravityScale;

    for (let step = 0; step < SUB_STEPS; step++) {
      updateFlipper(state.flippers.left, subDt);
      updateFlipper(state.flippers.right, subDt);

      for (const ball of state.balls) {
        if (ball.inPlunger) {
          ball.x = PLUNGER_X;
          ball.y = PLUNGER_REST_Y - ball.radius - 2 + state.plungerCharge * 22;
          ball.vx = 0;
          ball.vy = 0;
          continue;
        }

        ball.vy += gravity * subDt;
        ball.vx *= 1 - 0.04 * subDt;
        ball.vy *= 1 - 0.04 * subDt;
        clampBallSpeed(ball);

        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Track when ball has exited the plunger lane
        if (!ball.enteredPlayfield && ball.x < PLAYFIELD_RIGHT - ball.radius && ball.y < 215) {
          ball.enteredPlayfield = true;
        }

        // One-way plunger gate once ball is in playfield
        if (ball.enteredPlayfield) {
          resolveSegmentCollision(ball, 398, 120, 398, 195, 0.55, 2);
        }

        // Static walls
        for (const w of state.walls) {
          resolveSegmentCollision(ball, w.x1, w.y1, w.x2, w.y2, w.restitution, 2);
        }

        // Slingshots
        for (const sl of state.slingshots) {
          const pts = sl.points;
          for (let e = 0; e < 3; e++) {
            const pA = pts[e];
            const pB = pts[(e + 1) % 3];
            const hit = resolveSegmentCollision(ball, pA.x, pA.y, pB.x, pB.y, 0.7, 2);
            if (hit && e === 2) {
              // Active kicker face (points[2] -> points[0])
              ball.vx = sl.kickNormal.x * 540;
              ball.vy = sl.kickNormal.y * 540;
              sl.flash = 1;
              const ptsAwarded = addScore(state, 100);
              pushPopup(state, ball.x, ball.y - 12, `+${ptsAwarded}`, '#00f0ff');
              emitParticles(state, ball.x, ball.y, '#00f0ff', 7);
              events.push({ type: 'slingshot' });
            }
          }
        }

        // Flippers
        const hitL = resolveFlipperCollision(ball, state.flippers.left);
        const hitR = resolveFlipperCollision(ball, state.flippers.right);
        if ((hitL && Math.abs(state.flippers.left.angularVelocity) > 2) ||
            (hitR && Math.abs(state.flippers.right.angularVelocity) > 2)) {
          events.push({ type: 'flipperHit' });
        }

        // Pop Bumpers
        for (const bmp of state.bumpers) {
          const dx = ball.x - bmp.x;
          const dy = ball.y - bmp.y;
          const dist = Math.hypot(dx, dy);
          const minDist = ball.radius + bmp.radius;
          if (dist < minDist && dist > 1e-6) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = bmp.x + nx * (minDist + 0.5);
            ball.y = bmp.y + ny * (minDist + 0.5);
            ball.vx = nx * bmp.boost;
            ball.vy = ny * bmp.boost;
            bmp.flash = 1;
            const ptsAwarded = addScore(state, bmp.points);
            pushPopup(state, bmp.x, bmp.y - 24, `+${ptsAwarded}`, bmp.color);
            emitParticles(state, bmp.x + nx * bmp.radius, bmp.y + ny * bmp.radius, bmp.color, 9);
            events.push({ type: 'bumper', id: bmp.id });
          }
        }

        // Drop Targets
        for (const dtObj of state.dropTargets) {
          if (!dtObj.active) continue;
          const dx = ball.x - dtObj.x;
          const dy = ball.y - dtObj.y;
          const dist = Math.hypot(dx, dy);
          if (dist < ball.radius + dtObj.radius) {
            const nx = dist > 1e-5 ? dx / dist : (dtObj.bank === 'left' ? 1 : -1);
            const ny = dist > 1e-5 ? dy / dist : 0;
            ball.x = dtObj.x + nx * (ball.radius + dtObj.radius + 0.5);
            ball.y = dtObj.y + ny * (ball.radius + dtObj.radius + 0.5);
            ball.vx = nx * 280;
            ball.vy = ny * 280;
            dtObj.active = false;
            dtObj.flash = 1;
            const ptsAwarded = addScore(state, dtObj.points);
            pushPopup(state, dtObj.x, dtObj.y - 12, `+${ptsAwarded}`, '#ffd32a');
            emitParticles(state, dtObj.x, dtObj.y, '#ffd32a', 10);
            events.push({ type: 'target', id: dtObj.id });

            const bankTargets = state.dropTargets.filter((t) => t.bank === dtObj.bank);
            if (bankTargets.every((t) => !t.active)) {
              state.multiplier = Math.min(5, state.multiplier + 1);
              const bonus = addScore(state, 1500);
              pushPopup(state, 207, 300, `BANK CLEAR +${bonus} (${state.multiplier}x)`, '#10b981');
              for (const t of bankTargets) {
                t.active = true;
                t.flash = 1;
              }
              events.push({ type: 'bankClear', bank: dtObj.bank });
            }
          }
        }

        // Top Rollover Lanes
        for (const ro of state.rollovers) {
          if (ro.cooldown > 0) continue;
          const dist = Math.hypot(ball.x - ro.x, ball.y - ro.y);
          if (dist < ball.radius + ro.radius) {
            ro.cooldown = 0.6;
            ro.lit = true;
            const ptsAwarded = addScore(state, 120);
            pushPopup(state, ro.x, ro.y + 18, `+${ptsAwarded}`, '#38bdf8');
            events.push({ type: 'rollover', id: ro.id });
            if (state.rollovers.every((r) => r.lit)) {
              state.multiplier = Math.min(5, state.multiplier + 1);
              const laneBonus = addScore(state, 1000);
              pushPopup(state, 207, 130, `LANES ${state.multiplier}x +${laneBonus}`, '#ffd32a');
              state.rollovers.forEach((r) => { r.lit = false; });
              events.push({ type: 'ramp' });
            }
          }
        }

        // Left Orbit Spinner
        if (state.spinner.cooldown <= 0) {
          const sDist = Math.hypot(ball.x - state.spinner.x, ball.y - state.spinner.y);
          if (sDist < ball.radius + state.spinner.radius && Math.hypot(ball.vx, ball.vy) > 180) {
            state.spinner.cooldown = 0.35;
            state.spinner.spinEnergy = 1;
            const spinBonus = addScore(state, 300);
            pushPopup(state, state.spinner.x + 28, state.spinner.y, `SPIN +${spinBonus}`, '#a855f7');
            events.push({ type: 'ramp' });
          }
        }

        // Center Multiball Lock Target
        const mb = state.multiballTarget;
        if (mb.cooldown <= 0) {
          const mbDist = Math.hypot(ball.x - mb.x, ball.y - mb.y);
          if (mbDist < ball.radius + mb.radius) {
            mb.cooldown = 0.4;
            mb.flash = 1;
            const nx = (ball.x - mb.x) / (mbDist || 1);
            const ny = (ball.y - mb.y) / (mbDist || 1);
            ball.vx = nx * 360;
            ball.vy = ny * 360;
            state.multiballHits += 1;
            const hitPts = addScore(state, 400);
            emitParticles(state, mb.x, mb.y, '#ec4899', 10);

            if (state.multiballHits >= 3 && state.balls.length < 3) {
              state.multiballHits = 0;
              const extra = createBall(false);
              extra.x = 207;
              extra.y = 145;
              extra.vx = (Math.random() > 0.5 ? 1 : -1) * 180;
              extra.vy = 140;
              state.balls.push(extra);
              state.ballSaveTimer = Math.max(state.ballSaveTimer, 8);
              pushPopup(state, 207, 340, 'MULTIBALL!', '#ec4899');
              events.push({ type: 'multiball' });
            } else {
              pushPopup(state, mb.x, mb.y - 20, `LOCK ${state.multiballHits}/3 +${hitPts}`, '#ec4899');
              events.push({ type: 'target' });
            }
          }
        }
      }
    }

    // Update trails & anti-stuck watchdog & drains
    for (let i = state.balls.length - 1; i >= 0; i--) {
      const ball = state.balls[i];
      if (!ball.inPlunger) {
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 10) ball.trail.shift();

        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd < 18 && ball.y < 620) {
          ball.stuckTimer += safeDt;
          if (ball.stuckTimer > 2.2) {
            ball.stuckTimer = 0;
            ball.vx += (ball.x < 207 ? 1 : -1) * 140;
            ball.vy -= 180;
          }
        } else {
          ball.stuckTimer = 0;
        }
      }

      if (ball.y > DRAIN_Y) {
        state.balls.splice(i, 1);
        events.push({ type: 'drain' });
      }
    }

    // Check ball save / next ball / game outcome
    if (state.balls.length === 0 && state.status === 'playing') {
      state.tilted = false;
      state.tiltHeat = 0;

      if (state.ballSaveTimer > 0) {
        state.balls.push(createBall(true));
        pushPopup(state, 207, 500, 'BALL SAVED!', '#10b981');
        events.push({ type: 'ballSave' });
      } else if (state.ballsRemaining > 1) {
        state.ballsRemaining -= 1;
        state.multiplier = 1;
        state.balls.push(createBall(true));
        pushPopup(state, 207, 500, `BALL ${state.config.balls - state.ballsRemaining + 1}`, '#00f0ff');
      } else {
        state.ballsRemaining = 0;
        const stars = calculateStars(state.score, state.config);
        state.status = stars >= 1 ? 'won' : 'gameover';
        events.push({ type: state.status, stars });
      }
    }

    return events;
  }

  function calculateStars(score, config) {
    if (score >= config.star3Score) return 3;
    if (score >= config.star2Score) return 2;
    if (score >= config.targetScore) return 1;
    return 0;
  }

  function getDefaultSaveData() {
    return {
      version: 1,
      unlockedLevels: [1],
      endlessUnlocked: false,
      levelStars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
      highScores: {},
      equippedSkin: 'chrome',
      muted: false
    };
  }

  function loadSaveData(storage) {
    const def = getDefaultSaveData();
    try {
      if (!storage) return def;
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        ...def,
        ...parsed,
        unlockedLevels: Array.isArray(parsed.unlockedLevels) ? parsed.unlockedLevels : def.unlockedLevels,
        levelStars: { ...def.levelStars, ...(parsed.levelStars || {}) },
        highScores: { ...(parsed.highScores || {}) }
      };
    } catch (e) {
      return def;
    }
  }

  function saveGameData(storage, data) {
    try {
      if (!storage) return false;
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getTotalStars(save) {
    return Object.values(save.levelStars || {}).reduce((sum, s) => sum + (Number(s) || 0), 0);
  }

  function recordLevelResult(save, levelId, score, stars) {
    const next = {
      ...save,
      unlockedLevels: [...(save.unlockedLevels || [1])],
      levelStars: { ...(save.levelStars || {}) },
      highScores: { ...(save.highScores || {}) }
    };

    const key = String(levelId);
    next.highScores[key] = Math.max(next.highScores[key] || 0, score);

    if (levelId !== 'endless') {
      const idNum = Number(levelId);
      next.levelStars[idNum] = Math.max(next.levelStars[idNum] || 0, stars);
      if (stars >= 1 && idNum < LEVELS.length && !next.unlockedLevels.includes(idNum + 1)) {
        next.unlockedLevels.push(idNum + 1);
      }
      if (stars >= 1 && idNum >= 3) {
        next.endlessUnlocked = true;
      }
    }
    return next;
  }

  return {
    TABLE_WIDTH,
    TABLE_HEIGHT,
    PLAYFIELD_RIGHT,
    PLUNGER_X,
    BALL_RADIUS,
    GRAVITY,
    MAX_SPEED,
    SUB_STEPS,
    STORAGE_KEY,
    ASSET_MANIFEST,
    BALL_SKINS,
    LEVELS,
    getLevelConfig,
    createGameState,
    setFlipperPressed,
    startPlungerCharge,
    releasePlunger,
    nudgeTable,
    stepSimulation,
    calculateStars,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    getTotalStars,
    recordLevelResult
  };
});
