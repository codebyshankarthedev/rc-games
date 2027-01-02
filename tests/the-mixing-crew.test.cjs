const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Core = require('../assets/the-mixing-crew-scripts/the-mixing-crew-core.js');

test('The Mixing Crew Asset Manifest, Zero-Crop & Zero-Lag Rules (AGENTS.md §1 & §2)', () => {
  assert.ok(Core.ASSET_MANIFEST.images.length >= 60);
  for (const rel of Core.ASSET_MANIFEST.images) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing image asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty image asset: ${rel}`);
  }
  assert.equal(Core.ASSET_MANIFEST.audio.length, 12);
  for (const rel of Core.ASSET_MANIFEST.audio) {
    const p = path.join(ROOT, rel);
    assert.ok(fs.existsSync(p), `Missing audio asset: ${rel}`);
    assert.ok(fs.statSync(p).size > 44, `Empty audio asset: ${rel}`);
  }

  const html = fs.readFileSync(path.join(ROOT, 'assets/the-mixing-crew-scripts/the-mixing-crew.html'), 'utf8');
  assert.ok(html.includes('../shared/rc-media-preloader.js?v=1'), 'HTML must load RCMedia preloader first');
  assert.ok(html.includes('id="btn-fullscreen"'), 'HTML must include native #btn-fullscreen toggle');
  assert.ok(html.includes('aria-label="Toggle Fullscreen"'));
  assert.ok(!html.includes('is-stretched-fullscreen'), 'Must never include CSS stretched fullscreen');
  assert.ok(html.includes('id="btn-pour-tap"'), 'Must use Tap to Pour control');
  assert.ok(!html.includes('HOLD TO POUR'), 'Old Hold to Pour text must be removed');
  assert.ok(html.includes('id="demo-next-img"'), 'Demo must use single centered Next control');
  assert.ok(html.includes('id="modal-penalty"'), 'Penalty popups must render clean baked artwork');
  assert.ok(html.includes('id="screen-outcome"'), 'Outcome pages must render full-screen baked artwork');

  const css = fs.readFileSync(path.join(ROOT, 'assets/the-mixing-crew-scripts/the-mixing-crew.css'), 'utf8');
  assert.ok(css.includes('Fredoka'), 'Must use Fredoka rounded font matching artwork');
  assert.ok(css.includes('object-fit: fill'), 'Full-screen backgrounds must fill portrait devices with zero empty bars');
  assert.ok(css.includes('.main-liquid-layers {\n  width: 100%;\n  height: 100%;'), 'Main beaker liquid layers container must have height: 100%');
  assert.ok(html.includes('tmc-stp-panel.webp') && html.includes('tmc-stp-panel-shutter.webp'), 'STP panel must layer frame + shutter');

  const js = fs.readFileSync(path.join(ROOT, 'assets/the-mixing-crew-scripts/the-mixing-crew.js'), 'utf8');
  assert.ok(js.includes('RCMedia.preloadAll'), 'Must preload via RCMedia.preloadAll');
  assert.ok(js.includes('requestFullscreen'), 'Must use native Fullscreen API');
  assert.ok(js.includes('fullscreenchange'));
  assert.ok(js.includes('DEMO_BAKED_NEXT_SLIDES'));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/the-mixing-crew-scripts/the-mixing-crew-rules.md')));
});

test('150 Unique User Flavor Names Across All 6 Confusable Families', () => {
  assert.equal(Core.JUICE_POOLS.chocolate.length, 30);
  assert.equal(Core.JUICE_POOLS.almond.length, 30);
  assert.equal(Core.JUICE_POOLS.pistachio.length, 30);
  assert.equal(Core.JUICE_POOLS.candyAE.length, 20);
  assert.equal(Core.JUICE_POOLS.candyFJ.length, 20);
  assert.equal(Core.JUICE_POOLS.candyKO.length, 20);
  assert.equal(Core.JUICE_CATALOG.length, 150);
  assert.equal(new Set(Core.JUICE_CATALOG.map((j) => j.name)).size, 150, 'All 150 flavor names must be unique');
  assert.equal(new Set(Core.JUICE_CATALOG.map((j) => j.id)).size, 150, 'All 150 flavor IDs must be unique');
});

test('Dynamic Randomized & Activity-Ready 22-Employee Schedule (§1, §5.6, §9)', () => {
  const state = Core.createInitialState('2026-12-31', { mode: 'random', seed: 101 });
  assert.equal(state.employees.length, 22);
  assert.equal(state.formations.length, 21, '3 rounds x (6 teams of 3 + 1 team of 4) = 21 formations');

  // Verify teams are NOT pinned in sequential EMP001, EMP002, EMP003 order
  const firstMembers = state.formations[0].members;
  assert.notDeepEqual(firstMembers.slice(0, 3), ['EMP001', 'EMP002', 'EMP003']);

  // Verify activity mode also works seamlessly with backend activityScore field
  const actState = Core.createInitialState('2026-12-31', { mode: 'activity', seed: 202 });
  assert.equal(actState.assignmentMode, 'activity');
  assert.equal(actState.formations.length, 21);

  const empMixes = Core.getEmployeeMixes(state, state.activeEmployeeId);
  assert.equal(empMixes.length, 3);
  assert.equal(empMixes[0].label, 'Mix 1');
  assert.equal(empMixes[0].uiStatus, 'available');
  assert.equal(empMixes[1].uiStatus, 'locked');
  assert.equal(empMixes[2].uiStatus, 'locked');

  const team3 = state.formations.find((f) => f.teamSize === 3);
  const team4 = state.formations.find((f) => f.teamSize === 4);
  assert.ok(team3 && team4);
  assert.equal(team3.shelfJuiceIds.length, 10);
  const families3 = new Set(team3.shelfJuiceIds.map((id) => Core.getJuiceById(id).family));
  assert.equal(families3.size, 6, '10-jar shelf must mix across all 6 families — never all Chocolate');
  assert.equal(team3.beakerCapacity, 90);
  assert.equal(team3.playerTargetMl, 30);
  assert.equal(Core.getTeamChecklistOptions(team3).length, 9);
  const chkLabels3 = Core.getTeamChecklistOptions(team3).map((o) => o.displayLabel);
  assert.equal(new Set(chkLabels3).size, 9, 'All 9 checklist labels in a 3-player team must be unique');
  for (const empId of team3.members) {
    assert.equal(team3.memberStps[empId].reduce((a, s) => a + s.targetMl, 0), 30);
    assert.ok(team3.memberStps[empId].every((s) => s.targetMl % 5 === 0), 'STP targets must use exact 5/10 ml multiples');
    assert.ok(!team3.memberStps[empId].every((s) => s.targetMl === 10), 'Must mix 5 ml and 10 ml splits — never 10+10+10');
  }

  assert.equal(team4.shelfJuiceIds.length, 10);
  assert.equal(team4.beakerCapacity, 100);
  assert.equal(team4.playerTargetMl, 25);
  assert.equal(Core.getTeamChecklistOptions(team4).length, 12);
  const chkLabels4 = Core.getTeamChecklistOptions(team4).map((o) => o.displayLabel);
  assert.equal(new Set(chkLabels4).size, 12, 'All 12 checklist labels in a 4-player team must be unique');
  for (const empId of team4.members) {
    assert.equal(team4.memberStps[empId].reduce((a, s) => a + s.targetMl, 0), 25);
    assert.ok(team4.memberStps[empId].every((s) => s.targetMl % 5 === 0), 'STP targets must use exact 5/10 ml multiples');
  }
});

test('STP 5s Auto-Open, Shuffle on Close, and 35s / 75s Manual Gating (§5.1, §5.2)', () => {
  const state = Core.createInitialState('2026-12-31');
  const team = state.formations.find((f) => f.teamSize === 3);
  const empId = team.members[0];
  const s = Core.createGameplaySession(team, empId, { deterministic: true });

  assert.equal(s.stpOpen, true);
  assert.equal(s.stpViewsUsed, 1);
  assert.equal(s.phase, 'stp_modal');
  const initialOrder = s.beakerOrder.slice();

  const t1 = Core.tickGameplay(s, 5.1);
  assert.equal(t1.stpClosed, true);
  assert.equal(s.stpOpen, false);
  assert.equal(s.phase, 'playing');
  assert.notDeepEqual(s.beakerOrder, initialOrder, 'Beakers must shuffle after STP closes');

  assert.equal(Core.canOpenManualStp(s).allowed, false);
  Core.tickGameplay(s, 30.0);
  assert.equal(Core.canOpenManualStp(s).allowed, true);
  assert.equal(Core.openManualStp(s).viewsRemaining, 1);
  Core.tickGameplay(s, 5.1);

  assert.equal(Core.canOpenManualStp(s).allowed, false);
  Core.tickGameplay(s, 35.0);
  assert.equal(Core.canOpenManualStp(s).allowed, true);
  assert.equal(Core.openManualStp(s).viewsRemaining, 0);
  Core.tickGameplay(s, 5.1);

  assert.equal(Core.canOpenManualStp(s).reason, 'exhausted');
});

test('Tap-to-Pour, -10s Penalties, Glassware Placement, Contamination After Submit & Checklist Pass (§5.3–§6)', () => {
  const state = Core.createInitialState('2026-12-31');
  const team = state.formations.find((f) => f.teamSize === 3);
  const empId = team.members[0];
  const s = Core.createGameplaySession(team, empId, { deterministic: true });
  Core.tickGameplay(s, 5.1);

  const t0 = s.timeRemaining;
  const wrongJuiceId = s.shelfJuiceIds.find((id) => !s.stps.some((st) => st.juiceId === id));
  const wj = Core.selectJuiceBeaker(s, wrongJuiceId);
  assert.equal(wj.ok, false);
  assert.equal(wj.error, 'wrong_juice');
  assert.equal(Math.round(t0 - s.timeRemaining), 10);

  const stp0 = s.stps[0];
  const exactCup0 = stp0.targetMl >= 10 ? 10 : 5;
  assert.equal(Core.selectJuiceBeaker(s, stp0.juiceId).ok, true);
  assert.equal(Core.selectMeasuringGlass(s, exactCup0).ok, true);

  const t1 = s.timeRemaining;
  const badPour = Core.tapPourIntoCup(s, 1);
  assert.equal(badPour.ok, false);
  assert.equal(badPour.error, 'wrong_measure');
  assert.equal(Math.round(t1 - s.timeRemaining), 10);

  assert.equal(Core.tapPourIntoCup(s, exactCup0).ok, true);
  assert.equal(Core.pourCupIntoMainBeaker(s).ok, true);
  assert.ok(s.pendingDiscardCup);

  const t2 = s.timeRemaining;
  const badSlot = Core.placeUsedGlass(s, exactCup0 === 10 ? 5 : 10);
  assert.equal(badSlot.ok, false);
  assert.equal(badSlot.error, 'bad_practice');
  assert.equal(Math.round(t2 - s.timeRemaining), 10);

  assert.equal(Core.placeUsedGlass(s, exactCup0).ok, true);
  if (exactCup0 === 10) assert.equal(s.used10mlCount, 1);
  else assert.equal(s.used5mlCount, 1);

  // Contamination caught ONLY after Submit
  const sContam = Core.createGameplaySession(team, empId, { deterministic: true });
  Core.tickGameplay(sContam, 5.1);
  const c0Size = sContam.stps[0].targetMl >= 10 ? 10 : 5;
  const c1Size = sContam.stps[1].targetMl >= c0Size ? c0Size : 5;
  Core.selectJuiceBeaker(sContam, sContam.stps[0].juiceId);
  Core.selectMeasuringGlass(sContam, c0Size);
  Core.tapPourIntoCup(sContam, c0Size);
  Core.pourCupIntoMainBeaker(sContam);
  Core.placeUsedGlass(sContam, c0Size);
  Core.selectJuiceBeaker(sContam, sContam.stps[1].juiceId);
  Core.selectMeasuringGlass(sContam, c0Size, { reuseUsed: true });
  assert.equal(sContam.usedContaminatedGlass, true);
  assert.equal(sContam.phase, 'playing');
  if (c1Size === c0Size) {
    Core.tapPourIntoCup(sContam, c0Size);
    Core.pourCupIntoMainBeaker(sContam);
    Core.placeUsedGlass(sContam, c0Size);
  } else {
    // Even if 5 ml target fails exact 10 ml check, force contaminated completion path using exact cup + submit check:
    Core.selectMeasuringGlass(sContam, c1Size);
    Core.tapPourIntoCup(sContam, c1Size);
    Core.pourCupIntoMainBeaker(sContam);
    Core.placeUsedGlass(sContam, c1Size);
  }
  // Finish remaining STPs cleanly so submitMix reaches contamination check
  for (const stp of sContam.stps) {
    while (!stp.done) {
      Core.selectJuiceBeaker(sContam, stp.juiceId);
      const sz = (stp.targetMl - stp.pouredMl) >= 10 ? 10 : 5;
      Core.selectMeasuringGlass(sContam, sz);
      Core.tapPourIntoCup(sContam, sz);
      Core.pourCupIntoMainBeaker(sContam);
      Core.placeUsedGlass(sContam, sz);
    }
  }
  const subRes = Core.submitMix(sContam);
  assert.equal(subRes.error, 'contamination');
  assert.equal(subRes.retry, true);

  // Full win + checklist + ranking
  const sWin = Core.createGameplaySession(team, empId, { deterministic: true });
  Core.tickGameplay(sWin, 5.1);
  for (const stp of sWin.stps) {
    while (!stp.done) {
      Core.selectJuiceBeaker(sWin, stp.juiceId);
      const remMl = stp.targetMl - stp.pouredMl;
      const cupSize = remMl > 5 ? 10 : 5;
      Core.selectMeasuringGlass(sWin, cupSize);
      Core.tapPourIntoCup(sWin, Math.min(cupSize, remMl));
      Core.pourCupIntoMainBeaker(sWin);
      Core.placeUsedGlass(sWin, cupSize);
    }
  }
  assert.equal(sWin.mainBeakerMl, 30);
  assert.equal(Core.submitMix(sWin).ok, true);
  assert.equal(Core.submitChecklist(sWin, ['bad-1', 'bad-2', 'bad-3']).error, 'wrong_checklist');
  sWin.phase = 'checklist';
  assert.equal(Core.submitChecklist(sWin, sWin.stps.map((st) => st.stpId)).ok, true);

  const turnRes = Core.recordTurnCompletion(state, team.teamId, empId, 42, 100000);
  assert.equal(turnRes.teamCompleted, false);
  assert.equal(turnRes.nextPlayerEmpId, team.members[1]);
  assert.equal(Core.computeCrewRanking(state, team.teamId).badge, '1st');
});
