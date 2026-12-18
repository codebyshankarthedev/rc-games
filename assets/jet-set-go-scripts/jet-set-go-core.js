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

  const QUESTION_READ_LIMIT = 5.0;
  const QUESTION_TIME_LIMIT = 5.0;
  const ANSWER_CHECK_LIMIT = 3.0;
  const TOTAL_QUESTIONS = 10;
  const TOTAL_DISTANCE_KM = 545;
  const MAX_ALTITUDE_FT = 30000;
  const ALTITUDE_STEP_FT = 15000;
  const SAVE_KEY = 'rc_jet_set_go_save_v1';

  const LOCATIONS = [];
  const DEFAULT_QUESTIONS = [];
  let configPromise = null;

  function applyConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return false;
    if (Array.isArray(cfg.locations) && cfg.locations.length >= 2) {
      LOCATIONS.splice(0, LOCATIONS.length, ...cfg.locations);
    }
    if (Array.isArray(cfg.questions) && cfg.questions.length > 0) {
      const cleaned = cfg.questions.filter((q) => q && !/pressure\s*spike/i.test(q.question || ''));
      DEFAULT_QUESTIONS.splice(0, DEFAULT_QUESTIONS.length, ...cleaned);
    }
    return true;
  }

  function loadConfig(configUrl) {
    if (DEFAULT_QUESTIONS.length > 0 && LOCATIONS.length >= 2) {
      return Promise.resolve({ locations: LOCATIONS, questions: DEFAULT_QUESTIONS });
    }
    if (configPromise) return configPromise;
    const url = configUrl || 'jet-set-go-config.json?v=1';
    if (typeof fetch !== 'function') {
      return Promise.resolve(null);
    }
    configPromise = fetch(url, { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((cfg) => {
        applyConfig(cfg);
        return cfg;
      })
      .catch(() => null);
    return configPromise;
  }

  if (typeof globalThis !== 'undefined' && globalThis.JetSetGoConfig) {
    applyConfig(globalThis.JetSetGoConfig);
  } else if (typeof window !== 'undefined' && window.JetSetGoConfig) {
    applyConfig(window.JetSetGoConfig);
  } else if (typeof module === 'object' && typeof require === 'function') {
    try {
      const fs = require('fs');
      const path = require('path');
      const rawCfg = fs.readFileSync(path.join(__dirname, 'jet-set-go-config.json'), 'utf8');
      applyConfig(JSON.parse(rawCfg));
    } catch (_e) {}
  }

  function computeDistanceKm(a, b) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const s1 = Math.sin(dLat / 2);
    const s2 = Math.sin(dLon / 2);
    const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
    const km = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    return Math.max(250, Math.round(km / 10) * 10);
  }

  function createRandomRoute() {
    if (LOCATIONS.length < 2) {
      return { ...ROUTE };
    }
    const fromIdx = Math.floor(Math.random() * LOCATIONS.length);
    let toIdx = Math.floor(Math.random() * (LOCATIONS.length - 1));
    if (toIdx >= fromIdx) toIdx += 1;
    const from = LOCATIONS[fromIdx];
    const to = LOCATIONS[toIdx];
    return {
      fromCode: from.code,
      fromCity: from.name,
      toCode: to.code,
      toCity: to.name,
      totalKm: computeDistanceKm(from, to)
    };
  }

  const ROUTE = {
    fromCode: 'HYD',
    fromCity: 'Hyderabad',
    toCode: 'VTZ',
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
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-3-demo.webp?v=4',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-4-demo.webp?v=3',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-5-demo.webp?v=3',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-6-demo.webp',
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-7-demo.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-page-3-home-page-bg.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-play-button.webp',
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-demo-button.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-game-play-bg.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-flight.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-journey-progress-panel.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-journey-progress-flight.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-page-4-question-base panel.webp?v=2',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-question-panel.webp?v=2',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-option-panel.webp?v=2',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-1.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-2.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-3.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-4.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-5.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-6.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-7.webp',
      'assets/jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-8.webp',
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
      'assets/jet-set-go-assets/audio/game-bgm1.mp3',
      'assets/jet-set-go-assets/audio/flight-ambience.mp3',
      'assets/jet-set-go-assets/audio/question-answer-pop-up.mp3',
      'assets/jet-set-go-assets/audio/correct-answer.mp3',
      'assets/jet-set-go-assets/audio/low-altitude.mp3',
      'assets/jet-set-go-assets/audio/low-altitude-hit.mp3',
      'assets/jet-set-go-assets/audio/mayday-mayday.mp3',
      'assets/jet-set-go-assets/audio/final-destination-reached.mp3'
    ],
    videos: [
      'assets/jet-set-go-assets/jsg-page-3-home-page/jsg-play-video.webm?v=3'
    ],
    animations: [
      'assets/jet-set-go-assets/jsg-page-2-demo/jsg-page-2-2-demo.gif'
    ]
  };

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
    if (DEFAULT_QUESTIONS.length === 0) {
      if (typeof globalThis !== 'undefined' && globalThis.JetSetGoConfig) {
        applyConfig(globalThis.JetSetGoConfig);
      } else if (typeof window !== 'undefined' && window.JetSetGoConfig) {
        applyConfig(window.JetSetGoConfig);
      }
    }
    const opts = options || {};
    const pool = opts.deterministic ? DEFAULT_QUESTIONS.slice() : shuffle(DEFAULT_QUESTIONS);
    const questions = pool.slice(0, TOTAL_QUESTIONS).map((q) => ({ ...q }));
    const route = opts.route || (opts.deterministic ? { ...ROUTE } : createRandomRoute());

    return {
      route,
      totalDistanceKm: route.totalKm || TOTAL_DISTANCE_KM,
      questions,
      currentIndex: 0,
      timeLeft: QUESTION_TIME_LIMIT,
      altitudeFt: MAX_ALTITUDE_FT,
      consecutiveMistakes: 0,
      distanceKm: 0,
      correctCount: 0,
      wrongCount: 0,
      score: 0,
      feedPoints: 0,
      feedLog: [],
      awaitingNext: false,
      status: 'playing' // 'playing' | 'crashed' | 'landed'
    };
  }

  function calculateFeedPoints(timeLeftSec, isCorrect) {
    const exactTimeLeftSec = Number(Math.max(0, Math.min(QUESTION_TIME_LIMIT, timeLeftSec || 0)).toFixed(3));
    const responseTimeSec = Number(Math.max(0, QUESTION_TIME_LIMIT - exactTimeLeftSec).toFixed(3));
    const validWin = !!isCorrect && exactTimeLeftSec > 0;
    const remainingSec = validWin ? Math.min(QUESTION_TIME_LIMIT, Math.max(1, Math.ceil(exactTimeLeftSec))) : 0;
    const multiplier = validWin ? 2 : 0;
    const points = remainingSec * multiplier;
    return {
      isCorrect: !!isCorrect,
      timeWindowSec: QUESTION_TIME_LIMIT,
      remainingSec,
      multiplier,
      points,
      exactTimeLeftSec,
      responseTimeSec,
      exactPoints: validWin ? Number((exactTimeLeftSec * 2).toFixed(2)) : 0,
      formula: `${remainingSec}*${multiplier} = ${points}`
    };
  }

  function appendFeedLog(state, q, choiceKey, isCorrect, timedOut, timeLeftAtEvent) {
    const calc = calculateFeedPoints(timeLeftAtEvent, isCorrect);
    const entry = {
      questionIndex: state.currentIndex + 1,
      questionId: q ? q.id : null,
      choice: choiceKey || null,
      timedOut: !!timedOut,
      ...calc,
      answeredAt: new Date().toISOString()
    };
    state.feedPoints = (state.feedPoints || 0) + calc.points;
    if (!Array.isArray(state.feedLog)) state.feedLog = [];
    state.feedLog.push(entry);
    entry.cumulativeFeedPoints = state.feedPoints;
    return entry;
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
    const feed = appendFeedLog(state, q, chosen, isCorrect, false, state.timeLeft);
    const totalKm = state.totalDistanceKm || TOTAL_DISTANCE_KM;
    const kmStep = totalKm / state.questions.length;

    if (isCorrect) {
      const wasRecovering = state.consecutiveMistakes > 0 || state.altitudeFt < MAX_ALTITUDE_FT;
      state.consecutiveMistakes = 0;
      state.altitudeFt = Math.min(MAX_ALTITUDE_FT, state.altitudeFt + ALTITUDE_STEP_FT);
      state.correctCount += 1;
      state.distanceKm = Math.min(totalKm, Math.round((state.currentIndex + 1) * kmStep));
      state.score += 100 + Math.round(state.timeLeft * 30);
      return {
        valid: true,
        correct: true,
        recovered: wasRecovering,
        altitudeFt: state.altitudeFt,
        distanceKm: state.distanceKm,
        correctAnswer: q.answer,
        correctText: q[q.answer],
        feed
      };
    }

    state.consecutiveMistakes += 1;
    state.wrongCount += 1;
    state.altitudeFt = Math.max(0, state.altitudeFt - ALTITUDE_STEP_FT);
    const crashed = state.consecutiveMistakes >= 2 || state.altitudeFt <= 0;
    if (crashed) {
      state.altitudeFt = 0;
      state.status = 'crashed';
    }
    return {
      valid: true,
      correct: false,
      timedOut: false,
      mistakeStage: state.consecutiveMistakes,
      critical: state.consecutiveMistakes === 1 && !crashed,
      crashed,
      altitudeFt: state.altitudeFt,
      correctAnswer: q.answer,
      correctText: q[q.answer],
      feed
    };
  }

  function tickTimer(state, dt) {
    if (!state || state.status !== 'playing' || state.awaitingNext) return { expired: false };
    state.timeLeft = Math.max(0, state.timeLeft - Math.max(0, dt || 0));
    if (state.timeLeft <= 0) {
      state.awaitingNext = true;
      state.consecutiveMistakes += 1;
      state.wrongCount += 1;
      state.altitudeFt = 0;
      state.status = 'crashed';
      const q = getCurrentQuestion(state);
      const feed = appendFeedLog(state, q, null, false, true, 0);
      return {
        expired: true,
        critical: true,
        crashed: true,
        altitudeFt: 0,
        correctAnswer: q ? q.answer : 'A',
        correctText: q ? q[q.answer] : '',
        feed
      };
    }
    return { expired: false, timeLeft: state.timeLeft };
  }

  function nextQuestion(state) {
    if (!state) return { finished: true, status: 'crashed' };
    if (state.status === 'crashed') return { finished: true, status: 'crashed' };
    state.currentIndex += 1;
    if (state.currentIndex >= state.questions.length) {
      state.distanceKm = state.totalDistanceKm || TOTAL_DISTANCE_KM;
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
    QUESTION_READ_LIMIT,
    QUESTION_TIME_LIMIT,
    ANSWER_CHECK_LIMIT,
    TOTAL_QUESTIONS,
    TOTAL_DISTANCE_KM,
    MAX_ALTITUDE_FT,
    SAVE_KEY,
    ROUTE,
    LOCATIONS,
    createRandomRoute,
    ASSET_MANIFEST,
    DEFAULT_QUESTIONS,
    applyConfig,
    loadConfig,
    createFlightSession,
    getCurrentQuestion,
    calculateFeedPoints,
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
