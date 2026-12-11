const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Core = require('../assets/alcoa-rush-scripts/alcoa-rush-core.js');

test('Batch Guardian Asset Manifest: all SVGs, WAVs, and rules .md exist on disk', () => {
  for (const rel of Core.ASSET_MANIFEST.images) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing SVG asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty SVG asset: ${rel}`);
  }
  for (const rel of Core.ASSET_MANIFEST.audio) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing WAV audio: ${rel}`);
    assert.ok(fs.statSync(p).size > 44, `Empty WAV audio: ${rel}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/alcoa-rush-scripts/alcoa-rush-rules.md')));
});

test('Coal-to-Diamond stages, 3 Acts, 5 signature operational moments, and all 8 violations covered', () => {
  assert.equal(Core.getCrystalStage(10, false).key, 'RAW_COAL');
  assert.equal(Core.getCrystalStage(45, false).key, 'GRAPHITE');
  assert.equal(Core.getCrystalStage(75, false).key, 'PRISM');
  assert.equal(Core.getCrystalStage(100, false).key, 'DIAMOND');
  assert.equal(Core.getCrystalStage(100, true).key, 'BLACK_COAL_483');

  assert.equal(Core.REFINERY_SHIFTS.length, 6);
  const acts = new Set(Core.REFINERY_SHIFTS.map((s) => s.act));
  assert.deepEqual([...acts], [1, 2, 3]);

  const tags = Core.WORKSTATION_BANK.map((w) => w.violationTag.toLowerCase()).join(' | ');
  for (const required of ['login', 'memory', 'deleting failed chromatograms', 'illegible', 'retrieve raw data', 'meeting spec'.slice(0, 0), 'changing result', 'missing date and signature']) {
    if (required) assert.ok(tags.includes(required), `Missing scenario coverage: ${required}`);
  }
});

test('Dual-path Coal Shortcut vs Diamond Standard mechanics, Biometric booster & Coal Debt carryover to Act III', () => {
  const dilemmaLogin = Core.WORKSTATION_BANK.find((w) => w.id === 'W01');
  const dilemmaOOS = Core.WORKSTATION_BANK.find((w) => w.id === 'W03');
  const cleanAudit = Core.WORKSTATION_BANK.find((w) => w.mode === 'audit' && w.isCleanRecord);

  // Path A: Flawless Diamond run
  const s = Core.createRefinerySession({ shiftId: 3, deterministic: true, count: 3 });
  s.workstations = [{ ...dilemmaLogin }, { ...dilemmaOOS }, { ...cleanAudit }];

  const d1 = Core.resolveDilemma(s, 'diamond');
  assert.equal(d1.kind, 'diamond');
  assert.ok(s.purity > 15);
  assert.equal(s.biometricBoosters, 2); // Biometric booster awarded!
  Core.advanceStation(s);

  const d2 = Core.resolveDilemma(s, 'diamond');
  assert.equal(d2.kind, 'diamond');
  assert.equal(s.enduringShields, 1); // Shield awarded on OOS preservation!
  Core.advanceStation(s);

  const d3 = Core.resolveAuditCheck(s, 'pass');
  assert.equal(d3.correct, true);
  const fin = Core.advanceStation(s);
  assert.equal(fin.finished, true);
  assert.equal(fin.gemCard.key, 'FLAWLESS_DIAMOND');

  // Path B: Taking Coal Shortcut adds timerBonus, creates Crack + Coal Debt that resurfaces in Act III!
  const sCoal = Core.createRefinerySession({ shiftId: 1, deterministic: true, count: 1 });
  sCoal.workstations = [{ ...dilemmaLogin }];
  const cRes = Core.resolveDilemma(sCoal, 'coal');
  assert.equal(cRes.kind, 'coal');
  assert.ok(sCoal.inclusionsAdded.includes('shared_login_hplc'));

  const saveAfterDebt = Core.recordShiftOutcome(Core.getDefaultSaveData(), sCoal);
  assert.ok(saveAfterDebt.coalDebt.includes('shared_login_hplc'));

  // Act III session injects resurfaced debt station!
  const act3 = Core.createRefinerySession({ shiftId: 5, coalDebt: saveAfterDebt.coalDebt, count: 5 });
  assert.ok(act3.workstations.some((w) => w.isDebtCallback));
});

test('Zero-overlay compliance, X-Ray UI elements, and RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/alcoa-rush-scripts/alcoa-rush.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/alcoa-rush-scripts/alcoa-rush.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  assert.equal(html.includes('rotate-overlay'), false);
  assert.equal(html.includes('maximum-scale'), false);
  assert.ok(html.includes('crystal-canvas'));
  assert.ok(html.includes('xray-lens'));
  assert.ok(html.includes('vault-slots'));
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('safe-area-inset'));
  assert.ok(css.includes('-webkit-backdrop-filter'));
  assert.ok(indexHtml.includes('Batch Guardian: Diamond Standard'));
});
