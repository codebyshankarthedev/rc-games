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
  const TOTAL_QUESTIONS_PER_VIDEO = 5;

  const LANE_COUNT = 5;
  const LANE_CENTERS_PCT = [15.8, 32.9, 50.0, 67.1, 84.2];
  const MAX_AMMO = 5;
  const BULLET_DAMAGE = 50;
  const BULLET_SPEED_PCT = 86;
  const CANNON_MUZZLE_Y_PCT = 67.0;
  const HAZARD_Y_PCT = 67.5;
  const ENEMY_SPAWN_Y_PCT = 8.0;
  const DANGER_ETA_SEC = 3.0;

  const ASSET_MANIFEST = {
    images: [
      'assets/contamination-the-final-war-assets/cfw-game-preview-icon-500x500.webp',
      'assets/contamination-the-final-war-assets/cfw-next-button.webp',
      'assets/contamination-the-final-war-assets/cfw-push-notification.webp',
      'assets/contamination-the-final-war-assets/cfw-page-1-title/cfw-page-1-title-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-1.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-2.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-3.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-4.webp',
      'assets/contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-5.webp',
      'assets/contamination-the-final-war-assets/cfw-page-3-home-page/cfw-demo-button.webp',
      'assets/contamination-the-final-war-assets/cfw-page-3-home-page/cfw-page-3-home-page-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-3-home-page/cfw-play-button.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-answer-to-reload-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-bullet.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-hazard-line.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-health-bar-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-page-4-1-gameplay-bg.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-page-4-1-video-panel.webp',
      'assets/contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-page-4-2-gameplay-bg.webp',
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
    videos: [],
    audio: [
      'assets/contamination-the-final-war-assets/audio/menu-bgm.mp3',
      'assets/contamination-the-final-war-assets/audio/game-bgm-1.mp3',
      'assets/contamination-the-final-war-assets/audio/game-bgm-2.mp3',
      'assets/contamination-the-final-war-assets/audio/bullet.mp3',
      'assets/contamination-the-final-war-assets/audio/get-hit.mp3',
      'assets/contamination-the-final-war-assets/audio/death-sfx.mp3',
      'assets/contamination-the-final-war-assets/audio/bullets-reload.mp3',
      'assets/contamination-the-final-war-assets/audio/correct-answer.mp3',
      'assets/contamination-the-final-war-assets/audio/wrong-answer.mp3',
      'assets/contamination-the-final-war-assets/audio/alert-siren.mp3',
      'assets/contamination-the-final-war-assets/audio/smashed-by-germ.mp3',
      'assets/contamination-the-final-war-assets/audio/gun-destroyed.mp3',
      'assets/contamination-the-final-war-assets/audio/level-failed.mp3',
      'assets/contamination-the-final-war-assets/audio/star-earned.mp3',
      'assets/contamination-the-final-war-assets/audio/sfx-click.wav',
      'assets/contamination-the-final-war-assets/audio/sfx-empty.wav'
    ]
  };

  // Difficulty Profiles (Default: 'normal' — lively balanced pace)
  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      label: 'Easy',
      speedMult: 0.80,
      reloadingMarchFactor: 0.45,
      waveGapMult: 1.25,
      superCooldownMult: 1.30,
      earlyMaxSupers: 1,
      lateMaxSupers: 1,
      superChance: 0.48,
      altHpChance: 0.15,
      diffBoostCap: 0.12
    },
    normal: {
      id: 'normal',
      label: 'Normal',
      speedMult: 1.0,
      reloadingMarchFactor: 0.65,
      waveGapMult: 1.0,
      superCooldownMult: 1.0,
      earlyMaxSupers: 1,
      lateMaxSupers: 2,
      superChance: 0.65,
      altHpChance: 0.28,
      diffBoostCap: 0.20
    },
    hard: {
      id: 'hard',
      label: 'Hard',
      speedMult: 1.22,
      reloadingMarchFactor: 0.85,
      waveGapMult: 0.82,
      superCooldownMult: 0.72,
      earlyMaxSupers: 2,
      lateMaxSupers: 3,
      superChance: 0.80,
      altHpChance: 0.45,
      diffBoostCap: 0.28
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
    normalGerm1: { id: 'normalGerm1', name: 'Purple Flask Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.12, burstColor: '#a855f7', ringColor: '#c084fc', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-1.png' },
    normalGerm2: { id: 'normalGerm2', name: 'Cyan Pill Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.18, burstColor: '#06b6d4', ringColor: '#22d3ee', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-2.png' },
    normalGerm3: { id: 'normalGerm3', name: 'Blue Spiky Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.22, burstColor: '#3b82f6', ringColor: '#60a5fa', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-3.png' },
    normalGerm4: { id: 'normalGerm4', name: 'Green Tube Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.10, burstColor: '#22c55e', ringColor: '#4ade80', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-4.png' },
    normalGerm5: { id: 'normalGerm5', name: 'Orange Worm Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.20, burstColor: '#f97316', ringColor: '#fb923c', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-5.png' },
    normalGerm6: { id: 'normalGerm6', name: 'Yellow Hazmat Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.05, burstColor: '#eab308', ringColor: '#facc15', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-6.png' },
    normalGerm7: { id: 'normalGerm7', name: 'Magenta Bubble Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.15, burstColor: '#ec4899', ringColor: '#f472b6', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-7.png' },
    normalGerm8: { id: 'normalGerm8', name: 'Purple Crystal Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.24, burstColor: '#8b5cf6', ringColor: '#a78bfa', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-8.png' },
    normalGerm9: { id: 'normalGerm9', name: 'Biohazard Barrel Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.08, burstColor: '#84cc16', ringColor: '#a3e635', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-9.png' },
    normalGerm10: { id: 'normalGerm10', name: 'Pink Tip Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.16, burstColor: '#f43f5e', ringColor: '#fb7185', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-10.png' },
    hazmat: { id: 'hazmat', name: 'Yellow Hazmat Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.05, burstColor: '#eab308', ringColor: '#facc15', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-6.png' },
    flask: { id: 'flask', name: 'Purple Flask Germ', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.12, burstColor: '#a855f7', ringColor: '#c084fc', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-1.png' },
    microbeBlue: { id: 'microbeBlue', name: 'Blue Spiky Virus', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.22, burstColor: '#3b82f6', ringColor: '#60a5fa', sprite: 'assets/contamination-the-final-war-assets/sprites/normal-germ-3.png' }
  };

  // GDD §9.2 Data-Driven Video Catalog (5 questions per video briefing)
  const VIDEO_CATALOG = [
    {
      id: 'vid-cleanroom-sop',
      contentVersion: 1,
      title: 'Cleanroom & Glassware Protocol',
      topic: 'Sterile preparation, gowning & contamination control',
      durationSec: 12,
      keyPoints: [
        'Sanitize workbenches & inspect glassware before every assay.',
        'Wear certified lab coat & sterile gloves inside cleanrooms.',
        'Cap reagent & media vessels immediately after dispensing.'
      ],
      questions: [
        {
          id: 'cr-q1',
          prompt: 'Which practice helps prevent contamination?',
          options: [{ id: 'a', text: 'Use clean glassware' }, { id: 'b', text: 'Leave items open' }],
          correctOptionId: 'a'
        },
        {
          id: 'cr-q2',
          prompt: 'What should be worn inside a sterile lab?',
          options: [{ id: 'a', text: 'Casual street clothes' }, { id: 'b', text: 'Gloves and lab coat' }],
          correctOptionId: 'b'
        },
        {
          id: 'cr-q3',
          prompt: 'Before starting an assay, what must you check?',
          options: [{ id: 'a', text: 'Bench is sanitized' }, { id: 'b', text: 'Skip surface cleaning' }],
          correctOptionId: 'a'
        },
        {
          id: 'cr-q4',
          prompt: 'When should media containers be capped?',
          options: [{ id: 'a', text: 'Leave uncapped overnight' }, { id: 'b', text: 'Immediately after use' }],
          correctOptionId: 'b'
        },
        {
          id: 'cr-q5',
          prompt: 'When entering a cleanroom, you must:',
          options: [{ id: 'a', text: 'Follow gowning SOP' }, { id: 'b', text: 'Walk straight in' }],
          correctOptionId: 'a'
        }
      ]
    },
    {
      id: 'vid-sample-qc',
      contentVersion: 1,
      title: 'Sample Integrity & Traceability',
      topic: 'Pipette hygiene, unlabeled reagents & calibration',
      durationSec: 12,
      keyPoints: [
        'Always swap sterile pipette tips between distinct samples.',
        'Quarantine any unlabeled bottle immediately — never guess.',
        'Verify instrument calibration & hood airflow prior to testing.'
      ],
      questions: [
        {
          id: 'sq-q1',
          prompt: 'How do we avoid cross-contamination between samples?',
          options: [{ id: 'a', text: 'Use fresh sterile tips' }, { id: 'b', text: 'Reuse the same pipette' }],
          correctOptionId: 'a'
        },
        {
          id: 'sq-q2',
          prompt: 'What if a reagent bottle has no label?',
          options: [{ id: 'a', text: 'Guess and pour anyway' }, { id: 'b', text: 'Quarantine and report it' }],
          correctOptionId: 'b'
        },
        {
          id: 'sq-q3',
          prompt: 'Why calibrate instruments before testing?',
          options: [{ id: 'a', text: 'Ensure accurate results' }, { id: 'b', text: 'Save electricity only' }],
          correctOptionId: 'a'
        },
        {
          id: 'sq-q4',
          prompt: 'If a glass vessel shows a hairline crack:',
          options: [{ id: 'a', text: 'Heat it gently anyway' }, { id: 'b', text: 'Replace it immediately' }],
          correctOptionId: 'b'
        },
        {
          id: 'sq-q5',
          prompt: 'When transferring sterile solution:',
          options: [{ id: 'a', text: 'Work cleanly in hood' }, { id: 'b', text: 'Blow across the flask' }],
          correctOptionId: 'a'
        }
      ]
    },
    {
      id: 'vid-biohazard-control',
      contentVersion: 1,
      title: 'Spill Containment & Sterilization',
      topic: 'Biohazard disposal, autoclaves & hygiene discipline',
      durationSec: 12,
      keyPoints: [
        'Contain chemical & bio spills immediately using spill kits.',
        'Dispose biohazard consumables strictly in labeled bins.',
        'Verify autoclave indicator strips & wash hands after work.'
      ],
      questions: [
        {
          id: 'bh-q1',
          prompt: 'How do you handle a chemical spill?',
          options: [{ id: 'a', text: 'Contain and clean safely' }, { id: 'b', text: 'Ignore until end of shift' }],
          correctOptionId: 'a'
        },
        {
          id: 'bh-q2',
          prompt: 'Where should biohazard waste be disposed?',
          options: [{ id: 'a', text: 'Regular office trash' }, { id: 'b', text: 'Labeled biohazard bin' }],
          correctOptionId: 'b'
        },
        {
          id: 'bh-q3',
          prompt: 'How do you verify autoclave sterilization?',
          options: [{ id: 'a', text: 'Check indicator strip' }, { id: 'b', text: 'Guess by vessel warmth' }],
          correctOptionId: 'a'
        },
        {
          id: 'bh-q4',
          prompt: 'Food and drinks inside the testing lab are:',
          options: [{ id: 'a', text: 'Allowed near balances' }, { id: 'b', text: 'Strictly prohibited' }],
          correctOptionId: 'b'
        },
        {
          id: 'bh-q5',
          prompt: 'After finishing lab work, what comes first?',
          options: [{ id: 'a', text: 'Wash hands thoroughly' }, { id: 'b', text: 'Touch face with gloves' }],
          correctOptionId: 'a'
        }
      ]
    }
  ];

  const QUESTION_BANK = VIDEO_CATALOG.reduce((acc, v) => acc.concat(v.questions), []);

  function validateVideoEntry(video) {
    if (!video || !video.id || !Array.isArray(video.questions) || video.questions.length !== TOTAL_QUESTIONS_PER_VIDEO) {
      return { valid: false, reason: 'Video must include exactly 5 valid questions.' };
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

  function selectRandomVideo(deterministic, prevVideoId) {
    const validCatalog = VIDEO_CATALOG.filter((v) => validateVideoEntry(v).valid);
    if (!validCatalog.length) return null;
    if (deterministic) return validCatalog[0];
    // True random selection across all valid videos (GDD allows repeating the same video)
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

  // Strictly 1 unique Super Germ color per lane across all 5 lanes (Pink, Purple, Blue, Yellow, Orange)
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
    return order;
  }

  function createBattleSession(options) {
    const opts = options || {};
    const deterministic = !!opts.deterministic;
    const videoEntry = opts.videoEntry && validateVideoEntry(opts.videoEntry).valid
      ? opts.videoEntry
      : selectRandomVideo(deterministic);

    const runId = opts.runId || `run_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const diffProfile = resolveDifficulty(opts.difficulty);

    const laneEnemyTypes = buildLaneColorOrder(deterministic);

    const cannons = [];
    for (let i = 0; i < LANE_COUNT; i++) {
      cannons.push({
        id: `cannon-${i}`,
        lane: i,
        ammo: MAX_AMMO,
        maxAmmo: MAX_AMMO,
        cooldown: 0,
        recoil: 0,
        fireAnimTimer: 0,
        damageAnimTimer: 0,
        shotCount: 0,
        reloadTarget: 0,
        reloadIntervalSec: 0.22,
        reloadTimer: 0,
        reloadJustPopped: 0,
        reloaderPulse: 0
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

    return {
      runId,
      difficulty: diffProfile.id,
      status: 'playing', // 'playing' | 'reloading' | 'won' | 'gameover'
      deterministic,
      paused: false,
      elapsed: 0,
      videoId: videoEntry ? videoEntry.id : 'invalid',
      contentVersion: videoEntry ? videoEntry.contentVersion : 0,
      laneEnemyTypes,
      laneSpawnCounts: [0, 0, 0, 0, 0],
      waveSpawnCooldown: 0.45,
      waveBatchIndex: 0,
      superSpawnCooldown: +((deterministic ? 6.5 : (7.0 + Math.random() * 3.5)) * diffProfile.superCooldownMult).toFixed(2),
      cannons,
      enemies: [],
      bullets: [],
      laneCooldowns: [0, 0, 0, 0, 0],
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
      lastQuestionId: null,
      questionOpenElapsed: 0,
      lastReloadIntervalSec: 0.22,
      activeReloadLane: null,
      activeQuestion: null,
      breachedEnemy: null,
      danger: { active: false, intensity: 0, minEtaSec: Infinity, lanes: [] }
    };
  }

  function isLaneOccupied(session, laneIdx) {
    return session.enemies.some((e) => e.lane === laneIdx);
  }

  function spawnEnemy(session, typeKey, lane, customHp) {
    if (!session || session.status === 'gameover' || session.status === 'won') return null;
    const laneIdx = Math.max(0, Math.min(LANE_COUNT - 1, lane));
    // Strict GDD v1.1 rule: at most ONE living contaminant per lane at any time
    if (isLaneOccupied(session, laneIdx)) return null;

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
      yPct: ENEMY_SPAWN_Y_PCT,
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
    // GDD §3.4: All cannon firing is disabled while quiz/feedback panel ('reloading') or terminal state is active
    if (!session || session.status !== 'playing' || session.paused) {
      return { fired: false, empty: false, locked: session ? session.status === 'reloading' : false };
    }
    const cannon = session.cannons[laneIdx];
    if (!cannon) return { fired: false, empty: false };

    if (cannon.ammo <= 0) {
      // If cannon is already queued/mid-reload after answering, don't re-open a quiz
      if (cannon.reloadTarget > 0) {
        return { fired: false, empty: false, reloading: true, lane: laneIdx };
      }
      if (session.unlimitedAmmo) {
        cannon.reloadTarget = MAX_AMMO;
        cannon.reloadIntervalSec = 0.11;
        cannon.reloadTimer = 0.11;
        cannon.reloaderPulse = 1.0;
        return { fired: false, empty: false, reloading: true, lane: laneIdx };
      }
      return { fired: false, empty: true, lane: laneIdx };
    }
    if (cannon.cooldown > 0) {
      return { fired: false, empty: false, cooldown: true };
    }

    // Always consume 1 bullet per shot (even mid-reload or after 5/5 auto-reload unlocks)
    cannon.ammo = Math.max(0, cannon.ammo - 1);
    if (cannon.reloadTarget > 0) {
      cannon.reloadTarget = Math.max(cannon.ammo, cannon.reloadTarget - 1);
    }
    if (session.unlimitedAmmo && cannon.ammo === 0 && cannon.reloadTarget === 0) {
      cannon.reloadTarget = MAX_AMMO;
      cannon.reloadIntervalSec = 0.11;
      cannon.reloadTimer = 0.11;
      cannon.reloaderPulse = 1.0;
    }
    cannon.cooldown = 0.25;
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
      nowEmpty: !session.unlimitedAmmo && cannon.ammo === 0,
      lane: laneIdx,
      ammoLeft: cannon.ammo,
      bullet
    };
  }

  function selectNextQuestionId(session) {
    // GDD v1.1 Priority 1: never-asked questions first
    if (session.unaskedQueue.length > 0) {
      return session.unaskedQueue.shift();
    }
    // GDD v1.1 Priority 2: FIFO missed questions (skip completed; avoid immediate repeat if another missed exists)
    const cleanMissed = session.missedQueue.filter((id) => !session.completedIds.includes(id));
    session.missedQueue = cleanMissed;
    if (cleanMissed.length === 0) return null;

    if (cleanMissed.length > 1 && cleanMissed[0] === session.lastQuestionId) {
      const deferred = cleanMissed.shift();
      cleanMissed.push(deferred);
    }
    return cleanMissed.shift();
  }

  function openReloadQuestion(session, laneIdx) {
    if (!session || session.status !== 'playing' || session.paused || session.unlimitedAmmo) return null;
    const cannon = session.cannons[laneIdx];
    if (!cannon || cannon.ammo > 0) return null;

    const nextId = selectNextQuestionId(session);
    if (!nextId || !session.questionsById[nextId]) return null;

    session.status = 'reloading';
    session.activeReloadLane = laneIdx;
    session.lastQuestionId = nextId;
    session.questionOpenElapsed = session.elapsed;
    session.activeQuestion = cloneQuestion(session.questionsById[nextId], !session.deterministic);
    return session.activeQuestion;
  }

  function computeReloadIntervalSec(answerTimeSec) {
    // Fast answers (<=0.5s) load quickly (~0.10s/bullet = 0.5s full); slower answers load slower (up to 0.55s/bullet)
    const clamped = Math.max(0.15, Number(answerTimeSec) || 0.15);
    return +Math.min(0.55, Math.max(0.09, 0.065 + clamped * 0.075)).toFixed(3);
  }

  function answerReloadQuestion(session, chosenOptionId, answerElapsedOverride) {
    if (!session || session.status !== 'reloading' || !session.activeQuestion) {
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
      // Fixed snappy post-answer bullet-adding cadence (independent of answer duration!)
      const FIXED_BULLET_ADD_SEC = 0.11;
      session.lastReloadIntervalSec = FIXED_BULLET_ADD_SEC;

      const allCompleted = session.completedIds.length >= session.totalQuestions;
      if (allCompleted) {
        session.unlimitedAmmo = true;
        session.spawningEnabled = false;
      }

      // Reload & animate the reloader strictly on ONLY the gun that asked the question (never all 5 at once)
      const targetCannon = session.cannons[lane];
      if (targetCannon) {
        targetCannon.reloaderPulse = 1.0;
        if (targetCannon.ammo < MAX_AMMO) {
          targetCannon.reloadTarget = MAX_AMMO;
          targetCannon.reloadIntervalSec = FIXED_BULLET_ADD_SEC;
          targetCannon.reloadTimer = FIXED_BULLET_ADD_SEC;
        }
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
        allCompleted,
        unlimitedUnlocked: allCompleted,
        completedCount: session.completedIds.length,
        totalQuestions: session.totalQuestions
      };
    }

    // Wrong answer: record in missedQueue (FIFO), select next unasked (or missed) without leaving reloading state
    if (!session.completedIds.includes(q.id) && !session.missedQueue.includes(q.id)) {
      session.missedQueue.push(q.id);
    }

    const nextId = selectNextQuestionId(session);
    const nextQ = nextId && session.questionsById[nextId]
      ? cloneQuestion(session.questionsById[nextId], !session.deterministic)
      : null;
    if (nextQ) {
      session.lastQuestionId = nextQ.id;
      session.activeQuestion = nextQ;
    }

    return {
      valid: true,
      correct: false,
      lane,
      questionId: q.id,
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
    if (session.unlimitedAmmo && !session.spawningEnabled && session.enemies.length === 0) {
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

    // Cannon fire cooldown, recoil, animation timers & 1-by-1 bullet reload progression (runs once quiz overlay closes)
    const loadedBullets = [];
    session.cannons.forEach((c) => {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
      if (c.recoil > 0) c.recoil = Math.max(0, c.recoil - dt * 5.2);
      if (c.fireAnimTimer > 0) c.fireAnimTimer = Math.max(0, c.fireAnimTimer - dt);
      if (c.damageAnimTimer > 0) c.damageAnimTimer = Math.max(0, c.damageAnimTimer - dt);
      if (c.reloadJustPopped > 0) c.reloadJustPopped = Math.max(0, c.reloadJustPopped - dt * 4.5);

      if (session.status === 'playing') {
        if (c.reloaderPulse > 0) c.reloaderPulse = Math.max(0, c.reloaderPulse - dt * 1.15);
        if (c.reloadTarget > c.ammo) {
          c.reloadTimer -= dt;
          while (c.reloadTarget > c.ammo && c.reloadTimer <= 0) {
            c.ammo += 1;
            c.reloadJustPopped = 1.0;
            c.reloaderPulse = Math.max(c.reloaderPulse, 0.85);
            loadedBullets.push({ lane: c.lane, ammo: c.ammo });
            if (c.ammo < c.reloadTarget) {
              c.reloadTimer += Math.max(0.05, c.reloadIntervalSec || 0.22);
            } else {
              c.reloadTimer = 0;
              c.reloadTarget = 0;
            }
          }
        } else {
          c.reloadTarget = 0;
          c.reloadTimer = 0;
        }
      }
    });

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
    if (session.spawningEnabled && !session.unlimitedAmmo) {
      const freeLanes = [];
      for (let l = 0; l < LANE_COUNT; l++) {
        if (!isLaneOccupied(session, l)) freeLanes.push(l);
      }

      if (session.enemies.length === 0 && session.waveSpawnCooldown > 0.55) {
        session.waveSpawnCooldown = 0.55;
      }

      session.waveSpawnCooldown -= dt;
      if (session.waveSpawnCooldown <= 0 && freeLanes.length > 0) {
        let batchSize;
        if (session.deterministic) {
          const detBatches = [2, 1, 2];
          batchSize = detBatches[session.waveBatchIndex % detBatches.length];
        } else {
          // Random uneven batch size: 1 (single trickle), 2 (pair), or 3 (trio)
          const r = Math.random();
          batchSize = r < 0.38 ? 1 : (r < 0.76 ? 2 : 3);
          for (let i = freeLanes.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = freeLanes[i];
            freeLanes[i] = freeLanes[j];
            freeLanes[j] = tmp;
          }
        }
        session.waveBatchIndex = (session.waveBatchIndex || 0) + 1;

        const diffProfile = resolveDifficulty(session.difficulty);
        const maxActiveSupers = session.completedIds.length >= 3 ? diffProfile.lateMaxSupers : diffProfile.earlyMaxSupers;
        const spawnCount = Math.min(batchSize, freeLanes.length);

        for (let bi = 0; bi < spawnCount; bi++) {
          const l = freeLanes[bi];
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
                ? 4.8 * diffProfile.superCooldownMult
                : +((4.2 + Math.random() * 4.5) * diffProfile.superCooldownMult).toFixed(2);
            }
            spawned.push(created);
          }
        }

        // Wait proportional to batch size & difficulty so batches stay vertically separated
        if (session.deterministic) {
          session.waveSpawnCooldown = (spawnCount === 1 ? 2.2 : 2.8) * diffProfile.waveGapMult;
        } else {
          const baseGap = spawnCount === 1 ? 2.4 : (spawnCount === 2 ? 3.6 : 4.6);
          session.waveSpawnCooldown = +((baseGap + Math.random() * 1.6) * diffProfile.waveGapMult).toFixed(2);
        }
      }
    }

    const hits = [];
    const kills = [];

    // Advance bullets & collide with the sole living occupant in lane (swept-safe hit check)
    for (let i = session.bullets.length - 1; i >= 0; i--) {
      const b = session.bullets[i];
      const prevY = b.yPct;
      b.yPct -= BULLET_SPEED_PCT * dt;
      if (b.yPct < -6) {
        session.bullets.splice(i, 1);
        continue;
      }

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
      }
    }

    // Advance enemies toward hazard line (slowed gently during reload quiz according to selected difficulty)
    const marchProfile = resolveDifficulty(session.difficulty);
    const marchFactor = session.status === 'reloading' ? marchProfile.reloadingMarchFactor : 1.0;
    let breachedEnemy = null;
    let minEtaSec = Infinity;
    const dangerLanes = [];
    for (let j = 0; j < session.enemies.length; j++) {
      const e = session.enemies[j];
      if (e.knockVelY < -0.15) {
        e.yPct = Math.max(2.0, e.yPct + e.knockVelY * dt);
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

      const etaSec = Math.max(0, (HAZARD_Y_PCT - e.yPct) / Math.max(0.5, e.speedPct));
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

    // Victory only when unlimited unlocked (all 5 unique questions correct), spawning stopped & field cleared
    const won = session.unlimitedAmmo && !session.spawningEnabled && session.enemies.length === 0 && session.status === 'playing';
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
      awardedRunIds: []
    };
    if (!storage) return fallback;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        totalStars: Number(parsed.totalStars) || 0,
        starsToday: Number(parsed.starsToday) || 0,
        lastStarDate: parsed.lastStarDate || null,
        bestScore: Number(parsed.bestScore) || 0,
        muted: !!parsed.muted,
        demoCompleted: !!parsed.demoCompleted,
        difficulty: DIFFICULTIES[parsed.difficulty] ? parsed.difficulty : 'normal',
        awardedRunIds: Array.isArray(parsed.awardedRunIds) ? parsed.awardedRunIds.slice(-30) : []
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
