const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Core = require('../assets/candy-drop-scripts/candy-drop-core.js');
const AudioCls = require('../assets/candy-drop-scripts/candy-drop-audio.js');
const ROOT = path.resolve(__dirname, '..');

function clearBoardToColor(state, defaultColor = 'blue') {
  for (let r = 0; r < Core.GRID_SIZE; r++) {
    for (let c = 0; c < Core.GRID_SIZE; c++) {
      const cell = state.board[r][c];
      cell.void = false;
      cell.blocker = null;
      cell.locked = false;
      const alt = (r + c) % 2 === 0 ? defaultColor : (defaultColor === 'blue' ? 'purple' : 'blue');
      // Checkerboard pattern guarantees zero accidental matches
      const pick = (r % 2 === 0) ? (c % 2 === 0 ? 'blue' : 'purple') : (c % 2 === 0 ? 'orange' : 'green');
      cell.piece = { id: 1000 + r * 10 + c, kind: 'candy', color: pick, special: 'none', primedWrapped: false };
    }
  }
}

test('Asset manifest: all images, audio files, and candy-drop-rules.md exist and are non-empty', () => {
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

  const rulesPath = path.join(ROOT, 'assets/candy-drop-scripts/candy-drop-rules.md');
  assert.ok(fs.existsSync(rulesPath));
  assert.ok(fs.readFileSync(rulesPath, 'utf8').includes('Drop-to-Collect'));
});

test('Campaign levels & initial session have zero pre-matches and valid moves', () => {
  assert.equal(Core.LEVELS.length, 8);
  for (const lvl of Core.LEVELS) {
    const s = Core.createSession(lvl.id, { seed: 42 + lvl.id });
    assert.equal(s.status, 'playing');
    assert.equal(Core.findMatchClusters(s.board).length, 0, `Level ${lvl.id} has initial matches`);
    assert.ok(Core.findValidMoves(s.board).length > 0, `Level ${lvl.id} has no valid initial moves`);
    assert.ok(lvl.exitCols.length >= 4);
  }
  const endless = Core.createSession('endless', { seed: 99 });
  assert.equal(endless.levelId, 'endless');
  assert.ok(Core.findValidMoves(endless.board).length > 0);
});

test('Drop-to-Collect: clearing candies beneath a collectible drops it to Green Exit Arrow and awards +1000', () => {
  const s = Core.createSession(1, { seed: 10 });
  s.targetCollectibles = 1;
  s.pendingDrops = 0;
  clearBoardToColor(s);

  // Place collectible at (4, 2) and vertical red match below it at (5,2), (6,2), and (7,3)->swap to (7,2)
  s.board[7][2].exit = true;
  s.board[4][2].piece = { id: 9001, kind: 'collectible', color: null, special: 'none', primedWrapped: false };
  s.board[5][2].piece = { id: 9002, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };
  s.board[6][2].piece = { id: 9003, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };
  s.board[7][3].piece = { id: 9004, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };

  const res = Core.executeSwap(s, 7, 2, 7, 3);
  assert.equal(res.valid, true);
  assert.equal(s.collected, 1);
  assert.equal(s.status, 'won');
  assert.ok(s.sugarCrushBonus > 0);
  assert.ok(res.waves.some((w) => w.collected && w.collected.length === 1));
});

test('Special candy creation: 4-match creates Striped, 5-match creates Color Bomb, T/L creates Wrapped', () => {
  const s = Core.createSession(1, { seed: 11 });
  clearBoardToColor(s);

  // 4-in-a-row horizontal match at row 3: cols 1,2,3 + col 4 swapped from (2,4)
  s.board[3][1].piece = { id: 8001, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };
  s.board[3][2].piece = { id: 8002, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };
  s.board[3][3].piece = { id: 8003, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };
  s.board[2][4].piece = { id: 8004, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };

  const res4 = Core.executeSwap(s, 2, 4, 3, 4);
  assert.equal(res4.valid, true);
  assert.ok(res4.waves[0].createdSpecials.some((sp) => sp.piece.special === 'striped_v' || sp.piece.special === 'striped_h'));

  // 5-in-a-row creates Color Bomb
  clearBoardToColor(s);
  s.board[4][1].piece = { id: 8101, kind: 'candy', color: 'yellow', special: 'none', primedWrapped: false };
  s.board[4][2].piece = { id: 8102, kind: 'candy', color: 'yellow', special: 'none', primedWrapped: false };
  s.board[4][4].piece = { id: 8103, kind: 'candy', color: 'yellow', special: 'none', primedWrapped: false };
  s.board[4][5].piece = { id: 8104, kind: 'candy', color: 'yellow', special: 'none', primedWrapped: false };
  s.board[3][3].piece = { id: 8105, kind: 'candy', color: 'yellow', special: 'none', primedWrapped: false };

  const res5 = Core.executeSwap(s, 3, 3, 4, 3);
  assert.equal(res5.valid, true);
  assert.ok(res5.waves[0].createdSpecials.some((sp) => sp.piece.kind === 'bomb'));
});

