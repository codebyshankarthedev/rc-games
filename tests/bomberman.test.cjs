const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Core = require('../assets/bomberman-scripts/bomberman-core.js');
const AudioCls = require('../assets/bomberman-scripts/bomberman-audio.js');
const ROOT = path.resolve(__dirname, '..');

test('Asset manifest: all images, audio files, and bomberman-rules.md exist and are non-empty', () => {
  const all = [...Core.ASSET_MANIFEST.images, ...Core.ASSET_MANIFEST.audio];
  assert.ok(all.length >= 18);
  for (const rel of all) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing asset: ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `Empty asset: ${rel}`);
  }

  const audioMgr = new AudioCls();
  for (const k of Object.keys(audioMgr.sfxTracks)) {
    assert.ok(fs.existsSync(path.join(ROOT, audioMgr.sfxTracks[k])), `Missing SFX: ${k}`);
  }
  for (const k of Object.keys(audioMgr.bgmTracks)) {
    assert.ok(fs.existsSync(path.join(ROOT, audioMgr.bgmTracks[k])), `Missing BGM: ${k}`);
  }

  const rulesPath = path.join(ROOT, 'assets/bomberman-scripts/bomberman-rules.md');
  assert.ok(fs.existsSync(rulesPath));
  assert.ok(fs.readFileSync(rulesPath, 'utf8').includes('Remote Detonator'));
});

test('Maze generation keeps safe spawn zone clear and hides Exit Door + Power-Up under bricks', () => {
  assert.equal(Core.STAGES.length, 8);
  for (const st of Core.STAGES) {
    const s = Core.createSession(st.id, { seed: 100 + st.id });
    assert.equal(s.grid[1][1], Core.TILE.EMPTY);
    assert.equal(s.grid[1][2], Core.TILE.EMPTY);
    assert.equal(s.grid[2][1], Core.TILE.EMPTY);
    assert.equal(s.grid[s.exitDoor.r][s.exitDoor.c], Core.TILE.BRICK);
    assert.equal(s.grid[s.hiddenPowerup.r][s.hiddenPowerup.c], Core.TILE.BRICK);
    assert.equal(s.exitDoor.revealed, false);
    assert.equal(s.hiddenPowerup.revealed, false);
  }
});

test('Bomb placement, fuse countdown, brick destruction, and chain-reaction detonation work cleanly', () => {
  const s = Core.createSession(1, { seed: 7 });
  // Place brick at (1, 3) and second bomb at (1, 2)
  s.grid[1][2] = Core.TILE.EMPTY;
  s.grid[1][3] = Core.TILE.BRICK;
  s.player.maxBombs = 2;
  s.player.fireRange = 2;
  s.player.invulnTimer = 0;

  // Drop bomb 1 at (1,1)
  s.player.x = 1.5;
  s.player.y = 1.5;
  const b1 = Core.placeBomb(s);
  assert.ok(b1);

  // Move to (1,2) and drop bomb 2
  s.player.x = 2.5;
  s.player.y = 1.5;
  const b2 = Core.placeBomb(s);
  assert.ok(b2);
  assert.equal(s.bombs.length, 2);

  // Move player away to (3,1) so safe
  s.player.x = 1.5;
  s.player.y = 3.5;

  // Trigger bomb 1: should chain-detonate bomb 2 and shatter brick at (1,3)
  Core.detonateBombAt(s, 0);
  assert.equal(s.bombs.length, 0);
  assert.equal(s.grid[1][3], Core.TILE.EMPTY);
  assert.ok(s.flames.some((fl) => fl.r === 1 && fl.c === 3));
});

