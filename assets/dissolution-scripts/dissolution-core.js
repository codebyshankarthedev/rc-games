/**
 * Dissolution (Dissolution Dash) — Pure Zero-DOM Game Core & State Machine
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.DissolutionCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'rc_dissolution_save_v1';
  const VESSEL_COUNT = 5;
  const VESSEL_TIME_LIMIT = 30.0;
  const STP_PREVIEW_SEC = 5.0;
  const STP_RECHECK_COOLDOWN_SEC = 10.0;
  const QUIZ_TIME_LIMIT = 15.0;
  const TEMP_MIN = 20.0;
  const TEMP_MAX = 55.0;
  const TEMP_DEFAULT = 25.0;
  const MENISCUS_STEP_ML = 25;

  const ASSET_MANIFEST = {
    images: [
      'assets/dissolution-assets/dissolution-icon-500x500.svg',
      'assets/dissolution-assets/art/scientist.svg',
      'assets/dissolution-assets/art/specialist.svg',
      'assets/dissolution-assets/art/title-vessels.svg',
      'assets/dissolution-assets/art/star-gold.svg',
      'assets/dissolution-assets/art/trophy.svg'
    ],
    animations: [],
    videos: [],
    audio: [
      'assets/dissolution-assets/audio/bgm-menu.wav',
      'assets/dissolution-assets/audio/bgm-lab.wav',
      'assets/dissolution-assets/audio/sfx-click.wav',
      'assets/dissolution-assets/audio/sfx-pour.wav',
      'assets/dissolution-assets/audio/sfx-tick.wav',
      'assets/dissolution-assets/audio/sfx-lid-snap.wav',
      'assets/dissolution-assets/audio/sfx-heat.wav',
      'assets/dissolution-assets/audio/sfx-success.wav',
      'assets/dissolution-assets/audio/sfx-error.wav',
      'assets/dissolution-assets/audio/sfx-stp.wav',
      'assets/dissolution-assets/audio/sfx-mission-complete.wav'
    ]
  };

  const VESSEL_STPS = [
    { vesselIndex: 1, vesselSize: 1000, volume: 900, tempC: 37.0, tempTol: 0.5, label: 'V-01' },
    { vesselIndex: 2, vesselSize: 500,  volume: 450, tempC: 37.0, tempTol: 0.5, label: 'V-02' },
    { vesselIndex: 3, vesselSize: 2000, volume: 1500, tempC: 37.0, tempTol: 0.5, label: 'V-03' },
    { vesselIndex: 4, vesselSize: 1000, volume: 750, tempC: 37.0, tempTol: 0.5, label: 'V-04' },
    { vesselIndex: 5, vesselSize: 500,  volume: 350, tempC: 37.0, tempTol: 0.5, label: 'V-05' }
  ];

  const PICTURE_QUESTIONS = [
    {
      id: 'q1-crack',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'vessel-integrity',
      correctSide: 'right',
      explanation: 'Never use a cracked or chipped vessel — thermal and mechanical stress can cause it to shatter.'
    },
    {
      id: 'q2-label',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'vessel-label',
      correctSide: 'left',
      explanation: 'Always apply a crisp vessel ID label (V-01 to V-05) on the outside wall for traceability.'
    },
    {
      id: 'q3-meniscus',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'meniscus-level',
      correctSide: 'right',
      explanation: 'Align the bottom of the concave meniscus with the red target graduation at eye level.'
    },
    {
      id: 'q4-lid',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'vessel-lid',
      correctSide: 'left',
      explanation: 'Seal each vessel with its matching lid to prevent media evaporation during the run.'
    },
    {
      id: 'q5-temp',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'bath-temperature',
      correctSide: 'right',
      explanation: 'USP dissolution media must be equilibrated and maintained at 37.0 °C (±0.5 °C).'
    },
    {
      id: 'q6-shaft',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'paddle-alignment',
      correctSide: 'left',
      explanation: 'Keep the stirring paddle centered and vertical — off-center wobble invalidates hydrodynamics.'
    },
    {
      id: 'q7-bubbles',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'degassed-media',
      correctSide: 'right',
      explanation: 'Always use degassed medium; trapped air bubbles cling to tablets and skew dissolution rates.'
    },
    {
      id: 'q8-tablet',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'tablet-placement',
      correctSide: 'left',
      explanation: 'Drop a single intact dosage unit cleanly so it rests centered at the bottom of the vessel.'
    },
    {
      id: 'q9-ppe',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'bench-ppe',
      correctSide: 'right',
      explanation: 'Keep the lab bench spill-free and handle vessels wearing proper protective gloves.'
    },
    {
      id: 'q10-fill',
      prompt: 'Which image shows the CORRECT lab setup?',
      scene: 'proper-fill',
      correctSide: 'left',
      explanation: 'Measure the exact STP volume — overfilling risks splashing and alters sink volume.'
    }
  ];

  function createEmptyVesselInput(index) {
    const stp = VESSEL_STPS[index] || VESSEL_STPS[0];
    return {
      stp: Object.assign({}, stp),
      selectedSize: null,
      selectedLabel: null,
      collectedMl: 0,
      selectedLid: null,
      tempC: TEMP_DEFAULT,
      stepIndex: 0, // 0=vessel, 1=label, 2=liquid, 3=meniscus, 4=lid, 5=heating
      timeLeft: VESSEL_TIME_LIMIT,
      stpCooldownLeft: 0
    };
  }

  function createMission(options) {
    const opts = options || {};
    const questions = opts.deterministic
      ? PICTURE_QUESTIONS.map((q) => Object.assign({}, q))
      : shuffleCopy(PICTURE_QUESTIONS);

    return {
      phase: 'prep', // 'prep' | 'quiz' | 'complete' | 'failed'
      currentVesselIdx: 0,
      completedVessels: 0,
      vessel: createEmptyVesselInput(0),
      questions,
      currentQuestionIdx: 0,
      quizTimeLeft: QUIZ_TIME_LIMIT,
      quizCorrectCount: 0,
      quizAnswers: [],
      paused: false,
      restartsCount: 0
    };
  }

  function shuffleCopy(arr) {
    const copy = arr.map((item) => Object.assign({}, item));
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function startVesselPrep(mission, vesselIdx) {
    const idx = Math.max(0, Math.min(VESSEL_COUNT - 1, vesselIdx));
    mission.phase = 'prep';
    mission.currentVesselIdx = idx;
    mission.vessel = createEmptyVesselInput(idx);
    return mission.vessel;
  }

  function tickPrepTimer(mission, dtSec) {
    if (!mission || mission.paused || mission.phase !== 'prep') {
      return { expired: false, timeLeft: mission && mission.vessel ? mission.vessel.timeLeft : 0 };
    }
    const v = mission.vessel;
    if (v.stpCooldownLeft > 0) {
      v.stpCooldownLeft = Math.max(0, Number((v.stpCooldownLeft - dtSec).toFixed(3)));
    }
    v.timeLeft = Math.max(0, Number((v.timeLeft - dtSec).toFixed(3)));
    if (v.timeLeft <= 0) {
      mission.phase = 'failed';
      return {
        expired: true,
        timeLeft: 0,
        errorCode: 'timeout',
        title: "Time's Up!",
        message: 'You ran out of time preparing this vessel.'
      };
    }
    return { expired: false, timeLeft: v.timeLeft };
  }

  function openStpQuickPeek(mission) {
    if (!mission || !mission.vessel) return { allowed: false, cooldownLeft: 0 };
    const v = mission.vessel;
    if (v.stpCooldownLeft > 0) {
      return { allowed: false, cooldownLeft: v.stpCooldownLeft };
    }
    v.stpCooldownLeft = STP_RECHECK_COOLDOWN_SEC;
    return {
      allowed: true,
      previewSec: STP_PREVIEW_SEC,
      cooldownSec: STP_RECHECK_COOLDOWN_SEC,
      stp: Object.assign({}, v.stp)
    };
  }

  function setVesselSize(mission, sizeMl) {
    if (!mission || !mission.vessel) return null;
    if (![500, 1000, 2000].includes(sizeMl)) return null;
    mission.vessel.selectedSize = sizeMl;
    return sizeMl;
  }

  function setVesselLabel(mission, labelText) {
    if (!mission || !mission.vessel) return null;
    mission.vessel.selectedLabel = String(labelText || '').trim();
    return mission.vessel.selectedLabel;
  }

  function addLiquid(mission, addMl) {
    if (!mission || !mission.vessel) return 0;
    const v = mission.vessel;
    const maxCap = Math.max(v.selectedSize || 2000, 2000);
    v.collectedMl = Math.max(0, Math.min(maxCap + 200, v.collectedMl + Number(addMl || 0)));
    return v.collectedMl;
  }

  function adjustMeniscus(mission, deltaSteps) {
    if (!mission || !mission.vessel) return 0;
    const v = mission.vessel;
    const maxCap = Math.max(v.selectedSize || 2000, 2000);
    v.collectedMl = Math.max(0, Math.min(maxCap + 200, v.collectedMl + deltaSteps * MENISCUS_STEP_ML));
    return v.collectedMl;
  }

  function setLid(mission, lidSizeMl) {
    if (!mission || !mission.vessel) return null;
    if (lidSizeMl !== null && ![500, 1000, 2000].includes(lidSizeMl)) return null;
    mission.vessel.selectedLid = lidSizeMl;
    return lidSizeMl;
  }

  function setTemperature(mission, tempC) {
    if (!mission || !mission.vessel) return TEMP_DEFAULT;
    const clamped = Math.max(TEMP_MIN, Math.min(TEMP_MAX, Number(tempC)));
    mission.vessel.tempC = Math.round(clamped * 10) / 10;
    return mission.vessel.tempC;
  }

  function evaluateHeatingResult(mission) {
    if (!mission || !mission.vessel) return { ok: false, errorCode: 'unknown', title: 'Incorrect Procedure!', message: 'Invalid state.' };
    const v = mission.vessel;
    const stp = v.stp;

    if (v.timeLeft <= 0) {
      mission.phase = 'failed';
      return { ok: false, errorCode: 'timeout', title: "Time's Up!", message: 'You ran out of time preparing this vessel.' };
    }
    if (v.selectedSize !== stp.vesselSize) {
      mission.phase = 'failed';
      return {
        ok: false,
        errorCode: 'wrong-vessel',
        title: 'Wrong Vessel!',
        message: `STP requires a ${stp.vesselSize} mL vessel (selected ${v.selectedSize || 'none'}).`
      };
    }
    if (v.selectedLabel !== stp.label) {
      mission.phase = 'failed';
      return {
        ok: false,
        errorCode: 'wrong-label',
        title: 'Incorrect Label!',
        message: `Expected label ${stp.label} (applied ${v.selectedLabel || 'none'}).`
      };
    }
    if (v.collectedMl !== stp.volume) {
      mission.phase = 'failed';
      return {
        ok: false,
        errorCode: 'wrong-volume',
        title: 'Incorrect Volume!',
        message: `STP requires exactly ${stp.volume} mL (measured ${v.collectedMl} mL).`
      };
    }
    if (!v.selectedLid) {
      mission.phase = 'failed';
      return {
        ok: false,
        errorCode: 'missing-lid',
        title: 'Forgot the Lid!',
        message: 'Every dissolution vessel must be covered with a matching lid before heating.'
      };
    }
    if (v.selectedLid !== stp.vesselSize) {
      mission.phase = 'failed';
      return {
        ok: false,
        errorCode: 'wrong-lid',
        title: 'Wrong Lid!',
        message: `Selected ${v.selectedLid} mL lid does not fit the ${stp.vesselSize} mL vessel.`
      };
    }
    if (v.tempC > stp.tempC + stp.tempTol) {
      mission.phase = 'failed';
      return {
        ok: false,
        errorCode: 'too-hot',
        title: 'Too Hot!',
        message: `Temperature (${v.tempC.toFixed(1)} °C) exceeds the ${stp.tempC.toFixed(1)} °C STP target.`
      };
    }
    if (v.tempC < stp.tempC - stp.tempTol) {
      mission.phase = 'failed';
      return {
        ok: false,
        errorCode: 'too-cold',
        title: 'Too Cold!',
        message: `Temperature (${v.tempC.toFixed(1)} °C) is below the ${stp.tempC.toFixed(1)} °C STP target.`
      };
    }

    mission.completedVessels = Math.max(mission.completedVessels, mission.currentVesselIdx + 1);
    const allVesselsDone = mission.currentVesselIdx + 1 >= VESSEL_COUNT;
    return {
      ok: true,
      vesselNumber: mission.currentVesselIdx + 1,
      allVesselsDone
    };
  }

  function advanceAfterVesselSuccess(mission) {
    if (!mission) return { nextPhase: 'prep' };
    if (mission.currentVesselIdx + 1 >= VESSEL_COUNT) {
      mission.phase = 'quiz';
      mission.currentQuestionIdx = 0;
      mission.quizTimeLeft = QUIZ_TIME_LIMIT;
      return { nextPhase: 'quiz' };
    }
    startVesselPrep(mission, mission.currentVesselIdx + 1);
    return { nextPhase: 'prep', vesselIdx: mission.currentVesselIdx };
  }

  function retryAllVessels(mission) {
    if (!mission) return createMission();
    mission.restartsCount = (mission.restartsCount || 0) + 1;
    mission.completedVessels = 0;
    startVesselPrep(mission, 0);
    return mission;
  }

  function getCurrentQuestion(mission) {
    if (!mission || !Array.isArray(mission.questions)) return null;
    return mission.questions[mission.currentQuestionIdx] || null;
  }

  function tickQuizTimer(mission, dtSec) {
    if (!mission || mission.paused || mission.phase !== 'quiz') {
      return { expired: false, timeLeft: mission ? mission.quizTimeLeft : 0 };
    }
    mission.quizTimeLeft = Math.max(0, Number((mission.quizTimeLeft - dtSec).toFixed(3)));
    if (mission.quizTimeLeft <= 0) {
      const q = getCurrentQuestion(mission);
      mission.quizAnswers.push({ id: q ? q.id : 'unknown', chosenSide: null, correct: false, timedOut: true });
      return {
        expired: true,
        timeLeft: 0,
        correctSide: q ? q.correctSide : 'left',
        explanation: q ? q.explanation : 'Time expired before selecting an image.'
      };
    }
    return { expired: false, timeLeft: mission.quizTimeLeft };
  }

  function submitQuizAnswer(mission, chosenSide) {
    const q = getCurrentQuestion(mission);
    if (!q || mission.phase !== 'quiz') return { valid: false };
    const correct = chosenSide === q.correctSide;
    if (correct) mission.quizCorrectCount += 1;
    mission.quizAnswers.push({ id: q.id, chosenSide, correct, timedOut: false });
    return {
      valid: true,
      correct,
      correctSide: q.correctSide,
      explanation: q.explanation,
      score: mission.quizCorrectCount,
      total: mission.questions.length
    };
  }

  function nextQuizQuestion(mission) {
    if (!mission) return { done: true };
    if (mission.currentQuestionIdx + 1 >= mission.questions.length) {
      mission.phase = 'complete';
      return { done: true, score: mission.quizCorrectCount, total: mission.questions.length };
    }
    mission.currentQuestionIdx += 1;
    mission.quizTimeLeft = QUIZ_TIME_LIMIT;
    return { done: false, questionIdx: mission.currentQuestionIdx };
  }

  function getDateKey(now) {
    const d = now instanceof Date ? now : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function loadSaveData(storage) {
    const fallback = { totalStars: 0, lastStarDate: null, bestScore: 0, muted: false };
    if (!storage) return fallback;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        totalStars: Number(parsed.totalStars) || 0,
        lastStarDate: parsed.lastStarDate || null,
        bestScore: Number(parsed.bestScore) || 0,
        muted: !!parsed.muted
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

  function recordMissionStar(saveData, mission, now) {
    const save = Object.assign({ totalStars: 0, lastStarDate: null, bestScore: 0, muted: false }, saveData || {});
    const today = getDateKey(now);
    const score = mission ? (mission.quizCorrectCount || 0) : 0;
    if (score > (save.bestScore || 0)) save.bestScore = score;
    const alreadyEarnedToday = save.lastStarDate === today;
    if (!alreadyEarnedToday) {
      save.totalStars += 1;
      save.lastStarDate = today;
    }
    return {
      save,
      starEarnedNow: !alreadyEarnedToday,
      alreadyEarnedToday,
      today
    };
  }

  return {
    STORAGE_KEY,
    VESSEL_COUNT,
    VESSEL_TIME_LIMIT,
    STP_PREVIEW_SEC,
    STP_RECHECK_COOLDOWN_SEC,
    QUIZ_TIME_LIMIT,
    TEMP_MIN,
    TEMP_MAX,
    TEMP_DEFAULT,
    MENISCUS_STEP_ML,
    ASSET_MANIFEST,
    VESSEL_STPS,
    PICTURE_QUESTIONS,
    createMission,
    startVesselPrep,
    tickPrepTimer,
    openStpQuickPeek,
    setVesselSize,
    setVesselLabel,
    addLiquid,
    adjustMeniscus,
    setLid,
    setTemperature,
    evaluateHeatingResult,
    advanceAfterVesselSuccess,
    retryAllVessels,
    getCurrentQuestion,
    tickQuizTimer,
    submitQuizAnswer,
    nextQuizQuestion,
    getDateKey,
    loadSaveData,
    saveGameData,
    recordMissionStar
  };
});
