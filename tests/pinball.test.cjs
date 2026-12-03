const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Core = require('../assets/pinball-scripts/pinball-core.js');
const PinballAudio = require('../assets/pinball-scripts/pinball-audio.js');
const ROOT = path.resolve(__dirname, '..');

test('Asset manifest: all images and audio files exist and are non-empty on disk', () => {
  const files = [...Core.ASSET_MANIFEST.images, ...Core.ASSET_MANIFEST.audio];
  assert.ok(files.length >= 15);
  for (const rel of files) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing asset: ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `Empty asset: ${rel}`);
  }

  const audioMgr = new PinballAudio();
  for (const key of Object.keys(audioMgr.sfxTracks)) {
    const full = path.join(ROOT, audioMgr.sfxTracks[key]);
    assert.ok(fs.existsSync(full), `Missing SFX file for ${key}`);
  }
  for (const key of Object.keys(audioMgr.bgmTracks)) {
    const full = path.join(ROOT, audioMgr.bgmTracks[key]);
    assert.ok(fs.existsSync(full), `Missing BGM file for ${key}`);
  }
});

test('Campaign levels and star calculation thresholds', () => {
  assert.equal(Core.LEVELS.length, 6);
  const lvl1 = Core.getLevelConfig(1);
  assert.equal(Core.calculateStars(0, lvl1), 0);
  assert.equal(Core.calculateStars(lvl1.targetScore, lvl1), 1);
  assert.equal(Core.calculateStars(lvl1.star2Score, lvl1), 2);
  assert.equal(Core.calculateStars(lvl1.star3Score, lvl1), 3);
  assert.equal(Core.getLevelConfig('endless').id, 'endless');
});

test('Plunger launch fires ball upward and activates Ball Save', () => {
  const state = Core.createGameState(1);
  assert.equal(state.status, 'ready');
  assert.equal(state.balls.length, 1);
  assert.equal(state.balls[0].inPlunger, true);

  assert.equal(Core.startPlungerCharge(state), true);
  Core.stepSimulation(state, 0.03);
  assert.ok(state.plungerCharge > 0);

  assert.equal(Core.releasePlunger(state, 0.9), true);
  assert.equal(state.status, 'playing');
  assert.equal(state.balls[0].inPlunger, false);
  assert.ok(state.balls[0].vy < -800);
  assert.ok(state.ballSaveTimer >= state.config.ballSaveSec);

  // Simulate upward travel through top arch into playfield
  for (let i = 0; i < 60; i++) {
    Core.stepSimulation(state, 1 / 60);
  }
  assert.ok(state.balls[0].x < Core.PLAYFIELD_RIGHT, 'Ball should arch into main playfield');
});

test('Pop bumper collision kicks ball and increments score', () => {
  const state = Core.createGameState(1);
  state.status = 'playing';
  const bmp = state.bumpers[0];
  state.balls = [{
    x: bmp.x,
    y: bmp.y + bmp.radius + Core.BALL_RADIUS - 2,
    vx: 0,
    vy: -200,
    radius: Core.BALL_RADIUS,
    inPlunger: false,
    enteredPlayfield: true,
    stuckTimer: 0,
    trail: []
  }];

  const events = Core.stepSimulation(state, 1 / 60);
  assert.ok(events.some((e) => e.type === 'bumper'));
  assert.ok(state.score >= bmp.points);
});

test('Drop target bank clear increases multiplier and resets bank', () => {
  const state = Core.createGameState(1);
  state.status = 'playing';
  const leftTargets = state.dropTargets.filter((t) => t.bank === 'left');
  leftTargets[0].active = false;
  leftTargets[1].active = false;

  // Collide ball with the 3rd target
  const t3 = leftTargets[2];
  state.balls = [{
    x: t3.x + 12,
    y: t3.y,
    vx: -180,
    vy: 0,
    radius: Core.BALL_RADIUS,
    inPlunger: false,
    enteredPlayfield: true,
    stuckTimer: 0,
    trail: []
  }];

  const events = Core.stepSimulation(state, 1 / 60);
  assert.ok(events.some((e) => e.type === 'bankClear' && e.bank === 'left'));
  assert.equal(state.multiplier, 2);
  assert.ok(leftTargets.every((t) => t.active === true), 'Cleared bank should reset');
});

test('Multiball triggers after 3 Core Lock hits', () => {
  const state = Core.createGameState(1);
  state.status = 'playing';
  state.multiballHits = 2;
  const mb = state.multiballTarget;
  state.balls = [{
    x: mb.x,
    y: mb.y + mb.radius + Core.BALL_RADIUS - 2,
    vx: 0,
    vy: -160,
    radius: Core.BALL_RADIUS,
    inPlunger: false,
    enteredPlayfield: true,
    stuckTimer: 0,
    trail: []
  }];

  const events = Core.stepSimulation(state, 1 / 60);
  assert.ok(events.some((e) => e.type === 'multiball'));
  assert.equal(state.balls.length, 2);
});

