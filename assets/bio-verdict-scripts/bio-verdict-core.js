/**
 * BioVerdict — Zero-DOM Core Engine, Cleaned Question Banks, Spaced Repetition & Persistence
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.BioVerdictCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'rc_bio_verdict_save_v1';
  const MAX_HEARTS = 3;
  const MATCH_WAVE_SIZE = 5;
  const CARD_TIMER_SEC = 14;
  const FAST_BONUS_SEC = 5;

  const LAB_RANKS = [
    { minXp: 0, title: 'Bench Trainee', badge: 'TIER I', color: '#94a3b8' },
    { minXp: 150, title: 'QC Analyst', badge: 'TIER II', color: '#22d3ee' },
    { minXp: 350, title: 'Micro Specialist', badge: 'TIER III', color: '#22c55e' },
    { minXp: 650, title: 'Cleanroom Lead', badge: 'TIER IV', color: '#fbbf24' },
    { minXp: 1000, title: 'QA Audit Director', badge: 'TIER V', color: '#f472b6' }
  ];

  function getLabRank(xp) {
    const val = Math.max(0, Number(xp) || 0);
    let idx = 0;
    for (let i = 0; i < LAB_RANKS.length; i++) {
      if (val >= LAB_RANKS[i].minXp) idx = i;
    }
    const current = LAB_RANKS[idx];
    const next = LAB_RANKS[idx + 1] || null;
    const pct = next
      ? Math.max(0, Math.min(100, Math.round(((val - current.minXp) / (next.minXp - current.minXp)) * 100)))
      : 100;
    return { current, next, pct, xp: val };
  }

  const ASSET_MANIFEST = {
    images: [
      'assets/bio-verdict-assets/bv-preview-icon-500x500.webp',
      'assets/bio-verdict-assets/bv-title-bg.webp',
      'assets/bio-verdict-assets/bv-stage-bg.webp'
    ],
    animations: [],
    videos: [],
    audio: [
      'assets/bio-verdict-assets/audio/bv-bgm-menu.wav',
      'assets/bio-verdict-assets/audio/bv-bgm-play.wav',
      'assets/bio-verdict-assets/audio/bv-tap.wav',
      'assets/bio-verdict-assets/audio/bv-swipe.wav',
      'assets/bio-verdict-assets/audio/bv-correct.wav',
      'assets/bio-verdict-assets/audio/bv-combo.wav',
      'assets/bio-verdict-assets/audio/bv-wrong.wav',
      'assets/bio-verdict-assets/audio/bv-blast.wav',
      'assets/bio-verdict-assets/audio/bv-win.wav',
      'assets/bio-verdict-assets/audio/bv-fail.wav'
    ]
  };

  // Cleaned, typo-fixed, deduplicated & sharpened True/False question banks
  const TF_CLEANROOM_BASICS = [
    {
      id: 'cb1',
      tag: 'HYGIENE',
      statement: 'If you wore clean gloves outside the micro lab, you can skip hand sanitization before entering.',
      answer: false,
      impact: 'Always sanitize hands before entering — outdoor gloves carry environmental microbes inside.'
    },
    {
      id: 'cb2',
      tag: 'MEDIA',
      statement: 'Expired culture media looks clear and passed GPT last month, so it can be used for routine testing.',
      answer: false,
      impact: 'Expired media loses nutrient potency and risks false-negative contamination results.'
    },
    {
      id: 'cb3',
      tag: 'GOWNING',
      statement: 'Jewelry such as rings or watches can be worn inside the cleanroom if tucked under sleeves.',
      answer: false,
      impact: 'Jewelry traps microbes, tears gloves, and sheds particles into controlled zones.'
    },
    {
      id: 'cb4',
      tag: 'GOWNING',
      statement: 'A gown with a small tear can still be used for one quick session if patched with tape.',
      answer: false,
      impact: 'Any damaged gown breaks the contamination barrier and must be replaced immediately.'
    },
    {
      id: 'cb5',
      tag: 'GLOVES',
      statement: 'Gloves should be disinfected as per SOP whenever transitioning between critical tasks.',
      answer: true,
      impact: 'Routine glove sanitization stops skin flora from transferring onto sterile items.'
    },
    {
      id: 'cb6',
      tag: 'GOWNING',
      statement: 'Proper cleanroom gowning and personal hygiene actively prevent microbial contamination.',
      answer: true,
      impact: 'Humans are the #1 source of cleanroom particles — gowning contains shedding.'
    },
    {
      id: 'cb7',
      tag: 'FOOTWEAR',
      statement: 'Outdoor footwear can be worn briefly inside controlled areas without changing into dedicated shoes.',
      answer: false,
      impact: 'Street shoes track spores and dirt into controlled spaces and defeat airlocks.'
    },
    {
      id: 'cb8',
      tag: 'EQUIPMENT',
      statement: 'Checking incubator temperature once a week is enough while active microbiological tests are running.',
      answer: false,
      impact: 'Continuous or scheduled daily monitoring catches drift before it invalidates incubated plates.'
    },
    {
      id: 'cb9',
      tag: 'GDP',
      statement: 'Laboratory records must be completed contemporaneously — right as each action happens.',
      answer: true,
      impact: 'Real-time entries prevent memory errors and uphold ALCOA+ data integrity.'
    },
    {
      id: 'cb10',
      tag: 'GDP',
      statement: 'All microbiological test results must be recorded accurately following good documentation practices.',
      answer: true,
      impact: 'Accurate QC records ensure reliable batch release and audit readiness.'
    }
  ];

  const TF_MICRO_CORE = [
    {
      id: 'mc1',
      tag: 'GRAM STAIN',
      statement: 'Crystal violet is the primary stain used first in Gram staining.',
      answer: true,
      impact: 'Crystal violet dyes all bacterial cells purple before differentiation.'
    },
    {
      id: 'mc2',
      tag: 'GRAM STAIN',
      statement: 'Safranin is the primary stain in the Gram staining procedure.',
      answer: false,
      impact: 'Safranin is the counterstain that colors decolorized Gram-negative cells pink.'
    },
    {
      id: 'mc3',
      tag: 'GRAM STAIN',
      statement: 'Gram iodine acts as a mordant that locks crystal violet inside thick cell walls.',
      answer: true,
      impact: 'Iodine forms a large crystal-violet-iodine complex trapped in Gram-positive cells.'
    },
    {
      id: 'mc4',
      tag: 'GRAM STAIN',
      statement: 'Under normal staining, Gram-positive bacteria appear pink under the microscope.',
      answer: false,
      impact: 'Gram-positive bacteria stay purple/violet; Gram-negative cells appear pink.'
    },
    {
      id: 'mc5',
      tag: 'GRAM STAIN',
      statement: 'Escherichia coli (E. coli) is classified as a Gram-positive bacterium.',
      answer: false,
      impact: 'E. coli is a Gram-negative rod that stains pink after decolorization.'
    },
    {
      id: 'mc6',
      tag: 'STERILIZATION',
      statement: 'Autoclave sterilization uses moist heat under pressure to kill viable microorganisms.',
      answer: true,
      impact: 'Pressurized steam transfers heat rapidly and denatures microbial proteins.'
    },
    {
      id: 'mc7',
      tag: 'STERILIZATION',
      statement: 'The standard autoclave sterilization temperature commonly used in pharma labs is 121 °C.',
      answer: true,
      impact: '121 °C saturated steam destroys resistant bacterial endospores effectively.'
    },
    {
      id: 'mc8',
      tag: 'COUNTS',
      statement: 'CFU stands for Colony Forming Unit.',
      answer: true,
      impact: 'One colony on agar may arise from a single cell or a small cluster of viable cells.'
    },
    {
      id: 'mc9',
      tag: 'EQUIPMENT',
      statement: 'Colony counter calibration or verification is unnecessary if the screen looks sharp.',
      answer: false,
      impact: 'Unverified counters miscount overlapping colonies and compromise bioburden data.'
    },
    {
      id: 'mc10',
      tag: 'CALCULATION',
      statement: 'The dilution factor must always be included when calculating final microbial counts.',
      answer: true,
      impact: 'Skipping dilution factor under-reports true contamination by 10× to 1000×.'
    },
    {
      id: 'mc11',
      tag: 'MEDIA',
      statement: 'SCDA (Soybean Casein Digest Agar) is used for total aerobic microbial count.',
      answer: true,
      impact: 'SCDA is a general-purpose medium supporting bacteria and many fungi/molds.'
    },
    {
      id: 'mc12',
      tag: 'ASEPTIC',
      statement: 'Aseptic technique exists to prevent introducing unwanted contamination during testing.',
      answer: true,
      impact: 'Clean technique protects both the sample integrity and the final test result.'
    },
    {
      id: 'mc13',
      tag: 'MEDIA GPT',
      statement: 'Growth Promotion Testing (GPT) is unnecessary for commercially purchased culture media.',
      answer: false,
      impact: 'Every lot needs GPT verification to confirm it actually supports microbial growth.'
    },
    {
      id: 'mc14',
      tag: 'REPORTING',
      statement: 'TNTC (Too Numerous To Count) results must be reported according to the approved SOP.',
      answer: true,
      impact: 'Standardized TNTC reporting prevents arbitrary guesses and triggers proper dilution review.'
    },
    {
      id: 'mc15',
      tag: 'MONITORING',
      statement: 'Environmental monitoring tracks viable microbial levels to verify cleanroom control.',
      answer: true,
      impact: 'EM trends spot excursions early before product quality is compromised.'
    },
    {
      id: 'mc16',
      tag: 'RISK',
      statement: 'Cross-contamination between samples can distort microbiological test results.',
      answer: true,
      impact: 'One stray splash can cause false-positive OOS investigations and batch delays.'
    }
  ];

  // All 10 team "Match It! Blast It!" items (TNTC corrected to "Too Numerous To Count")
  const MATCH_PAIRS = [
    { id: 'mp1', term: 'Primary Stain (Gram)', desc: 'Crystal violet' },
    { id: 'mp2', term: 'TNTC', desc: 'Too Numerous To Count' },
    { id: 'mp3', term: 'Solid Sample Unit', desc: 'CFU/g' },
    { id: 'mp4', term: 'Spreading Colonies', desc: 'Interfere with accurate enumeration' },
    { id: 'mp5', term: 'GPT Purpose', desc: 'Shows media supports microbial growth' },
    { id: 'mp6', term: 'Media Sterilization', desc: 'Eliminates viable contaminants' },
    { id: 'mp7', term: 'Settle Plates', desc: 'Monitor airborne viable fallout' },
    { id: 'mp8', term: 'Active Air Sampling', desc: 'Collects measured volume of air' },
    { id: 'mp9', term: 'Vacuum Leak Test', desc: 'Checks vacuum system leakage' },
    { id: 'mp10', term: 'Biological Indicators', desc: 'Verify sterilization effectiveness' }
  ];

  // Pro / Audit Trap tier designed to hook experienced microbiologists
  const TF_AUDIT_TRAP = [
    {
      id: 'at1',
      tag: 'GRAM TRAP',
      statement: 'Over-decolorizing with alcohol can make Gram-positive bacteria appear pink.',
      answer: true,
      impact: 'Excess alcohol washes crystal violet out of old or thin-walled Gram-positive cells.'
    },
    {
      id: 'at2',
      tag: 'DISINFECTANT',
      statement: 'Wiping gloved hands with 70% IPA reliably kills bacterial endospores.',
      answer: false,
      impact: 'IPA is NOT sporicidal — spores survive alcohol and need sporicidal agents.'
    },
    {
      id: 'at3',
      tag: 'STERILIZATION',
      statement: 'A passing chemical indicator strip eliminates the need for biological indicators during qualification.',
      answer: false,
      impact: 'Chemical strips show exposure only; biological indicators prove actual microbial kill.'
    },
    {
      id: 'at4',
      tag: 'MEDIA TRAP',
      statement: 'SCDA alone is ideal for selective isolation of E. coli from a mixed sample.',
      answer: false,
      impact: 'SCDA is non-selective — selective media like MacConkey agar isolates E. coli.'
    },
    {
      id: 'at5',
      tag: 'ENUMERATION',
      statement: 'If spreading colonies cover half a plate, you can estimate a rough number and release normally.',
      answer: false,
      impact: 'Spreaders mask other colonies; handle per SOP rather than reporting rough guesses.'
    },
    {
      id: 'at6',
      tag: 'STERILITY',
      statement: 'A completely clear broth tube after a short incubation guarantees zero microbial contamination.',
      answer: false,
      impact: 'Slow-growing or injured organisms may take full incubation to show turbidity.'
    },
    {
      id: 'at7',
      tag: 'GLOVE BREACH',
      statement: 'Double-gloving over a freshly torn inner glove keeps your hands sterile for 5 more minutes.',
      answer: false,
      impact: 'A tear is an immediate barrier breach — step out and replace the damaged glove.'
    },
    {
      id: 'at8',
      tag: 'DATA INTEGRITY',
      statement: 'Writing colony counts on a scrap tissue and copying them into the log next shift is acceptable.',
      answer: false,
      impact: 'Discarding raw scrap notes violates contemporaneous ALCOA+ data integrity rules.'
    },
    {
      id: 'at9',
      tag: 'WATER / EM',
      statement: 'Active air sampling only measures particles falling passively by gravity.',
      answer: false,
      impact: 'Settle plates are passive; active samplers pull a measured volume of air through agar.'
    },
    {
      id: 'at10',
      tag: 'INCUBATION',
      statement: 'Using a single incubation temperature detects every possible bacterium, yeast, and mold equally well.',
      answer: false,
      impact: 'Optimal recovery often requires dual conditions (e.g., 20–25 °C fungi vs 30–35 °C bacteria).'
    }
  ];

  const TOPIC_NODES = [
    {
      id: 'cleanroom',
      index: 1,
      title: 'Cleanroom Basics',
      subtitle: 'Gowning, Hygiene & GDP',
      mode: 'tf',
      badge: 'ALL STAFF',
      accent: '#22c55e',
      icon: '🧤',
      questions: TF_CLEANROOM_BASICS
    },
    {
      id: 'micro-core',
      index: 2,
      title: 'Micro Core Lab',
      subtitle: 'Gram Stain, SCDA & CFU',
      mode: 'tf',
      badge: 'LEARN',
      accent: '#06b6d4',
      icon: '🔬',
      questions: TF_MICRO_CORE
    },
    {
      id: 'match-blast',
      index: 3,
      title: 'Match It! Blast It!',
      subtitle: '10 Speed Concept Pairs',
      mode: 'match',
      badge: 'ARCADE',
      accent: '#f59e0b',
      icon: '⚡',
      pairs: MATCH_PAIRS
    },
    {
      id: 'audit-trap',
      index: 4,
      title: 'Audit Trap',
      subtitle: 'Expert Edge Cases',
      mode: 'tf',
      badge: 'PRO',
      accent: '#ec4899',
      icon: '🛡',
      questions: TF_AUDIT_TRAP
    }
  ];

  function shuffleCopy(arr, deterministic) {
    const out = arr.slice();
    if (deterministic) return out;
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getNodeById(nodeId) {
    return TOPIC_NODES.find((n) => n.id === nodeId) || TOPIC_NODES[0];
  }

  function getDateKey(now) {
    const d = now instanceof Date ? now : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getPrevDateKey(now) {
    const d = now instanceof Date ? new Date(now.getTime()) : new Date();
    d.setDate(d.getDate() - 1);
    return getDateKey(d);
  }

  function loadSaveData(storage) {
    const fallback = {
      xp: 0,
      streak: 0,
      bestStreak: 0,
      lastPlayDate: null,
      bestCombo: 0,
      muted: false,
      nodeStars: {},
      nodeBestAcc: {}
    };
    if (!storage) return fallback;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      return {
        xp: Math.max(0, Number(p.xp) || 0),
        streak: Math.max(0, Number(p.streak) || 0),
        bestStreak: Math.max(0, Number(p.bestStreak) || 0),
        lastPlayDate: p.lastPlayDate || null,
        bestCombo: Math.max(0, Number(p.bestCombo) || 0),
        muted: !!p.muted,
        nodeStars: p.nodeStars && typeof p.nodeStars === 'object' ? Object.assign({}, p.nodeStars) : {},
        nodeBestAcc: p.nodeBestAcc && typeof p.nodeBestAcc === 'object' ? Object.assign({}, p.nodeBestAcc) : {}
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

  function buildMatchWave(pairs, waveIdx, deterministic) {
    const start = waveIdx * MATCH_WAVE_SIZE;
    const slice = pairs.slice(start, start + MATCH_WAVE_SIZE);
    return {
      waveIdx,
      left: shuffleCopy(slice.map((p) => ({ id: p.id, text: p.term })), deterministic),
      right: shuffleCopy(slice.map((p) => ({ id: p.id, text: p.desc })), deterministic),
      matchedIds: []
    };
  }

  function createRoundSession(nodeId, options) {
    const opts = options || {};
    const node = getNodeById(nodeId);
    const deterministic = !!opts.deterministic;

    if (node.mode === 'match') {
      const allPairs = shuffleCopy(node.pairs, deterministic);
      const totalWaves = Math.ceil(allPairs.length / MATCH_WAVE_SIZE);
      return {
        nodeId: node.id,
        title: node.title,
        mode: 'match',
        status: 'playing', // 'playing' | 'won' | 'failed'
        deterministic,
        hearts: MAX_HEARTS,
        maxHearts: MAX_HEARTS,
        combo: 0,
        maxCombo: 0,
        xpEarned: 0,
        attempts: 0,
        correctFirstTry: 0,
        mistakes: 0,
        totalPairs: allPairs.length,
        matchedTotal: 0,
        allPairs,
        waveIdx: 0,
        totalWaves,
        wave: buildMatchWave(allPairs, 0, deterministic),
        selectedLeftId: null,
        selectedRightId: null,
        missedItems: []
      };
    }

    const deck = shuffleCopy(node.questions, deterministic).map((q) => Object.assign({}, q, { isRetry: false }));
    return {
      nodeId: node.id,
      title: node.title,
      mode: 'tf',
      status: 'playing', // 'playing' | 'won' | 'failed'
      deterministic,
      hearts: MAX_HEARTS,
      maxHearts: MAX_HEARTS,
      combo: 0,
      maxCombo: 0,
      xpEarned: 0,
      totalUnique: deck.length,
      masteredCount: 0,
      attempts: 0,
      correctFirstTry: 0,
      mistakes: 0,
      doubleCallActive: false,
      doubleHits: 0,
      queue: deck,
      currentCard: deck[0] || null,
      missedIds: [],
      missedItems: []
    };
  }

  function answerTrueFalse(session, chosenBool, opts) {
    if (!session || session.mode !== 'tf' || session.status !== 'playing' || !session.currentCard) {
      return { valid: false };
    }
    const options = opts || {};
    const timedOut = !!options.timedOut;
    const elapsedSec = typeof options.elapsedSec === 'number' ? Math.max(0, options.elapsedSec) : 99;
    const doubleCall = !!(options.doubleCall || session.doubleCallActive);
    session.doubleCallActive = false;

    const card = session.currentCard;
    const picked = !!chosenBool;
    const correct = !timedOut && picked === card.answer;
    session.attempts += 1;
    session.queue.shift();

    let requeued = false;
    let gainedXp = 0;
    let speedBonus = false;

    if (correct) {
      session.combo += 1;
      if (session.combo > session.maxCombo) session.maxCombo = session.combo;
      if (!card.isRetry) session.correctFirstTry += 1;
      session.masteredCount += 1;
      const mult = Math.min(4, 1 + Math.floor((session.combo - 1) / 2));
      const baseXp = card.isRetry ? 8 : 15;
      speedBonus = !card.isRetry && elapsedSec <= FAST_BONUS_SEC;
      gainedXp = baseXp * mult + (speedBonus ? 10 : 0);
      if (doubleCall) {
        gainedXp *= 2;
        session.doubleHits = (session.doubleHits || 0) + 1;
      }
      session.xpEarned += gainedXp;
    } else {
      session.combo = 0;
      session.mistakes += 1;
      session.hearts = Math.max(0, session.hearts - 1);
      if (!session.missedIds.includes(card.id)) {
        session.missedIds.push(card.id);
        session.missedItems.push({
          id: card.id,
          statement: card.statement,
          answer: card.answer,
          impact: card.impact
        });
      }
      // Spaced repetition: re-queue missed card toward end of round unless out of hearts
      if (session.hearts > 0) {
        const retryCard = Object.assign({}, card, { isRetry: true });
        session.queue.push(retryCard);
        requeued = true;
      }
    }

    if (session.hearts <= 0) {
      session.status = 'failed';
      session.currentCard = null;
    } else if (session.queue.length === 0) {
      session.status = 'won';
      session.currentCard = null;
    } else {
      session.currentCard = session.queue[0];
    }

    return {
      valid: true,
      correct,
      timedOut,
      doubleCall,
      speedBonus,
      card,
      expected: card.answer,
      impact: card.impact,
      requeued,
      gainedXp,
      combo: session.combo,
      hearts: session.hearts,
      status: session.status,
      nextCard: session.currentCard
    };
  }

  function attemptMatch(session, leftId, rightId) {
    if (!session || session.mode !== 'match' || session.status !== 'playing' || !session.wave) {
      return { valid: false };
    }
    if (!leftId || !rightId) return { valid: false };
    if (session.wave.matchedIds.includes(leftId)) return { valid: false };

    session.attempts += 1;
    const isMatch = leftId === rightId;
    let gainedXp = 0;
    let waveCleared = false;

    if (isMatch) {
      session.wave.matchedIds.push(leftId);
      session.matchedTotal += 1;
      session.combo += 1;
      if (session.combo > session.maxCombo) session.maxCombo = session.combo;
      session.correctFirstTry += 1;
      const mult = Math.min(4, 1 + Math.floor((session.combo - 1) / 2));
      gainedXp = 20 * mult;
      session.xpEarned += gainedXp;

      if (session.wave.matchedIds.length >= session.wave.left.length) {
        waveCleared = true;
        if (session.waveIdx + 1 < session.totalWaves) {
          session.waveIdx += 1;
          session.wave = buildMatchWave(session.allPairs, session.waveIdx, session.deterministic);
        } else {
          session.status = 'won';
        }
      }
    } else {
      session.combo = 0;
      session.mistakes += 1;
      session.hearts = Math.max(0, session.hearts - 1);
      const pair = session.allPairs.find((p) => p.id === leftId);
      if (pair && !session.missedItems.some((m) => m.id === pair.id)) {
        session.missedItems.push({
          id: pair.id,
          statement: `${pair.term} → ${pair.desc}`,
          answer: true,
          impact: `Correct match: ${pair.term} matches "${pair.desc}".`
        });
      }
      if (session.hearts <= 0) {
        session.status = 'failed';
      }
    }

    session.selectedLeftId = null;
    session.selectedRightId = null;

    return {
      valid: true,
      matched: isMatch,
      leftId,
      rightId,
      gainedXp,
      waveCleared,
      combo: session.combo,
      hearts: session.hearts,
      status: session.status,
      pair: isMatch ? session.allPairs.find((p) => p.id === leftId) : session.allPairs.find((p) => p.id === leftId)
    };
  }

  function calculateOutcome(session) {
    const denom = Math.max(1, session.mode === 'match' ? session.attempts : session.totalUnique);
    const acc = session.mode === 'match'
      ? Math.round((session.matchedTotal / denom) * 100)
      : Math.round((session.correctFirstTry / denom) * 100);
    let stars = 0;
    if (session.status === 'won') {
      if (session.hearts >= 3 && session.mistakes === 0) stars = 3;
      else if (session.hearts >= 2 || acc >= 75) stars = 2;
      else stars = 1;
    }
    return { accuracyPct: Math.max(0, Math.min(100, acc)), stars };
  }

  function recordRoundCompletion(saveData, session, now) {
    const save = Object.assign(
      { xp: 0, streak: 0, bestStreak: 0, lastPlayDate: null, bestCombo: 0, muted: false, nodeStars: {}, nodeBestAcc: {} },
      saveData || {}
    );
    const outcome = calculateOutcome(session);
    const today = getDateKey(now);
    const prev = getPrevDateKey(now);

    if (session.xpEarned > 0) save.xp += session.xpEarned;
    if (session.maxCombo > save.bestCombo) save.bestCombo = session.maxCombo;

    if (session.status === 'won') {
      if (save.lastPlayDate !== today) {
        save.streak = save.lastPlayDate === prev ? save.streak + 1 : 1;
        save.lastPlayDate = today;
      }
      if (save.streak > save.bestStreak) save.bestStreak = save.streak;
      const oldStars = Number(save.nodeStars[session.nodeId]) || 0;
      if (outcome.stars > oldStars) save.nodeStars[session.nodeId] = outcome.stars;
      const oldAcc = Number(save.nodeBestAcc[session.nodeId]) || 0;
      if (outcome.accuracyPct > oldAcc) save.nodeBestAcc[session.nodeId] = outcome.accuracyPct;
    }

    return { save, outcome };
  }

  return {
    STORAGE_KEY,
    MAX_HEARTS,
    MATCH_WAVE_SIZE,
    CARD_TIMER_SEC,
    FAST_BONUS_SEC,
    LAB_RANKS,
    ASSET_MANIFEST,
    TF_CLEANROOM_BASICS,
    TF_MICRO_CORE,
    TF_AUDIT_TRAP,
    MATCH_PAIRS,
    TOPIC_NODES,
    getLabRank,
    getNodeById,
    loadSaveData,
    saveGameData,
    createRoundSession,
    answerTrueFalse,
    attemptMatch,
    calculateOutcome,
    recordRoundCompletion
  };
});
