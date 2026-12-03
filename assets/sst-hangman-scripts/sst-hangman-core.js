/**
 * SST Hangman — Pure Game Engine (Zero DOM dependencies)
 * Implements the 7 TPSSRRR System Suitability Testing sets, letter guessing,
 * hints, Acceptance Limit verification, scoring, stars, and persistence.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.SSTHangmanCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'rc_sst_hangman_save_v1';

  const SST_SETS = [
    {
      id: 'rsd',
      order: 1,
      param: '%RSD',
      paramWord: 'PERCENT RSD',
      obj: 'Precision',
      limit: '≤ 2.0%',
      accent: '#f59e0b'
    },
    {
      id: 'res',
      order: 2,
      param: 'Resolution',
      paramWord: 'RESOLUTION',
      obj: 'Separation',
      limit: '≥ 2.0',
      accent: '#38bdf8'
    },
    {
      id: 'plate',
      order: 3,
      param: 'Plate Count',
      paramWord: 'PLATE COUNT',
      obj: 'Efficiency',
      limit: '≥ 2000',
      accent: '#10b981'
    },
    {
      id: 'tail',
      order: 4,
      param: 'Tailing Factor',
      paramWord: 'TAILING FACTOR',
      obj: 'Peak Symmetry',
      limit: '≤ 2.0',
      accent: '#a855f7'
    },
    {
      id: 'rt',
      order: 5,
      param: 'Retention Time',
      paramWord: 'RETENTION TIME',
      obj: 'Peak Confirmation',
      limit: 'Matches Std',
      accent: '#ef4444'
    },
    {
      id: 'std',
      order: 6,
      param: 'Standard Agreement',
      paramWord: 'STANDARD AGREEMENT',
      obj: 'Consistency',
      limit: '98% – 102%',
      accent: '#14b8a6'
    },
    {
      id: 'snr',
      order: 7,
      param: 'Signal to Noise Ratio',
      paramWord: 'SIGNAL TO NOISE RATIO',
      obj: 'Sensitivity',
      limit: '≥ 10',
      accent: '#eab308'
    }
  ];

  const ALL_LIMITS = ['≤ 2.0%', '≥ 2.0', '≥ 2000', '≤ 2.0', 'Matches Std', '98% – 102%', '≥ 10'];

  const ASSET_MANIFEST = {
    images: [
      'assets/sst-hangman-assets/page-1/page-1-bg.jpg',
      'assets/sst-hangman-assets/page-1/emblem.svg',
      'assets/sst-hangman-assets/page-2/clue-guide.svg',
      'assets/sst-hangman-assets/page-2/keyboard-guide.svg',
      'assets/sst-hangman-assets/page-2/gallows-guide.svg',
      'assets/sst-hangman-assets/page-2/limit-guide.svg',
      'assets/sst-hangman-assets/page-4/stage-bg.jpg'
    ],
    audio: [
      'assets/sst-hangman-assets/audio/menu-bgm.wav',
      'assets/sst-hangman-assets/audio/game-bgm.wav',
      'assets/sst-hangman-assets/audio/key-correct.wav',
      'assets/sst-hangman-assets/audio/key-wrong.wav',
      'assets/sst-hangman-assets/audio/hint.wav',
      'assets/sst-hangman-assets/audio/word-win.wav',
      'assets/sst-hangman-assets/audio/limit-ok.wav',
      'assets/sst-hangman-assets/audio/limit-bad.wav',
      'assets/sst-hangman-assets/audio/win.wav',
      'assets/sst-hangman-assets/audio/lose.wav'
    ]
  };

  const TIERS = {
    basic: {
      id: 'basic',
      title: 'Basic',
      subtitle: '6 Lives • Full Clues • 7 SST Sets',
      maxMistakes: 6,
      hintsPerRound: 2,
      timeLimitSec: 0,
      unlockStars: 0,
      showLimitClue: true
    },
    advanced: {
      id: 'advanced',
      title: 'Advanced',
      subtitle: '5 Lives • Masked Limits • 7 SST Sets',
      maxMistakes: 5,
      hintsPerRound: 2,
      timeLimitSec: 0,
      unlockStars: 2,
      showLimitClue: false
    },
    pro: {
      id: 'pro',
      title: 'Pro',
      subtitle: '4 Lives • 03:00 Timer • Full TPSSRRR',
      maxMistakes: 4,
      hintsPerRound: 1,
      timeLimitSec: 180,
      unlockStars: 5,
      showLimitClue: false
    }
  };

  function shuffle(arr, rng) {
    const copy = arr.slice();
    const rand = rng || Math.random;
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildLimitOptions(correctLimit, rng) {
    const distractors = shuffle(
      ALL_LIMITS.filter((l) => l !== correctLimit),
      rng
    ).slice(0, 2);
    return shuffle([correctLimit, ...distractors], rng);
  }

  function createRoundFromSet(setItem, tierCfg, askTarget, rng) {
    const targetType = askTarget || ((rng || Math.random)() > 0.45 ? 'obj' : 'param');
    const answer = targetType === 'obj' ? setItem.obj.toUpperCase() : setItem.paramWord.toUpperCase();
    const clueLabel = targetType === 'obj' ? `Parameter: ${setItem.param}` : `Objective: ${setItem.obj}`;
    return {
      setId: setItem.id,
      set: setItem,
      targetType,
      answer,
      clueLabel,
      limitHint: tierCfg.showLimitClue ? `Limit: ${setItem.limit}` : 'Limit: Verify after word',
      guessedLetters: [],
      wrongLetters: [],
      mistakes: 0,
      maxMistakes: tierCfg.maxMistakes,
      hintsLeft: tierCfg.hintsPerRound,
      phase: 'guessing', // guessing | verify_limit | round_won | round_lost
      limitOptions: buildLimitOptions(setItem.limit, rng),
      limitCorrect: null
    };
  }

  function createSession(tierId, options) {
    const opts = options || {};
    const tierCfg = TIERS[tierId] || TIERS.basic;
    const orderedSets = opts.deterministic ? SST_SETS.slice() : shuffle(SST_SETS, opts.rng);
    const rounds = orderedSets.map((s, idx) =>
      createRoundFromSet(
        s,
        tierCfg,
        opts.deterministic ? (idx % 2 === 0 ? 'obj' : 'param') : undefined,
        opts.rng
      )
    );

    return {
      tierId: tierCfg.id,
      config: tierCfg,
      rounds,
      roundIndex: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      solvedWords: 0,
      verifiedLimits: 0,
      timeLeftSec: tierCfg.timeLimitSec,
      status: 'playing' // playing | won | lost
    };
  }

  function getCurrentRound(session) {
    return session.rounds[session.roundIndex] || null;
  }

  function getMaskedChars(round) {
    const guessed = new Set(round.guessedLetters);
    return round.answer.split('').map((ch) => {
      if (ch === ' ') return ' ';
      return guessed.has(ch) ? ch : '_';
    });
  }

  function isWordSolved(round) {
    const guessed = new Set(round.guessedLetters);
    for (const ch of round.answer) {
      if (ch !== ' ' && !guessed.has(ch)) return false;
    }
    return true;
  }

  function guessLetter(session, rawLetter) {
    if (session.status !== 'playing') return { valid: false };
    const round = getCurrentRound(session);
    if (!round || round.phase !== 'guessing') return { valid: false };

    const letter = String(rawLetter || '').trim().toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return { valid: false };
    if (round.guessedLetters.includes(letter)) return { valid: false, alreadyGuessed: true };

    round.guessedLetters.push(letter);
    const inWord = round.answer.includes(letter);

    if (inWord) {
      const occurrences = round.answer.split('').filter((c) => c === letter).length;
      session.streak += 1;
      session.bestStreak = Math.max(session.bestStreak, session.streak);
      const deltaScore = 100 * occurrences + Math.min(session.streak, 6) * 20;
      session.score += deltaScore;

      if (isWordSolved(round)) {
        session.solvedWords += 1;
        session.score += (round.maxMistakes - round.mistakes) * 75;
        round.phase = 'verify_limit';
        return { valid: true, correct: true, wordSolved: true, deltaScore };
      }
      return { valid: true, correct: true, wordSolved: false, deltaScore };
    }

    round.wrongLetters.push(letter);
    round.mistakes += 1;
    session.streak = 0;

    if (round.mistakes >= round.maxMistakes) {
      round.phase = 'round_lost';
      return { valid: true, correct: false, roundLost: true, deltaScore: 0 };
    }
    return { valid: true, correct: false, roundLost: false, deltaScore: 0 };
  }

  function useHint(session) {
    if (session.status !== 'playing') return { used: false };
    const round = getCurrentRound(session);
    if (!round || round.phase !== 'guessing' || round.hintsLeft <= 0) return { used: false };

    const guessed = new Set(round.guessedLetters);
    const remaining = Array.from(new Set(
      round.answer.split('').filter((ch) => ch !== ' ' && !guessed.has(ch))
    ));
    if (remaining.length === 0) return { used: false };

    const pick = remaining[0];
    round.hintsLeft -= 1;
    round.guessedLetters.push(pick);
    const wordSolved = isWordSolved(round);
    if (wordSolved) {
      session.solvedWords += 1;
      round.phase = 'verify_limit';
    }
    return { used: true, letter: pick, wordSolved };
  }

  function submitLimitChoice(session, chosenLimit) {
    if (session.status !== 'playing') return { valid: false };
    const round = getCurrentRound(session);
    if (!round || round.phase !== 'verify_limit') return { valid: false };

    const correct = chosenLimit === round.set.limit;
    round.limitCorrect = correct;
    round.phase = 'round_won';
    let deltaScore = 0;
    if (correct) {
      session.verifiedLimits += 1;
      deltaScore = 300;
      session.score += deltaScore;
    }
    return { valid: true, correct, deltaScore };
  }

  function advanceRound(session) {
    if (session.status !== 'playing') {
      return { sessionDone: true, won: session.status === 'won' };
    }
    if (session.roundIndex + 1 >= session.rounds.length) {
      session.status = session.solvedWords >= 4 ? 'won' : 'lost';
      return { sessionDone: true, won: session.status === 'won' };
    }
    session.roundIndex += 1;
    return { sessionDone: false, won: false };
  }

  function tickTimer(session, dtSec) {
    if (session.status !== 'playing' || !session.config.timeLimitSec) {
      return { expired: false };
    }
    session.timeLeftSec = Math.max(0, session.timeLeftSec - dtSec);
    if (session.timeLeftSec === 0) {
      session.status = session.solvedWords >= 4 ? 'won' : 'lost';
      return { expired: true };
    }
    return { expired: false };
  }

  function calculateStars(session) {
    if (session.status === 'lost' || session.solvedWords < 4) return 0;
    if (session.solvedWords === 7 && session.verifiedLimits >= 6) return 3;
    if (session.solvedWords >= 6) return 2;
    return 1;
  }

  function getDefaultSaveData() {
    return {
      version: 1,
      unlockedTiers: ['basic'],
      tierStars: { basic: 0, advanced: 0, pro: 0 },
      highScores: { basic: 0, advanced: 0, pro: 0 },
      muted: false
    };
  }

  function loadSaveData(storage) {
    const def = getDefaultSaveData();
    try {
      if (!storage) return def;
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        ...def,
        ...parsed,
        unlockedTiers: Array.isArray(parsed.unlockedTiers) ? parsed.unlockedTiers : def.unlockedTiers,
        tierStars: { ...def.tierStars, ...(parsed.tierStars || {}) },
        highScores: { ...def.highScores, ...(parsed.highScores || {}) }
      };
    } catch (e) {
      return def;
    }
  }

  function saveGameData(storage, data) {
    try {
      if (!storage) return false;
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getTotalStars(save) {
    return Object.values(save.tierStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function recordSessionResult(save, tierId, score, stars) {
    const next = {
      ...save,
      unlockedTiers: [...(save.unlockedTiers || ['basic'])],
      tierStars: { ...(save.tierStars || {}) },
      highScores: { ...(save.highScores || {}) }
    };
    next.highScores[tierId] = Math.max(next.highScores[tierId] || 0, score);
    next.tierStars[tierId] = Math.max(next.tierStars[tierId] || 0, stars);

    const total = getTotalStars(next);
    if ((stars >= 1 || total >= TIERS.advanced.unlockStars) && !next.unlockedTiers.includes('advanced')) {
      next.unlockedTiers.push('advanced');
    }
    if (((tierId === 'advanced' && stars >= 1) || total >= TIERS.pro.unlockStars) && !next.unlockedTiers.includes('pro')) {
      next.unlockedTiers.push('pro');
    }
    return next;
  }

  return {
    STORAGE_KEY,
    SST_SETS,
    ALL_LIMITS,
    ASSET_MANIFEST,
    TIERS,
    createSession,
    getCurrentRound,
    getMaskedChars,
    isWordSolved,
    guessLetter,
    useHint,
    submitLimitChoice,
    advanceRound,
    tickTimer,
    calculateStars,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    getTotalStars,
    recordSessionResult
  };
});
