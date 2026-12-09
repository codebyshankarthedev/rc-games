const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Core = require('../assets/moisture-monster-scripts/moisture-monster-core.js');
const AudioCls = require('../assets/moisture-monster-scripts/moisture-monster-audio.js');
const ROOT = path.resolve(__dirname, '..');

test('Asset manifest: all Moisture Monster images, audio files, and rules .md exist on disk', () => {
  const all = [...Core.ASSET_MANIFEST.images, ...Core.ASSET_MANIFEST.audio];
  assert.ok(all.length >= 19);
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

  const rulesPath = path.join(ROOT, 'assets/moisture-monster-scripts/moisture-monster-rules.md');
  assert.ok(fs.existsSync(rulesPath));
  assert.ok(fs.readFileSync(rulesPath, 'utf8').includes('6.0 seconds'));
});

test('28 filtered hygroscopic questions have valid 2-choice answers', () => {
  assert.equal(Core.DEFAULT_QUESTIONS.length, 28);
  assert.equal(Core.TOTAL_QUESTIONS, 10);
  assert.equal(Core.QUESTION_TIME_LIMIT, 6.0);
  for (const q of Core.DEFAULT_QUESTIONS) {
    assert.ok(q.question.length > 5);
    assert.ok(q.choices.A && q.choices.B);
    assert.ok(['A', 'B', 'C', 'D'].includes(q.answer));
    assert.ok(q.choices[q.answer], `Missing answer option ${q.answer} for Q${q.id}`);
  }
  const det = Core.createSession({ deterministic: true });
  assert.equal(det.questions.length, 10);
  for (const q of det.questions) {
    assert.ok(q.choices.A && q.choices.B);
    assert.equal(q.choices.C, '');
    assert.equal(q.choices.D, '');
    assert.ok(['A', 'B'].includes(q.answer));
  }
});

test('Correct answer within 6s seals bottle with lid and advances; timeout/wrong contaminates', () => {
  const s = Core.createSession();
  assert.equal(s.bottleState, 'open');
  assert.equal(s.timeLeft, 6.0);

  // Tick 1.5s then answer Q1 correctly
  const t1 = Core.tickTimer(s, 1.5);
  assert.equal(t1.expired, false);
  const q1 = Core.getCurrentQuestion(s);
  const res1 = Core.submitAnswer(s, q1.answer);
  assert.equal(res1.valid, true);
  assert.equal(res1.correct, true);
  assert.equal(s.bottleState, 'sealed');
  assert.equal(s.correctCount, 1);
  assert.ok(s.score > 100);

  // Advance to Q2 and let 6s timer expire -> contaminated
  const adv2 = Core.nextQuestion(s);
  assert.equal(adv2.finished, false);
  assert.equal(s.bottleState, 'open');
  assert.equal(s.timeLeft, 6.0);

  const t2mid = Core.tickTimer(s, 4.1);
  assert.equal(t2mid.expired, false);
  const t2 = Core.tickTimer(s, 2.0);
  assert.equal(t2.expired, true);
  assert.equal(s.bottleState, 'contaminated');
  assert.equal(s.contaminatedCount, 1);
  assert.equal(s.streak, 0);

  // Advance through remaining 8 questions and finish run
  for (let i = 2; i < 10; i++) {
    const adv = Core.nextQuestion(s);
    assert.equal(adv.finished, false);
    const q = Core.getCurrentQuestion(s);
    Core.submitAnswer(s, q.answer);
  }
  const end = Core.nextQuestion(s);
  assert.equal(end.finished, true);
  assert.equal(s.status, 'finished');
  assert.equal(s.results.length, 10);
  assert.equal(Core.calculateStars(s), 3);
});

test('Star calculation and Private Browsing-safe persistence', () => {
  const store = {};
  const mockStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = v; }
  };

  const s = Core.createSession();
  s.correctCount = 9;
  s.score = 1650;
  let save = Core.loadSaveData(mockStorage);
  save = Core.recordRunResult(save, s);
  Core.saveGameData(mockStorage, save);

  const reloaded = Core.loadSaveData(mockStorage);
  assert.equal(reloaded.bestStars, 3);
  assert.equal(reloaded.bestScore, 1650);
  assert.equal(reloaded.gamesPlayed, 1);

  const throwingStorage = {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); }
  };
  assert.equal(Core.loadSaveData(throwingStorage).bestScore, 0);
  assert.equal(Core.saveGameData(throwingStorage, reloaded), false);
});

test('Responsive zero-overlay compliance & RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/moisture-monster-scripts/moisture-monster.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/moisture-monster-scripts/moisture-monster.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.ok(html.includes('rotate-overlay'));
  assert.ok(html.includes('Rotate to Portrait'));
  assert.ok(css.includes('rotate-overlay'));
  assert.ok(css.includes('@media (orientation: landscape) and (max-height: 500px)'));
  assert.equal(html.includes('screen-briefing'), false);
  assert.equal(html.includes('timer-strip'), false);
  assert.equal(html.includes('hud-score'), false);
  assert.equal(html.includes('btn-pause'), false);
  assert.equal(html.includes('modal-backdrop'), false);
  assert.ok(html.includes('btn-global-close'));
  assert.ok(html.includes('green-smoke-fx'));
  assert.ok(css.includes('greenSmokeBillow'));
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('safe-area-inset'));
  const gIdx = indexHtml.indexOf('class="game-gallery"');
  assert.ok(indexHtml.indexOf('poster-moisture-monster', gIdx) < indexHtml.indexOf('poster-orbital-slingshot', gIdx));
  assert.ok(indexHtml.includes('assets/moisture-monster-scripts/moisture-monster.html'));
  assert.ok(swJs.includes('/assets/moisture-monster-'));
});

test('Level 1 base state & Level 2 v2 progression on 10/10 streak', () => {
  const s1 = Core.createSession({ level: 1, deterministic: true });
  assert.equal(s1.level, 1);
  for (let i = 0; i < 10; i++) {
    const q = Core.getCurrentQuestion(s1);
    Core.submitAnswer(s1, q.answer);
    Core.nextQuestion(s1);
  }
  assert.equal(s1.correctCount, 10);
  assert.equal(s1.contaminatedCount, 0);
  assert.equal(Core.getNextLevel(s1), 2);

  // One wrong answer breaks streak and prevents Level 2 unlock
  const sFail = Core.createSession({ level: 1, deterministic: true });
  const q1 = Core.getCurrentQuestion(sFail);
  Core.submitAnswer(sFail, q1.answer === 'A' ? 'B' : 'A');
  assert.equal(sFail.streak, 0);
  assert.equal(Core.getNextLevel(sFail), 1);

  const s2 = Core.createSession({ level: 2, deterministic: true });
  assert.equal(s2.level, 2);

  const html = fs.readFileSync(path.join(ROOT, 'assets/moisture-monster-scripts/moisture-monster.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/moisture-monster-scripts/moisture-monster.css'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'assets/moisture-monster-scripts/moisture-monster.js'), 'utf8');
  assert.ok(html.includes('pedestal-base'));
  assert.ok(html.includes('level-pill'));
  assert.ok(css.includes('.scene-frame.level-2'));
  assert.ok(js.includes('mm-base-blue.webp'));
  assert.ok(js.includes('mm-base-green.webp'));
  assert.ok(js.includes('mm-base-red.webp'));
  assert.ok(js.includes('mm-v2-normal-jar.webp'));
  assert.ok(js.includes('STREAK BROKEN! RESTARTING LEVEL'));
});
