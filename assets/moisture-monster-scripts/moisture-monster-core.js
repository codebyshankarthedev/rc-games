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
      'assets/moisture-monster-assets/gif/container gif/Happy.gif',
      'assets/moisture-monster-assets/gif/container gif/Sad.gif',
      'assets/moisture-monster-assets/gif/container gif/Shocked.gif'
    ],
    audio: [
      'assets/moisture-monster-assets/audio/bgm.mp3',
      'assets/moisture-monster-assets/audio/happy.mp3',
      'assets/moisture-monster-assets/audio/sad.mp3',
      'assets/moisture-monster-assets/audio/shocked-1.mp3',
      'assets/moisture-monster-assets/audio/shocked-2.mp3'
    ]
  };

  // 31 Questions from "Moisture Questions" Sheet
  const DEFAULT_QUESTIONS = [
    { id: 1, question: 'When does a hygroscopic substance absorb moisture most easily?', choices: { A: 'During sealed storage', B: 'During open handling', C: 'During sealed transport', D: 'Under dry nitrogen' }, answer: 'B' },
    { id: 2, question: 'How long should a sample be exposed to air?', choices: { A: 'A fixed time for all samples', B: 'Until it absorbs enough moisture', C: 'Until weighing is stable', D: 'As briefly as possible' }, answer: 'D' },
    { id: 3, question: 'What is the suitable RH condition for handling hygroscopic substances?', choices: { A: 'Within the specified low RH limit', B: 'Normal room humidity', C: 'High humidity', D: 'Any RH at low temperature' }, answer: 'A' },
    { id: 4, question: 'When can moisture affect sample quality?', choices: { A: 'During report review', B: 'During data entry', C: 'From sampling to testing', D: 'During result approval' }, answer: 'C' },
    { id: 5, question: 'When should a prepared sample be tested?', choices: { A: 'After resting in open air', B: 'Immediately or within the approved time', C: '', D: '' }, answer: 'B' },
    { id: 6, question: 'Which weighing method helps reduce moisture exposure?', choices: { A: 'Volume measurement', B: 'Open-pan weighing', C: 'Repeated weighing', D: 'Weighing by difference' }, answer: 'D' },
    { id: 7, question: 'When should water content and assay be tested?', choices: { A: 'Together, as specified', B: 'On different days', C: 'After open-air storage', D: 'Only when results fail' }, answer: 'A' },
    { id: 8, question: 'How should glassware be before sample preparation?', choices: { A: 'Cold', B: 'Freshly washed', C: 'Clean and dry', D: 'Hot' }, answer: 'C' },
    { id: 9, question: 'Why should sample containers remain closed?', choices: { A: 'To improve solubility', B: 'To maintain particle size', C: 'To prevent moisture entry', D: 'To reduce temperature' }, answer: 'C' },
    { id: 10, question: 'The RH is above the approved limit. What should you do?', choices: { A: 'Stop and follow the SOP', B: 'Increase sample quantity', C: 'Continue testing', D: 'Reduce temperature alone' }, answer: 'A' },
    { id: 11, question: 'The glassware is slightly wet. What should you do?', choices: { A: 'Adjust the sample weight', B: 'Use it only for standards', C: 'Remove visible water', D: 'Dry it as per procedure' }, answer: 'D' },
    { id: 12, question: 'How should hygroscopic standards be stored?', choices: { A: 'Always in a refrigerator', B: 'Sealed with desiccant, if required', C: '', D: '' }, answer: 'B' },
    { id: 13, question: 'A sample is left open for six hours. What is the main risk?', choices: { A: 'Balance calibration fails', B: 'Sample composition changes', C: '', D: '' }, answer: 'B' },
    { id: 14, question: 'Which gas is commonly used to protect samples from moisture?', choices: { A: 'Dry nitrogen', B: 'Oxygen', C: 'Normal air', D: 'Carbon dioxide' }, answer: 'A' },
    { id: 15, question: 'Where should dried KBr be stored?', choices: { A: 'Fume hood', B: 'Refrigerator', C: 'Open cabinet', D: 'Sealed container in a desiccator' }, answer: 'D' },
    { id: 16, question: 'How should a properly prepared KBr pellet look?', choices: { A: 'Rough and cloudy', B: 'Clear and uniform', C: 'Sticky and uneven', D: 'Powdery and fragile' }, answer: 'B' },
    { id: 17, question: 'A KBr pellet looks cloudy even after proper pressing. What could be the reason?', choices: { A: 'Moisture absorption', B: 'Incorrect scan range', C: 'Wrong sample label', D: 'Software error' }, answer: 'A' },
    { id: 18, question: 'Which FTIR bands usually indicate moisture?', choices: { A: '2900 and 1450 cm⁻¹', B: '1000 and 800 cm⁻¹', C: '3400 and 1640 cm⁻¹', D: '2350 and 670 cm⁻¹' }, answer: 'C' },
    { id: 19, question: 'An unexpected broad peak appears at 3400 cm⁻¹. What should you check?', choices: { A: 'Scanning speed', B: 'Sample label', C: 'Balance calibration', D: 'Moisture in KBr' }, answer: 'D' },
    { id: 20, question: 'Which desiccant shows moisture absorption through colour change?', choices: { A: 'Regular silica gel', B: 'Colour-indicating silica gel', C: 'Activated carbon', D: 'Regular molecular sieves' }, answer: 'B' },
    { id: 21, question: 'The silica gel has reached its saturation colour. What should you do?', choices: { A: 'Replace or regenerate it', B: 'Add more sample', C: '', D: '' }, answer: 'A' },
    { id: 22, question: 'The sample weight keeps increasing during weighing. Why?', choices: { A: 'Solvent evaporation', B: 'Sample loss', C: 'Moisture absorption', D: 'Change in particle size' }, answer: 'C' },
    { id: 23, question: 'What should you do first after weighing?', choices: { A: 'Record the weight', B: 'Clean the balance', C: 'Prepare the next sample', D: 'Close the sample container' }, answer: 'D' },
    { id: 24, question: 'Which practices best protect a sample from moisture?', choices: { A: 'Low RH, short exposure and sealed storage', B: 'Cooling and repeated weighing', C: '', D: '' }, answer: 'A' },
    { id: 25, question: 'A standard absorbs moisture before weighing. If no correction is made, what could happen?', choices: { A: 'Actual standard concentration decreases', B: 'Actual standard concentration increases', C: '', D: '' }, answer: 'A' },
    { id: 26, question: 'What is the correct way to collect a hygroscopic API sample?', choices: { A: 'Keep the container open during weighing', B: 'Collect the sample and immediately seal the container', C: 'Allow the sample to adjust to room humidity', D: '' }, answer: 'B' },
    { id: 27, question: 'The room humidity is 65% RH. What should you do before sampling?', choices: { A: 'Continue sampling', B: 'Check the approved RH limit and controlled area', C: 'Reduce sample quantity', D: 'Lower room temperature alone' }, answer: 'B' },
    { id: 28, question: 'An analyst weighs a hygroscopic sample in an open watch glass. What is the main risk?', choices: { A: 'Sample evaporation', B: 'Balance calibration error', C: 'Increased moisture absorption', D: 'Change in particle size' }, answer: 'C' },
    { id: 29, question: 'Which is the correct practice when using a weighing bottle?', choices: { A: 'Close the bottle immediately after sample transfer.', B: 'Keep the bottle open until it is documented.', C: '', D: '' }, answer: 'A' },
    { id: 30, question: 'KBr has been left open for 30 minutes. What should you do?', choices: { A: 'Use it directly', B: 'Dry as per SOP and store in a desiccator', C: 'Increase sample quantity', D: 'Refrigerate the KBr' }, answer: 'B' },
    { id: 31, question: 'Unexpected FTIR bands appear at 3400 cm⁻¹ and 1640 cm⁻¹. What is the likely cause?', choices: { A: 'Incorrect pellet pressure', B: 'Excess sample quantity', C: 'Moisture contamination', D: 'Incorrect scanning speed' }, answer: 'C' }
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

  function createSession(options) {
    const opts = options || {};
    const customQuestions = Array.isArray(opts.questions) && opts.questions.length > 0
      ? opts.questions
      : DEFAULT_QUESTIONS;

    const pool = customQuestions.map((q, idx) => toBinaryQuestion({
      id: q.id || idx + 1,
      question: q.question,
      choices: { ...q.choices },
      answer: q.answer,
      explanation: q.explanation || ''
    }, Boolean(opts.deterministic)));

    if (!opts.deterministic) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
      }
    }

    const questions = pool.slice(0, TOTAL_QUESTIONS);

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
