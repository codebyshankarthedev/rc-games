/**
 * Contamination: The Final War — GDD v1.1 Zero-DOM Core Engine, Quiz Director & Lane Simulation
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.ContaminationCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'rc_contamination_save_v1';
  const DAILY_STAR_CAP = 10;
  const STARS_PER_WIN = 1;
  const TOTAL_QUESTIONS_PER_VIDEO = 10;
  const REQUIRED_CORRECT_ANSWERS = 10;

  const LANE_COUNT = 4;
  const LANE_CENTERS_PCT = [18.0, 39.5, 60.5, 82.0];
  const MAX_AMMO = 10;
  const BULLET_DAMAGE = 50;
  const BULLET_SPEED_PCT = 86;
  const CANNON_MUZZLE_Y_PCT = 56.61;
  const HAZARD_Y_PCT = 54.81;
  const ENEMY_SPAWN_Y_PCT = -3.0;
  const MIN_LANE_SPAWN_GAP_PCT = 18.0;
  const MIN_STD_LANE_GAP_PCT = 15.0;
  const MIN_SUPER_LANE_GAP_PCT = 18.5;
  const MAX_ACTIVE_ENEMIES = 5;
  const DANGER_ETA_SEC = 5.0;

  const ASSET_MANIFEST = {
    images: [
      'assets/contamination-the-final-war-assets/cfw-game-preview-icon-500x500.webp',
      'assets/contamination-the-final-war-assets/cfw-next-button.webp',
      'assets/contamination-the-final-war-assets/cfw-push-notification.webp',
      'assets/contamination-the-final-war-assets/cfw-page-1-title/cfw-page-1-title-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-1.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-4.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-5.webp',
      'assets/contamination-the-final-war-assets/cfw-page-3-home-page/cfw-demo-button.webp',
      'assets/contamination-the-final-war-assets/cfw-page-3-home-page/cfw-page-3-home-page-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-3-home-page/cfw-play-button.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-answer-to-reload-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-bullet.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-bullet-1.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-grass-ext.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-hazard-line.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-health-bar-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-page-4-gameplay-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-revolver-bullet-holder.webp',
      'assets/contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-1-option-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-1-question-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-2-correct-answer-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-2-correct-option-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-2-wrong-option-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-3-wrong-answer-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-6-game over/cfw-page-6-game-over-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-6-game over/cfw-retry-button.webp',
      'assets/contamination-the-final-war-assets/cfw-page-7-star-earned/cfw-home-button.webp',
      'assets/contamination-the-final-war-assets/cfw-page-7-star-earned/cfw-page-7-1-star-earned-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-7-star-earned/cfw-page-7-2-star-already-earned-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-7-star-earned/cfw-play-again-button.webp',
      'assets/contamination-the-final-war-assets/cfw-page-7-star-earned/cfw-star.webp',
      'assets/contamination-the-final-war-assets/sprites/cannon-idle.png',
      'assets/contamination-the-final-war-assets/sprites/bullet-golden.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-1.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-2.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-3.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-4.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-5.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-6.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-7.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-8.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-9.png',
      'assets/contamination-the-final-war-assets/sprites/normal-germ-10.png'
    ],
    animations: [
      'assets/contamination-the-final-war-assets/sprites/cannon-fire.gif',
      'assets/contamination-the-final-war-assets/sprites/cannon-damage.gif',
      'assets/contamination-the-final-war-assets/sprites/char1_walk.gif',
      'assets/contamination-the-final-war-assets/sprites/char1_hit_left.gif',
      'assets/contamination-the-final-war-assets/sprites/char1_hit_right.gif',
      'assets/contamination-the-final-war-assets/sprites/char1_death.gif',
      'assets/contamination-the-final-war-assets/sprites/char1_smash.gif',
      'assets/contamination-the-final-war-assets/sprites/char2_walk.gif',
      'assets/contamination-the-final-war-assets/sprites/char2_hit_left.gif',
      'assets/contamination-the-final-war-assets/sprites/char2_hit_right.gif',
      'assets/contamination-the-final-war-assets/sprites/char2_death.gif',
      'assets/contamination-the-final-war-assets/sprites/char2_smash.gif',
      'assets/contamination-the-final-war-assets/sprites/char3_walk.gif',
      'assets/contamination-the-final-war-assets/sprites/char3_hit_left.gif',
      'assets/contamination-the-final-war-assets/sprites/char3_hit_right.gif',
      'assets/contamination-the-final-war-assets/sprites/char3_death.gif',
      'assets/contamination-the-final-war-assets/sprites/char3_smash.gif',
      'assets/contamination-the-final-war-assets/sprites/char4_walk.gif',
      'assets/contamination-the-final-war-assets/sprites/char4_hit_left.gif',
      'assets/contamination-the-final-war-assets/sprites/char4_hit_right.gif',
      'assets/contamination-the-final-war-assets/sprites/char4_death.gif',
      'assets/contamination-the-final-war-assets/sprites/char4_smash.gif',
      'assets/contamination-the-final-war-assets/sprites/char5_walk.gif',
      'assets/contamination-the-final-war-assets/sprites/char5_hit_left.gif',
      'assets/contamination-the-final-war-assets/sprites/char5_hit_right.gif',
      'assets/contamination-the-final-war-assets/sprites/char5_death.gif',
      'assets/contamination-the-final-war-assets/sprites/char5_smash.gif'
    ],
    videos: [
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-2.webm',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-3.webm'
    ],
    audio: [
      'assets/contamination-the-final-war-assets/audio/menu-bgm.mp3',
      'assets/contamination-the-final-war-assets/audio/game-bgm-1.mp3',
      'assets/contamination-the-final-war-assets/audio/game-bgm-2.mp3',
      'assets/contamination-the-final-war-assets/audio/bullet.mp3',
      'assets/contamination-the-final-war-assets/audio/get-hit.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-1.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-2.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-3.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-4.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-5.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-6.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-7.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-8.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-9.mp3',
      'assets/contamination-the-final-war-assets/audio/normal-germ-hit-10.mp3',
      'assets/contamination-the-final-war-assets/audio/get-hit-super.mp3',
      'assets/contamination-the-final-war-assets/audio/super-dude-hit-1.mp3',
      'assets/contamination-the-final-war-assets/audio/super-dude-hit-2.mp3',
      'assets/contamination-the-final-war-assets/audio/super-dude-hit-3.mp3',
      'assets/contamination-the-final-war-assets/audio/super-dude-hit-4.mp3',
      'assets/contamination-the-final-war-assets/audio/super-dude-hit-5.mp3',
      'assets/contamination-the-final-war-assets/audio/super-mike-hit-1.mp3',
      'assets/contamination-the-final-war-assets/audio/super-mike-hit-2.mp3',
      'assets/contamination-the-final-war-assets/audio/super-mike-hit-3.mp3',
      'assets/contamination-the-final-war-assets/audio/super-mike-hit-4.mp3',
      'assets/contamination-the-final-war-assets/audio/death-sfx.mp3',
      'assets/contamination-the-final-war-assets/audio/bullets-reload.mp3',
      'assets/contamination-the-final-war-assets/audio/correct-answer.mp3',
      'assets/contamination-the-final-war-assets/audio/wrong-answer.mp3',
      'assets/contamination-the-final-war-assets/audio/alert-siren.mp3',
      'assets/contamination-the-final-war-assets/audio/heartbeat.mp3',
      'assets/contamination-the-final-war-assets/audio/smashed-by-germ.mp3',
      'assets/contamination-the-final-war-assets/audio/gun-destroyed.mp3',
      'assets/contamination-the-final-war-assets/audio/level-failed.mp3',
      'assets/contamination-the-final-war-assets/audio/star-earned.mp3',
      'assets/contamination-the-final-war-assets/audio/sfx-click.wav',
      'assets/contamination-the-final-war-assets/audio/sfx-empty.wav'
    ]
  };

  // Difficulty Profiles (Default: 'normal' — lively balanced pace, noticeably slowed during reload quiz)
  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      label: 'Easy',
      speedMult: 0.74,
      reloadingMarchFactor: 0.20,
      waveGapMult: 1.25,
      superCooldownMult: 1.30,
      earlyMaxSupers: 1,
      lateMaxSupers: 1,
      superChance: 0.48,
      altHpChance: 0.15,
      diffBoostCap: 0.08
    },
    normal: {
      id: 'normal',
      label: 'Normal',
      speedMult: 0.88,
      reloadingMarchFactor: 0.26,
      waveGapMult: 1.0,
      superCooldownMult: 1.0,
      earlyMaxSupers: 1,
      lateMaxSupers: 2,
      superChance: 0.65,
      altHpChance: 0.28,
      diffBoostCap: 0.12
    },
    hard: {
      id: 'hard',
      label: 'Hard',
      speedMult: 1.08,
      reloadingMarchFactor: 0.38,
      waveGapMult: 0.82,
      superCooldownMult: 0.72,
      earlyMaxSupers: 2,
      lateMaxSupers: 3,
      superChance: 0.80,
      altHpChance: 0.45,
      diffBoostCap: 0.18
    }
  };

  function resolveDifficulty(level) {
    return DIFFICULTIES[level] || DIFFICULTIES.normal;
  }

  // 5 distinct color-locked animated Super Germ characters (Characters 1-5) + 2-hit standard germs (Normal baseline speed)
  const ENEMY_TYPES = {
    pinkSpiky: {
      id: 'pinkSpiky',
      name: 'Spiky Pink Super Germ',
      color: 'pink',
      family: 'microbe',
      tier: 'super',
      maxHp: 200,
      speedPct: 3.02,
      burstColor: '#f472b6',
      ringColor: '#ec4899',
      sprite: 'assets/contamination-the-final-war-assets/sprites/char1_walk.gif',
      hitLeftSprite: 'assets/contamination-the-final-war-assets/sprites/char1_hit_left.gif',
      hitRightSprite: 'assets/contamination-the-final-war-assets/sprites/char1_hit_right.gif',
      deathSprite: 'assets/contamination-the-final-war-assets/sprites/char1_death.gif',
      attackSprite: 'assets/contamination-the-final-war-assets/sprites/char1_smash.gif'
    },
    purpleTentacle: {
      id: 'purpleTentacle',
      name: 'Purple Tentacle Super Germ',
      color: 'purple',
      family: 'microbe',
      tier: 'super',
      maxHp: 200,
      speedPct: 3.08,
      burstColor: '#e879f9',
      ringColor: '#c026d3',
      sprite: 'assets/contamination-the-final-war-assets/sprites/char2_walk.gif',
      hitLeftSprite: 'assets/contamination-the-final-war-assets/sprites/char2_hit_left.gif',
      hitRightSprite: 'assets/contamination-the-final-war-assets/sprites/char2_hit_right.gif',
      deathSprite: 'assets/contamination-the-final-war-assets/sprites/char2_death.gif',
      attackSprite: 'assets/contamination-the-final-war-assets/sprites/char2_smash.gif'
    },
    blueSlime: {
      id: 'blueSlime',
      name: 'Blue Swirl Super Germ',
      color: 'blue',
      family: 'microbe',
      tier: 'super',
      maxHp: 200,
      speedPct: 3.18,
      burstColor: '#38bdf8',
      ringColor: '#0284c7',
      sprite: 'assets/contamination-the-final-war-assets/sprites/char3_walk.gif',
      hitLeftSprite: 'assets/contamination-the-final-war-assets/sprites/char3_hit_left.gif',
      hitRightSprite: 'assets/contamination-the-final-war-assets/sprites/char3_hit_right.gif',
      deathSprite: 'assets/contamination-the-final-war-assets/sprites/char3_death.gif',
      attackSprite: 'assets/contamination-the-final-war-assets/sprites/char3_smash.gif'
    },
    yellowTickler: {
      id: 'yellowTickler',
      name: 'Yellow Tickler Super Germ',
      color: 'yellow',
      family: 'microbe',
      tier: 'super',
      maxHp: 200,
      speedPct: 3.1,
      burstColor: '#facc15',
      ringColor: '#eab308',
      sprite: 'assets/contamination-the-final-war-assets/sprites/char4_walk.gif',
      hitLeftSprite: 'assets/contamination-the-final-war-assets/sprites/char4_hit_left.gif',
      hitRightSprite: 'assets/contamination-the-final-war-assets/sprites/char4_hit_right.gif',
      deathSprite: 'assets/contamination-the-final-war-assets/sprites/char4_death.gif',
      attackSprite: 'assets/contamination-the-final-war-assets/sprites/char4_smash.gif'
    },
    orangeNacheee: {
      id: 'orangeNacheee',
      name: 'Orange Nacheee Super Germ',
      color: 'orange',
      family: 'microbe',
      tier: 'super',
      maxHp: 200,
      speedPct: 3.12,
      burstColor: '#fb923c',
      ringColor: '#ea580c',
      sprite: 'assets/contamination-the-final-war-assets/sprites/char5_walk.gif',
      hitLeftSprite: 'assets/contamination-the-final-war-assets/sprites/char5_hit_left.gif',
      hitRightSprite: 'assets/contamination-the-final-war-assets/sprites/char5_hit_right.gif',
      deathSprite: 'assets/contamination-the-final-war-assets/sprites/char5_death.gif',
      attackSprite: 'assets/contamination-the-final-war-assets/sprites/char5_smash.gif'
    },
    normalGerm1: { id: 'normalGerm1', name: 'Purple Flask Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.02, burstColor: '#a855f7', ringColor: '#c084fc', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-1.png' },
    normalGerm2: { id: 'normalGerm2', name: 'Cyan Pill Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.10, burstColor: '#06b6d4', ringColor: '#22d3ee', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-2.png' },
    normalGerm3: { id: 'normalGerm3', name: 'Blue Spiky Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.18, burstColor: '#3b82f6', ringColor: '#60a5fa', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-3.png' },
    normalGerm4: { id: 'normalGerm4', name: 'Blue Tube Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.98, burstColor: '#3b82f6', ringColor: '#60a5fa', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-4.png' },
    normalGerm5: { id: 'normalGerm5', name: 'Orange Worm Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.14, burstColor: '#f97316', ringColor: '#fb923c', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-5.png' },
    normalGerm6: { id: 'normalGerm6', name: 'Yellow Hazmat Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.95, burstColor: '#eab308', ringColor: '#facc15', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-6.png' },
    normalGerm7: { id: 'normalGerm7', name: 'Magenta Bubble Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.08, burstColor: '#ec4899', ringColor: '#f472b6', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-7.png' },
    normalGerm8: { id: 'normalGerm8', name: 'Purple Crystal Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.22, burstColor: '#8b5cf6', ringColor: '#a78bfa', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-8.png' },
    normalGerm9: { id: 'normalGerm9', name: 'Red Barrel Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.96, burstColor: '#ef4444', ringColor: '#f87171', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-9.png' },
    normalGerm10: { id: 'normalGerm10', name: 'Pink Tip Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.12, burstColor: '#f43f5e', ringColor: '#fb7185', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-10.png' },
    hazmat: { id: 'hazmat', name: 'Yellow Hazmat Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.95, burstColor: '#eab308', ringColor: '#facc15', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-6.png' },
    flask: { id: 'flask', name: 'Purple Flask Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.02, burstColor: '#a855f7', ringColor: '#c084fc', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-1.png' },
    microbeBlue: { id: 'microbeBlue', name: 'Blue Spiky Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 4.18, burstColor: '#3b82f6', ringColor: '#60a5fa', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-3.png' }
  };

  // Curated 123-Question Laboratory Contamination Control Bank (from "29th jan- question for contamination.xlsx" No. 1-123)
  const SHEET_QUESTIONS = [
    { id: 'q1', topic: 'Sample', prompt: 'What should we use for each new sample?', options: [{ id: 'a', text: 'A Spatula kept only for it' }, { id: 'b', text: 'A common Spatula' }], correctOptionId: 'a' },
    { id: 'q2', topic: 'Sample', prompt: 'What decides where a sample should be stored?', options: [{ id: 'a', text: 'The condition on its label' }, { id: 'b', text: 'The test it is waiting for' }], correctOptionId: 'a' },
    { id: 'q3', topic: 'Sample', prompt: 'When should a sample go back into storage?', options: [{ id: 'a', text: 'After the portion is taken' }, { id: 'b', text: 'After the test is complete' }], correctOptionId: 'a' },
    { id: 'q4', topic: 'Sample', prompt: 'Two samples, same product. How should we handle them?', options: [{ id: 'a', text: 'One by one, same tool' }, { id: 'b', text: 'One by one, separate tools' }], correctOptionId: 'b' },
    { id: 'q5', topic: 'Sample', prompt: 'A used Spatula looks clean. What should we do?', options: [{ id: 'a', text: 'Use it once more' }, { id: 'b', text: 'Clean it as per SOP' }], correctOptionId: 'b' },
    { id: 'q6', topic: 'Sample', prompt: 'How should a sample wait for testing?', options: [{ id: 'a', text: 'Closed, on the work bench' }, { id: 'b', text: 'Closed, in correct storage' }], correctOptionId: 'b' },
    { id: 'q7', topic: 'Glassware', prompt: 'What proves that glassware cleaning is complete?', options: [{ id: 'a', text: 'Every checklist step is done' }, { id: 'b', text: 'The glass looks clear' }], correctOptionId: 'a' },
    { id: 'q8', topic: 'Glassware', prompt: 'What should follow the tap water rinse?', options: [{ id: 'a', text: 'Careful drying' }, { id: 'b', text: 'A DI water rinse' }], correctOptionId: 'b' },
    { id: 'q9', topic: 'Glassware', prompt: 'Two flasks are clean. Which one should we choose?', options: [{ id: 'a', text: 'The one dedicated to the test' }, { id: 'b', text: 'The one cleaned most recently' }], correctOptionId: 'a' },
    { id: 'q10', topic: 'Glassware', prompt: 'Glassware is washed and rinsed. When is it ready?', options: [{ id: 'a', text: 'Once it looks clear' }, { id: 'b', text: 'Once it is fully dry' }], correctOptionId: 'b' },
    { id: 'q11', topic: 'Glassware', prompt: 'What removes the last trace of detergent?', options: [{ id: 'a', text: 'A good rinse with DI water' }, { id: 'b', text: 'One more wash with hot water' }], correctOptionId: 'a' },
    { id: 'q12', topic: 'Glassware', prompt: 'When should a cleaning step be ticked?', options: [{ id: 'a', text: 'As soon as that step is done' }, { id: 'b', text: 'Once all steps are complete' }], correctOptionId: 'a' },
    { id: 'q13', topic: 'Glassware', prompt: 'How should clean glassware be arranged?', options: [{ id: 'a', text: 'By its size and shape' }, { id: 'b', text: 'By its dedicated use' }], correctOptionId: 'b' },
    { id: 'q14', topic: 'Glassware', prompt: 'On a busy day, how should we clean glassware?', options: [{ id: 'a', text: 'The key steps, done well' }, { id: 'b', text: 'All the steps, as usual' }], correctOptionId: 'b' },
    { id: 'q15', topic: 'Glassware', prompt: 'A flask was used for one minute. Where should it go?', options: [{ id: 'a', text: 'To the used-glassware area' }, { id: 'b', text: 'Back to its dedicated place' }], correctOptionId: 'a' },
    { id: 'q16', topic: 'HPLC', prompt: 'What prepares the mobile phase for use?', options: [{ id: 'a', text: 'Filtering and degassing' }, { id: 'b', text: 'Filtering and mixing' }], correctOptionId: 'a' },
    { id: 'q17', topic: 'HPLC', prompt: 'Mobile phase is freshly filtered. What comes next?', options: [{ id: 'a', text: 'Degas it' }, { id: 'b', text: 'Load it' }], correctOptionId: 'a' },
    { id: 'q18', topic: 'HPLC', prompt: 'What gives the next run a clean start?', options: [{ id: 'a', text: 'Completing the wash steps' }, { id: 'b', text: 'Restarting the system' }], correctOptionId: 'a' },
    { id: 'q19', topic: 'HPLC', prompt: 'A run is complete. What should come next?', options: [{ id: 'a', text: 'Save data and switch off' }, { id: 'b', text: 'Wash the system as per SOP' }], correctOptionId: 'b' },
    { id: 'q20', topic: 'HPLC', prompt: 'What helps to prevent carryover between injections?', options: [{ id: 'a', text: 'Changing the vial' }, { id: 'b', text: 'Washing the needle' }], correctOptionId: 'b' },
    { id: 'q21', topic: 'HPLC', prompt: 'What confirms that the HPLC system is clean?', options: [{ id: 'a', text: 'A blank run' }, { id: 'b', text: 'A standard run' }], correctOptionId: 'a' },
    { id: 'q22', topic: 'Reagent', prompt: 'When should we check the expiry date?', options: [{ id: 'a', text: 'When the bottle is opened' }, { id: 'b', text: 'Before every use' }], correctOptionId: 'b' },
    { id: 'q23', topic: 'Reagent', prompt: 'A reagent is in date. What else should we check?', options: [{ id: 'a', text: 'Its purity' }, { id: 'b', text: 'Its quantity' }], correctOptionId: 'a' },
    { id: 'q24', topic: 'Reagent', prompt: 'Reagent- Two bottles are open. Which one should we choose?', options: [{ id: 'a', text: 'The one in date and pure' }, { id: 'b', text: 'The one opened most recently' }], correctOptionId: 'a' },
    { id: 'q25', topic: 'Reagent', prompt: 'Same reagent, new bottle. Which dispenser is right?', options: [{ id: 'a', text: 'The one from the old bottle' }, { id: 'b', text: 'A clean one' }], correctOptionId: 'b' },
    { id: 'q26', topic: 'Reagent', prompt: 'Two clear reagents to transfer. What should we use?', options: [{ id: 'a', text: 'A dispenser for each one' }, { id: 'b', text: 'One wiped dispenser' }], correctOptionId: 'a' },
    { id: 'q27', topic: 'Reagent', prompt: 'How should a dispenser be before it touches a reagent?', options: [{ id: 'a', text: 'Freshly rinsed' }, { id: 'b', text: 'Fully clean and dry' }], correctOptionId: 'b' },
    { id: 'q28', topic: 'Reagent', prompt: 'When should a new reagent be labelled?', options: [{ id: 'a', text: 'Before it goes on the shelf' }, { id: 'b', text: 'As soon as it is prepared' }], correctOptionId: 'b' },
    { id: 'q29', topic: 'Reagent', prompt: 'What helps to trust a bottle?', options: [{ id: 'a', text: 'A complete, readable label' }, { id: 'b', text: 'A well-known brand name' }], correctOptionId: 'a' },
    { id: 'q30', topic: 'Reagent', prompt: 'What makes a reagent label complete?', options: [{ id: 'a', text: 'Name, date and expiry' }, { id: 'b', text: 'Name, colour and quantity' }], correctOptionId: 'a' },
    { id: 'q31', topic: 'Reagent', prompt: 'A bottle has lost its label. What should we do?', options: [{ id: 'a', text: 'Write a new label for it' }, { id: 'b', text: 'Set it aside and report it' }], correctOptionId: 'b' },
    { id: 'q32', topic: 'Water', prompt: 'DI water looks clear. What shows it is good to use?', options: [{ id: 'a', text: 'Its clear, clean look' }, { id: 'b', text: 'The latest monitoring record' }], correctOptionId: 'b' },
    { id: 'q33', topic: 'Water', prompt: 'When should we monitor DI water?', options: [{ id: 'a', text: 'At regular intervals' }, { id: 'b', text: 'If a result changes' }], correctOptionId: 'a' },
    { id: 'q34', topic: 'Water', prompt: 'What decides how long stored water can be used?', options: [{ id: 'a', text: 'Its holding time' }, { id: 'b', text: 'How well it is closed' }], correctOptionId: 'a' },
    { id: 'q35', topic: 'Water', prompt: 'Holding time ended an hour ago. What should we do?', options: [{ id: 'a', text: 'Use it after a quick look' }, { id: 'b', text: 'Take fresh water' }], correctOptionId: 'b' },
    { id: 'q36', topic: 'Water', prompt: 'Fresh DI water is collected. What should we write?', options: [{ id: 'a', text: 'Date and time' }, { id: 'b', text: 'Date and quantity' }], correctOptionId: 'a' },
    { id: 'q37', topic: 'Water', prompt: 'A water container is empty. What should come next?', options: [{ id: 'a', text: 'Refill it, then close it' }, { id: 'b', text: 'Clean it, then refill it' }], correctOptionId: 'b' },
    { id: 'q38', topic: 'Analyst', prompt: 'What protects a sample from direct contact?', options: [{ id: 'a', text: 'Well-washed hands' }, { id: 'b', text: 'A pair of clean gloves' }], correctOptionId: 'b' },
    { id: 'q39', topic: 'Analyst', prompt: 'When should gloves be changed?', options: [{ id: 'a', text: 'When they look used' }, { id: 'b', text: 'Every time the task changes' }], correctOptionId: 'b' },
    { id: 'q40', topic: 'Analyst', prompt: 'Gloved hands touch a door handle. What comes next?', options: [{ id: 'a', text: 'Change to a fresh pair' }, { id: 'b', text: 'Continue the work' }], correctOptionId: 'a' },
    { id: 'q41', topic: 'Analyst', prompt: 'A cough is coming. What should we do first?', options: [{ id: 'a', text: 'Cover the mouth with a glove' }, { id: 'b', text: 'Step away from the sample' }], correctOptionId: 'b' },
    { id: 'q42', topic: 'Analyst', prompt: 'A teammate asks a question. When should we answer?', options: [{ id: 'a', text: 'Right away, in a low voice' }, { id: 'b', text: 'After the sample is closed' }], correctOptionId: 'b' },
    { id: 'q43', topic: 'Analyst', prompt: 'Where should we hold a clean spatula?', options: [{ id: 'a', text: 'Near the tip, for control' }, { id: 'b', text: 'At the handle end' }], correctOptionId: 'b' },
    { id: 'q44', topic: 'Analyst', prompt: 'A glove has a tiny tear. What should we do?', options: [{ id: 'a', text: 'Change it now' }, { id: 'b', text: 'Wear another glove over it' }], correctOptionId: 'a' },
    { id: 'q45', topic: 'Analyst', prompt: 'After a short break, which gloves should we wear?', options: [{ id: 'a', text: 'A fresh pair' }, { id: 'b', text: 'The pair kept safely aside' }], correctOptionId: 'a' },
    { id: 'q46', topic: 'Instrument', prompt: 'What should we follow to clean an instrument?', options: [{ id: 'a', text: 'The general cleaning method' }, { id: 'b', text: 'Its own cleaning SOP' }], correctOptionId: 'b' },
    { id: 'q47', topic: 'Instrument', prompt: 'When should an instrument be cleaned?', options: [{ id: 'a', text: 'At the end of the day' }, { id: 'b', text: 'After every single use' }], correctOptionId: 'b' },
    { id: 'q48', topic: 'Instrument', prompt: 'A reading is recorded. What should come next?', options: [{ id: 'a', text: 'Clean the instrument' }, { id: 'b', text: 'Switch off the instrument' }], correctOptionId: 'a' },
    { id: 'q49', topic: 'Instrument', prompt: 'Powder falls on the balance. When should we clean it?', options: [{ id: 'a', text: 'After this weighing' }, { id: 'b', text: 'Right away' }], correctOptionId: 'b' },
    { id: 'q50', topic: 'Instrument', prompt: 'When should instrument cleaning be recorded?', options: [{ id: 'a', text: 'Right after cleaning' }, { id: 'b', text: 'At the end of the shift' }], correctOptionId: 'a' },
    { id: 'q51', topic: 'Instrument', prompt: 'What confirms that there is no carryover?', options: [{ id: 'a', text: 'A repeat sample reading' }, { id: 'b', text: 'A blank reading' }], correctOptionId: 'b' },
    { id: 'q52', topic: 'Instrument', prompt: 'The instrument is clean. What else should be clean?', options: [{ id: 'a', text: 'Its accessories' }, { id: 'b', text: 'Its outer cover' }], correctOptionId: 'a' },
    { id: 'q53', topic: 'Instrument', prompt: 'Gloves are on. Which side of a cuvette should we hold?', options: [{ id: 'a', text: 'Either side' }, { id: 'b', text: 'The frosted side' }], correctOptionId: 'b' },
    { id: 'q54', topic: 'Instrument', prompt: 'Where should a clean cuvette be kept?', options: [{ id: 'a', text: 'In its covered holder' }, { id: 'b', text: 'On a clean tissue' }], correctOptionId: 'a' },
    { id: 'q55', topic: 'Environment', prompt: 'The workspace bench looks clean. How should we begin?', options: [{ id: 'a', text: 'Clean it, then start' }, { id: 'b', text: 'Start, then clean it' }], correctOptionId: 'a' },
    { id: 'q56', topic: 'Environment', prompt: 'When should we clean the workspace?', options: [{ id: 'a', text: 'After the work is over' }, { id: 'b', text: 'Before and after work' }], correctOptionId: 'b' },
    { id: 'q57', topic: 'Environment', prompt: 'What should stay on the bench during work?', options: [{ id: 'a', text: 'Items for the present task' }, { id: 'b', text: 'Items for the whole day' }], correctOptionId: 'a' },
    { id: 'q58', topic: 'Environment', prompt: 'A few drops spill on the bench. What comes first?', options: [{ id: 'a', text: 'Clean it as per SOP' }, { id: 'b', text: 'Finish the step in hand' }], correctOptionId: 'a' },
    { id: 'q59', topic: 'Environment', prompt: 'A container is open for a short time. What is right?', options: [{ id: 'a', text: 'Keep it in sight' }, { id: 'b', text: 'Keep it covered' }], correctOptionId: 'b' },
    { id: 'q60', topic: 'Environment', prompt: 'Clean items are in the cupboard. What else is needed?', options: [{ id: 'a', text: 'A daily rinse' }, { id: 'b', text: 'A proper cover' }], correctOptionId: 'b' },
    { id: 'q61', topic: 'Environment', prompt: 'Which habit keeps the lab air flow steady?', options: [{ id: 'a', text: 'Keeping the doors closed' }, { id: 'b', text: 'Opening doors for fresh air' }], correctOptionId: 'a' },
    { id: 'q62', topic: 'Environment', prompt: 'Where should fine powder be handled?', options: [{ id: 'a', text: 'In a quiet corner of the lab' }, { id: 'b', text: 'Under controlled air flow' }], correctOptionId: 'b' },
    { id: 'q63', topic: 'Environment', prompt: 'What helps the hood to work well?', options: [{ id: 'a', text: 'A clear air path' }, { id: 'b', text: 'Bottles lined up at the back' }], correctOptionId: 'a' },
    { id: 'q64', topic: 'Best practices', prompt: 'A task is done every day. What should we follow?', options: [{ id: 'a', text: 'Hands-on experience' }, { id: 'b', text: 'The SOP, step by step' }], correctOptionId: 'b' },
    { id: 'q65', topic: 'Best practices', prompt: 'Used items are labelled. Where should we keep them?', options: [{ id: 'a', text: 'Next to the clean items' }, { id: 'b', text: 'Away from the clean items' }], correctOptionId: 'b' },
    { id: 'q66', topic: 'Best practices', prompt: 'What makes a label clear to everyone?', options: [{ id: 'a', text: 'Common team codes' }, { id: 'b', text: 'Full and readable details' }], correctOptionId: 'b' },
    { id: 'q67', topic: 'Best practices', prompt: 'The lab looks clean. When should we clean it?', options: [{ id: 'a', text: 'On the planned schedule' }, { id: 'b', text: 'When dust can be seen' }], correctOptionId: 'a' },
    { id: 'q68', topic: 'Best practices', prompt: 'What is the best sign of good housekeeping?', options: [{ id: 'a', text: 'Every item in its place' }, { id: 'b', text: 'Every item within reach' }], correctOptionId: 'a' },
    { id: 'q69', topic: 'Best practices', prompt: 'When should lab skills be refreshed?', options: [{ id: 'a', text: 'At regular intervals' }, { id: 'b', text: 'After an error' }], correctOptionId: 'a' },
    { id: 'q70', topic: 'Best practices', prompt: 'A step seems unclear. What should we do?', options: [{ id: 'a', text: 'Copy what a teammate does' }, { id: 'b', text: 'Ask a trained person' }], correctOptionId: 'b' },
    { id: 'q71', topic: 'Best practices', prompt: 'What brings accurate and reliable results?', options: [{ id: 'a', text: 'Care at every step' }, { id: 'b', text: 'Care at the final step' }], correctOptionId: 'a' },
    { id: 'q72', topic: 'HPLC', prompt: 'A new method starts today. Which column should we fit?', options: [{ id: 'a', text: 'The one already fitted' }, { id: 'b', text: 'A fresh one for the method' }], correctOptionId: 'b' },
    { id: 'q73', topic: 'HPLC', prompt: 'A fresh column is fitted. What should come next?', options: [{ id: 'a', text: 'Flush it as per SOP' }, { id: 'b', text: 'Inject the first sample' }], correctOptionId: 'a' },
    { id: 'q74', topic: 'HPLC', prompt: 'A used column gave good peaks. How should we store it?', options: [{ id: 'a', text: 'As it is, with ends closed' }, { id: 'b', text: 'Washed, with ends closed' }], correctOptionId: 'b' },
    { id: 'q75', topic: 'HPLC', prompt: 'What shows that a column is fit to use?', options: [{ id: 'a', text: 'A passed system check' }, { id: 'b', text: 'A clean outer look' }], correctOptionId: 'a' },
    { id: 'q76', topic: 'HPLC', prompt: 'Extra peaks appear in a blank. What should we check?', options: [{ id: 'a', text: 'The weight of the sample' }, { id: 'b', text: 'The column and the needle' }], correctOptionId: 'b' },
    { id: 'q77', topic: 'HPLC', prompt: 'The needle looks clean. When should we wash it?', options: [{ id: 'a', text: 'Between all injections' }, { id: 'b', text: 'After the full sample set' }], correctOptionId: 'a' },
    { id: 'q78', topic: 'HPLC', prompt: 'Which wash solvent suits the needle best?', options: [{ id: 'a', text: 'One that dissolves the sample' }, { id: 'b', text: 'One that dries quickly' }], correctOptionId: 'a' },
    { id: 'q79', topic: 'HPLC', prompt: 'What should be kept clean along with the needle?', options: [{ id: 'a', text: 'The vial tray' }, { id: 'b', text: 'The injector' }], correctOptionId: 'b' },
    { id: 'q80', topic: 'HPLC', prompt: 'A strong sample was just injected. What comes next?', options: [{ id: 'a', text: 'Needle wash and a blank' }, { id: 'b', text: 'The next sample, run twice' }], correctOptionId: 'a' },
    { id: 'q81', topic: 'HPLC', prompt: 'The needle wash bottle is low. What should we do?', options: [{ id: 'a', text: 'Top up the same bottle' }, { id: 'b', text: 'Fill a clean bottle afresh' }], correctOptionId: 'b' },
    { id: 'q82', topic: 'Instrument', prompt: 'The last sample was colourless. How should we clean?', options: [{ id: 'a', text: 'Fully, as per SOP' }, { id: 'b', text: 'Lightly, as it was clear' }], correctOptionId: 'a' },
    { id: 'q83', topic: 'Instrument', prompt: 'Where should we look for hidden sample traces?', options: [{ id: 'a', text: 'On the front panel' }, { id: 'b', text: 'In the corners and joints' }], correctOptionId: 'b' },
    { id: 'q84', topic: 'Instrument', prompt: 'What removes sample traces from an instrument?', options: [{ id: 'a', text: 'The strongest solvent' }, { id: 'b', text: 'The solvent named in the SOP' }], correctOptionId: 'b' },
    { id: 'q85', topic: 'Instrument', prompt: 'The next sample is the same product. What comes first?', options: [{ id: 'a', text: 'Clean the instrument' }, { id: 'b', text: 'Load it, as it matches' }], correctOptionId: 'a' },
    { id: 'q86', topic: 'Instrument', prompt: 'When are sample traces easiest to remove?', options: [{ id: 'a', text: 'Right after the reading' }, { id: 'b', text: 'Once they are fully dry' }], correctOptionId: 'a' },
    { id: 'q87', topic: 'Weighing balance', prompt: 'The balance pan looks clean. What comes first?', options: [{ id: 'a', text: 'Tare it and start' }, { id: 'b', text: 'Clean it as per SOP' }], correctOptionId: 'b' },
    { id: 'q88', topic: 'Weighing balance', prompt: 'Two powders to weigh. What should we do in between?', options: [{ id: 'a', text: 'Press tare and continue' }, { id: 'b', text: 'Clean the pan and the area' }], correctOptionId: 'b' },
    { id: 'q89', topic: 'Weighing balance', prompt: 'How should we clean powder from the balance?', options: [{ id: 'a', text: 'Gently, with a soft brush' }, { id: 'b', text: 'Quickly, with a puff of air' }], correctOptionId: 'a' },
    { id: 'q90', topic: 'Weighing balance', prompt: 'What should we weigh the powder in?', options: [{ id: 'a', text: 'A clean weighing vessel' }, { id: 'b', text: 'The clean pan, directly' }], correctOptionId: 'a' },
    { id: 'q91', topic: 'Weighing balance', prompt: 'Extra powder is on the spatula. Where should it go?', options: [{ id: 'a', text: 'Back into the same bottle' }, { id: 'b', text: 'To the waste, as per SOP' }], correctOptionId: 'b' },
    { id: 'q92', topic: 'Weighing balance', prompt: 'Powder is taken out. When should we close the bottle?', options: [{ id: 'a', text: 'Right away' }, { id: 'b', text: 'Once the weight is noted' }], correctOptionId: 'a' },
    { id: 'q93', topic: 'Weighing balance', prompt: 'When is the weight ready to be noted?', options: [{ id: 'a', text: 'Doors closed, reading steady' }, { id: 'b', text: 'As soon as a number shows' }], correctOptionId: 'a' },
    { id: 'q94', topic: 'Weighing balance', prompt: 'The last weighing is over. What should come next?', options: [{ id: 'a', text: 'Switch it off and cover it' }, { id: 'b', text: 'Clean it and fill the log' }], correctOptionId: 'b' },
    { id: 'q95', topic: 'Sample trays', prompt: 'Two products, both tightly closed. How to keep them?', options: [{ id: 'a', text: 'Together, as they are closed' }, { id: 'b', text: 'In their own individual trays' }], correctOptionId: 'b' },
    { id: 'q96', topic: 'Syringes', prompt: 'How should glass syringes be assigned?', options: [{ id: 'a', text: 'One for each vessel' }, { id: 'b', text: 'One for each analyst' }], correctOptionId: 'a' },
    { id: 'q97', topic: 'Filters & holders', prompt: 'A filter was left out of its pack. What is right?', options: [{ id: 'a', text: 'Check it and use it' }, { id: 'b', text: 'Take a fresh one instead' }], correctOptionId: 'b' },
    { id: 'q98', topic: 'Vials & caps', prompt: 'Washed and used vials look alike. What tells them apart?', options: [{ id: 'a', text: 'A label on each container' }, { id: 'b', text: 'The place they are kept in' }], correctOptionId: 'a' },
    { id: 'q99', topic: 'Syringes', prompt: 'Same vessel, next time point. Which syringe is right?', options: [{ id: 'a', text: 'The same one, rinsed' }, { id: 'b', text: 'A new disposable one' }], correctOptionId: 'b' },
    { id: 'q100', topic: 'Clear bench', prompt: 'Gloves touched a salt bottle. What comes next?', options: [{ id: 'a', text: 'Fresh gloves, then the flask' }, { id: 'b', text: 'A quick wipe, then the flask' }], correctOptionId: 'a' },
    { id: 'q101', topic: 'Solvents & solids', prompt: 'One test needs a solid and a solvent. How to keep them?', options: [{ id: 'a', text: 'In one tray for that test' }, { id: 'b', text: 'In two separate, marked trays' }], correctOptionId: 'b' },
    { id: 'q102', topic: 'Sonication', prompt: 'A flask comes out of the sonicator. What comes first?', options: [{ id: 'a', text: 'Dry the outside' }, { id: 'b', text: 'Open the stopper' }], correctOptionId: 'a' },
    { id: 'q103', topic: 'Sample trays', prompt: 'A pouch has powder on the outside. What comes first?', options: [{ id: 'a', text: 'Put it in a larger pouch' }, { id: 'b', text: 'Clean it, then store it' }], correctOptionId: 'b' },
    { id: 'q104', topic: 'Trays & covers', prompt: 'Where should we write the details of a solution?', options: [{ id: 'a', text: 'On the container' }, { id: 'b', text: 'On the foil cover' }], correctOptionId: 'a' },
    { id: 'q105', topic: 'Stoppers', prompt: 'Four flasks are open. Where does each stopper go?', options: [{ id: 'a', text: 'On any flask it fits' }, { id: 'b', text: 'Back on its own flask' }], correctOptionId: 'b' },
    { id: 'q106', topic: 'Trays & covers', prompt: 'A tray holds flasks, bottles and glass rods. What next?', options: [{ id: 'a', text: 'Sort them into own trays' }, { id: 'b', text: 'Arrange them neatly' }], correctOptionId: 'a' },
    { id: 'q107', topic: 'Volumetric flasks', prompt: 'A solution waits for five minutes. How should it wait?', options: [{ id: 'a', text: 'With its stopper nearby' }, { id: 'b', text: 'With its stopper fitted on' }], correctOptionId: 'b' },
    { id: 'q108', topic: 'Vials & caps', prompt: 'A capped vial is among the washed ones. What is right?', options: [{ id: 'a', text: 'Treat it as a used vial' }, { id: 'b', text: 'Use it first, as it is closed' }], correctOptionId: 'a' },
    { id: 'q109', topic: 'Solvents & solids', prompt: 'What keeps a solid safe from solvent drips?', options: [{ id: 'a', text: 'A tray of its own' }, { id: 'b', text: 'A tightly closed cap' }], correctOptionId: 'a' },
    { id: 'q110', topic: 'Stoppers', prompt: 'A stopper is taken off. Where should it rest?', options: [{ id: 'a', text: 'On a dry, clear bench' }, { id: 'b', text: 'On a clean, lint-free wipe' }], correctOptionId: 'b' },
    { id: 'q111', topic: 'Dissolution', prompt: 'The transfer tubing looks clear. What should we check?', options: [{ id: 'a', text: 'Residue along the inside' }, { id: 'b', text: 'The fit at both the ends' }], correctOptionId: 'a' },
    { id: 'q112', topic: 'Sonication', prompt: 'How should flasks go into the sonicator?', options: [{ id: 'a', text: 'Properly covered' }, { id: 'b', text: 'Open, to let the air out' }], correctOptionId: 'a' },
    { id: 'q113', topic: 'HPLC ports', prompt: 'A line moves to a new bottle. What comes first?', options: [{ id: 'a', text: 'Clean the end of the line' }, { id: 'b', text: 'Push it to the bottom' }], correctOptionId: 'a' },
    { id: 'q114', topic: 'Dissolution', prompt: 'When should sampling lines be flushed?', options: [{ id: 'a', text: 'After the last run' }, { id: 'b', text: 'After every single run' }], correctOptionId: 'b' },
    { id: 'q115', topic: 'Vials & caps', prompt: 'Clean vials are in a tray. What completes their storage?', options: [{ id: 'a', text: 'A lid that closes fully' }, { id: 'b', text: 'A clean, dry shelf' }], correctOptionId: 'a' },
    { id: 'q116', topic: 'Acids & bases', prompt: 'Acid and base trays are ready. How to place them?', options: [{ id: 'a', text: 'Side by side, both labelled' }, { id: 'b', text: 'With a clear gap between' }], correctOptionId: 'b' },
    { id: 'q117', topic: 'Filters & holders', prompt: 'Where should syringe filters be kept?', options: [{ id: 'a', text: 'On a clean sheet of paper' }, { id: 'b', text: 'In closed, labelled packs' }], correctOptionId: 'b' },
    { id: 'q118', topic: 'Butter paper', prompt: 'The butter paper box is used all day. How to keep it?', options: [{ id: 'a', text: 'With its lid on' }, { id: 'b', text: 'With its lid close by' }], correctOptionId: 'a' },
    { id: 'q119', topic: 'Acids & bases', prompt: 'An acid and a base are both sealed. How to store them?', options: [{ id: 'a', text: 'In separate, labelled trays' }, { id: 'b', text: 'Side by side in one tray' }], correctOptionId: 'a' },
    { id: 'q120', topic: 'Volumetric flasks', prompt: 'A clean flask has no stopper. What should we do?', options: [{ id: 'a', text: 'Pick a flask with a stopper' }, { id: 'b', text: 'Use it with a paper cover' }], correctOptionId: 'a' },
    { id: 'q121', topic: 'HPLC ports', prompt: 'Two HPLC lines need the same solvent. What is right?', options: [{ id: 'a', text: 'One large bottle for both' }, { id: 'b', text: 'One bottle for each line' }], correctOptionId: 'b' },
    { id: 'q122', topic: 'Clear bench', prompt: 'The bench is full, but neat. What should we do first?', options: [{ id: 'a', text: 'Start in the free corner' }, { id: 'b', text: 'Move out what is not in use' }], correctOptionId: 'b' },
    { id: 'q123', topic: 'Butter paper', prompt: 'The top butter paper looks dusty. What is right?', options: [{ id: 'a', text: 'Use the sheet below it' }, { id: 'b', text: 'Change the full stack' }], correctOptionId: 'b' }
  ];

  // GDD §9.2 Data-Driven Mission Question Catalog (13 themed banks covering all 123 sheet questions)
  const VIDEO_CATALOG = [
    { id: 'vid-sample-glassware', contentVersion: 4, title: 'Sample Tools & Glassware Prep', topic: 'Dedicated sample tools & checklist cleaning', durationSec: 12, keyPoints: ['Use dedicated tools for every sample.', 'Store samples per label conditions.', 'Rinse glassware thoroughly with DI water.'], questions: SHEET_QUESTIONS.slice(0, 10) },
    { id: 'vid-glassware-hplc', contentVersion: 4, title: 'Glassware Drying & HPLC Start', topic: 'Cleanroom glassware & mobile phase readiness', durationSec: 12, keyPoints: ['Confirm glassware is clean and dry before use.', 'Filter and degas HPLC mobile phase.', 'Follow checklist steps without skipping.'], questions: SHEET_QUESTIONS.slice(10, 20) },
    { id: 'vid-hplc-reagent', contentVersion: 4, title: 'HPLC Hygiene & Reagent Checks', topic: 'Blank verification, expiry & purity checks', durationSec: 12, keyPoints: ['Run blanks to confirm clean baseline.', 'Verify reagent expiry and purity before every use.', 'Use fresh dispensers for every bottle.'], questions: SHEET_QUESTIONS.slice(20, 30) },
    { id: 'vid-reagent-water', contentVersion: 4, title: 'Labelling & DI Water Monitoring', topic: 'Complete labels & water holding limits', durationSec: 12, keyPoints: ['Label new reagents immediately with expiry.', 'Report any unlabelled bottle cleanly.', 'Follow DI water monitoring and holding times.'], questions: SHEET_QUESTIONS.slice(30, 40) },
    { id: 'vid-analyst-sop', contentVersion: 4, title: 'Analyst PPE & Aseptic Technique', topic: 'Glove discipline & aseptic handling', durationSec: 12, keyPoints: ['Change gloves whenever tasks or contact change.', 'Step away from samples before coughing.', 'Hold spatulas cleanly at the handle end.'], questions: SHEET_QUESTIONS.slice(40, 50) },
    { id: 'vid-instrument-care', contentVersion: 4, title: 'Instrument Cleaning & Carryover', topic: 'Post-use cleaning & blank checks', durationSec: 12, keyPoints: ['Clean every instrument right after use.', 'Record cleaning immediately in the log.', 'Keep cuvettes and accessories clean and covered.'], questions: SHEET_QUESTIONS.slice(50, 60) },
    { id: 'vid-environment-airflow', contentVersion: 4, title: 'Bench Control & Lab Airflow', topic: 'Workspace order, spills & controlled airflow', durationSec: 12, keyPoints: ['Keep only current-task items on bench.', 'Clean spills right away per SOP.', 'Maintain unobstructed hood airflow.'], questions: SHEET_QUESTIONS.slice(60, 70) },
    { id: 'vid-best-practices-hplc', contentVersion: 4, title: 'Housekeeping & HPLC Column Prep', topic: 'Good housekeeping & column flushing', durationSec: 12, keyPoints: ['Follow SOPs step by step.', 'Flush fresh HPLC columns before sample runs.', 'Wash the needle between every injection.'], questions: SHEET_QUESTIONS.slice(70, 80) },
    { id: 'vid-hplc-carryover-clean', contentVersion: 4, title: 'Needle Wash & Trace Removal', topic: 'Between-injection wash & hidden traces', durationSec: 12, keyPoints: ['Use SOP-approved wash solvents.', 'Check corners and joints for hidden residue.', 'Clean balance pans before and between weighings.'], questions: SHEET_QUESTIONS.slice(80, 90) },
    { id: 'vid-balance-trays', contentVersion: 4, title: 'Balance Hygiene & Sample Trays', topic: 'Weighing control, syringes & tray separation', durationSec: 12, keyPoints: ['Never return extra powder to stock bottles.', 'Read steady weights with balance doors closed.', 'Keep products in individual trays.'], questions: SHEET_QUESTIONS.slice(90, 100) },
    { id: 'vid-solvents-stoppers', contentVersion: 4, title: 'Solvents, Sonication & Stoppers', topic: 'Tray separation, covered flasks & stoppers', durationSec: 12, keyPoints: ['Separate solids and solvents into marked trays.', 'Cover flasks during sonication.', 'Rest stoppers on clean lint-free wipes.'], questions: SHEET_QUESTIONS.slice(100, 110) },
    { id: 'vid-dissolution-storage', contentVersion: 4, title: 'Dissolution Lines & Chemical Gaps', topic: 'Flushing lines, filters & acid-base gaps', durationSec: 12, keyPoints: ['Flush sampling lines after every run.', 'Keep acids and bases separated with a clear gap.', 'Store syringe filters in closed, labelled packs.'], questions: SHEET_QUESTIONS.slice(110, 120) },
    { id: 'vid-final-controls', contentVersion: 4, title: 'Clear Bench & Final Controls', topic: 'Stoppers, HPLC ports & butter paper care', durationSec: 12, keyPoints: ['Give each HPLC line its own bottle.', 'Move unused items off the bench first.', 'Keep butter paper boxes properly covered.'], questions: SHEET_QUESTIONS.slice(113, 123) }
  ];

  const QUESTION_BANK = SHEET_QUESTIONS.slice();

  function validateVideoEntry(video) {
    if (!video || !video.id || !Array.isArray(video.questions) || video.questions.length !== TOTAL_QUESTIONS_PER_VIDEO) {
      return { valid: false, reason: `Mission bank must include ${TOTAL_QUESTIONS_PER_VIDEO} valid questions.` };
    }
    const qIds = new Set();
    for (let i = 0; i < video.questions.length; i++) {
      const q = video.questions[i];
      if (!q || !q.id || qIds.has(q.id) || !q.prompt || !Array.isArray(q.options) || q.options.length !== 2) {
        return { valid: false, reason: `Invalid question entry at index ${i}.` };
      }
      qIds.add(q.id);
      const optIds = new Set(q.options.map((o) => o && o.id).filter(Boolean));
      if (optIds.size !== 2 || !optIds.has(q.correctOptionId)) {
        return { valid: false, reason: `Question ${q.id} options or correctOptionId invalid.` };
      }
    }
    return { valid: true };
  }

  function shuffleCopy(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function selectRandomVideo(deterministic, _prevVideoId, usedIds) {
    const validCatalog = VIDEO_CATALOG.filter((v) => validateVideoEntry(v).valid);
    if (!validCatalog.length) return null;
    if (deterministic) return validCatalog[0];
    // Prioritize unseen questions across all 98 SOP scenarios before recycling any question
    if (QUESTION_BANK.length >= TOTAL_QUESTIONS_PER_VIDEO) {
      const seenSet = new Set(Array.isArray(usedIds) ? usedIds : []);
      const unseen = shuffleCopy(QUESTION_BANK.filter((q) => !seenSet.has(q.id)));
      let chosen;
      if (unseen.length >= TOTAL_QUESTIONS_PER_VIDEO) {
        chosen = unseen.slice(0, TOTAL_QUESTIONS_PER_VIDEO);
      } else {
        const pickedIds = new Set(unseen.map((q) => q.id));
        const recycled = shuffleCopy(QUESTION_BANK.filter((q) => !pickedIds.has(q.id)));
        chosen = unseen.concat(recycled).slice(0, TOTAL_QUESTIONS_PER_VIDEO);
      }
      return {
        id: 'sheet-mission-mix',
        contentVersion: 3,
        title: 'Contamination Control Challenge',
        topic: 'Randomized 10-question deck across 98 SOP scenarios',
        durationSec: 12,
        keyPoints: validCatalog[0].keyPoints,
        questions: chosen
      };
    }
    const idx = Math.floor(Math.random() * validCatalog.length);
    return validCatalog[idx];
  }

  function cloneQuestion(q, randomizeOptions) {
    const opts = q.options.map((o) => ({ id: o.id, text: o.text }));
    if (randomizeOptions && Math.random() < 0.5) {
      opts.reverse();
    }
    return {
      id: q.id,
      prompt: q.prompt,
      options: opts,
      correctOptionId: q.correctOptionId
    };
  }

  // Strictly 1 unique Super Germ color per lane across all 4 portrait lanes
  const SUPER_GERM_COLORS = [
    'pinkSpiky',
    'purpleTentacle',
    'blueSlime',
    'yellowTickler',
    'orangeNacheee'
  ];

  function buildLaneColorOrder(deterministic) {
    const order = SUPER_GERM_COLORS.slice();
    if (!deterministic) {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }
    }
    return order.slice(0, LANE_COUNT);
  }

  function createBattleSession(options) {
    const opts = options || {};
    const deterministic = !!opts.deterministic;
    const videoEntry = opts.videoEntry && validateVideoEntry(opts.videoEntry).valid
      ? opts.videoEntry
      : selectRandomVideo(deterministic, null, opts.usedQuestionIds);

    const runId = opts.runId || `run_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const diffProfile = resolveDifficulty(opts.difficulty);

    const laneEnemyTypes = buildLaneColorOrder(deterministic);

    const cannons = [];
    for (let i = 0; i < LANE_COUNT; i++) {
      cannons.push({
        id: `cannon-${i}`,
        lane: i,
        cooldown: 0,
        recoil: 0,
        fireAnimTimer: 0,
        damageAnimTimer: 0,
        shotCount: 0
      });
    }

    const questionsById = {};
    const unaskedQueue = [];
    if (videoEntry) {
      videoEntry.questions.forEach((q) => {
        questionsById[q.id] = q;
        unaskedQueue.push(q.id);
      });
    }

    const session = {
      runId,
      difficulty: diffProfile.id,
      status: 'playing', // 'playing' | 'reloading' | 'won' | 'gameover'
      deterministic,
      paused: false,
      elapsed: 0,
      spawnYPct: typeof opts.spawnYPct === 'number' ? opts.spawnYPct : ENEMY_SPAWN_Y_PCT,
      videoId: videoEntry ? videoEntry.id : 'invalid',
      contentVersion: videoEntry ? videoEntry.contentVersion : 0,
      laneEnemyTypes,
      laneSpawnCounts: new Array(LANE_COUNT).fill(0),
      waveSpawnCooldown: 0.25,
      waveBatchIndex: 0,
      staggerParity: deterministic ? 0 : (Math.random() < 0.5 ? 0 : 1),
      superSpawnCooldown: +((deterministic ? 6.5 : (7.0 + Math.random() * 3.5)) * diffProfile.superCooldownMult).toFixed(2),
      ammo: MAX_AMMO,
      maxAmmo: MAX_AMMO,
      reloadTarget: 0,
      reloadIntervalSec: 0.055,
      reloadTimer: 0,
      reloadJustPopped: 0,
      reloaderPulse: 0,
      cannons,
      enemies: [],
      bullets: [],
      laneCooldowns: new Array(LANE_COUNT).fill(0),
      spawningEnabled: true,
      unlimitedAmmo: false,
      totalSpawned: 0,
      nextEnemyId: 1,
      nextBulletId: 1,
      defeatedCount: 0,
      score: 0,
      totalQuestions: unaskedQueue.length,
      questionsById,
      unaskedQueue,
      missedQueue: [],
      completedIds: [],
      askedIds: [],
      wrongAnswerCount: 0,
      usedQuestionIds: Array.isArray(opts.usedQuestionIds) ? opts.usedQuestionIds.slice() : [],
      lastQuestionId: null,
      questionOpenElapsed: 0,
      lastReloadIntervalSec: 0.055,
      activeReloadLane: null,
      activeQuestion: null,
      showingRightAnswer: false,
      breachedEnemy: null,
      danger: { active: false, intensity: 0, minEtaSec: Infinity, lanes: [] }
    };

    return session;
  }

  function getLanePairGapPct(frontEnemy, backEnemy) {
    if ((frontEnemy && frontEnemy.tier === 'super') || (backEnemy && backEnemy.tier === 'super')) {
      return MIN_SUPER_LANE_GAP_PCT;
    }
    return MIN_STD_LANE_GAP_PCT;
  }

  function hasLaneClearance(session, laneIdx) {
    const laneEnemies = session.enemies.filter((e) => e.lane === laneIdx);
    if (laneEnemies.length >= 2) return false;
    const spawnY = typeof session.spawnYPct === 'number' ? session.spawnYPct : ENEMY_SPAWN_Y_PCT;
    return !laneEnemies.some((e) => (e.yPct - spawnY) < MIN_LANE_SPAWN_GAP_PCT);
  }

  function enforceLaneSpacing(session, minYPct) {
    for (let l = 0; l < LANE_COUNT; l++) {
      const inLane = [];
      for (let i = 0; i < session.enemies.length; i++) {
        if (session.enemies[i].lane === l) inLane.push(session.enemies[i]);
      }
      if (inLane.length < 2) continue;
      inLane.sort((a, b) => b.yPct - a.yPct);
      for (let k = 1; k < inLane.length; k++) {
        const front = inLane[k - 1];
        const back = inLane[k];
        const reqGap = getLanePairGapPct(front, back);
        if (back.yPct > front.yPct - reqGap) {
          back.yPct = Math.max(minYPct - reqGap, front.yPct - reqGap);
          if (front.knockVelY < back.knockVelY) {
            back.knockVelY = front.knockVelY;
          }
        }
      }
    }
  }

  function spawnEnemy(session, typeKey, lane, customHp) {
    if (!session || session.status === 'gameover' || session.status === 'won') return null;
    const laneIdx = Math.max(0, Math.min(LANE_COUNT - 1, lane));
    // Require clear vertical gap from spawn entry and cap max 2 living germs per lane (no overlapping sprites)
    if (!hasLaneClearance(session, laneIdx)) return null;

    const diffProfile = resolveDifficulty(session.difficulty);
    const def = ENEMY_TYPES[typeKey] || ENEMY_TYPES.hazmat;
    const resolvedHp = (typeof customHp === 'number' && customHp > 0) ? customHp : def.maxHp;

    // Difficulty-scaled speed + gentle wave progression
    const diffBoost = 1 + Math.min(diffProfile.diffBoostCap, session.completedIds.length * 0.035 + session.elapsed * 0.0014);

    const enemy = {
      id: session.nextEnemyId++,
      typeKey: def.id,
      name: def.name,
      family: def.family || 'humanoid',
      tier: def.tier || 'standard',
      sprite: def.sprite,
      hitLeftSprite: def.hitLeftSprite || null,
      hitRightSprite: def.hitRightSprite || null,
      deathSprite: def.deathSprite || null,
      attackSprite: def.attackSprite || null,
      burstColor: def.burstColor || '#e879f9',
      ringColor: def.ringColor || '#a855f7',
      lane: laneIdx,
      xPct: LANE_CENTERS_PCT[laneIdx],
      yPct: typeof session.spawnYPct === 'number' ? session.spawnYPct : ENEMY_SPAWN_Y_PCT,
      hp: resolvedHp,
      maxHp: resolvedHp,
      speedPct: +(def.speedPct * diffProfile.speedMult * diffBoost).toFixed(3),
      hitFlash: 0,
      hitStun: 0,
      hitScale: 0,
      hitAnimTimer: 0,
      hitCount: 0,
      knockVelY: 0,
      walkPhase: session.deterministic ? 0 : Math.random() * 6.28
    };
    session.enemies.push(enemy);
    session.totalSpawned += 1;
    return enemy;
  }

  function fireCannon(session, laneIdx) {
    if (!session || session.status !== 'playing' || session.paused) {
      return { fired: false, empty: false, locked: session ? session.status === 'reloading' : false };
    }
    const cannon = session.cannons[laneIdx];
    if (!cannon) return { fired: false, empty: false };

    if ((session.ammo || 0) <= 0) {
      if ((session.reloadTarget || 0) > 0) {
        return { fired: false, empty: false, reloading: true, lane: laneIdx };
      }
      return { fired: false, empty: true, lane: laneIdx };
    }
    if (cannon.cooldown > 0) {
      return { fired: false, empty: false, cooldown: true };
    }

    // Strictly consume 1 shared bullet per shot; bullets are restored only after answering a question right
    session.ammo = Math.max(0, (session.ammo || 0) - 1);
    if ((session.reloadTarget || 0) > session.ammo) {
      session.reloadTarget = Math.max(session.ammo, session.reloadTarget - 1);
    }
    cannon.cooldown = 0.22;
    cannon.recoil = 1.0;
    cannon.fireAnimTimer = 0.39;
    cannon.shotCount = (cannon.shotCount || 0) + 1;

    const bullet = {
      id: session.nextBulletId++,
      lane: laneIdx,
      xPct: LANE_CENTERS_PCT[laneIdx],
      yPct: CANNON_MUZZLE_Y_PCT,
      damage: BULLET_DAMAGE
    };
    session.bullets.push(bullet);
    return {
      fired: true,
      empty: false,
      unlimited: session.unlimitedAmmo,
      nowEmpty: session.ammo === 0,
      lane: laneIdx,
      ammoLeft: session.ammo,
      bullet
    };
  }

  function recordAskedQuestion(session, qId) {
    if (!session || !qId) return;
    if (!session.askedIds) session.askedIds = [];
    if (!session.askedIds.includes(qId)) session.askedIds.push(qId);
    if (!session.usedQuestionIds) session.usedQuestionIds = [];
    if (!session.usedQuestionIds.includes(qId)) session.usedQuestionIds.push(qId);
  }

  function selectNextQuestionId(session) {
    const asked = new Set(session.askedIds || []);
    const completed = new Set(session.completedIds || []);

    // Priority 1: never-asked questions from this battle's randomized deck
    while (session.unaskedQueue.length > 0) {
      const candidate = session.unaskedQueue.shift();
      if (!asked.has(candidate) && !completed.has(candidate)) {
        return candidate;
      }
    }

    // Priority 2: pull a fresh unseen question across ALL 98 questions in QUESTION_BANK (never repeat!)
    const globalSeen = new Set(session.usedQuestionIds || []);
    let pool = QUESTION_BANK.filter((q) => !asked.has(q.id) && !completed.has(q.id) && !globalSeen.has(q.id));
    if (pool.length === 0) {
      pool = QUESTION_BANK.filter((q) => !asked.has(q.id) && !completed.has(q.id));
    }
    if (pool.length === 0) {
      // Only recycle once every single question out of 98 has been asked in this session
      session.askedIds = [];
      pool = QUESTION_BANK.filter((q) => q.id !== session.lastQuestionId);
      if (pool.length === 0) pool = QUESTION_BANK;
    }

    const picked = session.deterministic
      ? pool[0]
      : pool[Math.floor(Math.random() * pool.length)];
    if (!picked) return null;
    session.questionsById[picked.id] = picked;
    return picked.id;
  }

  function ensureActiveQuestion(session) {
    if (!session || session.status === 'gameover' || session.status === 'won') return null;
    if (session.activeQuestion) return session.activeQuestion;
    const nextId = selectNextQuestionId(session);
    if (!nextId || !session.questionsById[nextId]) return null;
    recordAskedQuestion(session, nextId);
    session.lastQuestionId = nextId;
    session.questionOpenElapsed = session.elapsed;
    session.activeQuestion = cloneQuestion(session.questionsById[nextId], !session.deterministic);
    return session.activeQuestion;
  }

  function openReloadQuestion(session, laneIdx) {
    if (!session || session.status !== 'playing' || session.paused) return null;
    if ((session.ammo || 0) >= MAX_AMMO || (session.reloadTarget || 0) > (session.ammo || 0)) return null;
    session.status = 'reloading';
    session.activeReloadLane = typeof laneIdx === 'number' ? laneIdx : 0;
    return ensureActiveQuestion(session);
  }

  function computeReloadIntervalSec(answerTimeSec) {
    const clamped = Math.max(0.15, Number(answerTimeSec) || 0.15);
    return +Math.min(0.15, Math.max(0.035, 0.035 + clamped * 0.02)).toFixed(3);
  }

  function answerReloadQuestion(session, chosenOptionId, answerElapsedOverride) {
    if (!session || (session.status !== 'playing' && session.status !== 'reloading') || !session.activeQuestion) {
      return { valid: false };
    }
    const q = session.activeQuestion;
    const chosenId = typeof chosenOptionId === 'number'
      ? (q.options[chosenOptionId] && q.options[chosenOptionId].id)
      : chosenOptionId;

    const correct = chosenId === q.correctOptionId;
    const lane = session.activeReloadLane;

    if (correct) {
      if (!session.completedIds.includes(q.id)) {
        session.completedIds.push(q.id);
      }
      session.missedQueue = session.missedQueue.filter((id) => id !== q.id);
      session.score += 50;

      const answerTimeSec = typeof answerElapsedOverride === 'number'
        ? Math.max(0.15, answerElapsedOverride)
        : Math.max(0.15, session.elapsed - (session.questionOpenElapsed || 0));
      const FIXED_BULLET_ADD_SEC = 0.055;
      session.lastReloadIntervalSec = FIXED_BULLET_ADD_SEC;

      const allCompleted = session.completedIds.length >= session.totalQuestions;
      if (allCompleted) {
        session.spawningEnabled = false;
      }

      session.reloaderPulse = 1.0;
      if ((session.ammo || 0) < MAX_AMMO) {
        session.reloadTarget = MAX_AMMO;
        session.reloadIntervalSec = FIXED_BULLET_ADD_SEC;
        session.reloadTimer = FIXED_BULLET_ADD_SEC;
      } else {
        session.reloadTarget = 0;
        session.reloadTimer = 0;
      }

      session.activeReloadLane = null;
      session.activeQuestion = null;

      return {
        valid: true,
        correct: true,
        lane,
        questionId: q.id,
        answerTimeSec,
        reloadIntervalSec: FIXED_BULLET_ADD_SEC,
        reloaded: true,
        newAmmoTarget: MAX_AMMO,
        allCompleted,
        unlimitedUnlocked: allCompleted,
        completedCount: session.completedIds.length,
        totalQuestions: session.totalQuestions
      };
    }

    // Wrong answer: do NOT reload bullets, NEVER repeat the same question — swap immediately to a fresh unseen question
    session.wrongAnswerCount = (session.wrongAnswerCount || 0) + 1;
    if (!session.completedIds.includes(q.id) && !session.missedQueue.includes(q.id)) {
      session.missedQueue.push(q.id);
    }

    const nextId = selectNextQuestionId(session);
    const nextQ = nextId && session.questionsById[nextId]
      ? cloneQuestion(session.questionsById[nextId], !session.deterministic)
      : null;
    if (nextQ) {
      recordAskedQuestion(session, nextQ.id);
      session.lastQuestionId = nextQ.id;
      session.questionOpenElapsed = session.elapsed;
      session.activeQuestion = nextQ;
    }

    return {
      valid: true,
      correct: false,
      lane,
      questionId: q.id,
      wrongAnswerCount: session.wrongAnswerCount,
      reloaded: false,
      unlimitedUnlocked: false,
      nextQuestion: session.activeQuestion
    };
  }

  function resumeFromReload(session) {
    if (!session || session.status === 'gameover' || session.status === 'won') return false;
    session.activeReloadLane = null;
    session.activeQuestion = null;
    session.status = 'playing';
    if (session.completedIds.length >= session.totalQuestions && !session.spawningEnabled && session.enemies.length === 0) {
      session.status = 'won';
    }
    return true;
  }

  function tickBattle(session, dtSec) {
    if (!session || (session.status !== 'playing' && session.status !== 'reloading') || session.paused) {
      return { hits: [], kills: [], spawned: [], loadedBullets: [], breached: false, won: false };
    }
    const dt = Math.max(0, Math.min(0.1, Number(dtSec) || 0));
    session.elapsed += dt;

    // Cannon fire cooldown, recoil & animation timers
    session.cannons.forEach((c) => {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
      if (c.recoil > 0) c.recoil = Math.max(0, c.recoil - dt * 5.2);
      if (c.fireAnimTimer > 0) c.fireAnimTimer = Math.max(0, c.fireAnimTimer - dt);
      if (c.damageAnimTimer > 0) c.damageAnimTimer = Math.max(0, c.damageAnimTimer - dt);
    });

    // Shared 10-bullet Revolver chamber progressive refill after a right answer
    const loadedBullets = [];
    if (session.reloadJustPopped > 0) {
      session.reloadJustPopped = Math.max(0, session.reloadJustPopped - dt * 5.0);
    }
    if (session.reloaderPulse > 0) {
      session.reloaderPulse = Math.max(0, session.reloaderPulse - dt * 1.35);
    }
    if ((session.reloadTarget || 0) > (session.ammo || 0)) {
      session.reloadTimer -= dt;
      while ((session.reloadTarget || 0) > (session.ammo || 0) && session.reloadTimer <= 0) {
        session.ammo += 1;
        session.reloadJustPopped = 1.0;
        session.reloaderPulse = Math.max(session.reloaderPulse || 0, 0.85);
        loadedBullets.push({ ammo: session.ammo });
        if (session.ammo < session.reloadTarget) {
          session.reloadTimer += Math.max(0.025, session.reloadIntervalSec || 0.045);
        } else {
          session.reloadTimer = 0;
          session.reloadTarget = 0;
        }
      }
    } else {
      session.reloadTarget = 0;
      session.reloadTimer = 0;
    }

    // Strict 1-per-lane Batch Spawn Director:
    // - Never lines up all 5 lanes evenly at once; instead randomly spawns 1, 2, or 3 germs per wave beat.
    // - Normal 2-hit germs (all 10 variants) appear randomly in any of the 5 lanes; Super Germs filter in randomly (1-2 max active, 1 color per lane).
    const STANDARD_GERM_TYPES = [
      'normalGerm1', 'normalGerm2', 'normalGerm3', 'normalGerm4', 'normalGerm5',
      'normalGerm6', 'normalGerm7', 'normalGerm8', 'normalGerm9', 'normalGerm10'
    ];
    const spawned = [];
    if (session.superSpawnCooldown > 0) {
      session.superSpawnCooldown = Math.max(0, session.superSpawnCooldown - dt);
    }
    if (session.spawningEnabled && !session.unlimitedAmmo && session.enemies.length < MAX_ACTIVE_ENEMIES) {
      const freeLanes = [];
      for (let l = 0; l < LANE_COUNT; l++) {
        if (hasLaneClearance(session, l)) freeLanes.push(l);
      }

      if (session.enemies.length === 0 && session.waveSpawnCooldown > 0.45) {
        session.waveSpawnCooldown = 0.45;
      }

      session.waveSpawnCooldown -= dt;
      if (session.waveSpawnCooldown <= 0 && freeLanes.length > 0) {
        const roomLeft = MAX_ACTIVE_ENEMIES - session.enemies.length;
        // Alternate staggered checkerboard pairs: [0,2] <-> [1,3] so germs enter 1-by-1 / row-staggered (never a flat wall)
        const parity = (session.staggerParity || 0) % 2;
        const preferredPattern = parity === 0 ? [0, 2] : [1, 3];
        let lanePool = preferredPattern.filter((l) => freeLanes.includes(l));
        if (lanePool.length === 0) {
          lanePool = freeLanes.slice();
        }
        session.staggerParity = 1 - parity;

        let batchSize;
        if (session.deterministic) {
          const detBatches = [2, 2, 1, 2];
          batchSize = detBatches[session.waveBatchIndex % detBatches.length];
        } else {
          // 1 or 2 staggered germs per beat matching the alternating [1,3] / [2,4] checkerboard pattern
          batchSize = Math.random() < 0.30 ? 1 : 2;
          for (let i = lanePool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = lanePool[i];
            lanePool[i] = lanePool[j];
            lanePool[j] = tmp;
          }
        }
        session.waveBatchIndex = (session.waveBatchIndex || 0) + 1;

        const diffProfile = resolveDifficulty(session.difficulty);
        const maxActiveSupers = session.completedIds.length >= 3 ? diffProfile.lateMaxSupers : diffProfile.earlyMaxSupers;
        const spawnCount = Math.min(batchSize, lanePool.length, roomLeft);

        for (let bi = 0; bi < spawnCount; bi++) {
          const l = lanePool[bi];
          const count = session.laneSpawnCounts ? session.laneSpawnCounts[l] : 0;
          const activeSupers = session.enemies.filter((e) => e.tier === 'super').length;
          const canSpawnSuper = count >= 1
            && session.totalSpawned >= 3
            && (session.superSpawnCooldown || 0) <= 0
            && activeSupers < maxActiveSupers
            && (session.deterministic || Math.random() < diffProfile.superChance);

          const typeKey = canSpawnSuper
            ? ((session.laneEnemyTypes && session.laneEnemyTypes[l]) || SUPER_GERM_COLORS[l])
            : STANDARD_GERM_TYPES[session.deterministic
              ? ((l + count) % STANDARD_GERM_TYPES.length)
              : Math.floor(Math.random() * STANDARD_GERM_TYPES.length)];

          const created = spawnEnemy(session, typeKey, l);
          if (created) {
            if (session.laneSpawnCounts) session.laneSpawnCounts[l] = count + 1;
            if (created.tier === 'super') {
              session.superSpawnCooldown = session.deterministic
                ? 4.6 * diffProfile.superCooldownMult
                : +((3.8 + Math.random() * 3.8) * diffProfile.superCooldownMult).toFixed(2);
            }
            spawned.push(created);
          }
        }

        // Stagger gap so the previous beat clears ~1 tile before the complementary lanes enter
        if (session.deterministic) {
          session.waveSpawnCooldown = (spawnCount === 1 ? 1.85 : 2.35) * diffProfile.waveGapMult;
        } else {
          const baseGap = spawnCount === 1 ? 1.85 : 2.35;
          session.waveSpawnCooldown = +((baseGap + Math.random() * 0.85) * diffProfile.waveGapMult).toFixed(2);
        }
      }
    }

    const hits = [];
    const kills = [];

    // Advance bullets & collide with the sole living occupant in lane (swept-safe hit check across full extended top row)
    const bulletDespawnY = Math.min(-8, (typeof session.spawnYPct === 'number' ? session.spawnYPct : -8) - 8);
    for (let i = session.bullets.length - 1; i >= 0; i--) {
      const b = session.bullets[i];
      const prevY = b.yPct;
      b.yPct -= BULLET_SPEED_PCT * dt;

      let hitTarget = null;
      for (let j = 0; j < session.enemies.length; j++) {
        const e = session.enemies[j];
        if (e.lane !== b.lane) continue;
        const hitRadius = e.tier === 'super' ? 8.8 : 7.5;
        const sweptHit = b.yPct <= e.yPct + hitRadius && prevY >= e.yPct - hitRadius;
        if (sweptHit) {
          if (!hitTarget || e.yPct > hitTarget.yPct) hitTarget = e;
        }
      }

      if (hitTarget) {
        hitTarget.hp = Math.max(0, hitTarget.hp - b.damage);
        hitTarget.hitFlash = 1.0;
        hitTarget.hitScale = 1.0;
        hitTarget.hitStun = 0.28;
        hitTarget.hitCount = (hitTarget.hitCount || 0) + 1;
        hitTarget.hitAnimTimer = 0.86;
        hitTarget.knockVelY = -40.0;
        hits.push({
          lane: b.lane,
          xPct: hitTarget.xPct,
          yPct: hitTarget.yPct,
          enemyId: hitTarget.id,
          typeKey: hitTarget.typeKey,
          tier: hitTarget.tier,
          hitCount: hitTarget.hitCount,
          burstColor: hitTarget.burstColor,
          knocked: true
        });
        session.bullets.splice(i, 1);

        if (hitTarget.hp <= 0) {
          const idx = session.enemies.indexOf(hitTarget);
          if (idx !== -1) session.enemies.splice(idx, 1);
          session.defeatedCount += 1;
          session.score += 100;
          // Bring next mini-wave sooner if the player cleared the last enemy on the board
          if (session.spawningEnabled && !session.unlimitedAmmo && session.enemies.length === 0) {
            session.waveSpawnCooldown = Math.min(session.waveSpawnCooldown || 0.55, 0.55);
          }
          kills.push({
            id: hitTarget.id,
            lane: hitTarget.lane,
            xPct: hitTarget.xPct,
            yPct: hitTarget.yPct,
            typeKey: hitTarget.typeKey,
            tier: hitTarget.tier,
            burstColor: hitTarget.burstColor,
            ringColor: hitTarget.ringColor,
            sprite: hitTarget.sprite || null,
            deathSprite: hitTarget.deathSprite || null
          });
        }
      } else if (b.yPct < bulletDespawnY) {
        session.bullets.splice(i, 1);
      }
    }

    // Advance enemies toward hazard line:
    // - 0 or 1 wrong answer: germs stay slow during reload (0.26x) and normal pace in battle (1.0x)
    // - 2nd, 3rd, ... wrong answers: gentle, capped escalation so germs never unfairly rush
    const marchProfile = resolveDifficulty(session.difficulty);
    const wrongCount = session.wrongAnswerCount || 0;
    const extraWrongSteps = Math.max(0, wrongCount - 1);
    const battleSpeedScale = Math.min(1.25, 1.0 + extraWrongSteps * 0.05);
    const reloadMarchScale = Math.min(0.80, marchProfile.reloadingMarchFactor + extraWrongSteps * 0.10);
    const marchFactor = session.showingRightAnswer
      ? marchProfile.reloadingMarchFactor
      : (session.status === 'reloading' ? reloadMarchScale : battleSpeedScale);
    const knockMinY = Math.min(-4.0, typeof session.spawnYPct === 'number' ? session.spawnYPct : -4.0);
    for (let j = 0; j < session.enemies.length; j++) {
      const e = session.enemies[j];
      if (e.knockVelY < -0.15) {
        e.yPct = Math.max(knockMinY, e.yPct + e.knockVelY * dt);
        e.knockVelY *= Math.exp(-10.5 * dt);
      } else {
        e.knockVelY = 0;
      }
      if (e.hitStun > 0) {
        e.hitStun = Math.max(0, e.hitStun - dt);
      } else {
        e.yPct += e.speedPct * marchFactor * dt;
        e.walkPhase += dt * 7.5 * marchFactor;
      }
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5.0);
      if (e.hitScale > 0) e.hitScale = Math.max(0, e.hitScale - dt * 5.8);
      if (e.hitAnimTimer > 0) e.hitAnimTimer = Math.max(0, e.hitAnimTimer - dt);
    }

    // Strict per-lane non-overlap clamp: prevents fast small germs or knockback from ever overlapping another germ
    enforceLaneSpacing(session, knockMinY);

    let breachedEnemy = null;
    let minEtaSec = Infinity;
    const dangerLanes = [];
    for (let j = 0; j < session.enemies.length; j++) {
      const e = session.enemies[j];
      const etaSec = Math.max(0, (HAZARD_Y_PCT - e.yPct) / Math.max(0.5, e.speedPct * battleSpeedScale));
      if (etaSec < minEtaSec) minEtaSec = etaSec;
      if (etaSec <= DANGER_ETA_SEC) {
        dangerLanes.push(e.lane);
      }
      if (e.yPct >= HAZARD_Y_PCT && !breachedEnemy) {
        breachedEnemy = e;
      }
    }

    // Breach resolves immediately with priority over late reload/win (GDD §3.6, LOSS-02)
    if (breachedEnemy) {
      session.status = 'gameover';
      session.spawningEnabled = false;
      session.activeReloadLane = null;
      session.activeQuestion = null;
      session.breachedEnemy = breachedEnemy;
      session.danger = { active: false, intensity: 0, minEtaSec: 0, lanes: [] };
      if (session.cannons[breachedEnemy.lane]) {
        session.cannons[breachedEnemy.lane].damageAnimTimer = 1.65;
      }
      return { hits, kills, spawned, loadedBullets, breached: true, breachedLane: breachedEnemy.lane, won: false, dangerActive: false, dangerIntensity: 0, dangerLanes: [] };
    }

    // Victory once all 5 unique questions are solved, spawning stopped & field cleared
    const won = session.completedIds.length >= session.totalQuestions && !session.spawningEnabled && session.enemies.length === 0 && session.status === 'playing';
    if (won) {
      session.status = 'won';
      session.danger = { active: false, intensity: 0, minEtaSec: Infinity, lanes: [] };
      return { hits, kills, spawned, loadedBullets, breached: false, won: true, dangerActive: false, dangerIntensity: 0, dangerLanes: [] };
    }

    const dangerActive = dangerLanes.length > 0;
    const dangerIntensity = dangerActive ? Math.max(0, Math.min(1, (DANGER_ETA_SEC - minEtaSec) / DANGER_ETA_SEC)) : 0;
    session.danger = { active: dangerActive, intensity: dangerIntensity, minEtaSec, lanes: dangerLanes };

    return { hits, kills, spawned, loadedBullets, breached: false, won: false, dangerActive, dangerIntensity, minEtaSec, dangerLanes };
  }

  function getDateKey(now) {
    const d = now instanceof Date ? now : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function loadSaveData(storage) {
    const fallback = {
      totalStars: 0,
      starsToday: 0,
      lastStarDate: null,
      bestScore: 0,
      muted: false,
      demoCompleted: false,
      difficulty: 'normal',
      awardedRunIds: [],
      usedQuestionIds: []
    };
    if (!storage) return fallback;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const validIds = new Set(QUESTION_BANK.map((q) => q.id));
      const rawUsed = Array.isArray(parsed.usedQuestionIds)
        ? parsed.usedQuestionIds.filter((id) => validIds.has(id))
        : [];
      return {
        totalStars: Number(parsed.totalStars) || 0,
        starsToday: Number(parsed.starsToday) || 0,
        lastStarDate: parsed.lastStarDate || null,
        bestScore: Number(parsed.bestScore) || 0,
        muted: !!parsed.muted,
        demoCompleted: !!parsed.demoCompleted,
        difficulty: DIFFICULTIES[parsed.difficulty] ? parsed.difficulty : 'normal',
        awardedRunIds: Array.isArray(parsed.awardedRunIds) ? parsed.awardedRunIds.slice(-30) : [],
        usedQuestionIds: rawUsed.length >= QUESTION_BANK.length ? [] : rawUsed
      };
    } catch (_e) {
      return fallback;
    }
  }

  function saveGameData(storage, data) {
    if (!storage || !data) return false;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function markDemoCompleted(saveData) {
    const save = Object.assign(
      { totalStars: 0, starsToday: 0, lastStarDate: null, bestScore: 0, muted: false, demoCompleted: false, awardedRunIds: [] },
      saveData || {}
    );
    save.demoCompleted = true;
    return save;
  }

  function recordVictoryStar(saveData, session, now) {
    const save = Object.assign(
      { totalStars: 0, starsToday: 0, lastStarDate: null, bestScore: 0, muted: false, demoCompleted: false, awardedRunIds: [] },
      saveData || {}
    );
    const today = getDateKey(now);
    if (save.lastStarDate !== today) {
      save.starsToday = 0;
      save.lastStarDate = today;
      save.awardedRunIds = [];
    }

    const score = session ? (session.score || 0) : 0;
    if (score > (save.bestScore || 0)) save.bestScore = score;

    const runId = session && session.runId ? String(session.runId) : null;
    if (runId && save.awardedRunIds.includes(runId)) {
      return {
        save,
        starEarnedNow: false,
        duplicateRun: true,
        alreadyEarnedToday: save.starsToday >= DAILY_STAR_CAP,
        starsToday: save.starsToday,
        dailyCap: DAILY_STAR_CAP,
        today
      };
    }

    const underCap = save.starsToday < DAILY_STAR_CAP;
    if (underCap) {
      save.starsToday += STARS_PER_WIN;
      save.totalStars += STARS_PER_WIN;
      if (runId) save.awardedRunIds.push(runId);
    }

    return {
      save,
      starEarnedNow: underCap,
      duplicateRun: false,
      alreadyEarnedToday: !underCap,
      starsToday: save.starsToday,
      dailyCap: DAILY_STAR_CAP,
      today
    };
  }

  return {
    STORAGE_KEY,
    DAILY_STAR_CAP,
    STARS_PER_WIN,
    TOTAL_QUESTIONS_PER_VIDEO,
    REQUIRED_CORRECT_ANSWERS,
    LANE_COUNT,
    LANE_CENTERS_PCT,
    MAX_AMMO,
    BULLET_DAMAGE,
    CANNON_MUZZLE_Y_PCT,
    HAZARD_Y_PCT,
    DANGER_ETA_SEC,
    DIFFICULTIES,
    resolveDifficulty,
    SUPER_GERM_COLORS,
    ASSET_MANIFEST,
    ENEMY_TYPES,
    VIDEO_CATALOG,
    QUESTION_BANK,
    validateVideoEntry,
    selectRandomVideo,
    createBattleSession,
    spawnEnemy,
    fireCannon,
    ensureActiveQuestion,
    openReloadQuestion,
    computeReloadIntervalSec,
    answerReloadQuestion,
    resumeFromReload,
    tickBattle,
    getDateKey,
    loadSaveData,
    saveGameData,
    markDemoCompleted,
    recordVictoryStar
  };
});