test('Remote Detonator holds bombs until detonateRemote(), and Flame Pass prevents self-damage', () => {
  const s = Core.createSession(3, { seed: 19 });
  s.player.detonator = true;
  s.player.flamePass = true;
  s.player.invulnTimer = 0;
  s.player.x = 1.5;
  s.player.y = 1.5;

  const b = Core.placeBomb(s);
  assert.equal(b.remote, true);

  // Advance 5 seconds without detonating — remote bomb must remain active
  for (let i = 0; i < 100; i++) Core.step(s, 0.05, { x: 0, y: 0 });
  assert.equal(s.bombs.length, 1);

  // Trigger remote detonation while standing on bomb with Flame Pass
  const det = Core.detonateRemote(s);
  assert.equal(det, true);
  assert.equal(s.bombs.length, 0);
  Core.step(s, 0.02, { x: 0, y: 0 });
  assert.equal(s.player.lives, 3, 'Flame Pass should protect player from own blast');
});

test('Power-up pickup, penalty spawn on exposed door blast, and Stage Clear via Exit Door', () => {
  const s = Core.createSession(1, { seed: 22 });
  s.player.invulnTimer = 0;

  // Reveal powerup and collect it
  s.grid[s.hiddenPowerup.r][s.hiddenPowerup.c] = Core.TILE.EMPTY;
  s.hiddenPowerup.revealed = true;
  s.player.x = s.hiddenPowerup.c + 0.5;
  s.player.y = s.hiddenPowerup.r + 0.5;
  Core.step(s, 0.02, { x: 0, y: 0 });
  assert.equal(s.hiddenPowerup.collected, true);
  assert.equal(s.player.fireRange, 2, 'Stage 1 Fire Up should increase range to 2');

  // Reveal Exit Door with grace=0 and detonate a bomb on it -> penalty enemies spawn
  s.grid[s.exitDoor.r][s.exitDoor.c] = Core.TILE.EMPTY;
  s.exitDoor.revealed = true;
  s.exitDoor.grace = 0;
  const beforeCount = s.enemies.length;
  s.bombs.push({ id: 999, r: s.exitDoor.r, c: s.exitDoor.c, range: 1, fuse: 0.1, remote: false, graceForPlayer: false });
  Core.detonateBombAt(s, s.bombs.length - 1);
  assert.ok(s.enemies.length > beforeCount, 'Blasting revealed exit door should spawn penalty enemies');

  // Clear all enemies and step onto Exit Door -> Stage Won
  s.enemies = [];
  s.flames = [];
  s.player.x = s.exitDoor.c + 0.5;
  s.player.y = s.exitDoor.r + 0.5;
  Core.step(s, 0.02, { x: 0, y: 0 });
  assert.equal(s.status, 'won');
});

test('Timer expiration spawns Pontan swarm', () => {
  const s = Core.createSession(1, { seed: 33 });
  s.timeLeft = 0.02;
  Core.step(s, 0.05, { x: 0, y: 0 });
  assert.equal(s.pontanSpawned, true);
  assert.ok(s.enemies.some((e) => e.type === 'pontan'));
});

test('Star calculation, stage unlocking, and Private Browsing-safe persistence', () => {
  const store = {};
  const mockStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = v; }
  };

  let save = Core.loadSaveData(mockStorage);
  assert.equal(save.unlockedStage, 1);
  save = Core.recordStageResult(save, 1, 2600, 3, 3);
  Core.saveGameData(mockStorage, save);

  const reloaded = Core.loadSaveData(mockStorage);
  assert.equal(reloaded.unlockedStage, 2);
  assert.equal(reloaded.stageStars['1'], 3);
  assert.equal(reloaded.stageBestScores['1'], 2600);

  const throwingStorage = {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); }
  };
  assert.equal(Core.loadSaveData(throwingStorage).unlockedStage, 1);
  assert.equal(Core.saveGameData(throwingStorage, reloaded), false);
});

test('Responsive zero-overlay compliance & RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/bomberman-scripts/bomberman.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/bomberman-scripts/bomberman.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(html.includes('rotate-overlay'), false);
  assert.equal(css.includes('rotate-overlay'), false);
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('safe-area-inset'));
  assert.ok(css.includes('@media (orientation: portrait)'));
  assert.ok(css.includes('@media (orientation: landscape)'));
  assert.ok(indexHtml.includes('poster-bomberman'));
  assert.ok(indexHtml.includes('assets/bomberman-scripts/bomberman.html'));
  assert.ok(swJs.includes('/assets/bomberman-'));
});
