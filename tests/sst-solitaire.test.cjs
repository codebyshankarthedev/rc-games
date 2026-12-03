const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const core = require('../assets/sst-solitaire-scripts/sst-solitaire-core.js');
const ROOT_DIR = path.resolve(__dirname, '..');

test('Asset manifest: all referenced images and audio files exist on disk', () => {
  const allAssets = [...core.ASSET_MANIFEST.images, ...core.ASSET_MANIFEST.audio];
  assert.ok(allAssets.length > 0);
  for (const rel of allAssets) {
    const fullPath = path.join(ROOT_DIR, rel);
    assert.ok(fs.existsSync(fullPath), `Missing asset on disk: ${rel}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 0, `Empty asset file: ${rel}`);
  }
});

test('Deck construction: Basic has 28 cards (2x7x2) and Advanced/Pro have 42 cards (2x7x3)', () => {
  const basicDeck = core.buildDeck('basic');
  const advDeck = core.buildDeck('advanced');
  const proDeck = core.buildDeck('pro');

  assert.equal(basicDeck.length, 28);
  assert.equal(advDeck.length, 42);
  assert.equal(proDeck.length, 42);

  // Verify 7 unique SST sets and balanced counts
  const counts = {};
  for (const card of advDeck) {
    counts[card.setId] = (counts[card.setId] || 0) + 1;
  }
  assert.equal(Object.keys(counts).length, 7);
  for (const setId of Object.keys(counts)) {
    assert.equal(counts[setId], 6); // 2 sets * 3 roles
  }
});

test('Initial deal layout & face-up top cards match level configs', () => {
  const basic = core.createGameState('basic');
  assert.equal(basic.columns.length, 5);
  assert.equal(basic.holdingSlots.length, 2);
  assert.equal(basic.dealPile.length, 10);
  assert.equal(basic.timeLeftSec, 180);
  basic.columns.forEach((col, i) => {
    assert.equal(col.length, core.LEVEL_CONFIGS.basic.initialColSizes[i]);
    col.forEach((c, idx) => {
      assert.equal(c.faceUp, idx === col.length - 1);
    });
  });

  const pro = core.createGameState('pro');
  assert.equal(pro.columns.length, 5);
  assert.equal(pro.holdingSlots.length, 0);
  assert.equal(pro.dealPile.length, 20);
});

test('Basic matching, auto-flip, wrong-match penalty, and win detection', () => {
  const state = core.createGameState('basic', { skipMatchGuarantee: true });
  state.dealPile = [];
  state.columns = [
    [
      { id: 'hidden-1', setId: 'res', role: 'param', label: 'Resolution', setName: 'Resolution', faceUp: false, linkId: null },
      { id: 'rsd-p-1', setId: 'rsd', role: 'param', label: '%RSD', setName: '%RSD', faceUp: true, linkId: null },
    ],
    [
      { id: 'rsd-o-1', setId: 'rsd', role: 'obj', label: 'Precision', setName: '%RSD', faceUp: true, linkId: null },
    ],
    [
      { id: 'res-o-1', setId: 'res', role: 'obj', label: 'Separation', setName: 'Resolution', faceUp: true, linkId: null },
    ],
    [],
    [],
  ];

  // Wrong match: %RSD onto Separation (-5s)
  const wrongRes = core.applyMove(state, { type: 'col', index: 0 }, { type: 'col', index: 2 });
  assert.equal(wrongRes.ok, false);
  assert.equal(wrongRes.kind, 'wrong_match');
  assert.equal(wrongRes.penaltySec, 5);
  assert.equal(state.timeLeftSec, 175);
  assert.equal(state.mistakes, 1);

  // Correct match: Precision onto %RSD -> clears pair & flips hidden-1
  const clearRes = core.applyMove(state, { type: 'col', index: 1 }, { type: 'col', index: 0 });
  assert.equal(clearRes.ok, true);
  assert.equal(clearRes.kind, 'clear');
  assert.equal(clearRes.setId, 'rsd');
  assert.equal(clearRes.flippedCards.length, 1);
  assert.equal(state.columns[0][0].faceUp, true);
  assert.equal(state.collected.rsd, 1);
  assert.equal(state.clearedSets, 1);
  assert.equal(core.canUndo(state), false); // Undo stack cleared on clearing move
});

test('Advanced 3-card chain: 2-card mini-stack links, moves as unit, and clears on 3rd card', () => {
  const state = core.createGameState('advanced', { skipMatchGuarantee: true });
  state.dealPile = [];
  state.columns = [
    [{ id: 'p', setId: 'plate', role: 'param', label: 'Plate Count', setName: 'Plate Count', faceUp: true, linkId: null }],
    [{ id: 'o', setId: 'plate', role: 'obj', label: 'Efficiency', setName: 'Plate Count', faceUp: true, linkId: null }],
    [{ id: 'l', setId: 'plate', role: 'limit', label: '≥ 2000', setName: 'Plate Count', faceUp: true, linkId: null }],
    [],
    [],
  ];

  // Link Param + Obj
  const linkRes = core.applyMove(state, { type: 'col', index: 1 }, { type: 'col', index: 0 });
  assert.equal(linkRes.ok, true);
  assert.equal(linkRes.kind, 'link');
  assert.equal(state.columns[0].length, 2);
  assert.ok(state.columns[0][0].linkId);
  assert.equal(state.columns[0][0].linkId, state.columns[0][1].linkId);

  // Move linked mini-stack to empty column 3
  const parkRes = core.applyMove(state, { type: 'col', index: 0 }, { type: 'col', index: 3 });
  assert.equal(parkRes.ok, true);
  assert.equal(parkRes.kind, 'park');
  assert.equal(state.columns[3].length, 2);

  // Cannot park 2-card mini-stack into single holding slot
  const badSlotRes = core.applyMove(state, { type: 'col', index: 3 }, { type: 'slot', index: 0 });
  assert.equal(badSlotRes.ok, false);
  assert.equal(badSlotRes.kind, 'slot_multi_card');

  // Drop 3rd card onto mini-stack -> clears full chain
  const clearRes = core.applyMove(state, { type: 'col', index: 2 }, { type: 'col', index: 3 });
  assert.equal(clearRes.ok, true);
  assert.equal(clearRes.kind, 'clear');
  assert.equal(clearRes.clearedCards.length, 3);
  assert.equal(state.clearedSets, 1);
  assert.equal(state.collected.plate, 1);
});

test('Pro mode: instant fail on 1st mistake', () => {
  const state = core.createGameState('pro', { skipMatchGuarantee: true });
  state.columns = [
    [{ id: 'a', setId: 'tail', role: 'param', label: 'Tailing Factor', setName: 'Tailing Factor', faceUp: true, linkId: null }],
    [{ id: 'b', setId: 'snr', role: 'obj', label: 'Sensitivity', setName: 'Signal to Noise Ratio', faceUp: true, linkId: null }],
    [],
    [],
    [],
  ];

  const failRes = core.applyMove(state, { type: 'col', index: 0 }, { type: 'col', index: 1 });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.kind, 'pro_fail');
  assert.equal(state.status, 'failed');
});

test('Undo restores parking, linking, and dealing moves cleanly', () => {
  const state = core.createGameState('basic', { skipMatchGuarantee: true });
  state.columns = [
    [
      { id: 'h1', setId: 'rt', role: 'param', label: 'Retention Time', setName: 'Retention Time', faceUp: false, linkId: null },
      { id: 'c1', setId: 'rsd', role: 'param', label: '%RSD', setName: '%RSD', faceUp: true, linkId: null },
    ],
    [],
    [],
    [],
    [],
  ];
  state.dealPile = [
    { id: 'd1', setId: 'res', role: 'param', label: 'Resolution', setName: 'Resolution', faceUp: false, linkId: null },
    { id: 'd2', setId: 'res', role: 'obj', label: 'Separation', setName: 'Resolution', faceUp: false, linkId: null },
  ];

  // Park card to holding slot 0 -> flips h1
  core.applyMove(state, { type: 'col', index: 0 }, { type: 'slot', index: 0 });
  assert.equal(state.columns[0][0].faceUp, true);
  assert.equal(state.holdingSlots[0].id, 'c1');

  // Undo park -> h1 goes back face-down, c1 back on col 0
  const u1 = core.undoMove(state);
  assert.equal(u1.ok, true);
  assert.equal(state.holdingSlots[0], null);
  assert.equal(state.columns[0].length, 2);
  assert.equal(state.columns[0][0].faceUp, false);

  // Deal -> Undo deal
  const dealRes = core.dealFromPile(state);
  assert.equal(dealRes.ok, true);
  assert.equal(state.dealPile.length, 0);
  const u2 = core.undoMove(state);
  assert.equal(u2.ok, true);
  assert.equal(state.dealPile.length, 2);
});

test('Deadlock detection and hint finder edge cases', () => {
  const state = core.createGameState('pro', { skipMatchGuarantee: true });
  state.dealPile = [];
  state.columns = [
    [{ id: '1', setId: 'rsd', role: 'param', label: '%RSD', setName: '%RSD', faceUp: true, linkId: null }],
    [{ id: '2', setId: 'res', role: 'param', label: 'Resolution', setName: 'Resolution', faceUp: true, linkId: null }],
    [{ id: '3', setId: 'plate', role: 'param', label: 'Plate Count', setName: 'Plate Count', faceUp: true, linkId: null }],
    [{ id: '4', setId: 'tail', role: 'param', label: 'Tailing Factor', setName: 'Tailing Factor', faceUp: true, linkId: null }],
    [{ id: '5', setId: 'rt', role: 'param', label: 'Retention Time', setName: 'Retention Time', faceUp: true, linkId: null }],
  ];
  assert.equal(core.isDeadlocked(state), true);
  assert.equal(core.findHintMove(state), null);

  // Give col 4 a matching objective on col 0 -> no longer deadlocked and hint finds it
  state.columns[4] = [{ id: '6', setId: 'rsd', role: 'obj', label: 'Precision', setName: '%RSD', faceUp: true, linkId: null }];
  assert.equal(core.isDeadlocked(state), false);
  const hint = core.findHintMove(state);
  assert.equal(hint.kind, 'link');
});

test('Progression unlocks and Pro daily star cap resets on new calendar date', () => {
  let p = core.createDefaultProgress('2026-12-02');

  // Win Basic 3 times -> pages 7, 7, 8 & unlocks Advanced
  let r = core.recordWin(p, 'basic', '2026-12-02');
  assert.equal(r.resultPage, 7);
  assert.equal(r.progress.basicStars, 1);
  assert.equal(r.progress.advancedUnlocked, false);

  r = core.recordWin(r.progress, 'basic', '2026-12-02');
  assert.equal(r.resultPage, 7);

  r = core.recordWin(r.progress, 'basic', '2026-12-02');
  assert.equal(r.resultPage, 8);
  assert.equal(r.newlyUnlocked, 'advanced');
  assert.equal(r.progress.advancedUnlocked, true);

  // Win Advanced 3 times -> pages 11, 11, 12 & unlocks Pro
  r = core.recordWin(r.progress, 'advanced', '2026-12-02');
  assert.equal(r.resultPage, 11);
  r = core.recordWin(r.progress, 'advanced', '2026-12-02');
  assert.equal(r.resultPage, 11);
  r = core.recordWin(r.progress, 'advanced', '2026-12-02');
  assert.equal(r.resultPage, 12);
  assert.equal(r.newlyUnlocked, 'pro');
  assert.equal(r.progress.proUnlocked, true);

  // Win Pro 10 times -> pages 15 (1..9), 16 (10th)
  p = r.progress;
  for (let i = 1; i <= 9; i++) {
    r = core.recordWin(p, 'pro', '2026-12-02');
    assert.equal(r.resultPage, 15);
    assert.equal(r.progress.proDailyStars, i);
    p = r.progress;
  }
  r = core.recordWin(p, 'pro', '2026-12-02');
  assert.equal(r.resultPage, 16);
  assert.equal(r.progress.proDailyStars, 10);

  // 11th win same day stays 10/10 and shows Page 16
  r = core.recordWin(r.progress, 'pro', '2026-12-02');
  assert.equal(r.resultPage, 16);
  assert.equal(r.starAwarded, false);
  assert.equal(r.progress.proDailyStars, 10);

  // Next day resets proDailyStars to 0 while keeping Pro unlocked!
  const nextDay = core.normalizeProgress(r.progress, '2026-12-03');
  assert.equal(nextDay.proUnlocked, true);
  assert.equal(nextDay.advancedUnlocked, true);
  assert.equal(nextDay.proDailyStars, 0);
});
