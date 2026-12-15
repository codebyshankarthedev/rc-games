/**
 * Jet Set Go — Core Flight, Altitude & Quiz Engine (Zero DOM dependencies)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.JetSetGoCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const QUESTION_TIME_LIMIT = 15.0;
  const TOTAL_QUESTIONS = 10;
  const TOTAL_DISTANCE_KM = 545;
  const MAX_ALTITUDE_FT = 30000;
  const ALTITUDE_STEP_FT = 10000;
  const SAVE_KEY = 'rc_jet_set_go_save_v1';

  const ROUTE = {
    fromCode: 'HYD',
    fromCity: 'Hyderabad',
    toCode: 'VIZG',
    toCity: 'Visakhapatnam',
    totalKm: TOTAL_DISTANCE_KM
  };

  const ASSET_MANIFEST = {
    images: [
      'assets/jet-set-go-assets/jsg-game-icon-500x500.webp',
      'assets/jet-set-go-assets/jsg-next-button.webp',
      'assets/jet-set-go-assets/jsg-page-1-title-page/jsg-page-1-title-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-1-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-2-demo.gif',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-3-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-4-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-5-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-6-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-7-demo.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-page-3-home-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-play-button.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-demo-button.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-game-play-bg.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-flight.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-journey-progress-panel.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-journey-progress-flight.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-timer-panel.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-altitude-meter.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-altitude-meter-arrow.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-question-base panel.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-question-panel.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-option-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-1-correct-answer-pop-up.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-2-wrong-answer-pop-up.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-3-time-up-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-4-altitude-recovered-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-5-critical-altitude-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-6-level-failed-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-7-level-complete-panel.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-continue-button.webp',
      'assets/jet-set-go-assets/jsg-page-5-pop-ups/jsg-retry-button.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-page-6-1-star-earned-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-page-6-2-star-already-earned-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-play-again-button.webp',
      'assets/jet-set-go-assets/jsg-page-6-star-earned/jsg-star.webp'
    ],
    audio: [
      'assets/jet-set-go-assets/audio/menu-bgm.wav',
      'assets/jet-set-go-assets/audio/game-bgm.wav',
      'assets/jet-set-go-assets/audio/correct.wav',
      'assets/jet-set-go-assets/audio/wrong.wav',
      'assets/jet-set-go-assets/audio/timeout.wav',
      'assets/jet-set-go-assets/audio/crash.wav',
      'assets/jet-set-go-assets/audio/takeoff.wav',
      'assets/jet-set-go-assets/audio/star.wav'
    ]
  };

  const DEFAULT_QUESTIONS = [
    { id: 1, question: 'Which principle requires recording who performed an activity and when?', A: 'Attributable', B: 'Legible', answer: 'A' },
    { id: 2, question: 'When should GMP analytical data be recorded?', A: 'At end of shift', B: 'At the time of activity', answer: 'B' },
    { id: 3, question: 'How should a handwritten error in a batch logbook be corrected?', A: 'Single-line strike + initials', B: 'Use correction fluid', answer: 'A' },
    { id: 4, question: 'What is the risk of using another analyst\'s login?', A: 'Faster instrument run', B: 'Breaks Attributable trail', answer: 'B' },
    { id: 5, question: 'What should happen to a failed OOS chromatogram?', A: 'Delete and re-inject', B: 'Retain and investigate', answer: 'B' },
    { id: 6, question: 'Which ALCOA+ pillar means data will not fade over time?', A: 'Enduring', B: 'Contemporaneous', answer: 'A' },
    { id: 7, question: 'Where should raw electronic instrument data be stored?', A: 'Validated server backup', B: 'Desktop C:\\Temp folder', answer: 'A' },
    { id: 8, question: 'What does "Legible" require for all lab entries?', A: 'Clear and readable', B: 'Written in pencil', answer: 'A' },
    { id: 9, question: 'If a balance slip is thermal paper, what must be retained?', A: 'Verified true copy', B: 'Nothing else needed', answer: 'A' },
    { id: 10, question: 'Which principle is violated by changing a result to meet spec?', A: 'Accurate', B: 'Available', answer: 'A' },
    { id: 11, question: 'What does "Available" mean in ALCOA+?', A: 'Retrievable for audit', B: 'Hidden from QA', answer: 'A' },
    { id: 12, question: 'Why must timestamps across instruments be synchronized?', A: 'Consistent chronology', B: 'Save disk space', answer: 'A' },
    { id: 13, question: 'What should you do if a signature and date are missing?', A: 'Ignore and release', B: 'Obtain sign-off before release', answer: 'B' },
    { id: 14, question: 'Which document is the "Original" record?', A: 'First capture or true copy', B: 'Memory summary note', answer: 'A' },
    { id: 15, question: 'What does "+" in ALCOA+ stand for?', A: 'Complete, Consistent, Enduring, Available', B: 'Clean, Clear, Easy, Fast', answer: 'A' }
  ];

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function createFlightSession(options) {
    const opts = options || {};
    const pool = opts.deterministic ? DEFAULT_QUESTIONS.slice() : shuffle(DEFAULT_QUESTIONS);
    const questions = pool.slice(0, TOTAL_QUESTIONS).map((q) => ({ ...q }));

    return {
      questions,
      currentIndex: 0,
      timeLeft: QUESTION_TIME_LIMIT,
      altitudeFt: MAX_ALTITUDE_FT,
      consecutiveMistakes: 0,
      distanceKm: 0,
      correctCount: 0,
      wrongCount: 0,
      score: 0,
      awaitingNext: false,
      status: 'playing' // 'playing' | 'crashed' | 'landed'
    };
  }

  function getCurrentQuestion(state) {
    if (!state || state.currentIndex >= state.questions.length) return null;
    return state.questions[state.currentIndex];
  }

  function submitAnswer(state, choiceKey) {
    if (!state || state.status !== 'playing' || state.awaitingNext) return { valid: false };
    const q = getCurrentQuestion(state);
    if (!q) return { valid: false };

    const chosen = String(choiceKey || '').toUpperCase();
    if (chosen !== 'A' && chosen !== 'B') return { valid: false };

    state.awaitingNext = true;
    const isCorrect = chosen === q.answer;
    const kmStep = TOTAL_DISTANCE_KM / state.questions.length;

    if (isCorrect) {
      const wasRecovering = state.consecutiveMistakes > 0 || state.altitudeFt < MAX_ALTITUDE_FT;
      state.consecutiveMistakes = 0;
      state.altitudeFt = Math.min(MAX_ALTITUDE_FT, state.altitudeFt + ALTITUDE_STEP_FT);
      state.correctCount += 1;
      state.distanceKm = Math.min(TOTAL_DISTANCE_KM, Math.round((state.currentIndex + 1) * kmStep));
      state.score += 100 + Math.round(state.timeLeft * 10);
      return {
        valid: true,
        correct: true,
        recovered: wasRecovering,
        altitudeFt: state.altitudeFt,
        distanceKm: state.distanceKm,
        correctAnswer: q.answer,
        correctText: q[q.answer]
      };
    }

    state.consecutiveMistakes += 1;
    state.wrongCount += 1;
    state.altitudeFt = Math.max(0, state.altitudeFt - ALTITUDE_STEP_FT);
    const crashed = state.consecutiveMistakes >= 3 || state.altitudeFt <= 0;
    if (crashed) {
      state.altitudeFt = 0;
      state.status = 'crashed';
    }
    return {
      valid: true,
      correct: false,
      timedOut: false,
      mistakeStage: state.consecutiveMistakes,
      critical: state.consecutiveMistakes === 2 && !crashed,
      crashed,
      altitudeFt: state.altitudeFt,
      correctAnswer: q.answer,
      correctText: q[q.answer]
    };
  }

  function tickTimer(state, dt) {
    if (!state || state.status !== 'playing' || state.awaitingNext) return { expired: false };
    state.timeLeft = Math.max(0, state.timeLeft - Math.max(0, dt || 0));
    if (state.timeLeft <= 0) {
      state.awaitingNext = true;
      state.consecutiveMistakes += 1;
      state.wrongCount += 1;
      state.altitudeFt = Math.max(0, state.altitudeFt - ALTITUDE_STEP_FT);
      const crashed = state.consecutiveMistakes >= 2 || state.altitudeFt <= 0;
      if (crashed) {
        state.altitudeFt = 0;
        state.status = 'crashed';
      }
      const q = getCurrentQuestion(state);
      return {
        expired: true,
        critical: state.consecutiveMistakes === 1 && !crashed,
        crashed,
        altitudeFt: state.altitudeFt,
        correctAnswer: q ? q.answer : 'A',
        correctText: q ? q[q.answer] : ''
      };
    }
    return { expired: false, timeLeft: state.timeLeft };
  }

  function nextQuestion(state) {
    if (!state) return { finished: true, status: 'crashed' };
    if (state.status === 'crashed') return { finished: true, status: 'crashed' };
    state.currentIndex += 1;
    if (state.currentIndex >= state.questions.length) {
      state.distanceKm = TOTAL_DISTANCE_KM;
      state.status = 'landed';
      return { finished: true, status: 'landed' };
    }
    state.timeLeft = QUESTION_TIME_LIMIT;
    state.awaitingNext = false;
    return { finished: false, currentIndex: state.currentIndex };
  }

  function getTodayKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getDefaultSaveData() {
    return {
      totalStars: 0,
      lastStarDate: null,
      bestScore: 0,
      flightsCompleted: 0,
      demoSeen: false,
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

  function recordLandingResult(save, state, dateObj) {
    const cur = { ...getDefaultSaveData(), ...(save || {}) };
    const today = getTodayKey(dateObj);
    const alreadyEarnedToday = cur.lastStarDate === today;
    let starEarnedNow = false;

    if (state && state.status === 'landed') {
      cur.flightsCompleted += 1;
      cur.bestScore = Math.max(cur.bestScore || 0, state.score || 0);
      if (!alreadyEarnedToday) {
        cur.totalStars += 1;
        cur.lastStarDate = today;
        starEarnedNow = true;
      }
    }
    return { save: cur, starEarnedNow, alreadyEarnedToday };
  }

  return {
    QUESTION_TIME_LIMIT,
    TOTAL_QUESTIONS,
    TOTAL_DISTANCE_KM,
    MAX_ALTITUDE_FT,
    SAVE_KEY,
    ROUTE,
    ASSET_MANIFEST,
    DEFAULT_QUESTIONS,
    createFlightSession,
    getCurrentQuestion,
    submitAnswer,
    tickTimer,
    nextQuestion,
    getTodayKey,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    recordLandingResult
  };
});
