const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Core = require('../assets/contamination-the-final-war-scripts/contamination-the-final-war-core.js');

test('Contamination Asset Manifest & Data-Driven Video Catalog (VID-01 / DATA-01)', () => {
  for (const rel of Core.ASSET_MANIFEST.images) {
    const p = path.join(ROOT, rel.split('?')[0]);
    assert.ok(fs.existsSync(p), `Missing image asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty image asset: ${rel}`);
  }
  for (const rel of Core.ASSET_MANIFEST.animations) {
    const p = path.join(ROOT, rel.split('?')[0]);
    assert.ok(fs.existsSync(p), `Missing animation GIF asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty animation GIF asset: ${rel}`);
  }
  assert.equal(Core.ASSET_MANIFEST.animations.length, 27);
  for (const rel of Core.ASSET_MANIFEST.audio) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing audio asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 44, `Empty audio file: ${rel}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war-rules.md')));
  assert.ok(Core.VIDEO_CATALOG.length >= 2);
  Core.VIDEO_CATALOG.forEach((v) => {
    const check = Core.validateVideoEntry(v);
    assert.equal(check.valid, true, `Invalid video catalog entry ${v.id}: ${check.reason}`);
    assert.equal(v.questions.length, 5);
  });
});

test('GDD Strict 1-Enemy-Per-Lane Occupancy & Spawn Cancellation on Unlimited (SPAWN-01..04)', () => {
  const s = Core.createBattleSession({ deterministic: true });
  const e1 = Core.spawnEnemy(s, 'pinkSpiky', 0);
  assert.ok(e1);
  // Attempting to stack a second enemy in lane 0 is rejected
  const eStacked = Core.spawnEnemy(s, 'microbeBlue', 0);
  assert.equal(eStacked, null);
  assert.equal(s.enemies.length, 1);

  // Verify initial waves never flood all 5 lanes at once (spawn in batches of 1-3 normal germs)
  assert.equal(s.laneEnemyTypes.length, 5);
  assert.equal(new Set(s.laneEnemyTypes).size, 5);
  const batchSizes = [];
  for (let i = 0; i < 65; i++) {
    const step = Core.tickBattle(s, 0.1);
    if (step.spawned.length) batchSizes.push(step.spawned.length);
    const lanes = s.enemies.map((e) => e.lane);
    assert.equal(new Set(lanes).size, lanes.length, 'More than 1 living enemy in the same lane');
    assert.ok(s.enemies.length <= 5);
    s.enemies.forEach((e) => {
      if (e.lane !== 0) {
        assert.equal(e.tier, 'standard', 'Wave 0 must spawn normal germs first');
        assert.equal(e.maxHp, 100);
      }
    });
  }
  assert.ok(batchSizes.every((n) => n >= 1 && n <= 3), 'Each wave batch must spawn 1-3 germs, never all 5 in one line');
  assert.ok(batchSizes.length >= 2);
  assert.equal(s.enemies.length, 5);

  // Defeating normal germs in lanes 1 & 2 lets staggered Super Germs enter without flooding all 5 lanes
  [1, 2].forEach((laneIdx) => {
    const std = s.enemies.find((e) => e.lane === laneIdx);
    assert.ok(std && std.tier === 'standard');
    for (let hit = 0; hit < 2; hit++) {
      Core.fireCannon(s, laneIdx);
      for (let t = 0; t < 8; t++) Core.tickBattle(s, 0.08);
    }
  });
  for (let w = 0; w < 100; w++) Core.tickBattle(s, 0.1);
  const activeSupers = s.enemies.filter((e) => e.tier === 'super');
  assert.ok(activeSupers.length >= 1 && activeSupers.length <= 2, 'Super germs must appear staggered without flooding all 5 lanes');
  activeSupers.forEach((sup) => {
    assert.equal(sup.typeKey, s.laneEnemyTypes[sup.lane]);
  });
});

test('Quiz Rotation (Never-Asked First -> Missed FIFO), Continuous Movement, Unlimited Unlock & Breach Cancel (QUIZ-01..07 / LOSS-02)', () => {
  const s = Core.createBattleSession({ deterministic: true });
  const e0 = Core.spawnEnemy(s, 'microbeBlue', 2);
  e0.yPct = 20.0;

  // Empty cannon 0
  for (let i = 0; i < 5; i++) {
    assert.equal(Core.fireCannon(s, 0).fired, true);
    for (let t = 0; t < 3; t++) Core.tickBattle(s, 0.1);
  }
  assert.equal(Core.fireCannon(s, 0).empty, true);

  // Ask Q1 and answer WRONG -> cannon stays 0, advances to Q2 (never-asked first!)
  const q1 = Core.openReloadQuestion(s, 0);
  assert.equal(s.status, 'reloading');
  // Firing while reloading is locked (QUIZ-01)
  assert.equal(Core.fireCannon(s, 1).fired, false);

  // Enemies keep moving while question is open (QUIZ-01)
  const yBeforeQuizTick = e0.yPct;
  Core.tickBattle(s, 0.1);
  assert.ok(e0.yPct > yBeforeQuizTick, 'Enemy should keep moving while quiz panel is active');

  const q1WrongOpt = q1.options.find((o) => o.id !== q1.correctOptionId).id;
  const wrongRes = Core.answerReloadQuestion(s, q1WrongOpt);
  assert.equal(wrongRes.correct, false);
  assert.equal(wrongRes.reloaded, false);
  assert.equal(s.cannons[0].ammo, 0);
  assert.notEqual(wrongRes.nextQuestion.id, q1.id, 'Wrong answer must advance to next unasked question first');

  // Answer remaining 4 never-asked questions (Q2..Q5) correctly with varying answer durations -> same fixed post-answer bullet feed rate
  const timings = [0.3, 6.2, 1.5, 4.8];
  for (let step = 0; step < 4; step++) {
    if (s.status === 'playing') Core.openReloadQuestion(s, 0);
    const cur = s.activeQuestion;
    const okRes = Core.answerReloadQuestion(s, cur.correctOptionId, timings[step]);
    assert.equal(okRes.correct, true);
    assert.equal(okRes.reloadIntervalSec, 0.11);
    assert.equal(okRes.unlimitedUnlocked, false);
    Core.resumeFromReload(s);
    for (let w = 0; w < 10; w++) Core.tickBattle(s, 0.08);
    assert.equal(s.cannons[0].ammo, 5);
    for (let f = 0; f < 5; f++) {
      Core.fireCannon(s, 0);
      for (let t = 0; t < 3; t++) Core.tickBattle(s, 0.1);
    }
  }

  // Next open reload MUST serve missed Q1! Answering it unlocks 5/5 auto-reload & ONLY reloads the active gun (cannon 0)
  Core.fireCannon(s, 1); // Reduce cannon 1 to 4/5 beforehand to ensure answering for cannon 0 does NOT refill cannon 1
  assert.equal(s.cannons[1].ammo, 4);
  const revisitQ1 = Core.openReloadQuestion(s, 0);
  assert.equal(revisitQ1.id, q1.id);
  const finalOk = Core.answerReloadQuestion(s, revisitQ1.correctOptionId, 0.4);
  assert.equal(finalOk.correct, true);
  assert.equal(finalOk.allCompleted, true);
  assert.equal(finalOk.unlimitedUnlocked, true);
  assert.equal(s.spawningEnabled, false);
  assert.equal(s.cannons[1].reloadTarget, 0, 'Other guns must NOT start reloading when reloading cannon 0');
  assert.equal(s.cannons[1].reloaderPulse, 0);
  Core.resumeFromReload(s);
  for (let w = 0; w < 10; w++) Core.tickBattle(s, 0.08);
  assert.equal(s.cannons[0].ammo, 5);
  assert.equal(s.cannons[1].ammo, 4, 'Other guns keep their exact remaining ammo until they empty');

  // Firing mid-reload still consumes a bullet (never refunds spent shot back to 5)
  const sMid = Core.createBattleSession({ deterministic: true });
  for (let i = 0; i < 5; i++) {
    Core.fireCannon(sMid, 0);
    for (let t = 0; t < 3; t++) Core.tickBattle(sMid, 0.1);
  }
  const qMid = Core.openReloadQuestion(sMid, 0);
  Core.answerReloadQuestion(sMid, qMid.correctOptionId, 0.5);
  Core.resumeFromReload(sMid);
  for (let w = 0; w < 6; w++) Core.tickBattle(sMid, 0.06); // 0.36s -> 3 bullets loaded (0.11, 0.22, 0.33)
  assert.equal(sMid.cannons[0].ammo, 3);
  assert.equal(Core.fireCannon(sMid, 0).fired, true); // 3 -> 2
  for (let w = 0; w < 6; w++) Core.tickBattle(sMid, 0.06);
  assert.equal(sMid.cannons[0].ammo, 4, 'Shooting mid-reload must consume the fired bullet (max 4 left, not 5)');

  // Firing down to 0 after 5/5 solved MUST still ask a question on tap—never reload on tap without a right answer
  assert.equal(Core.fireCannon(s, 0).fired, true);
  assert.equal(s.cannons[0].ammo, 4);
  for (let k = 0; k < 4; k++) {
    for (let w = 0; w < 3; w++) Core.tickBattle(s, 0.1);
    assert.equal(Core.fireCannon(s, 0).fired, true);
  }
  assert.equal(s.cannons[0].ammo, 0);
  assert.equal(s.cannons[0].reloadTarget, 0);
  const emptyAfter5 = Core.fireCannon(s, 0);
  assert.equal(emptyAfter5.fired, false);
  assert.equal(emptyAfter5.empty, true, 'Empty gun must require a reload question even after 5/5 solved');
  const qExtra = Core.openReloadQuestion(s, 0);
  assert.ok(qExtra && qExtra.id !== revisitQ1.id, 'Follow-up reload must ask a question cleanly without immediate repeat');
  assert.equal(s.status, 'reloading');
  assert.equal(Core.answerReloadQuestion(s, qExtra.correctOptionId, 0.5).correct, true);
  Core.resumeFromReload(s);
  for (let w = 0; w < 10; w++) Core.tickBattle(s, 0.08);
  assert.equal(s.cannons[0].ammo, 5);

  // Hazard breach during active reload quiz cancels quiz & ends game immediately (LOSS-02)
  const sBreach = Core.createBattleSession({ deterministic: true });
  for (let i = 0; i < 5; i++) {
    Core.fireCannon(sBreach, 0);
    for (let t = 0; t < 3; t++) Core.tickBattle(sBreach, 0.1);
  }
  Core.openReloadQuestion(sBreach, 0);
  assert.equal(sBreach.status, 'reloading');
  const brEnemy = sBreach.enemies[0] || Core.spawnEnemy(sBreach, 'hazmat', 4);
  brEnemy.yPct = Core.HAZARD_Y_PCT - 0.05;
  const brEv = Core.tickBattle(sBreach, 0.1);
  assert.equal(brEv.breached, true);
  assert.equal(sBreach.status, 'gameover');
  assert.equal(sBreach.activeQuestion, null);
  sBreach.cannons.forEach((c, idx) => {
    if (idx === brEv.breachedLane) {
      assert.ok(c.damageAnimTimer > 0);
    } else {
      assert.equal(c.damageAnimTimer, 0);
    }
  });
});

test('Strict 2-Hit Normal Germs & 4-Hit Color-Locked Super Germs + Bullet Knockback Physics', () => {
  const sGerm = Core.createBattleSession({ deterministic: true });
  const stdGerm = Core.spawnEnemy(sGerm, 'hazmat', 0);
  stdGerm.yPct = 28.0;
  const superPink = Core.spawnEnemy(sGerm, 'pinkSpiky', 1);
  const superPurple = Core.spawnEnemy(sGerm, 'purpleTentacle', 2);
  const superBlue = Core.spawnEnemy(sGerm, 'blueSlime', 3);
  const superYellow = Core.spawnEnemy(sGerm, 'yellowTickler', 4);
  const superDuplicateLane = Core.spawnEnemy(sGerm, 'orangeNacheee', 4);
  assert.equal(stdGerm.maxHp, 100);
  assert.equal(stdGerm.tier, 'standard');
  assert.equal(superPink.maxHp, 200);
  assert.equal(superPurple.maxHp, 200);
  assert.equal(superBlue.maxHp, 200);
  assert.equal(superYellow.maxHp, 200);
  assert.equal(superPink.tier, 'super');
  assert.ok(superPurple.deathSprite && superBlue.deathSprite && superYellow.deathSprite);
  assert.equal(superDuplicateLane, null, 'Lane 4 already occupied by superYellow');

  // Verify Super Germ takes strictly 4 bullet hits (survives 3 hits, killed on 4th)
  for (let h = 1; h <= 3; h++) {
    for (let cd = 0; cd < 4; cd++) Core.tickBattle(sGerm, 0.1);
    assert.equal(Core.fireCannon(sGerm, 1).fired, true);
    for (let t = 0; t < 20; t++) {
      const step = Core.tickBattle(sGerm, 0.05);
      if (step.hits.length) break;
    }
    assert.equal(superPink.hp, 200 - h * 50);
    assert.ok(sGerm.enemies.includes(superPink), `Super germ must survive hit ${h} of 4`);
  }
  for (let cd = 0; cd < 4; cd++) Core.tickBattle(sGerm, 0.1);
  assert.equal(Core.fireCannon(sGerm, 1).fired, true);
  let killedSuperOn4th = false;
  for (let t = 0; t < 20; t++) {
    const step = Core.tickBattle(sGerm, 0.05);
    if (step.kills.some((k) => k.id === superPink.id)) { killedSuperOn4th = true; break; }
  }
  assert.equal(killedSuperOn4th, true, 'Super germ must be killed strictly on 4th bullet hit');

  assert.equal(Core.fireCannon(sGerm, 0).fired, true);
  let hitEv = null;
  for (let t = 0; t < 10; t++) {
    const step = Core.tickBattle(sGerm, 0.05);
    if (step.hits.length) { hitEv = step; break; }
  }
  assert.ok(hitEv && hitEv.hits[0].knocked === true);
  const yAtHit = stdGerm.yPct;
  Core.tickBattle(sGerm, 0.05);
  assert.ok(stdGerm.yPct < yAtHit);
  assert.equal(stdGerm.hp, 50);

  for (let t = 0; t < 6; t++) Core.tickBattle(sGerm, 0.05);
  Core.fireCannon(sGerm, 0);
  let killedStd = false;
  for (let t = 0; t < 12; t++) {
    const step = Core.tickBattle(sGerm, 0.05);
    if (step.kills.length) { killedStd = true; break; }
  }
  assert.equal(killedStd, true);

  // 3-Second Proximity Danger Alert turns on when ETA <= 3.0s and clears if knocked back / killed
  assert.equal(Core.DANGER_ETA_SEC, 3.0);
  const sWarn = Core.createBattleSession({ deterministic: true });
  const closeEnemy = Core.spawnEnemy(sWarn, 'hazmat', 0);
  closeEnemy.speedPct = 4.0;
  closeEnemy.yPct = Core.HAZARD_Y_PCT - 10.0; // ETA = 10.0 / 4.0 = 2.5s (<= 3.0s)
  const wEv = Core.tickBattle(sWarn, 0.05);
  assert.equal(wEv.dangerActive, true);
  assert.ok(wEv.dangerLanes.includes(0));
  assert.ok(wEv.dangerIntensity > 0);
  closeEnemy.yPct = 20.0; // Pushed far back (> 3.0s away)
  const wClear = Core.tickBattle(sWarn, 0.05);
  assert.equal(wClear.dangerActive, false);
});

test('Daily 10-Star Cap, Idempotency & Persistent Demo State (REW-01..04)', () => {
  const mem = {};
  const storage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  let save = Core.loadSaveData(storage);
  assert.equal(save.demoCompleted, false);
  save = Core.markDemoCompleted(save);
  Core.saveGameData(storage, save);
  assert.equal(Core.loadSaveData(storage).demoCompleted, true);

  const today = new Date('2026-12-24T10:00:00Z');
  // Award wins 1..10
  for (let i = 1; i <= 10; i++) {
    const res = Core.recordVictoryStar(save, { runId: `run-${i}`, score: 500 }, today);
    save = res.save;
    assert.equal(res.starEarnedNow, true, `Run ${i} should earn a star under cap 10`);
    assert.equal(res.starsToday, i);
  }
  assert.equal(save.totalStars, 10);

  // Duplicate submit of already awarded runId is idempotent (REW-04)
  const dupRes = Core.recordVictoryStar(save, { runId: 'run-10', score: 500 }, today);
  assert.equal(dupRes.starEarnedNow, false);
  assert.equal(dupRes.duplicateRun, true);
  assert.equal(dupRes.save.totalStars, 10);

  // 11th win same day hits cap 10 (REW-03)
  const capRes = Core.recordVictoryStar(save, { runId: 'run-11', score: 500 }, today);
  assert.equal(capRes.starEarnedNow, false);
  assert.equal(capRes.alreadyEarnedToday, true);
  assert.equal(capRes.save.totalStars, 10);
});

test('Difficulty Profiles (Easy / Normal default / Hard) Scale Germ Speeds', () => {
  const sDefault = Core.createBattleSession({ deterministic: true });
  assert.equal(sDefault.difficulty, 'normal');

  const sEasy = Core.createBattleSession({ deterministic: true, difficulty: 'easy' });
  const sNormal = Core.createBattleSession({ deterministic: true, difficulty: 'normal' });
  const sHard = Core.createBattleSession({ deterministic: true, difficulty: 'hard' });

  const eEasy = Core.spawnEnemy(sEasy, 'hazmat', 0);
  const eNorm = Core.spawnEnemy(sNormal, 'hazmat', 0);
  const eHard = Core.spawnEnemy(sHard, 'hazmat', 0);
  assert.ok(eEasy.speedPct < eNorm.speedPct && eNorm.speedPct < eHard.speedPct);

  // Super germ Normal speed stays briskly between old Normal (<=2.9) and Hard (>=3.25)
  const supPink = Core.ENEMY_TYPES.pinkSpiky;
  assert.ok(supPink.speedPct >= 3.0 && supPink.speedPct < 3.25);
});

test('Landscape-only orientation lock, Breach Page 15, Check/Cross Icons & RC Games Integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.ok(html.includes('rotate-overlay'));
  assert.ok(html.includes('Rotate to Landscape'));
  assert.ok(html.includes('breach-banner'));
  assert.ok(html.includes('opt-status-icon'));
  assert.ok(!html.includes('star-cap-subtitle'));
  assert.ok(html.includes('<!-- TESTING ONLY: Uncomment #difficulty-picker'));
  assert.ok(css.includes('.difficulty-picker'));
  assert.ok(css.includes('aspect-ratio: 16 / 9;'));
  assert.ok(css.includes('object-fit: contain;'));
  assert.ok(css.includes('body.is-stretched-fullscreen'));
  assert.ok(!html.includes('hud-defeated'));
  assert.ok(css.includes('@media (orientation: portrait)'));
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('-webkit-backdrop-filter'));
  assert.ok(css.includes('.gun-reloader'));
  assert.ok(css.includes('.quiz-reloader-badge'));
  assert.ok(css.includes('.is-breacher'));
  assert.ok(css.includes('.is-breaching'));
  assert.ok(css.includes('.lab-destruction-overlay'));
  assert.ok(html.includes('lab-destruction-overlay'));
  assert.ok(css.includes('.ammo-tray.is-unlimited'));
  assert.ok(html.includes('quiz-reloader-badge'));
  assert.ok(!html.includes('ammo-infinity'));
  const js = fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war.js'), 'utf8');
  assert.ok(html.includes('ambient-backdrop'));
  assert.ok(html.includes('ambient-bg'));
  assert.ok(css.includes('.ambient-bg'));
  assert.ok(css.includes('object-fit: cover;'));
  assert.ok(js.includes('syncAmbientBackdrop'));
  assert.ok(!html.includes('maximum-scale'));
  assert.ok(html.includes('btn-fullscreen'));
  assert.ok(css.includes('touch-action: none'));
  assert.ok(css.includes('-webkit-touch-callout: none'));
  assert.ok(js.includes('toggleFullscreen'));
  assert.ok(js.includes('gesturestart'));
  assert.ok(js.includes('dismissMobileKeyboard'));
  assert.ok(indexHtml.includes('poster-contamination-the-final-war'));
  assert.ok(swJs.includes('/assets/contamination-the-final-war-'));
});
