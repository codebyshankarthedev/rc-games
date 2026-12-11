const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Core = require('../assets/alcoa-rush-scripts/alcoa-rush-core.js');

test('ALCOA+ Asset Manifest: all SVG visuals, WAV audio, and rules .md exist on disk', () => {
  for (const rel of Core.ASSET_MANIFEST.images) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing image asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty image asset: ${rel}`);
  }
  for (const rel of Core.ASSET_MANIFEST.audio) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing audio asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 44, `Empty WAV audio: ${rel}`);
  }
  const rulesPath = path.join(ROOT, 'assets/alcoa-rush-scripts/alcoa-rush-rules.md');
  assert.ok(fs.existsSync(rulesPath), 'Missing alcoa-rush-rules.md');
});

test('ALCOA+ content covers all 9 principles, 8 listed common violations, and compliant records', () => {
  const principlesSeen = new Set(Core.RECORD_BANK.filter((r) => !r.isCompliant).map((r) => r.principle));
  Object.keys(Core.PRINCIPLES).forEach((pKey) => {
    assert.ok(principlesSeen.has(pKey), `Principle ${pKey} missing from RECORD_BANK`);
  });

  const allCategories = Core.RECORD_BANK.map((r) => r.violationCategory.toLowerCase()).join(' | ');
  const expectedPhrases = [
    'memory',
    'login',
    'overwriting',
    'deleting failed chromatograms',
    'illegible',
    'changing result to meet specification',
    'missing date and signature',
    'retrieve raw data'
  ];
  for (const phrase of expectedPhrases) {
    assert.ok(allCategories.includes(phrase), `Missing violation scenario: ${phrase}`);
  }

  const compliantCount = Core.RECORD_BANK.filter((r) => r.isCompliant).length;
  assert.ok(compliantCount >= 10, 'Need balanced clean compliant records');
});

test('Core inspection mechanics: approve clean, quarantine + CAPA bonus, FDA 483 breach, and boosters', () => {
  const cleanRec = Core.RECORD_BANK.find((r) => r.isCompliant);
  const violRec = Core.RECORD_BANK.find((r) => !r.isCompliant);
  const s = Core.createShiftSession({ shiftId: 1, deterministic: true, count: 4 });
  s.records[0] = { ...cleanRec, capaOptions: [] };
  s.records[1] = { ...violRec, capaOptions: [violRec.principle, 'LEGI', 'ENDU'] };
  s.records[2] = { ...violRec, capaOptions: [violRec.principle, 'LEGI', 'ENDU'] };
  s.records[3] = { ...cleanRec, capaOptions: [] };

  // Record 0: Approve compliant record
  const r0 = Core.inspectDecision(s, 'approve');
  assert.equal(r0.outcome, 'approved_clean');
  assert.equal(s.streak, 1);
  assert.ok(s.score > 0);
  Core.finishOrContinue(s);

  // Record 1: Quarantine violation -> CAPA phase -> Nail principle
  const r1 = Core.inspectDecision(s, 'quarantine');
  assert.equal(r1.outcome, 'violation_caught');
  assert.equal(s.phase, 'capa');
  const c1 = Core.submitCapaTag(s, violRec.principle);
  assert.equal(c1.nailed, true);
  assert.equal(s.capaNailedCount, 1);
  Core.finishOrContinue(s);

  // Record 2: Freeze + Scan boosters, then trigger FDA 483 breach by approving violation
  assert.equal(Core.activateFreeze(s), true);
  assert.equal(s.freezesLeft, 1);
  assert.equal(Core.activateScan(s), true);
  assert.equal(s.scansLeft, 1);
  const r2 = Core.inspectDecision(s, 'approve');
  assert.equal(r2.outcome, 'fda_483');
  assert.equal(s.shields, 2);
  assert.equal(s.streak, 0);
  Core.finishOrContinue(s);

  // Record 3: Belt auto-pass clean record finishes shift cleanly with win
  s.beltElapsed = s.beltDuration - 0.01;
  const ev = Core.tickBelt(s, 0.05);
  assert.equal(ev.event, 'belt_clean_pass');
  const fin = Core.finishOrContinue(s);
  assert.equal(fin.finished, true);
  assert.equal(s.status, 'won');
  assert.ok(Core.calculateStars(s) >= 1);
});

test('Save progression, star thresholds, endless unlock, and Private Browsing safety', () => {
  const mem = {};
  const mockStorage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };

  let save = Core.loadSaveData(mockStorage);
  assert.equal(save.unlockedShift, 1);
  assert.equal(Core.isEndlessUnlocked(save), false);

  const shiftWin = Core.createShiftSession({ shiftId: 1, deterministic: true, count: 2 });
  shiftWin.status = 'won';
  shiftWin.mistakesCount = 0;
  shiftWin.score = 920;
  shiftWin.violationsCaughtCount = 2;
  save = Core.recordShiftResult(save, shiftWin);
  assert.equal(save.starsByShift[1], 3);
  assert.equal(save.unlockedShift, 2);
  assert.equal(Core.isEndlessUnlocked(save), true); // 3 stars unlocks Endless!
  Core.saveGameData(mockStorage, save);

  const reloaded = Core.loadSaveData(mockStorage);
  assert.equal(reloaded.bestScore, 920);

  const throwingStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  assert.equal(Core.loadSaveData(throwingStorage).unlockedShift, 1);
  assert.equal(Core.saveGameData(throwingStorage, reloaded), false);
});

test('Zero-overlay compliance, Safari backdrop fallback, and RC Games registration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/alcoa-rush-scripts/alcoa-rush.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/alcoa-rush-scripts/alcoa-rush.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(html.includes('rotate-overlay'), false);
  assert.equal(html.includes('maximum-scale'), false);
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('safe-area-inset'));
  assert.ok(css.includes('-webkit-backdrop-filter'));
  assert.ok(indexHtml.includes('poster-alcoa-rush'));
  assert.ok(indexHtml.includes('assets/alcoa-rush-scripts/alcoa-rush.html'));
  assert.ok(swJs.includes('/assets/alcoa-rush-'));
});