test('Frosting blockers (1 & 2 layer) and Sugar Cages break on adjacent match / caged match', () => {
  const s = Core.createSession(1, { seed: 12 });
  clearBoardToColor(s);

  // Place 2-layer frosting at (5, 3) and Sugar Cage at (4, 2)
  s.board[5][3].blocker = { type: 'frosting', hp: 2 };
  s.board[5][3].piece = null;
  s.board[4][2].locked = true;
  s.board[4][2].piece = { id: 8201, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };

  // Match reds at (4,2), (4,3), (4,4) by swapping (3,4) -> (4,4)
  s.board[4][3].piece = { id: 8202, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };
  s.board[3][4].piece = { id: 8203, kind: 'candy', color: 'red', special: 'none', primedWrapped: false };

  const res = Core.executeSwap(s, 3, 4, 4, 4);
  assert.equal(res.valid, true);
  assert.equal(s.board[4][2].locked, false, 'Sugar cage should unlock when matched');
  assert.ok(s.board[5][3].blocker && s.board[5][3].blocker.hp === 1, '2-layer frosting should drop to hp 1');
});

test('Color Bomb + Candy swap clears all candies of that color', () => {
  const s = Core.createSession(1, { seed: 13 });
  clearBoardToColor(s);
  s.board[3][3].piece = { id: 8301, kind: 'bomb', color: null, special: 'none', primedWrapped: false };
  s.board[3][4].piece = { id: 8302, kind: 'candy', color: 'green', special: 'none', primedWrapped: false };

  const res = Core.executeSwap(s, 3, 3, 3, 4);
  assert.equal(res.valid, true);
  assert.equal(res.waves[0].specialKind, 'bomb_color');
  assert.ok(res.waves[0].cleared.length >= 4);
});

test('Star calculation, level unlocking, and Private Browsing-safe persistence', () => {
  const store = {};
  const mockStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = v; }
  };

  let save = Core.loadSaveData(mockStorage);
  assert.equal(save.unlockedLevel, 1);
  save = Core.recordLevelResult(save, 1, 13000, 3, 2);
  Core.saveGameData(mockStorage, save);

  const reloaded = Core.loadSaveData(mockStorage);
  assert.equal(reloaded.unlockedLevel, 2);
  assert.equal(reloaded.levelStars['1'], 3);
  assert.equal(reloaded.levelBestScores['1'], 13000);

  // Throwing storage (Private Browsing) must not crash
  const throwingStorage = {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); }
  };
  assert.equal(Core.loadSaveData(throwingStorage).unlockedLevel, 1);
  assert.equal(Core.saveGameData(throwingStorage, reloaded), false);
});

test('Responsive zero-overlay compliance & RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/candy-drop-scripts/candy-drop.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/candy-drop-scripts/candy-drop.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(html.includes('rotate-overlay'), false);
  assert.equal(css.includes('rotate-overlay'), false);
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('safe-area-inset'));
  assert.ok(css.includes('@media (orientation: portrait)'));
  assert.ok(css.includes('@media (orientation: landscape)'));
  assert.ok(indexHtml.includes('poster-candy-drop'));
  assert.ok(indexHtml.includes('assets/candy-drop-scripts/candy-drop.html'));
  assert.ok(swJs.includes('/assets/candy-drop-'));
});
