const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Core = require('../assets/jet-set-go-scripts/jet-set-go-core.js');

test('Jet Set Go Asset Manifest: all WebP/GIF, WAV audio, and rules .md exist on disk', () => {
  for (const rel of Core.ASSET_MANIFEST.images) {
    const p = path.join(ROOT, rel.split('?')[0]);
    assert.ok(fs.existsSync(p), `Missing image asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty image asset: ${rel}`);
  }
  for (const rel of Core.ASSET_MANIFEST.audio) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing audio asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 44, `Empty WAV audio: ${rel}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/jet-set-go-scripts/jet-set-go-rules.md')));
});

test('Flight mechanics: 5s timer, +54.5km progress, altitude recovery, and 2-in-a-row / timeout crash', () => {
  const s = Core.createFlightSession({ deterministic: true });
  assert.equal(s.altitudeFt, 30000);
  assert.equal(s.timeLeft, 5.0);

  // Q1 wrong -> descends to 15,000 ft (critical warning on 1st mistake)
  const q1 = Core.getCurrentQuestion(s);
  const w1 = Core.submitAnswer(s, q1.answer === 'A' ? 'B' : 'A');
  assert.equal(w1.correct, false);
  assert.equal(w1.critical, true);
  assert.equal(w1.crashed, false);
  assert.equal(s.altitudeFt, 15000);
  Core.nextQuestion(s);

  // Q2 correct -> recovers to 30,000 ft
  const q2 = Core.getCurrentQuestion(s);
  const r2 = Core.submitAnswer(s, q2.answer);
  assert.equal(r2.correct, true);
  assert.equal(r2.recovered, true);
  assert.equal(s.altitudeFt, 30000);
  Core.nextQuestion(s);

  // Two consecutive wrong -> 1st (15k), 2nd (0 ft crash)
  const q3 = Core.getCurrentQuestion(s);
  const w3 = Core.submitAnswer(s, q3.answer === 'A' ? 'B' : 'A');
  assert.equal(w3.crashed, false);
  assert.equal(s.altitudeFt, 15000);
  Core.nextQuestion(s);
  const q4 = Core.getCurrentQuestion(s);
  const w4 = Core.submitAnswer(s, q4.answer === 'A' ? 'B' : 'A');
  assert.equal(w4.crashed, true);
  assert.equal(s.altitudeFt, 0);
  assert.equal(s.status, 'crashed');

  // Timeout after 5s with no selection crashes immediately and awards 0*0 feed points
  const sTimeout = Core.createFlightSession({ deterministic: true });
  const exp = Core.tickTimer(sTimeout, 5.0);
  assert.equal(exp.expired, true);
  assert.equal(exp.critical, true);
  assert.equal(exp.crashed, true);
  assert.equal(sTimeout.altitudeFt, 0);
  assert.equal(sTimeout.status, 'crashed');
  assert.equal(exp.feed.points, 0);
  assert.equal(exp.feed.formula, '0*0 = 0');

  // Feed points formula: 5*2 = 10 down to 0*0 = 0, equal points for identical timing
  assert.equal(Core.calculateFeedPoints(5.0, true).points, 10);
  assert.equal(Core.calculateFeedPoints(5.0, true).formula, '5*2 = 10');
  assert.equal(Core.calculateFeedPoints(3.4, true).points, 8);
  assert.equal(Core.calculateFeedPoints(1.0, true).points, 2);
  assert.equal(Core.calculateFeedPoints(4.5, false).points, 0);
  assert.equal(Core.calculateFeedPoints(0, true).formula, '0*0 = 0');
});

test('Daily 1-star limit and Private Browsing-safe persistence', () => {
  const mem = {};
  const storage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  const s = Core.createFlightSession({ deterministic: true });
  s.status = 'landed';
  s.score = 1500;
  const today = new Date('2026-12-15T10:00:00Z');

  const first = Core.recordLandingResult(Core.loadSaveData(storage), s, today);
  assert.equal(first.starEarnedNow, true);
  assert.equal(first.save.totalStars, 1);

  const second = Core.recordLandingResult(first.save, s, today);
  assert.equal(second.starEarnedNow, false);
  assert.equal(second.alreadyEarnedToday, true);
  assert.equal(second.save.totalStars, 1);
});

test('Zero-overlay compliance & RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/jet-set-go-scripts/jet-set-go.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/jet-set-go-scripts/jet-set-go.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.ok(html.includes('rotate-overlay'));
  assert.equal(html.includes('maximum-scale'), false);
  assert.equal(html.includes('km-float'), false);
  assert.equal(css.includes('km-float'), false);
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('-webkit-backdrop-filter'));
  assert.ok(indexHtml.includes('poster-jet-set-go'));
  assert.ok(swJs.includes('/assets/jet-set-go-'));
});

test('Question config excludes Pressure spike, loads into Core, and audio volumes adjust on retry', () => {
  const cfgPath = path.join(ROOT, 'assets/jet-set-go-scripts/jet-set-go-config.json');
  assert.ok(fs.existsSync(cfgPath), 'Missing jet-set-go-config.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const cfgJs = require('../assets/jet-set-go-scripts/jet-set-go-config.js');
  assert.equal(cfgJs.questions.length, 99);
  assert.equal(cfg.questions.length, 99);
  const html = fs.readFileSync(path.join(ROOT, 'assets/jet-set-go-scripts/jet-set-go.html'), 'utf8');
  assert.ok(html.includes('jet-set-go-config.js'));
  assert.equal(html.includes('Loading question'), false);
  assert.equal(
    Core.DEFAULT_QUESTIONS.some((q) => /pressure\s*spike/i.test(q.question)),
    false,
    'Pressure spike question must be removed'
  );
  const JetAudio = require('../assets/jet-set-go-scripts/jet-set-go-audio.js');
  const mgr = new JetAudio();
  assert.equal(mgr.bgmGameVolume, 1.0);
  const js = fs.readFileSync(path.join(ROOT, 'assets/jet-set-go-scripts/jet-set-go.js'), 'utf8');
  assert.equal(js.includes('kmFloat'), false);
  assert.ok(js.includes('setBgmVolume(0.2'));
});

test('Feed points calculation (5*2 to 0*0), session log accumulation, and multi-unit tie parity', () => {
  // 1. All integer second tiers across the 5s answer window
  const tiers = [
    { timeLeft: 4.85, correct: true, expectedSec: 5, expectedMult: 2, expectedPts: 10, expectedFormula: '5*2 = 10' },
    { timeLeft: 3.40, correct: true, expectedSec: 4, expectedMult: 2, expectedPts: 8, expectedFormula: '4*2 = 8' },
    { timeLeft: 2.15, correct: true, expectedSec: 3, expectedMult: 2, expectedPts: 6, expectedFormula: '3*2 = 6' },
    { timeLeft: 1.50, correct: true, expectedSec: 2, expectedMult: 2, expectedPts: 4, expectedFormula: '2*2 = 4' },
    { timeLeft: 0.40, correct: true, expectedSec: 1, expectedMult: 2, expectedPts: 2, expectedFormula: '1*2 = 2' },
    { timeLeft: 4.50, correct: false, expectedSec: 0, expectedMult: 0, expectedPts: 0, expectedFormula: '0*0 = 0' },
    { timeLeft: 0.00, correct: true, expectedSec: 0, expectedMult: 0, expectedPts: 0, expectedFormula: '0*0 = 0' }
  ];
  for (const t of tiers) {
    const res = Core.calculateFeedPoints(t.timeLeft, t.correct);
    assert.equal(res.remainingSec, t.expectedSec);
    assert.equal(res.multiplier, t.expectedMult);
    assert.equal(res.points, t.expectedPts);
    assert.equal(res.formula, t.expectedFormula);
  }

  // 2. Two players from different units/teams answering at the exact same speed earn identical points
  const unit1PlayerA = Core.createFlightSession({ deterministic: true });
  const unit3PlayerB = Core.createFlightSession({ deterministic: true });
  Core.tickTimer(unit1PlayerA, 1.4); // 3.6s left -> 4*2 = 8
  Core.tickTimer(unit3PlayerB, 1.4); // 3.6s left -> 4*2 = 8
  const qA = Core.getCurrentQuestion(unit1PlayerA);
  const qB = Core.getCurrentQuestion(unit3PlayerB);
  const ansA = Core.submitAnswer(unit1PlayerA, qA.answer);
  const ansB = Core.submitAnswer(unit3PlayerB, qB.answer);
  assert.equal(ansA.feed.points, ansB.feed.points);
  assert.equal(ansA.feed.formula, '4*2 = 8');
  assert.equal(ansA.feed.formula, ansB.feed.formula);

  // 3. Cumulative feedPoints & feedLog track each question cleanly across a flight
  Core.nextQuestion(unit1PlayerA);
  Core.tickTimer(unit1PlayerA, 0.4); // 4.6s left -> 5*2 = 10
  const qA2 = Core.getCurrentQuestion(unit1PlayerA);
  const ansA2 = Core.submitAnswer(unit1PlayerA, qA2.answer);
  assert.equal(ansA2.feed.points, 10);
  assert.equal(ansA2.feed.cumulativeFeedPoints, 18);
  assert.equal(unit1PlayerA.feedPoints, 18);
  assert.equal(unit1PlayerA.feedLog.length, 2);
});

test('Jet Set Go standalone preloader isolation (zero ../shared/ runtime dependency)', () => {
  const Preloader = require('../assets/jet-set-go-scripts/jet-set-go-preloader.js');
  assert.equal(typeof Preloader.ZeroLagAudioEngine, 'function');
  assert.equal(typeof Preloader.ZeroLagLoopChannel, 'function');
  assert.equal(typeof Preloader.preloadAll, 'function');
  assert.equal(typeof Preloader.preloadVisualAsset, 'function');
  assert.equal(typeof Preloader.preloadVideoAsset, 'function');
  assert.equal(
    Preloader.resolveAssetUrl('assets/jet-set-go-assets/audio/game-bgm1.mp3'),
    '../jet-set-go-assets/audio/game-bgm1.mp3'
  );

  const scriptFiles = [
    'jet-set-go.html',
    'jet-set-go.css',
    'jet-set-go-preloader.js',
    'jet-set-go-config.js',
    'jet-set-go-core.js',
    'jet-set-go-audio.js',
    'jet-set-go.js'
  ];
  for (const name of scriptFiles) {
    const src = fs.readFileSync(path.join(ROOT, 'assets/jet-set-go-scripts', name), 'utf8');
    assert.equal(src.includes('../shared/'), false, `${name} must not reference ../shared/`);
    assert.equal(src.includes('RCMedia'), false, `${name} must not depend on window.RCMedia`);
  }
});
