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
  const ENEMY_SPAWN_Y_PCT = 4.0;
  const DANGER_ETA_SEC = 2.0;

  const ASSET_MANIFEST = {
    images: [
      'assets/contamination-assets/cfw-game-preview-icon-500x500.webp',
      'assets/contamination-assets/cfw-next-button.webp',
      'assets/contamination-assets/cfw-push-notification.webp',
      'assets/contamination-assets/cfw-page-1-title/cfw-page-1-title-bg.webp',
      'assets/contamination-assets/cfw-page-2-demo/cfw-demo-2-1.webp',
      'assets/contamination-assets/cfw-page-2-demo/cfw-demo-2-2.webp',
      'assets/contamination-assets/cfw-page-2-demo/cfw-demo-2-3.webp',
      'assets/contamination-assets/cfw-page-2-demo/cfw-demo-2-4.webp',
      'assets/contamination-assets/cfw-page-2-demo/cfw-demo-2-5.webp',
      'assets/contamination-assets/cfw-page-3-home-page/cfw-demo-button.webp',
      'assets/contamination-assets/cfw-page-3-home-page/cfw-page-3-home-page-bg.webp',
      'assets/contamination-assets/cfw-page-3-home-page/cfw-play-button.webp',
      'assets/contamination-assets/cfw-page-4-gameplay/cfw-answer-to-reload-panel.webp',
      'assets/contamination-assets/cfw-page-4-gameplay/cfw-bullet.webp',
      'assets/contamination-assets/cfw-page-4-gameplay/cfw-hazard-line.webp',
      'assets/contamination-assets/cfw-page-4-gameplay/cfw-health-bar-panel.webp',
      'assets/contamination-assets/cfw-page-4-gameplay/cfw-page-4-1-gameplay-bg.webp',
      'assets/contamination-assets/cfw-page-4-gameplay/cfw-page-4-1-video-panel.webp',
      'assets/contamination-assets/cfw-page-4-gameplay/cfw-page-4-2-gameplay-bg.webp',
      'assets/contamination-assets/cfw-page-5-pop-ups/cfw-page-5-1-option-panel.webp',
      'assets/contamination-assets/cfw-page-5-pop-ups/cfw-page-5-1-question-panel.webp',
      'assets/contamination-assets/cfw-page-5-pop-ups/cfw-page-5-2-correct-answer-panel.webp',
      'assets/contamination-assets/cfw-page-5-pop-ups/cfw-page-5-2-correct-option-panel.webp',
      'assets/contamination-assets/cfw-page-5-pop-ups/cfw-page-5-2-wrong-option-panel.webp',
      'assets/contamination-assets/cfw-page-5-pop-ups/cfw-page-5-3-wrong-answer-panel.webp',
      'assets/contamination-assets/cfw-page-6-game over/cfw-page-6-game-over-bg.webp',
      'assets/contamination-assets/cfw-page-6-game over/cfw-retry-button.webp',
      'assets/contamination-assets/cfw-page-7-star-earned/cfw-home-button.webp',
      'assets/contamination-assets/cfw-page-7-star-earned/cfw-page-7-1-star-earned-bg.webp',
      'assets/contamination-assets/cfw-page-7-star-earned/cfw-page-7-2-star-already-earned-bg.webp',
      'assets/contamination-assets/cfw-page-7-star-earned/cfw-play-again-button.webp',
      'assets/contamination-assets/cfw-page-7-star-earned/cfw-star.webp',
      'assets/contamination-assets/sprites/cannon-idle.png',
      'assets/contamination-assets/sprites/bullet-golden.png',
      'assets/contamination-assets/sprites/enemy-hazmat.svg',
      'assets/contamination-assets/sprites/enemy-microbe-blue.svg',
      'assets/contamination-assets/sprites/enemy-barrel.svg',
      'assets/contamination-assets/sprites/enemy-beaker.svg',
      'assets/contamination-assets/sprites/enemy-flask.svg'
    ],
    animations: [
      'assets/contamination-assets/sprites/cannon-fire.gif',
      'assets/contamination-assets/sprites/cannon-damage.gif',
      'assets/contamination-assets/sprites/green_spiky_walk.gif',
      'assets/contamination-assets/sprites/green_spiky_left_hit.gif',
      'assets/contamination-assets/sprites/green_spiky_right_hit.gif',
      'assets/contamination-assets/sprites/green_spiky_death.gif',
      'assets/contamination-assets/sprites/green_spiky_earth_attack.gif'
    ],
    videos: [],
    audio: [
      'assets/contamination-assets/audio/bgm-menu.wav',
      'assets/contamination-assets/audio/bgm-battle.wav',
      'assets/contamination-assets/audio/sfx-click.wav',
      'assets/contamination-assets/audio/sfx-shoot.wav',
      'assets/contamination-assets/audio/sfx-hit.wav',
      'assets/contamination-assets/audio/sfx-splat.wav',
      'assets/contamination-assets/audio/sfx-empty.wav',
      'assets/contamination-assets/audio/sfx-reload.wav',
      'assets/contamination-assets/audio/sfx-correct.wav',
      'assets/contamination-assets/audio/sfx-wrong.wav',
      'assets/contamination-assets/audio/sfx-warning.wav',
      'assets/contamination-assets/audio/sfx-gameover.wav',
      'assets/contamination-assets/audio/sfx-victory.wav'
    ]
  };

  // Both art families: animated Green Spiky Microbe + Microbe & Humanoid contaminants (2-hit standard vs 3/4-hit Super Germs)
  const ENEMY_TYPES = {
    greenSpiky: {
      id: 'greenSpiky',
      name: 'Spiky Green Super Germ',
      family: 'microbe',
      tier: 'super',
      maxHp: 150,
      altMaxHp: 200,
      speedPct: 3.15,
      sprite: 'assets/contamination-assets/sprites/green_spiky_walk.gif',
      hitLeftSprite: 'assets/contamination-assets/sprites/green_spiky_left_hit.gif',
      hitRightSprite: 'assets/contamination-assets/sprites/green_spiky_right_hit.gif',
      deathSprite: 'assets/contamination-assets/sprites/green_spiky_death.gif',
      attackSprite: 'assets/contamination-assets/sprites/green_spiky_earth_attack.gif'
    },
    hazmat: { id: 'hazmat', name: 'Hazmat Mutant', family: 'humanoid', tier: 'standard', maxHp: 100, speedPct: 3.3, sprite: 'assets/contamination-assets/sprites/enemy-hazmat.svg' },
    microbeBlue: { id: 'microbeBlue', name: 'Blue Spiral Microbe', family: 'microbe', tier: 'standard', maxHp: 100, speedPct: 3.6, sprite: 'assets/contamination-assets/sprites/enemy-microbe-blue.svg' },
    beaker: { id: 'beaker', name: 'Super Acid Beaker', family: 'humanoid', tier: 'super', maxHp: 150, altMaxHp: 200, speedPct: 3.0, sprite: 'assets/contamination-assets/sprites/enemy-beaker.svg' },
    flask: { id: 'flask', name: 'Super Purple Flask', family: 'humanoid', tier: 'super', maxHp: 150, altMaxHp: 200, speedPct: 3.3, sprite: 'assets/contamination-assets/sprites/enemy-flask.svg' },
    barrel: { id: 'barrel', name: 'Super Biohazard Barrel', family: 'humanoid', tier: 'super', maxHp: 200, speedPct: 2.6, sprite: 'assets/contamination-assets/sprites/enemy-barrel.svg' }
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

  function pickEnemyTypeForProgress(session, deterministic) {
    const completed = session.completedIds.length;
    const spawned = session.totalSpawned;
    // Standard 2-bullet germs + larger 3/4-bullet Spiky Green & Humanoid Super Germs
    const earlyPool = ['hazmat', 'greenSpiky', 'microbeBlue', 'beaker'];
    const midPool = ['greenSpiky', 'beaker', 'microbeBlue', 'flask', 'hazmat', 'barrel'];
    const latePool = ['greenSpiky', 'beaker', 'flask', 'barrel', 'microbeBlue'];
    const pool = completed >= 3 ? latePool : (spawned >= 2 ? midPool : earlyPool);
    if (deterministic) {
      const fixed = ['hazmat', 'greenSpiky', 'microbeBlue', 'beaker', 'flask', 'barrel'];
      return fixed[spawned % fixed.length];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function createBattleSession(options) {
    const opts = options || {};
    const deterministic = !!opts.deterministic;
    const videoEntry = opts.videoEntry && validateVideoEntry(opts.videoEntry).valid
      ? opts.videoEntry
      : selectRandomVideo(deterministic);

    const runId = opts.runId || `run_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;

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

    // Stagger initial empty-lane spawn cooldowns (0..4) for natural immediate entry without stacking
    const laneCooldowns = deterministic
      ? [0.45, 1.35, 2.25, 3.15, 4.05]
      : [0.45, 1.15, 2.0, 2.85, 3.7];

    return {
      runId,
      status: 'playing', // 'playing' | 'reloading' | 'won' | 'gameover'
      deterministic,
      paused: false,
      elapsed: 0,
      videoId: videoEntry ? videoEntry.id : 'invalid',
      contentVersion: videoEntry ? videoEntry.contentVersion : 0,
      cannons,
      enemies: [],
      bullets: [],
      laneCooldowns,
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

    const def = ENEMY_TYPES[typeKey] || ENEMY_TYPES.hazmat;
    let resolvedHp = def.maxHp;
    if (typeof customHp === 'number' && customHp > 0) {
      resolvedHp = customHp;
    } else if (def.altMaxHp && !session.deterministic && Math.random() < 0.4) {
      resolvedHp = def.altMaxHp;
    }

    // Progressive gentle speed scaling as run advances (internal elapsed / solved questions)
    const diffBoost = 1 + Math.min(0.32, session.completedIds.length * 0.055 + session.elapsed * 0.0025);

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
      lane: laneIdx,
      xPct: LANE_CENTERS_PCT[laneIdx],
      yPct: ENEMY_SPAWN_Y_PCT,
      hp: resolvedHp,
      maxHp: resolvedHp,
      speedPct: +(def.speedPct * diffBoost).toFixed(3),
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

    if (!session.unlimitedAmmo && cannon.ammo <= 0) {
      return { fired: false, empty: true, lane: laneIdx };
    }
    if (cannon.cooldown > 0) {
      return { fired: false, empty: false, cooldown: true };
    }

    if (!session.unlimitedAmmo) {
      cannon.ammo = Math.max(0, cannon.ammo - 1);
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
    session.activeQuestion = cloneQuestion(session.questionsById[nextId], !session.deterministic);
    return session.activeQuestion;
  }

  function answerReloadQuestion(session, chosenOptionId) {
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

      const allCompleted = session.completedIds.length >= session.totalQuestions;
      if (allCompleted) {
        session.unlimitedAmmo = true;
        session.spawningEnabled = false;
        session.cannons.forEach((c) => {
          c.ammo = MAX_AMMO;
        });
      } else if (session.cannons[lane]) {
        session.cannons[lane].ammo = MAX_AMMO;
      }

      session.activeReloadLane = null;
      session.activeQuestion = null;
      // UI commits resume ('playing') / win resolution cleanly after brief feedback banner
      return {
        valid: true,
        correct: true,
        lane,
        questionId: q.id,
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
      return { hits: [], kills: [], spawned: [], breached: false, won: false };
    }
    const dt = Math.max(0, Math.min(0.1, Number(dtSec) || 0));
    session.elapsed += dt;

    // Cannon fire cooldown, recoil & animation timers decay
    session.cannons.forEach((c) => {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
      if (c.recoil > 0) c.recoil = Math.max(0, c.recoil - dt * 5.2);
      if (c.fireAnimTimer > 0) c.fireAnimTimer = Math.max(0, c.fireAnimTimer - dt);
      if (c.damageAnimTimer > 0) c.damageAnimTimer = Math.max(0, c.damageAnimTimer - dt);
    });

    // Strict 1-per-lane Spawn Director (only active until 5 unique questions are solved)
    const spawned = [];
    if (session.spawningEnabled && !session.unlimitedAmmo) {
      const noLivingEnemies = session.enemies.length === 0;
      const postKillBase = Math.max(1.2, 2.75 - session.completedIds.length * 0.25);
      let expeditedOne = false;

      for (let l = 0; l < LANE_COUNT; l++) {
        if (isLaneOccupied(session, l)) continue;
        if (noLivingEnemies && !expeditedOne && session.laneCooldowns[l] > 0.45) {
          session.laneCooldowns[l] = 0.45;
          expeditedOne = true;
        }
        session.laneCooldowns[l] -= dt;
        if (session.laneCooldowns[l] <= 0) {
          const typeKey = pickEnemyTypeForProgress(session, session.deterministic);
          const created = spawnEnemy(session, typeKey, l);
          if (created) {
            spawned.push(created);
            session.laneCooldowns[l] = session.deterministic
              ? postKillBase
              : postKillBase + Math.random() * 0.9;
          }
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
        hitTarget.hitStun = 0.22;
        hitTarget.hitCount = (hitTarget.hitCount || 0) + 1;
        hitTarget.hitAnimTimer = 0.86;
        hitTarget.knockVelY = -36.0;
        hits.push({
          lane: b.lane,
          xPct: hitTarget.xPct,
          yPct: hitTarget.yPct,
          enemyId: hitTarget.id,
          typeKey: hitTarget.typeKey,
          tier: hitTarget.tier,
          knocked: true
        });
        session.bullets.splice(i, 1);

        if (hitTarget.hp <= 0) {
          const idx = session.enemies.indexOf(hitTarget);
          if (idx !== -1) session.enemies.splice(idx, 1);
          session.defeatedCount += 1;
          session.score += 100;
          // Start post-kill lane replacement cooldown strictly after death (when spawning enabled)
          if (session.spawningEnabled && !session.unlimitedAmmo) {
            const postKill = Math.max(1.15, 2.5 - session.completedIds.length * 0.22);
            session.laneCooldowns[hitTarget.lane] = session.deterministic
              ? postKill
              : postKill + Math.random() * 0.85;
          }
          kills.push({
            lane: hitTarget.lane,
            xPct: hitTarget.xPct,
            yPct: hitTarget.yPct,
            typeKey: hitTarget.typeKey,
            tier: hitTarget.tier,
            deathSprite: hitTarget.deathSprite || null
          });
        }
      }
    }

    // Advance enemies toward hazard line (continues during reloading & feedback!)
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
        e.yPct += e.speedPct * dt;
        e.walkPhase += dt * 7.5;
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
        session.cannons[breachedEnemy.lane].damageAnimTimer = 1.4;
      }
      return { hits, kills, spawned, breached: true, breachedLane: breachedEnemy.lane, won: false, dangerActive: false, dangerIntensity: 0, dangerLanes: [] };
    }

    // Victory only when unlimited unlocked (all 5 unique questions correct), spawning stopped & field cleared
    const won = session.unlimitedAmmo && !session.spawningEnabled && session.enemies.length === 0 && session.status === 'playing';
    if (won) {
      session.status = 'won';
      session.danger = { active: false, intensity: 0, minEtaSec: Infinity, lanes: [] };
      return { hits, kills, spawned, breached: false, won: true, dangerActive: false, dangerIntensity: 0, dangerLanes: [] };
    }

    const dangerActive = dangerLanes.length > 0;
    const dangerIntensity = dangerActive ? Math.max(0, Math.min(1, (DANGER_ETA_SEC - minEtaSec) / DANGER_ETA_SEC)) : 0;
    session.danger = { active: dangerActive, intensity: dangerIntensity, minEtaSec, lanes: dangerLanes };

    return { hits, kills, spawned, breached: false, won: false, dangerActive, dangerIntensity, minEtaSec, dangerLanes };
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
