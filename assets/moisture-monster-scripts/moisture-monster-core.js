/**
 * Moisture Monster — Core Q&A & 4-Second Contamination Engine (Zero DOM dependencies)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.MoistureMonsterCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const QUESTION_TIME_LIMIT = 4.0;
  const TOTAL_QUESTIONS = 10;
  const SAVE_KEY = 'rc_moisture_monster_save_v1';

  const ASSET_MANIFEST = {
    images: [
      'assets/moisture-monster-assets/mm-page-1-title-page/mm-page-1-title-page-bg.webp',
      'assets/moisture-monster-assets/mm-next-button.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-page-4-gameplay-bg.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-no-of-questions-panel.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-question-panel.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-1.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-2.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-open-lid.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-closed-lid.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-normal-jar.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-contaminated-jar.webp',
      'assets/moisture-monster-assets/gif/bacteria gif/water fly.gif',
      'assets/moisture-monster-assets/gif/bacteria gif/water angry.gif',
      'assets/moisture-monster-assets/gif/container gif/Happy.gif',
      'assets/moisture-monster-assets/gif/container gif/Sad.gif',
      'assets/moisture-monster-assets/gif/container gif/Shocked.gif'
    ],
    audio: [
      'assets/moisture-monster-assets/audio/menu-bgm.wav',
      'assets/moisture-monster-assets/audio/game-bgm.wav',
      'assets/moisture-monster-assets/audio/correct-lid.wav',
      'assets/moisture-monster-assets/audio/wrong-contaminate.wav',
      'assets/moisture-monster-assets/audio/tick.wav',
      'assets/moisture-monster-assets/audio/win.wav',
      'assets/moisture-monster-assets/audio/lose.wav'
    ]
  };

  // Temporary 10 Hygroscopic Questions (replace with real question content anytime)
  const DEFAULT_QUESTIONS = [
    {
      id: 1,
      question: 'Which property causes a substance to absorb atmospheric moisture?',
      choices: { A: 'Hygroscopicity', B: 'Volatility', C: 'Solubility', D: 'Density' },
      answer: 'A',
      explanation: 'Hygroscopicity is the tendency of a material to attract and hold water molecules from the surrounding air.'
    },
    {
      id: 2,
      question: 'What happens if a hygroscopic API bottle is left open in humid air?',
      choices: { A: 'It turns magnetic', B: 'It absorbs moisture', C: 'It loses mass', D: 'It freezes' },
      answer: 'B',
      explanation: 'Open hygroscopic powders rapidly uptake ambient water vapor, risking clumping or degradation.'
    },
    {
      id: 3,
      question: 'Which desiccant packet is commonly placed inside moisture-sensitive bottles?',
      choices: { A: 'Table salt', B: 'Silica gel', C: 'Sucrose', D: 'Starch' },
      answer: 'B',
      explanation: 'Silica gel adsorbs stray moisture inside sealed containers to keep the sample dry.'
    },
    {
      id: 4,
      question: 'Which term describes a solid that absorbs enough moisture to dissolve into liquid?',
      choices: { A: 'Deliquescent', B: 'Efflorescent', C: 'Sublimation', D: 'Refractive' },
      answer: 'A',
      explanation: 'Deliquescent substances absorb so much atmospheric water that they form an aqueous solution.'
    },
    {
      id: 5,
      question: 'What is the best immediate action after weighing a hygroscopic sample?',
      choices: { A: 'Leave cap off', B: 'Heat over flame', C: 'Seal lid tightly', D: 'Add tap water' },
      answer: 'C',
      explanation: 'Promptly closing and sealing the container minimizes moisture exposure.'
    },
    {
      id: 6,
      question: 'Which gas is commonly used to purge headspace for ultra-hygroscopic vials?',
      choices: { A: 'Oxygen', B: 'Dry Nitrogen', C: 'Steam', D: 'Methane' },
      answer: 'B',
      explanation: 'Dry nitrogen blankets displace humid air and protect moisture-sensitive materials.'
    },
    {
      id: 7,
      question: 'Which lab chamber controls low relative humidity for handling hygroscopic powders?',
      choices: { A: 'Desiccator', B: 'Autoclave', C: 'Water bath', D: 'Centrifuge' },
      answer: 'A',
      explanation: 'A desiccator maintains a dry internal environment using desiccant or vacuum.'
    },
    {
      id: 8,
      question: 'How does moisture uptake affect Karl Fischer titration accuracy if unsealed?',
      choices: { A: 'Lowers water reading', B: 'Inflates water result', C: 'No effect', D: 'Turns sample blue' },
      answer: 'B',
      explanation: 'Absorbed atmospheric moisture adds extra water, falsely elevating Karl Fischer moisture results.'
    },
    {
      id: 9,
      question: 'Which storage condition best protects hygroscopic reference standards?',
      choices: { A: 'Open beaker', B: 'Airtight amber jar', C: 'Wet sink tray', D: 'Sunny windowsill' },
      answer: 'B',
      explanation: 'Airtight containers with tight closures prevent moisture ingress and photodegradation.'
    },
    {
      id: 10,
      question: 'Why must container lids be closed quickly between sample aliquots?',
      choices: { A: 'Prevent moisture entry', B: 'Increase humidity', C: 'Slow balance drift', D: 'Cool the powder' },
      answer: 'A',
      explanation: 'Fast sealing blocks ambient humidity and moisture-borne contamination from entering.'
    }
  ];

  function createSession(options) {
    const opts = options || {};
    const customQuestions = Array.isArray(opts.questions) && opts.questions.length > 0
      ? opts.questions
      : DEFAULT_QUESTIONS;

    const questions = customQuestions.slice(0, TOTAL_QUESTIONS).map((q, idx) => ({
      id: q.id || idx + 1,
      question: q.question,
      choices: { ...q.choices },
      answer: q.answer,
      explanation: q.explanation || ''
    }));

    return {
      questions,
      currentIndex: 0,
      timeLeft: QUESTION_TIME_LIMIT,
      bottleState: 'open', // 'open' | 'sealed' | 'contaminated'
      score: 0,
      correctCount: 0,
      contaminatedCount: 0,
      streak: 0,
      bestStreak: 0,
      results: [], // { questionId, question, chosen, correctAnswer, outcome: 'sealed'|'contaminated', timeRemaining, points }
      status: 'playing' // 'playing' | 'finished'
    };
  }

  function getCurrentQuestion(state) {
    if (!state || state.currentIndex >= state.questions.length) return null;
    return state.questions[state.currentIndex];
  }

  function submitAnswer(state, choiceKey) {
    if (!state || state.status !== 'playing' || state.bottleState !== 'open') {
      return { valid: false };
    }
    const q = getCurrentQuestion(state);
    if (!q) return { valid: false };

    const normalized = String(choiceKey || '').toUpperCase();
    const isCorrect = normalized === q.answer;

    if (isCorrect) {
      state.bottleState = 'sealed';
      state.correctCount += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const speedBonus = Math.round((Math.max(0, state.timeLeft) / QUESTION_TIME_LIMIT) * 100);
      const streakBonus = (state.streak - 1) * 20;
      const points = 100 + speedBonus + streakBonus;
      state.score += points;
      state.results.push({
        questionId: q.id,
        question: q.question,
        chosen: normalized,
        correctAnswer: q.answer,
        outcome: 'sealed',
        timeRemaining: Number(state.timeLeft.toFixed(2)),
        points
      });
      return { valid: true, correct: true, outcome: 'sealed', points, correctAnswer: q.answer };
    }

    // Wrong answer lets bacteria contaminate the open bottle
    state.bottleState = 'contaminated';
    state.contaminatedCount += 1;
    state.streak = 0;
    state.results.push({
      questionId: q.id,
      question: q.question,
      chosen: normalized,
      correctAnswer: q.answer,
      outcome: 'contaminated',
      timeRemaining: Number(state.timeLeft.toFixed(2)),
      points: 0
    });
    return { valid: true, correct: false, outcome: 'contaminated', points: 0, correctAnswer: q.answer };
  }

  function tickTimer(state, dt) {
    if (!state || state.status !== 'playing' || state.bottleState !== 'open') {
      return { expired: false };
    }
    state.timeLeft = Math.max(0, state.timeLeft - Math.max(0, dt || 0));
    if (state.timeLeft <= 0) {
      const q = getCurrentQuestion(state);
      state.bottleState = 'contaminated';
      state.contaminatedCount += 1;
      state.streak = 0;
      if (q) {
        state.results.push({
          questionId: q.id,
          question: q.question,
          chosen: 'TIMEOUT',
          correctAnswer: q.answer,
          outcome: 'contaminated',
          timeRemaining: 0,
          points: 0
        });
      }
      return { expired: true, outcome: 'contaminated', correctAnswer: q ? q.answer : null };
    }
    return { expired: false };
  }

  function nextQuestion(state) {
    if (!state || state.status !== 'playing') return { finished: true };
    state.currentIndex += 1;
    if (state.currentIndex >= state.questions.length) {
      state.status = 'finished';
      return { finished: true };
    }
    state.bottleState = 'open';
    state.timeLeft = QUESTION_TIME_LIMIT;
    return { finished: false, currentIndex: state.currentIndex };
  }

  function calculateStars(state) {
    const correct = state ? state.correctCount : 0;
    if (correct >= 9) return 3;
    if (correct >= 7) return 2;
    if (correct >= 5) return 1;
    return 0;
  }

  function getDefaultSaveData() {
    return {
      bestScore: 0,
      bestStars: 0,
      bestCorrect: 0,
      gamesPlayed: 0,
      muted: false
    };
  }

  function loadSaveData(storage) {
    const base = getDefaultSaveData();
    try {
      if (!storage || typeof storage.getItem !== 'function') return base;
      const raw = storage.getItem(SAVE_KEY);
      if (!raw) return base;
      return { ...base, ...JSON.parse(raw) };
    } catch (e) {
      return base;
    }
  }

  function saveGameData(storage, data) {
    try {
      if (!storage || typeof storage.setItem !== 'function') return false;
      storage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function recordRunResult(save, state) {
    const stars = calculateStars(state);
    return {
      ...getDefaultSaveData(),
      ...save,
      bestScore: Math.max(save.bestScore || 0, state.score || 0),
      bestStars: Math.max(save.bestStars || 0, stars),
      bestCorrect: Math.max(save.bestCorrect || 0, state.correctCount || 0),
      gamesPlayed: (save.gamesPlayed || 0) + 1
    };
  }

  return {
    QUESTION_TIME_LIMIT,
    TOTAL_QUESTIONS,
    SAVE_KEY,
    ASSET_MANIFEST,
    DEFAULT_QUESTIONS,
    createSession,
    getCurrentQuestion,
    submitAnswer,
    tickTimer,
    nextQuestion,
    calculateStars,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    recordRunResult
  };
});
