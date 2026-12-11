/**
 * Moisture Monster — Core Q&A & 7-Second Contamination Engine (Zero DOM dependencies)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.MoistureMonsterCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const QUESTION_TIME_LIMIT = 7.0;
  const TOTAL_QUESTIONS = 10;
  const DAILY_STAR_LIMIT = 3;
  const MAX_OVERALL_STARS = 10;
  const SAVE_KEY = 'rc_moisture_monster_save_v1';

  const ASSET_MANIFEST = {
    images: [
      'assets/moisture-monster-assets/mm-page-1-title-page/mm-page-1-title-page-bg.webp',
      'assets/moisture-monster-assets/mm-next-button.webp',
      'assets/moisture-monster-assets/mm-play-button.webp',
      'assets/moisture-monster-assets/mm-page-2-demo/mm-demo-2-1.webp',
      'assets/moisture-monster-assets/mm-page-2-demo/mm-demo-2-2.webp',
      'assets/moisture-monster-assets/mm-page-2-demo/mm-demo-2-3.webp',
      'assets/moisture-monster-assets/mm-page-2-demo/mm-demo-2-4.webp',
      'assets/moisture-monster-assets/mm-page-2-demo/mm-demo-2-5.webp',
      'assets/moisture-monster-assets/mm-page-3-home-page/mm-page-3-home-page-bg.webp',
      'assets/moisture-monster-assets/mm-page-3-home-page/mm-level-1-panel.webp',
      'assets/moisture-monster-assets/mm-page-3-home-page/mm-level-2-panel.webp',
      'assets/moisture-monster-assets/mm-page-3-home-page/mm-lock.webp',
      'assets/moisture-monster-assets/mm-page-3-home-page/mm-demo-button.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-page-4-gameplay-bg.webp',
      'assets/moisture-monster-assets/mm-page-5-pop-ups/mm-level-failed-panel.webp',
      'assets/moisture-monster-assets/mm-page-5-pop-ups/mm-page-5-1-wrong-answer-panel.webp',
      'assets/moisture-monster-assets/mm-page-5-pop-ups/mm-page-5-2-time-up-panel.webp',
      'assets/moisture-monster-assets/mm-page-5-pop-ups/mm-restart-buttom.webp',
      'assets/moisture-monster-assets/mm-page-6-level-complete/mm-page-6-1-level-1-complete-bg.webp',
      'assets/moisture-monster-assets/mm-page-6-level-complete/mm-page-6-1-jar.webp',
      'assets/moisture-monster-assets/mm-page-6-level-complete/mm-page-6-2-level-2-complete-bg.webp',
      'assets/moisture-monster-assets/mm-page-6-level-complete/mm-page-6-2-jar.webp',
      'assets/moisture-monster-assets/mm-page-6-level-complete/mm-page-6-3-star-earned-bg.webp',
      'assets/moisture-monster-assets/mm-page-6-level-complete/mm-page-6-4-star-already-earned-bg.webp',
      'assets/moisture-monster-assets/mm-page-6-level-complete/mm-play-again-button.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-no-of-questions-panel.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-question-panel.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-1.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-2.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-open-lid.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-closed-lid.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-normal-jar.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-contaminated-jar.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-blue.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-green.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-red.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-normal-jar.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-contaminated-jar.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-open-lid.webp',
      'assets/moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-closed-lid.webp',
      'assets/moisture-monster-assets/gif/bacteria gif/water fly.gif',
      'assets/moisture-monster-assets/gif/bacteria gif/monster-front.png',
      'assets/moisture-monster-assets/gif/bacteria gif/Red-Side.gif',
      'assets/moisture-monster-assets/gif/bacteria gif/Orange-Side.gif',
      'assets/moisture-monster-assets/gif/bacteria gif/Yellow-Side.gif',
      'assets/moisture-monster-assets/gif/bacteria gif/Red-top.gif',
      'assets/moisture-monster-assets/gif/bacteria gif/Orange-top.gif',
      'assets/moisture-monster-assets/gif/bacteria gif/Yellow-top.gif',
      'assets/moisture-monster-assets/gif/container gif/Happy.gif?v=45',
      'assets/moisture-monster-assets/gif/container gif/Sad.gif?v=45',
      'assets/moisture-monster-assets/gif/container gif/Shocked.gif'
    ],
    audio: [
      'assets/moisture-monster-assets/audio/bgm.mp3',
      'assets/moisture-monster-assets/audio/happy.mp3',
      'assets/moisture-monster-assets/audio/sad.mp3',
      'assets/moisture-monster-assets/audio/Correct-1-Moisturefall.mp3',
      'assets/moisture-monster-assets/audio/Correct-2-Happy.mp3',
      'assets/moisture-monster-assets/audio/Wrong-1-Moisturegetinjar.mp3',
      'assets/moisture-monster-assets/audio/Wrong-2-Moisturereaction.mp3',
      'assets/moisture-monster-assets/audio/Wrong-3-Smoke.mp3',
      'assets/moisture-monster-assets/audio/Wrong-4-Cry.mp3'
    ]
  };

  // 28 Questions from "Hygroscopic_Substances_Quiz (1).xlsx" (Yellow rows #3, #12, #21 removed)
  const DEFAULT_QUESTIONS = [
    { id: 1, question: 'When does a hygroscopic substance absorb moisture most easily?', choices: { A: 'Sealed storage', B: 'Open handling', C: '', D: '' }, answer: 'B' },
    { id: 2, question: 'How long should a sample be exposed to air?', choices: { A: 'Until weight stabilises', B: 'Minimum time', C: '', D: '' }, answer: 'B' },
    { id: 4, question: 'When can moisture affect sample quality?', choices: { A: 'Sampling to testing', B: 'Only during preparation', C: '', D: '' }, answer: 'A' },
    { id: 5, question: 'When should a prepared sample be tested?', choices: { A: 'After open-air storage', B: 'Within approved time', C: '', D: '' }, answer: 'B' },
    { id: 6, question: 'Which weighing method helps reduce moisture exposure?', choices: { A: 'Repeated weighing', B: 'Weighing by difference', C: '', D: '' }, answer: 'B' },
    { id: 7, question: 'When should water content & assay be tested?', choices: { A: 'Together, as specified', B: 'On different days', C: '', D: '' }, answer: 'A' },
    { id: 8, question: 'How should glassware be before sample preparation?', choices: { A: 'Freshly washed', B: 'Clean & dry', C: '', D: '' }, answer: 'B' },
    { id: 9, question: 'Why should sample containers remain closed?', choices: { A: 'Maintain particle size', B: 'Prevent moisture entry', C: '', D: '' }, answer: 'B' },
    { id: 10, question: 'The RH is above the approved limit. What should you do?', choices: { A: 'Stop & follow SOP', B: 'Reduce temperature alone', C: '', D: '' }, answer: 'A' },
    { id: 11, question: 'The glassware is slightly wet. What should you do?', choices: { A: 'Remove visible water', B: 'Dry as per SOP', C: '', D: '' }, answer: 'B' },
    { id: 13, question: 'A sample is left open for six hours. What is the main risk?', choices: { A: 'Balance calibration failure', B: 'Moisture & other impurities', C: '', D: '' }, answer: 'B' },
    { id: 14, question: 'Which gas is commonly used to protect samples from moisture?', choices: { A: 'Dry nitrogen', B: 'Oxygen', C: '', D: '' }, answer: 'A' },
    { id: 15, question: 'Where should dried KBr be stored?', choices: { A: 'Refrigerator', B: 'Sealed in a desiccator', C: '', D: '' }, answer: 'B' },
    { id: 16, question: 'How should a properly prepared KBr pellet look?', choices: { A: 'Rough & cloudy', B: 'Clear & uniform', C: '', D: '' }, answer: 'B' },
    { id: 17, question: 'A KBr pellet looks cloudy even after proper pressing. What could be the reason?', choices: { A: 'Moisture absorption', B: 'Incorrect scan range', C: '', D: '' }, answer: 'A' },
    { id: 18, question: 'Which FTIR bands usually indicate moisture?', choices: { A: '3400 & 1640 cm⁻¹', B: '2900 & 1450 cm⁻¹', C: '', D: '' }, answer: 'A' },
    { id: 19, question: 'An unexpected broad peak appears at 3400 cm⁻¹. What should you check?', choices: { A: 'Balance calibration', B: 'Moisture in KBr &/or sample', C: '', D: '' }, answer: 'B' },
    { id: 20, question: 'Which desiccant shows moisture absorption through colour change?', choices: { A: 'Regular silica gel', B: 'Colour-indicating silica gel', C: '', D: '' }, answer: 'B' },
    { id: 22, question: 'The sample weight keeps increasing during weighing. Why?', choices: { A: 'Particle size change', B: 'Moisture absorption', C: '', D: '' }, answer: 'B' },
    { id: 23, question: 'What should you do first after weighing?', choices: { A: 'Record the weight', B: 'Seal the container', C: '', D: '' }, answer: 'B' },
    { id: 24, question: 'Which practices best protect a sample from moisture?', choices: { A: 'Low RH, short exposure, sealed storage', B: 'Cooling & repeated weighing', C: '', D: '' }, answer: 'A' },
    { id: 25, question: 'A standard absorbs moisture before weighing. If no correction is made, what could happen?', choices: { A: 'Lower actual concentration', B: 'Higher actual concentration', C: '', D: '' }, answer: 'A' },
    { id: 26, question: 'What is the correct way to collect a hygroscopic API sample?', choices: { A: 'Keep container open', B: 'Collect & seal immediately', C: '', D: '' }, answer: 'B' },
    { id: 27, question: 'The room humidity is 65% RH. What should you do before sampling the hygroscopic substance?', choices: { A: 'Continue sampling', B: 'Stop sampling', C: '', D: '' }, answer: 'B' },
    { id: 28, question: 'An analyst weighs a hygroscopic sample in an open watch glass. What is the main risk?', choices: { A: 'Sample evaporation', B: 'Moisture absorption', C: '', D: '' }, answer: 'B' },
    { id: 29, question: 'Which is the correct practice when using a weighing bottle?', choices: { A: 'Close immediately after transfer', B: 'Close after documentation', C: '', D: '' }, answer: 'A' },
    { id: 30, question: 'KBr has been left open for 30 minutes. What should you do?', choices: { A: 'Refrigerate', B: 'Dry & store in desiccator', C: '', D: '' }, answer: 'B' },
    { id: 31, question: 'Unexpected FTIR bands appear at 3400 cm⁻¹ & 1640 cm⁻¹. What is the likely cause?', choices: { A: 'Moisture contamination', B: 'Excess sample quantity', C: '', D: '' }, answer: 'A' }
  ];

  function toBinaryQuestion(q, deterministic) {
    const correctText = q.choices[q.answer];
    const wrongOptions = ['A', 'B', 'C', 'D']
      .filter((k) => k !== q.answer && q.choices[k])
      .map((k) => q.choices[k]);
    const wrongIdx = deterministic ? 0 : Math.floor(Math.random() * wrongOptions.length);
    const wrongText = wrongOptions[wrongIdx] || '';
    const putCorrectFirst = deterministic ? (q.answer === 'A') : (Math.random() < 0.5);
    return {
      id: q.id,
      question: q.question,
      choices: putCorrectFirst
        ? { A: correctText, B: wrongText, C: '', D: '' }
        : { A: wrongText, B: correctText, C: '', D: '' },
      answer: putCorrectFirst ? 'A' : 'B',
      explanation: q.explanation || ''
    };
  }

  function getQuestionTimeLimit(index, total) {
    const len = Math.max(1, Number(total) || TOTAL_QUESTIONS);
    if (index === len - 1) return 5.0;
    if (index === len - 2) return 6.0;
    return QUESTION_TIME_LIMIT;
  }

  function createSession(options) {
    const opts = options || {};
    const customQuestions = Array.isArray(opts.questions) && opts.questions.length > 0
      ? opts.questions
      : DEFAULT_QUESTIONS;

    const excludeSet = new Set(Array.isArray(opts.excludeIds) ? opts.excludeIds : []);

    const makePool = (list) => {
      const mapped = list.map((q, idx) => toBinaryQuestion({
        id: q.id || idx + 1,
        question: q.question,
        choices: { ...q.choices },
        answer: q.answer,
        explanation: q.explanation || ''
      }, Boolean(opts.deterministic)));

      if (!opts.deterministic) {
        for (let i = mapped.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = mapped[i];
          mapped[i] = mapped[j];
          mapped[j] = tmp;
        }
      }
      return mapped;
    };

    const freshList = customQuestions.filter((q) => !excludeSet.has(q.id));
    const fallbackList = customQuestions.filter((q) => excludeSet.has(q.id));
    const pool = [...makePool(freshList), ...makePool(fallbackList)];

    const questions = pool.slice(0, TOTAL_QUESTIONS);
    const level = Number(opts.level) === 2 ? 2 : 1;
    const initialLimit = getQuestionTimeLimit(0, questions.length);

    return {
      level,
      questions,
      currentIndex: 0,
      questionTimeLimit: initialLimit,
      timeLeft: initialLimit,
      bottleState: 'open', // 'open' | 'sealed' | 'contaminated'
      score: 0,
      correctCount: 0,
      contaminatedCount: 0,
      streak: 0,
      bestStreak: 0,
      results: [],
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
    if (!q.choices[normalized]) return { valid: false };
    const isCorrect = normalized === q.answer;

    if (isCorrect) {
      state.bottleState = 'sealed';
      state.correctCount += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const activeLimit = state.questionTimeLimit || QUESTION_TIME_LIMIT;
      const speedBonus = Math.round((Math.max(0, state.timeLeft) / activeLimit) * 100);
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
    state.questionTimeLimit = getQuestionTimeLimit(state.currentIndex, state.questions.length);
    state.timeLeft = state.questionTimeLimit;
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
      muted: false,
      demoSeen: false,
      level2Unlocked: false,
      level1QuestionIds: [],
      overallStars: 0,
      dailyStarDate: '',
      dailyStarsEarned: 0
    };
  }

  function getTodayKey(nowDate) {
    const d = nowDate instanceof Date ? nowDate : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function awardDailyStar(save, nowDate) {
    const base = { ...getDefaultSaveData(), ...(save || {}) };
    const today = getTodayKey(nowDate);
    const sameDay = base.dailyStarDate === today;
    const prevDaily = sameDay ? Math.max(0, Number(base.dailyStarsEarned) || 0) : 0;
    const prevOverall = Math.max(0, Number(base.overallStars) || 0);

    if (prevDaily >= DAILY_STAR_LIMIT || prevOverall >= MAX_OVERALL_STARS) {
      const updated = {
        ...base,
        dailyStarDate: today,
        dailyStarsEarned: prevDaily,
        overallStars: Math.min(MAX_OVERALL_STARS, prevOverall)
      };
      return {
        awarded: false,
        limitReached: true,
        dailyStarsEarned: updated.dailyStarsEarned,
        overallStars: updated.overallStars,
        save: updated
      };
    }

    const updated = {
      ...base,
      dailyStarDate: today,
      dailyStarsEarned: prevDaily + 1,
      overallStars: Math.min(MAX_OVERALL_STARS, prevOverall + 1)
    };
    return {
      awarded: true,
      limitReached: false,
      dailyStarsEarned: updated.dailyStarsEarned,
      overallStars: updated.overallStars,
      save: updated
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

  function getNextLevel(state) {
    if (!state) return 1;
    if (state.level === 1 && state.correctCount >= state.questions.length && state.contaminatedCount === 0) {
      return 2;
    }
    return state.level || 1;
  }

  return {
    QUESTION_TIME_LIMIT,
    TOTAL_QUESTIONS,
    DAILY_STAR_LIMIT,
    MAX_OVERALL_STARS,
    SAVE_KEY,
    ASSET_MANIFEST,
    DEFAULT_QUESTIONS,
    getQuestionTimeLimit,
    createSession,
    getNextLevel,
    getCurrentQuestion,
    submitAnswer,
    tickTimer,
    nextQuestion,
    calculateStars,
    getDefaultSaveData,
    getTodayKey,
    awardDailyStar,
    loadSaveData,
    saveGameData,
    recordRunResult
  };
});
