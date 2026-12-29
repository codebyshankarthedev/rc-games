const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Core = require('../assets/bio-verdict-scripts/bio-verdict-core.js');

test('BioVerdict Asset Manifest, Audio & Rules exist on disk', () => {
  for (const rel of Core.ASSET_MANIFEST.images) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing image asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty image asset: ${rel}`);
  }
  for (const rel of Core.ASSET_MANIFEST.audio) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing audio asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 44, `Invalid audio asset: ${rel}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/bio-verdict-scripts/bio-verdict-rules.md')));
});

test('Cleaned Question Banks: TNTC fixed, typos fixed, no duplicate statements, all 4 nodes populated', () => {
  assert.equal(Core.TOPIC_NODES.length, 4);
  assert.equal(Core.TF_CLEANROOM_BASICS.length, 10);
  assert.equal(Core.TF_MICRO_CORE.length, 16);
  assert.equal(Core.TF_AUDIT_TRAP.length, 10);
  assert.equal(Core.MATCH_PAIRS.length, 10);

  const tntcPair = Core.MATCH_PAIRS.find((p) => p.term === 'TNTC');
  assert.ok(tntcPair);
  assert.equal(tntcPair.desc, 'Too Numerous To Count');

  const allTf = [...Core.TF_CLEANROOM_BASICS, ...Core.TF_MICRO_CORE, ...Core.TF_AUDIT_TRAP];
  const ids = new Set(allTf.map((q) => q.id));
  assert.equal(ids.size, allTf.length, 'No duplicate T/F IDs');

  allTf.forEach((q) => {
    assert.equal(typeof q.statement, 'string');
    assert.ok(q.statement.length > 10);
    assert.equal(typeof q.answer, 'boolean');
    assert.ok(typeof q.impact === 'string' && q.impact.length > 10);
    assert.ok(!/jewellary|cab be/i.test(q.statement), `Typo found in: ${q.statement}`);
  });
});

test('True/False Spaced Repetition Re-queues Missed Cards and Awards Combo XP', () => {
  const s = Core.createRoundSession('cleanroom', { deterministic: true });
  assert.equal(s.mode, 'tf');
  assert.equal(s.hearts, 3);
  const firstCard = s.currentCard;

  // Wrong answer deducts heart & re-queues card at end
  const wrongRes = Core.answerTrueFalse(s, !firstCard.answer);
  assert.equal(wrongRes.valid, true);
  assert.equal(wrongRes.correct, false);
  assert.equal(wrongRes.requeued, true);
  assert.equal(s.hearts, 2);
  assert.equal(s.combo, 0);
  assert.equal(s.queue[s.queue.length - 1].id, firstCard.id);
  assert.equal(s.queue[s.queue.length - 1].isRetry, true);

  // Answering remaining queue correctly clears round and completes retry
  while (s.status === 'playing') {
    const r = Core.answerTrueFalse(s, s.currentCard.answer);
    assert.equal(r.correct, true);
  }
  assert.equal(s.status, 'won');
  assert.ok(s.xpEarned > 100);
  assert.ok(s.maxCombo >= 5);

  const mem = {};
  const storage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  const initialSave = Core.loadSaveData(storage);
  const { save, outcome } = Core.recordRoundCompletion(initialSave, s, new Date('2026-12-29T08:00:00Z'));
  assert.equal(save.streak, 1);
  assert.ok(outcome.stars >= 2);
  assert.equal(save.nodeStars.cleanroom, outcome.stars);
  Core.saveGameData(storage, save);
  assert.equal(Core.loadSaveData(storage).streak, 1);

  // High-confidence 2x call + speed bonus awards double XP
  const s2 = Core.createRoundSession('micro-core', { deterministic: true });
  const rFast = Core.answerTrueFalse(s2, s2.currentCard.answer, { elapsedSec: 2.5, doubleCall: true });
  assert.equal(rFast.correct, true);
  assert.equal(rFast.speedBonus, true);
  assert.equal(rFast.doubleCall, true);
  assert.equal(rFast.gainedXp, 50); // (15 + 10) * 2
  assert.equal(Core.getLabRank(0).current.title, 'Bench Trainee');
  assert.equal(Core.getLabRank(400).current.title, 'Micro Specialist');
  assert.equal(Core.getLabRank(1200).current.title, 'QA Audit Director');
});

test('Match It! Blast It! Waves, Mismatch Hearts & Victory', () => {
  const s = Core.createRoundSession('match-blast', { deterministic: true });
  assert.equal(s.mode, 'match');
  assert.equal(s.totalWaves, 2);
  assert.equal(s.wave.left.length, 5);

  // Mismatch costs a heart
  const bad = Core.attemptMatch(s, 'mp1', 'mp2');
  assert.equal(bad.matched, false);
  assert.equal(s.hearts, 2);

  // Match wave 1 cleanly -> advances to wave 2
  for (let i = 1; i <= 5; i++) {
    const r = Core.attemptMatch(s, `mp${i}`, `mp${i}`);
    assert.equal(r.matched, true);
  }
  assert.equal(s.waveIdx, 1);
  assert.equal(s.status, 'playing');

  // Match wave 2 cleanly -> wins round
  for (let i = 6; i <= 10; i++) {
    const r = Core.attemptMatch(s, `mp${i}`, `mp${i}`);
    assert.equal(r.matched, true);
  }
  assert.equal(s.status, 'won');
  assert.equal(s.matchedTotal, 10);
});

test('RC Games Integration: Preloader, ZeroLagAudioEngine, index.html, sw.js & build.cjs', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/bio-verdict-scripts/bio-verdict.html'), 'utf8');
  const audioJs = fs.readFileSync(path.join(ROOT, 'assets/bio-verdict-scripts/bio-verdict-audio.js'), 'utf8');
  const gameJs = fs.readFileSync(path.join(ROOT, 'assets/bio-verdict-scripts/bio-verdict.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const buildCjs = fs.readFileSync(path.join(ROOT, 'build.cjs'), 'utf8');

  assert.ok(html.includes('../shared/rc-media-preloader.js'));
  assert.ok(audioJs.includes('ZeroLagAudioEngine'));
  assert.ok(gameJs.includes('RCMedia.preloadAll'));
  assert.ok(indexHtml.includes('poster-bio-verdict'));
  assert.ok(swJs.includes('/assets/bio-verdict-'));
  assert.ok(buildCjs.includes('tests/bio-verdict.test.cjs'));
});
