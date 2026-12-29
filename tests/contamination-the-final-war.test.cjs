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
  for (const rel of Core.ASSET_MANIFEST.videos) {
    const p = path.join(ROOT, rel.split('?')[0]);
    assert.ok(fs.existsSync(p), `Missing video asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty video asset: ${rel}`);
  }
  assert.equal(Core.ASSET_MANIFEST.videos.length, 2);
  for (const rel of Core.ASSET_MANIFEST.audio) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing audio asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 44, `Empty audio file: ${rel}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war-rules.md')));
  assert.equal(Core.QUESTION_BANK.length, 123, 'Sheet question bank must contain all 123 questions');
  assert.ok(Core.VIDEO_CATALOG.length >= 13);
  Core.VIDEO_CATALOG.forEach((v) => {
    const check = Core.validateVideoEntry(v);
    assert.equal(check.valid, true, `Invalid video catalog entry ${v.id}: ${check.reason}`);
    assert.equal(v.questions.length, 10);
  });
  const sampled = Core.selectRandomVideo(false);
  assert.equal(Core.validateVideoEntry(sampled).valid, true);
  assert.equal(Core.REQUIRED_CORRECT_ANSWERS, 10);
});

test('Spaced Lane Occupancy (<=2/lane, <=7 total, Zero Overlap) & Mixed Even/Random Wave Spawning (SPAWN-01..04)', () => {
  const s = Core.createBattleSession({ deterministic: true });
  const e1 = Core.spawnEnemy(s, 'pinkSpiky', 0);
  assert.ok(e1);
  // Attempting to stack a second enemy directly on top at spawn entry is rejected
  const eStacked = Core.spawnEnemy(s, 'microbeBlue', 0);
  assert.equal(eStacked, null);
  assert.equal(s.enemies.length, 1);

  // Verify waves mix batch sizes (1..4) with vertical clearance up to 7 active enemies cleanly
  assert.equal(s.laneEnemyTypes.length, 4);
  assert.equal(new Set(s.laneEnemyTypes).size, 4);
  const batchSizes = [];
  for (let i = 0; i < 85; i++) {
    const step = Core.tickBattle(s, 0.1);
    if (step.spawned.length) batchSizes.push(step.spawned.length);
    for (let l = 0; l < Core.LANE_COUNT; l++) {
      const inLane = s.enemies.filter((e) => e.lane === l);
      assert.ok(inLane.length <= 2, 'At most 2 vertically spaced enemies per lane');
    }
    assert.ok(s.enemies.length <= 7);
    if (s.totalSpawned <= 3) {
      s.enemies.forEach((e) => {
        if (e.lane !== 0) {
          assert.equal(e.tier, 'standard', 'Opening wave must spawn normal germs first');
          assert.equal(e.maxHp, 100);
        }
      });
    }
  }
  assert.ok(batchSizes.every((n) => n >= 1 && n <= 4), 'Each wave batch must spawn 1-4 germs cleanly');
  assert.ok(batchSizes.length >= 2);
  assert.ok(s.enemies.length >= 4 && s.enemies.length <= 7);

  // Defeating front normal germs lets staggered Super Germs enter without flooding the screen
  [1, 2].forEach((laneIdx) => {
    const std = s.enemies.find((e) => e.lane === laneIdx && e.tier === 'standard');
    if (std) {
      for (let hit = 0; hit < 2; hit++) {
        Core.fireCannon(s, laneIdx);
        for (let t = 0; t < 8; t++) Core.tickBattle(s, 0.08);
      }
    }
  });
  for (let w = 0; w < 60; w++) Core.tickBattle(s, 0.1);
  const activeSupers = s.enemies.filter((e) => e.tier === 'super');
  assert.ok(activeSupers.length >= 1 && activeSupers.length <= 2, 'Super germs must appear staggered without flooding');
  activeSupers.forEach((sup) => {
    assert.equal(sup.typeKey, s.laneEnemyTypes[sup.lane]);
  });

  // Verify fast small germ trailing a slower super germ in the SAME lane never overlaps even during knockback
  const sGap = Core.createBattleSession({ deterministic: true });
  sGap.spawningEnabled = false;
  const frontSuper = Core.spawnEnemy(sGap, 'pinkSpiky', 0);
  frontSuper.yPct = 28.0;
  const backFast = Core.spawnEnemy(sGap, 'normalGerm8', 0);
  assert.ok(backFast, 'Spawning rear germ behind distant front super must succeed');
  backFast.yPct = 15.0; // closer than 18.5% -> tickBattle must separate cleanly
  for (let k = 0; k < 45; k++) {
    Core.tickBattle(sGap, 0.1);
    const lane0 = sGap.enemies.filter((e) => e.lane === 0).sort((a, b) => b.yPct - a.yPct);
    if (lane0.length === 2) {
      assert.ok((lane0[0].yPct - lane0[1].yPct) >= 18.49, 'Rear fast small germ must never overlap front super germ');
    }
  }
});

test('Shared 10-Bullet Revolver, Non-Repeating 98-Question Rotation, Reload & Breach Cancel (QUIZ-01..07 / LOSS-02)', () => {
  const s = Core.createBattleSession({ deterministic: true });
  const e0 = Core.spawnEnemy(s, 'microbeBlue', 2);
  e0.yPct = 20.0;

  // Firing all 10 bullets across lanes 0 & 1 drains shared revolver to 0 (e0 in lane 2 untouched)
  assert.equal(Core.MAX_AMMO, 10);
  assert.equal(s.ammo, 10);
  assert.equal(s.status, 'playing');

  for (let i = 0; i < 10; i++) {
    const lane = i % 2;
    assert.equal(Core.fireCannon(s, lane).fired, true);
    for (let t = 0; t < 2; t++) Core.tickBattle(s, 0.12);
  }
  assert.equal(s.ammo, 0);
  assert.equal(Core.fireCannon(s, 0).empty, true);
  assert.equal(Core.fireCannon(s, 1).empty, true, 'All cannons share the 10-bullet revolver');

  // Ask Q1 via openReloadQuestion -> enters 'reloading' quiz mode inside bottom bay (cannons wait while enemies keep marching)
  const eQuiz = s.enemies.find((e) => e.id === e0.id) || Core.spawnEnemy(s, 'microbeBlue', 2);
  eQuiz.hitStun = 0;
  eQuiz.knockVelY = 0;
  const q1 = Core.openReloadQuestion(s, 0);
  assert.equal(s.status, 'reloading');
  assert.equal(Core.fireCannon(s, 1).fired, false);

  const yBeforeQuizTick = eQuiz.yPct;
  Core.tickBattle(s, 0.1);
  const movedDuringQuiz = eQuiz.yPct - yBeforeQuizTick;
  assert.ok(movedDuringQuiz > 0, 'Enemy keeps advancing smoothly while quiz panel is active');
  assert.ok(movedDuringQuiz < eQuiz.speedPct * 0.1 * 0.5, 'Enemy slows down noticeably while reload quiz is open');

  const q1WrongOpt = q1.options.find((o) => o.id !== q1.correctOptionId).id;
  const wrongRes = Core.answerReloadQuestion(s, q1WrongOpt);
  assert.equal(wrongRes.correct, false);
  assert.equal(wrongRes.wrongAnswerCount, 1);
  assert.equal(wrongRes.reloaded, false);
  assert.equal(s.ammo, 0);
  assert.notEqual(wrongRes.nextQuestion.id, q1.id, 'Wrong answer must advance to a fresh unseen question');

  // 1st wrong answer keeps germs slow; 2nd & 3rd wrong answers progressively increase germ speed
  const yAfterWrong1Start = eQuiz.yPct;
  Core.tickBattle(s, 0.1);
  const movedWrong1 = eQuiz.yPct - yAfterWrong1Start;
  assert.ok(movedWrong1 < eQuiz.speedPct * 0.1 * 0.5, 'First wrong answer keeps germs slow');

  const q2 = s.activeQuestion;
  const wrong2Res = Core.answerReloadQuestion(s, q2.options.find((o) => o.id !== q2.correctOptionId).id);
  assert.equal(wrong2Res.wrongAnswerCount, 2);
  const yAfterWrong2Start = eQuiz.yPct;
  Core.tickBattle(s, 0.1);
  const movedWrong2 = eQuiz.yPct - yAfterWrong2Start;
  assert.ok(movedWrong2 > movedWrong1, 'Second wrong answer increases germ speed');

  const q3 = s.activeQuestion;
  const wrong3Res = Core.answerReloadQuestion(s, q3.options.find((o) => o.id !== q3.correctOptionId).id);
  assert.equal(wrong3Res.wrongAnswerCount, 3);
  const yAfterWrong3Start = eQuiz.yPct;
  Core.tickBattle(s, 0.1);
  const movedWrong3 = eQuiz.yPct - yAfterWrong3Start;
  assert.ok(movedWrong3 > movedWrong2, 'Third wrong answer further increases germ speed');

  // While animating the green "RIGHT ANSWER" showcase, germs slow back down to base reloadingMarchFactor
  s.showingRightAnswer = true;
  const yShowStart = eQuiz.yPct;
  Core.tickBattle(s, 0.1);
  const movedDuringShowcase = eQuiz.yPct - yShowStart;
  s.showingRightAnswer = false;
  assert.ok(movedDuringShowcase < movedWrong2, 'Germs slow back down during the right-answer showcase animation');
  assert.ok(Math.abs(movedDuringShowcase - eQuiz.speedPct * 0.1 * Core.DIFFICULTIES.normal.reloadingMarchFactor) < 0.001, 'Showcase slowdown matches base reloadingMarchFactor');

  // Clear battlefield & hold auto-spawns while stepping right answers to reach 10/10 completion
  s.enemies = [];
  s.spawningEnabled = false;
  const seenIds = new Set([q1.id, wrongRes.nextQuestion.id, q2.id, q3.id, wrong3Res.nextQuestion.id]);

  // Answer Q2..Q11 right -> each right answer reloads shared magazine back to 10 bullets without ever repeating!
  for (let step = 0; step < 10; step++) {
    if (step === 9) {
      const guardEnemy = Core.spawnEnemy(s, 'hazmat', 3);
      guardEnemy.yPct = 8.0;
    }
    if (s.status === 'playing') Core.openReloadQuestion(s, 0);
    const cur = s.activeQuestion;
    seenIds.add(cur.id);
    const okRes = Core.answerReloadQuestion(s, cur.correctOptionId, 1.0);
    assert.equal(okRes.correct, true);
    assert.equal(okRes.reloaded, true);
    assert.equal(okRes.unlimitedUnlocked, step === 9);
    Core.resumeFromReload(s);
    for (let w = 0; w < 20; w++) Core.tickBattle(s, 0.05);
    assert.equal(s.ammo, 10, 'Right answer must reload shared revolver to 10 bullets');
    if (step < 9) {
      for (let f = 0; f < 10; f++) {
        Core.fireCannon(s, f % Core.LANE_COUNT);
        for (let t = 0; t < 2; t++) Core.tickBattle(s, 0.12);
      }
      assert.equal(s.ammo, 0);
    }
  }
  assert.equal(s.completedIds.length, 10);
  assert.equal(s.spawningEnabled, false);
  assert.ok(!s.completedIds.includes(q1.id), 'Wrong question was not repeated inside the same session');

  // Across runs: drawing unseen decks covers all 123 questions without repeating before exhausting pool
  const usedAcross = [];
  for (let run = 0; run < 12; run++) {
    const deck = Core.selectRandomVideo(false, null, usedAcross);
    deck.questions.forEach((dq) => {
      assert.ok(!usedAcross.includes(dq.id), `Question ${dq.id} repeated early across runs`);
      usedAcross.push(dq.id);
    });
  }
  assert.equal(usedAcross.length, 120);

  // Shooting mid-reload consumes a bullet (never refunds spent shot past 10)
  const sMid = Core.createBattleSession({ deterministic: true });
  sMid.spawningEnabled = false;
  for (let i = 0; i < 10; i++) {
    Core.fireCannon(sMid, i % Core.LANE_COUNT);
    for (let t = 0; t < 2; t++) Core.tickBattle(sMid, 0.12);
  }
  assert.equal(sMid.ammo, 0);
  Core.openReloadQuestion(sMid, 0);
  Core.answerReloadQuestion(sMid, sMid.activeQuestion.correctOptionId, 0.5);
  Core.resumeFromReload(sMid);
  for (let w = 0; w < 5; w++) Core.tickBattle(sMid, 0.055); // ~5 bullets loaded
  const loadedBeforeShot = sMid.ammo;
  assert.ok(loadedBeforeShot > 0 && loadedBeforeShot < 10);
  assert.equal(Core.fireCannon(sMid, 0).fired, true);
  for (let w = 0; w < 25; w++) Core.tickBattle(sMid, 0.055);
  assert.equal(sMid.ammo, 9, 'Shooting mid-reload must consume the fired bullet (max 9 left, not 10)');

  // Firing all 10 bullets down to 0 across lanes 0 & 1 after 10/10 solved pulls fresh unseen question from remaining 88
  for (let k = 0; k < 10; k++) {
    for (let w = 0; w < 2; w++) Core.tickBattle(s, 0.12);
    assert.equal(Core.fireCannon(s, k % 2).fired, true);
  }
  assert.equal(s.ammo, 0);
  assert.equal(Core.fireCannon(s, 0).empty, true, 'Empty revolver must require answering quiz even after 10/10 solved');
  const qExtra = Core.openReloadQuestion(s, 0);
  assert.ok(qExtra && !seenIds.has(qExtra.id), 'Follow-up reload question must come fresh from remaining 98-question bank');
  assert.equal(Core.answerReloadQuestion(s, qExtra.correctOptionId, 0.5).correct, true);
  Core.resumeFromReload(s);
  for (let w = 0; w < 20; w++) Core.tickBattle(s, 0.05);
  assert.equal(s.ammo, 10);

  // Hazard breach cancels live quiz & ends game immediately (LOSS-02)
  const sBreach = Core.createBattleSession({ deterministic: true });
  for (let i = 0; i < 10; i++) {
    Core.fireCannon(sBreach, i % Core.LANE_COUNT);
    for (let t = 0; t < 2; t++) Core.tickBattle(sBreach, 0.12);
  }
  Core.openReloadQuestion(sBreach, 0);
  assert.equal(sBreach.status, 'reloading');
  const brEnemy = sBreach.enemies[0] || Core.spawnEnemy(sBreach, 'hazmat', 3);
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
  const superDuplicateLane = Core.spawnEnemy(sGerm, 'yellowTickler', 3);
  assert.equal(stdGerm.maxHp, 100);
  assert.equal(stdGerm.tier, 'standard');
  assert.equal(superPink.maxHp, 200);
  assert.equal(superPurple.maxHp, 200);
  assert.equal(superBlue.maxHp, 200);
  assert.equal(superPink.tier, 'super');
  assert.ok(superPurple.deathSprite && superBlue.deathSprite);
  assert.equal(superDuplicateLane, null, 'Lane 3 already occupied by superBlue');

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

  // 5-Second Proximity Danger Alert turns on when ETA <= 5.0s and clears if knocked back / killed
  assert.equal(Core.DANGER_ETA_SEC, 5.0);
  const sWarn = Core.createBattleSession({ deterministic: true });
  const closeEnemy = Core.spawnEnemy(sWarn, 'hazmat', 0);
  closeEnemy.speedPct = 4.0;
  closeEnemy.yPct = Core.HAZARD_Y_PCT - 18.0; // ETA = 18.0 / 4.0 = 4.5s (<= 5.0s)
  const wEv = Core.tickBattle(sWarn, 0.05);
  assert.equal(wEv.dangerActive, true);
  assert.ok(wEv.dangerLanes.includes(0));
  assert.ok(wEv.dangerIntensity > 0);
  closeEnemy.yPct = 20.0; // Pushed far back (33.5 / 4.0 = 8.38s > 5.0s away)
  const wClear = Core.tickBattle(sWarn, 0.05);
  assert.equal(wClear.dangerActive, false);

  // Top extended row germs (negative yPct on tall portrait viewports) must get hit & knocked back properly
  const sTop = Core.createBattleSession({ deterministic: true, spawnYPct: -28 });
  sTop.spawningEnabled = false;
  const topGerm = Core.spawnEnemy(sTop, 'pinkSpiky', 2);
  topGerm.yPct = -20.0;
  assert.equal(Core.fireCannon(sTop, 2).fired, true);
  let topHit = false;
  for (let t = 0; t < 25; t++) {
    const step = Core.tickBattle(sTop, 0.05);
    if (step.hits.length) { topHit = true; break; }
  }
  assert.equal(topHit, true, 'Bullets must reach & hit germs in top extended row (yPct < -6)');
  assert.equal(topGerm.hp, 150);
  assert.ok(topGerm.yPct < -19.0, 'Top-row germ knockback must stay negative instead of snapping down to +2%');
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

  // Super germ Normal speed stays briskly between 3.0 and 3.25; small germs are noticeably faster (>= 3.9)
  const supPink = Core.ENEMY_TYPES.pinkSpiky;
  assert.ok(supPink.speedPct >= 3.0 && supPink.speedPct < 3.25);
  assert.ok(Core.ENEMY_TYPES.normalGerm1.speedPct >= 3.9 && Core.ENEMY_TYPES.normalGerm1.speedPct > supPink.speedPct);
});

test('Portrait-only orientation lock, 10-Bullet Revolver, Memorize Showcase & RC Games Integration', () => {
  const html = fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.ok(html.includes('rotate-overlay'));
  assert.ok(html.includes('Rotate to Portrait'));
  assert.ok(!html.includes('user-scalable'));
  assert.ok(!html.includes('theme-color'));
  assert.ok(html.includes('scene-core'));
  assert.ok(!html.includes('screen-video'), 'Video section must be removed');
  assert.ok(!html.includes('ambient-backdrop'), 'Ambient backdrop must be removed');
  assert.ok(html.includes('btn-fullscreen'), 'Native fullscreen toggle button must be present');
  assert.ok(!css.includes('is-stretched-fullscreen'), 'Fullscreen must not alter or stretch layout');
  assert.ok(fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war.js'), 'utf8').includes('requestFullscreen'), 'Fullscreen button must use native browser Fullscreen API');
  assert.ok(html.includes('cfw-page-4-gameplay-bg.webp'));
  assert.ok(html.includes('revolver-hud'));
  assert.ok(html.includes('revolver-slots'));
  assert.ok(html.includes('cfw-revolver-bullet-holder.webp'));
  assert.ok(!html.includes('btn-answer-to-reload'), 'Answer to reload overlay must be removed');
  assert.ok(fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war-core.js'), 'utf8').includes('staggerParity'));
  assert.ok(html.includes('question-count-badge'));
  assert.ok(html.includes('danger-edge-top'));
  assert.ok(html.includes('danger-edge-right'));
  assert.ok(css.includes('.danger-edge-left'));
  assert.ok(html.includes('memorize-answer-overlay'));
  assert.ok(html.includes('memorize-pill-text'));
  assert.ok(html.includes('breach-banner'));
  assert.ok(!html.includes('star-cap-subtitle'));
  assert.ok(html.includes('<!-- TESTING ONLY: Uncomment #difficulty-picker'));
  assert.ok(css.includes('.difficulty-picker'));
  assert.ok(css.includes('aspect-ratio: 9 / 16;'));
  assert.ok(css.includes('.edge-fill'));
  assert.ok(css.includes('object-fit: contain;'));
  assert.ok(!css.includes('ambient-backdrop'));
  assert.ok(!css.includes('object-fit: cover'));
  assert.ok(!html.includes('hud-defeated'));
  assert.ok(css.includes('@media (orientation: landscape)'));
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('-webkit-backdrop-filter'));
  assert.ok(css.includes('.revolver-slot'));
  assert.ok(css.includes('.is-breacher'));
  assert.ok(css.includes('.is-breaching'));
  assert.ok(css.includes('.lab-destruction-overlay'));
  assert.ok(html.includes('lab-destruction-overlay'));
  assert.ok(!html.includes('ammo-infinity'));
  const js = fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war.js'), 'utf8');
  const audioJs = fs.readFileSync(path.join(ROOT, 'assets/contamination-the-final-war-scripts/contamination-the-final-war-audio.js'), 'utf8');
  assert.ok(audioJs.includes('setHeartbeat'));
  assert.ok(audioJs.includes('duckHeartbeat'));
  assert.ok(audioJs.includes('_playAmplifiedBuffer'));
  assert.ok(audioJs.includes('heartbeat.mp3'));
  assert.ok(audioJs.includes('get-hit-super.mp3'));
  assert.ok(audioJs.includes('hitSuper'));
  assert.ok(audioJs.includes('this.bgmChannel.fadeTo(0'));
  assert.ok(js.includes('initEdgeExtensions'));
  assert.ok(js.includes('hitSuper'));
  assert.ok(js.includes('launchMemorizeAnswerShowcase'));
  assert.ok(js.includes('sharedFont'));
  assert.ok(js.includes('questionCountBadge'));
  assert.ok(js.includes('setHeartbeat'));
  assert.ok(!js.includes('startBriefing'));
  assert.ok(!js.includes('syncAmbientBackdrop'));
  assert.ok(!js.includes('tryEnterFullscreen'), 'Must not auto-toggle fullscreen on Play/Next click');
  assert.ok(js.includes('returnMemorizeAnswerShowcase'), 'Wrong answer showcase must return to source button');
  assert.ok(js.includes('animateBayToRevolver'), 'Bullets bay must animate back in');
  assert.ok(js.includes('swapToNextQuestion'), 'Question swaps must animate cleanly');
  assert.ok(css.includes('revolverBayEnter'));
  assert.ok(css.includes('quizBaySlideIn'));
  assert.ok(css.includes('cfw-grass-ext.webp'));
  assert.ok(css.includes('--app-h'));
  assert.ok(css.includes('safe-area-inset-bottom'));
  assert.ok(js.includes('syncViewportHeight'));
  assert.ok(!html.includes('maximum-scale'));
  assert.ok(css.includes('touch-action: none'));
  assert.ok(css.includes('-webkit-touch-callout: none'));
  assert.ok(js.includes('gesturestart'));
  assert.ok(js.includes('selectstart'));
  assert.ok(js.includes('dismissMobileKeyboard'));
  assert.ok(indexHtml.includes('poster-contamination-the-final-war'));
  assert.ok(swJs.includes('/assets/contamination-the-final-war-'));
});
