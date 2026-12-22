const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Core = require('../assets/dissolution-scripts/dissolution-core.js');

test('Dissolution Asset Manifest: all SVG/audio assets and rules .md exist on disk', () => {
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
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/dissolution-scripts/dissolution-rules.md')));
});

test('5-vessel preparation, STP 10s quick-peek cooldown, deferred heating validation & retry-all', () => {
  const m = Core.createMission({ deterministic: true });
  assert.equal(m.vessel.stp.vesselIndex, 1);
  assert.equal(m.vessel.stp.vesselSize, 1000);
  assert.equal(m.vessel.stp.volume, 900);
  assert.equal(m.vessel.stp.label, 'V-01');
  assert.equal(m.vessel.timeLeft, 30.0);

  // STP quick-peek triggers 10s cooldown
  const peek1 = Core.openStpQuickPeek(m);
  assert.equal(peek1.allowed, true);
  assert.equal(peek1.cooldownSec, 10.0);
  const peekBlocked = Core.openStpQuickPeek(m);
  assert.equal(peekBlocked.allowed, false);
  Core.tickPrepTimer(m, 10.0);
  assert.equal(Core.openStpQuickPeek(m).allowed, true);

  // Deferred validation on heating: missing lid & wrong temp caught cleanly
  Core.setVesselSize(m, 1000);
  Core.setVesselLabel(m, 'V-01');
  Core.addLiquid(m, 900);
  const noLid = Core.evaluateHeatingResult(m);
  assert.equal(noLid.ok, false);
  assert.equal(noLid.errorCode, 'missing-lid');

  // Retry resets all 5 vessels back to Vessel 1/5
  Core.advanceAfterVesselSuccess(m);
  assert.equal(m.currentVesselIdx, 1);
  Core.retryAllVessels(m);
  assert.equal(m.currentVesselIdx, 0);
  assert.equal(m.completedVessels, 0);

  // Complete all 5 vessels accurately per STP
  for (let i = 0; i < 5; i++) {
    const stp = Core.VESSEL_STPS[i];
    Core.setVesselSize(m, stp.vesselSize);
    Core.setVesselLabel(m, stp.label);
    Core.addLiquid(m, stp.volume - 25);
    Core.adjustMeniscus(m, 1);
    Core.setLid(m, stp.vesselSize);
    Core.setTemperature(m, stp.tempC);
    const res = Core.evaluateHeatingResult(m);
    assert.equal(res.ok, true);
    const adv = Core.advanceAfterVesselSuccess(m);
    if (i < 4) assert.equal(adv.nextPhase, 'prep');
    else assert.equal(adv.nextPhase, 'quiz');
  }
});

test('10-question picture quiz, daily 1-star limit & safe persistence', () => {
  const m = Core.createMission({ deterministic: true });
  m.phase = 'quiz';
  assert.equal(m.questions.length, 10);

  for (let i = 0; i < 10; i++) {
    const q = Core.getCurrentQuestion(m);
    const res = Core.submitQuizAnswer(m, i < 8 ? q.correctSide : (q.correctSide === 'left' ? 'right' : 'left'));
    assert.equal(res.valid, true);
    const adv = Core.nextQuizQuestion(m);
    if (i === 9) {
      assert.equal(adv.done, true);
      assert.equal(adv.score, 8);
    }
  }

  const mem = {};
  const storage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  const today = new Date('2026-12-21T10:00:00Z');
  const first = Core.recordMissionStar(Core.loadSaveData(storage), m, today);
  assert.equal(first.starEarnedNow, true);
  assert.equal(first.save.totalStars, 1);

  const second = Core.recordMissionStar(first.save, m, today);
  assert.equal(second.starEarnedNow, false);
  assert.equal(second.alreadyEarnedToday, true);
  assert.equal(second.save.totalStars, 1);
});

test('Portrait rotate-overlay, zero-lag preloader & RC Games integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/dissolution-scripts/dissolution.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/dissolution-scripts/dissolution.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.ok(html.includes('rotate-overlay'));
  assert.equal(html.includes('maximum-scale'), false);
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('-webkit-backdrop-filter'));
  assert.ok(indexHtml.includes('poster-dissolution'));
  assert.ok(swJs.includes('/assets/dissolution-'));
});