test('Flipper swing rebounds ball upward', () => {
  const state = Core.createGameState(1);
  state.status = 'playing';
  const f = state.flippers.left;
  Core.setFlipperPressed(state, 'left', true);

  state.balls = [{
    x: f.pivotX + 36,
    y: f.pivotY + 6,
    vx: 0,
    vy: 120,
    radius: Core.BALL_RADIUS,
    inPlunger: false,
    enteredPlayfield: true,
    stuckTimer: 0,
    trail: []
  }];

  let hit = false;
  for (let i = 0; i < 4; i++) {
    const evs = Core.stepSimulation(state, 1 / 60);
    if (evs.some((e) => e.type === 'flipperHit')) hit = true;
  }
  assert.ok(hit, 'Swinging flipper should register flipperHit');
  assert.ok(state.balls[0].vy < 0, 'Ball should rebound upward off active flipper');
});

test('Ball Save relaunches drained ball; final drain ends game cleanly', () => {
  const state = Core.createGameState(1);
  state.status = 'playing';
  state.ballSaveTimer = 5;
  state.balls = [{
    x: 207,
    y: 730,
    vx: 0,
    vy: 200,
    radius: Core.BALL_RADIUS,
    inPlunger: false,
    enteredPlayfield: true,
    stuckTimer: 0,
    trail: []
  }];

  const saveEvents = Core.stepSimulation(state, 1 / 60);
  assert.ok(saveEvents.some((e) => e.type === 'ballSave'));
  assert.equal(state.ballsRemaining, 3);
  assert.equal(state.balls[0].inPlunger, true);

  // Now drain with ballSave expired and 1 ball remaining
  state.ballSaveTimer = 0;
  state.ballsRemaining = 1;
  state.score = 6000;
  state.balls = [{
    x: 207,
    y: 730,
    vx: 0,
    vy: 200,
    radius: Core.BALL_RADIUS,
    inPlunger: false,
    enteredPlayfield: true,
    stuckTimer: 0,
    trail: []
  }];

  const endEvents = Core.stepSimulation(state, 1 / 60);
  assert.ok(endEvents.some((e) => e.type === 'won' && e.stars === 1));
  assert.equal(state.status, 'won');
});

test('Table nudge triggers TILT after 3 rapid nudges', () => {
  const state = Core.createGameState(1);
  state.status = 'playing';
  for (let i = 0; i < 3; i++) {
    state.nudgeCooldown = 0;
    Core.nudgeTable(state, 1);
  }
  assert.equal(state.tilted, true);
  assert.equal(Core.setFlipperPressed(state, 'left', true), false);
});

test('Save persistence and Private Browsing safety', () => {
  const store = {};
  const mockStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = v; }
  };

  let save = Core.loadSaveData(mockStorage);
  save = Core.recordLevelResult(save, 1, 9000, 2);
  Core.saveGameData(mockStorage, save);

  const reloaded = Core.loadSaveData(mockStorage);
  assert.equal(reloaded.levelStars[1], 2);
  assert.ok(reloaded.unlockedLevels.includes(2));

  const brokenStorage = {
    getItem() { throw new Error('Denied'); },
    setItem() { throw new Error('Denied'); }
  };
  assert.doesNotThrow(() => {
    const def = Core.loadSaveData(brokenStorage);
    assert.equal(def.version, 1);
    assert.equal(Core.saveGameData(brokenStorage, def), false);
  });
});

test('Responsive no-overlay compliance & RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/pinball-scripts/pinball.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/pinball-scripts/pinball.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(html.includes('rotate-overlay'), false, 'Must not contain blocking rotate-overlay');
  assert.equal(css.includes('rotate-overlay'), false, 'CSS must not contain blocking rotate-overlay');
  assert.ok(css.includes('100dvh'), 'CSS should use 100dvh dynamic viewport height');
  assert.ok(css.includes('safe-area-inset'), 'CSS should respect safe-area-insets');
  assert.ok(css.includes('@media (orientation: portrait)'), 'CSS should handle portrait layout');
  assert.ok(css.includes('@media (orientation: landscape)'), 'CSS should handle short landscape layout');

  assert.ok(indexHtml.includes('poster-pinball'), 'index.html should list Neon Pinball');
  assert.ok(indexHtml.includes('assets/pinball-scripts/pinball.html'), 'index.html should link to pinball.html');
  assert.ok(swJs.includes('/assets/pinball-'), 'sw.js should bypass cache for pinball assets');
});
