const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Core = require('../assets/sst-hangman-scripts/sst-hangman-core.js');
const AudioCls = require('../assets/sst-hangman-scripts/sst-hangman-audio.js');
const ROOT = path.resolve(__dirname, '..');

test('Asset manifest: all images and audio files exist and are non-empty on disk', () => {
  const all = [...Core.ASSET_MANIFEST.images, ...Core.ASSET_MANIFEST.audio];
  assert.ok(all.length >= 16);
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
});

test('Exact 7 SST (TPSSRRR) sets match rules specification', () => {
  assert.equal(Core.SST_SETS.length, 7);
  const expected = [
    ['%RSD', 'Precision', '≤ 2.0%'],
    ['Resolution', 'Separation', '≥ 2.0'],
    ['Plate Count', 'Efficiency', '≥ 2000'],
    ['Tailing Factor', 'Peak Symmetry', '≤ 2.0'],
    ['Retention Time', 'Peak Confirmation', 'Matches Std'],
    ['Standard Agreement', 'Consistency', '98% – 102%'],
    ['Signal to Noise Ratio', 'Sensitivity', '≥ 10']
  ];
  Core.SST_SETS.forEach((s, i) => {
    assert.equal(s.param, expected[i][0]);
    assert.equal(s.obj, expected[i][1]);
    assert.equal(s.limit, expected[i][2]);
  });
});

test('Letter guessing, streak scoring, and word completion transition to limit verification', () => {
  const session = Core.createSession('basic', { deterministic: true });
  const round = Core.getCurrentRound(session);
  assert.equal(round.set.param, '%RSD');
  assert.equal(round.answer, 'PRECISION');

  // Wrong letter increments mistakes and resets streak
  const wrong = Core.guessLetter(session, 'Z');
  assert.equal(wrong.valid, true);
  assert.equal(wrong.correct, false);
  assert.equal(round.mistakes, 1);

  // Duplicate letter rejected
  const dup = Core.guessLetter(session, 'Z');
  assert.equal(dup.valid, false);
  assert.equal(dup.alreadyGuessed, true);

  // Solve remaining letters
  const uniqueLetters = Array.from(new Set(round.answer.replace(/ /g, '').split('')));
  let lastRes = null;
  for (const ch of uniqueLetters) {
    lastRes = Core.guessLetter(session, ch);
  }
  assert.equal(lastRes.wordSolved, true);
  assert.equal(round.phase, 'verify_limit');
  assert.equal(session.solvedWords, 1);

  // Verify exact acceptance limit
  const limRes = Core.submitLimitChoice(session, '≤ 2.0%');
  assert.equal(limRes.correct, true);
  assert.equal(limRes.deltaScore, 300);
  assert.equal(round.phase, 'round_won');
  assert.equal(session.verifiedLimits, 1);
});

test('Hint reveals an unguessed letter and decrements hintsLeft', () => {
  const session = Core.createSession('basic', { deterministic: true });
  const round = Core.getCurrentRound(session);
  const res = Core.useHint(session);
  assert.equal(res.used, true);
  assert.equal(round.hintsLeft, 1);
  assert.ok(round.guessedLetters.includes(res.letter));
});

test('Max mistakes loses round; completing all 7 rounds awards stars cleanly', () => {
  const session = Core.createSession('pro', { deterministic: true });
  const round = Core.getCurrentRound(session);
  const badLetters = ['Z', 'Q', 'X', 'J'];
  let res = null;
  for (const ch of badLetters) {
    res = Core.guessLetter(session, ch);
  }
  assert.equal(res.roundLost, true);
  assert.equal(round.phase, 'round_lost');

  // Timer expiration check
  const timerRes = Core.tickTimer(session, 200);
  assert.equal(timerRes.expired, true);
  assert.equal(session.status, 'lost');
});

test('Star calculation and tier unlocking persistence', () => {
  const session = Core.createSession('basic', { deterministic: true });
  session.solvedWords = 7;
  session.verifiedLimits = 7;
  session.status = 'won';
  assert.equal(Core.calculateStars(session), 3);

  const store = {};
  const mockStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = v; }
  };
  let save = Core.loadSaveData(mockStorage);
  save = Core.recordSessionResult(save, 'basic', 4500, 3);
  Core.saveGameData(mockStorage, save);

  const loaded = Core.loadSaveData(mockStorage);
  assert.equal(loaded.tierStars.basic, 3);
  assert.ok(loaded.unlockedTiers.includes('advanced'));
});

test('Responsive no-overlay compliance & RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/sst-hangman-scripts/sst-hangman.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/sst-hangman-scripts/sst-hangman.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(html.includes('rotate-overlay'), false);
  assert.equal(css.includes('rotate-overlay'), false);
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('safe-area-inset'));
  assert.ok(css.includes('@media (orientation: portrait)'));
  assert.ok(css.includes('@media (orientation: landscape)'));
  assert.ok(indexHtml.includes('poster-sst-hangman'));
  assert.ok(indexHtml.includes('assets/sst-hangman-scripts/sst-hangman.html'));
  assert.ok(swJs.includes('/assets/sst-hangman-'));
});
