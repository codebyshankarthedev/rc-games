/**
 * Moisture Monster — UI Controller, Clean Lid Seal & Green Smoke Sequence
 */
(function () {
  'use strict';

  const Core = window.MoistureMonsterCore;
  const AudioMgr = new window.MoistureMonsterAudio();
  const preloadedImages = [];

  const screens = {
    landing: document.getElementById('screen-landing'),
    demo: document.getElementById('screen-demo'),
    home: document.getElementById('screen-home'),
    game: document.getElementById('screen-game'),
    failed: document.getElementById('screen-failed'),
    level1Complete: document.getElementById('screen-level1-complete'),
    level2Complete: document.getElementById('screen-level2-complete'),
    starEarned: document.getElementById('screen-star-earned'),
    scoreboard: document.getElementById('screen-scoreboard')
  };

  const els = {
    globalCorners: document.getElementById('global-corners'),
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPercent: document.getElementById('preloader-percent'),
    preloaderFill: document.getElementById('preloader-fill'),
    btnGlobalClose: document.getElementById('btn-global-close'),
    btnGlobalMute: document.getElementById('btn-global-mute'),
    btnGlobalFullscreen: document.getElementById('btn-global-fullscreen'),
    btnStartGame: document.getElementById('btn-start-game'),
    demoSlideImg: document.getElementById('demo-slide-img'),
    demoDots: Array.from(document.querySelectorAll('#demo-dots .demo-dot')),
    btnDemoNext: document.getElementById('btn-demo-next'),
    btnSelectLevel1: document.getElementById('btn-select-level-1'),
    btnSelectLevel2: document.getElementById('btn-select-level-2'),
    btnHomeDemo: document.getElementById('btn-home-demo'),
    btnHomePlay: document.getElementById('btn-home-play'),
    failedReasonImg: document.getElementById('failed-reason-img'),
    failedJarBox: document.getElementById('failed-jar-box'),
    failedJarImg: document.getElementById('failed-jar-img'),
    btnFailedRestart: document.getElementById('btn-failed-restart'),
    btnL1PlayNext: document.getElementById('btn-l1-play-next'),
    btnL2Next: document.getElementById('btn-l2-next'),
    starEarnedCount: document.getElementById('star-earned-count'),
    btnStarPlayAgain: document.getElementById('btn-star-play-again'),
    sceneFrame: document.querySelector('#screen-game .scene-frame'),
    qBadgeWrap: document.querySelector('.q-badge-wrap'),
    questionPanelWrap: document.querySelector('.question-panel-wrap'),
    answersRow: document.getElementById('answers-row'),
    hudQNum: document.getElementById('hud-q-num'),
    hudQCount: document.getElementById('hud-q-count'),
    questionText: document.getElementById('question-text'),
    levelPill: document.getElementById('level-pill'),
    bottleStage: document.getElementById('bottle-stage'),
    pedestalBase: document.getElementById('pedestal-base'),
    jarAssembly: document.getElementById('jar-assembly'),
    jarLid: document.getElementById('jar-lid'),
    jarBody: document.getElementById('jar-body'),
    jarMood: document.getElementById('jar-mood'),
    jarGermsInside: document.getElementById('jar-germs-inside'),
    greenSmokeFx: document.getElementById('green-smoke-fx'),
    swarmTop: document.getElementById('swarm-top'),
    swarmDiagLeft: document.getElementById('swarm-diag-left'),
    swarmDiagRight: document.getElementById('swarm-diag-right'),
    swarmLeft: document.getElementById('swarm-left'),
    swarmRight: document.getElementById('swarm-right'),
    germs: Array.from(document.querySelectorAll('#bottle-stage .germ')),
    choiceButtons: {
      A: document.getElementById('btn-choice-A'),
      B: document.getElementById('btn-choice-B'),
      C: document.getElementById('btn-choice-C'),
      D: document.getElementById('btn-choice-D')
    },
    choiceTexts: {
      A: document.getElementById('text-choice-A'),
      B: document.getElementById('text-choice-B'),
      C: document.getElementById('text-choice-C'),
      D: document.getElementById('text-choice-D')
    },
    sbTitle: document.getElementById('sb-title'),
    sbStars: document.getElementById('sb-stars'),
    sbScore: document.getElementById('sb-score'),
    sbSealed: document.getElementById('sb-sealed'),
    sbContaminated: document.getElementById('sb-contaminated'),
    sbStreak: document.getElementById('sb-streak'),
    sbList: document.getElementById('sb-list'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnSbGallery: document.getElementById('btn-sb-gallery'),
    outcomeFxLayer: document.getElementById('outcome-fx-layer'),
    lidDropzone: document.getElementById('lid-dropzone'),
    lidDropzoneQ: document.getElementById('lid-dropzone-q')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let selectedHomeLevel = 1;
  let demoIndex = 0;
  let lastStarResult = null;
  let session = null;
  let rafId = 0;
  let lastTs = 0;
  let lastWholeSec = 7;
  let introPlaying = false;
  let stepTimers = [];

  function scheduleStep(ms, fn) {
    const id = setTimeout(fn, ms);
    stepTimers.push(id);
    return id;
  }

  const ASSETS = {
    openLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-open-lid.webp',
    closedLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-closed-lid.webp',
    v2OpenLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-open-lid.webp',
    v2ClosedLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-closed-lid.webp',
    ansPanel1: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-1.webp',
    ansPanel2: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-2.webp',
    normalJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-normal-jar.webp',
    contaminatedJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-contaminated-jar.webp',
    v2NormalJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-normal-jar.webp',
    v2ContaminatedJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-contaminated-jar.webp',
    baseBlue: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-blue.webp',
    baseGreen: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-green.webp',
    baseRed: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-red.webp',
    shockedGif: '../moisture-monster-assets/gif/container gif/Shocked.gif',
    happyGif: '../moisture-monster-assets/gif/container gif/Happy.gif?v=45',
    sadGif: '../moisture-monster-assets/gif/container gif/Sad.gif?v=45',
    wrongPanel: '../moisture-monster-assets/mm-page-5-pop-ups/mm-page-5-1-wrong-answer-panel.webp',
    timeUpPanel: '../moisture-monster-assets/mm-page-5-pop-ups/mm-page-5-2-time-up-panel.webp',
    demoSlides: [
      '../moisture-monster-assets/mm-page-2-demo/mm-demo-2-1.webp',
      '../moisture-monster-assets/mm-page-2-demo/mm-demo-2-2.webp',
      '../moisture-monster-assets/mm-page-2-demo/mm-demo-2-3.webp',
      '../moisture-monster-assets/mm-page-2-demo/mm-demo-2-4.webp',
      '../moisture-monster-assets/mm-page-2-demo/mm-demo-2-5.webp'
    ],
    flyGif: '../moisture-monster-assets/gif/bacteria gif/monster-front.png',
    topMonsters: [
      '../moisture-monster-assets/gif/bacteria gif/monster-front.png',
      '../moisture-monster-assets/gif/bacteria gif/Red-top.gif',
      '../moisture-monster-assets/gif/bacteria gif/Orange-top.gif',
      '../moisture-monster-assets/gif/bacteria gif/Yellow-top.gif'
    ],
    sideMonsters: [
      '../moisture-monster-assets/gif/bacteria gif/water fly.gif',
      '../moisture-monster-assets/gif/bacteria gif/Red-Side.gif',
      '../moisture-monster-assets/gif/bacteria gif/Orange-Side.gif',
      '../moisture-monster-assets/gif/bacteria gif/Yellow-Side.gif'
    ]
  };

  function applyMonsterVariations(seedOffset) {
    const offset = Number(seedOffset) || 0;
    const assignPool = (container, pool) => {
      if (!container || !pool.length) return;
      container.querySelectorAll('img').forEach((img, idx) => {
        img.src = pool[(idx + offset) % pool.length];
      });
    };
    assignPool(els.swarmTop, ASSETS.topMonsters);
    assignPool(els.swarmDiagLeft, ASSETS.sideMonsters);
    assignPool(els.swarmDiagRight, ASSETS.sideMonsters);
    assignPool(els.swarmLeft, ASSETS.sideMonsters);
    assignPool(els.swarmRight, ASSETS.sideMonsters);
    assignPool(els.jarGermsInside, ASSETS.topMonsters);
  }

  AudioMgr.setMuted(!!saveData.muted);
  updateMuteIcon();

  function updateMuteIcon() {
    els.btnGlobalMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  }

  function resolveAssetUrl(relPath) {
    return '../../' + relPath;
  }

  function showScreen(name) {
    activeScreen = name;
    Object.keys(screens).forEach((k) => {
      if (screens[k]) screens[k].classList.toggle('active', k === name);
    });
    els.globalCorners.classList.toggle('gameplay-mode', name === 'game');
    AudioMgr.playBgm('main');
  }

  function renderDemoSlide(idx) {
    demoIndex = Math.max(0, Math.min(ASSETS.demoSlides.length - 1, idx));
    if (els.demoSlideImg) {
      els.demoSlideImg.src = ASSETS.demoSlides[demoIndex];
    }
    els.demoDots.forEach((dot, i) => {
      dot.classList.toggle('active', i === demoIndex);
    });
  }

  function openDemo() {
    clearAllTimers();
    AudioMgr.stopAll();
    renderDemoSlide(0);
    showScreen('demo');
  }

  function openHome() {
    clearAllTimers();
    AudioMgr.stopAll();
    const l2Unlocked = Boolean(saveData.level2Unlocked);
    if (els.btnSelectLevel2) {
      els.btnSelectLevel2.classList.toggle('is-locked', !l2Unlocked);
      els.btnSelectLevel2.setAttribute('aria-label', l2Unlocked ? 'Level 2 Unlocked' : 'Level 2 Locked');
    }
    showScreen('home');
  }

  function showFailedScreen(isTimeUp) {
    cancelAnimationFrame(rafId);
    rafId = 0;
    AudioMgr.stopAll();
    if (els.failedReasonImg) {
      els.failedReasonImg.src = isTimeUp ? ASSETS.timeUpPanel : ASSETS.wrongPanel;
      els.failedReasonImg.alt = isTimeUp ? "Time's Up!" : 'Wrong Answer!';
    }
    if (els.failedJarBox) {
      els.failedJarBox.classList.toggle('level-2', Boolean(session && session.level === 2));
    }
    if (els.failedJarImg) {
      els.failedJarImg.src = getLevelAssets().contaminatedJar;
    }
    showScreen('failed');
  }

  function showLevel1Complete() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    saveData.level2Unlocked = true;
    saveData.level1QuestionIds = session ? session.questions.map((q) => q.id) : [];
    saveData = Core.recordRunResult(saveData, session);
    Core.saveGameData(window.localStorage, saveData);
    AudioMgr.playSfx('happy', 1100);
    showScreen('level1Complete');
  }

  function showLevel2Complete() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    // Completed both levels for this star cycle -> award daily star (max 3/day, max 10 overall)
    const starRes = Core.awardDailyStar(saveData);
    lastStarResult = starRes;
    saveData = starRes.save;
    saveData.level2Unlocked = false;
    saveData.level1QuestionIds = [];
    saveData = Core.recordRunResult(saveData, session);
    Core.saveGameData(window.localStorage, saveData);
    AudioMgr.playSfx('happy', 1100);
    showScreen('level2Complete');
  }

  function showStarEarnedScreen() {
    const limitReached = Boolean(lastStarResult && lastStarResult.limitReached);
    if (screens.starEarned) {
      screens.starEarned.classList.toggle('is-limit-reached', limitReached);
    }
    const stars = Math.min(10, Math.max(1, Number(saveData.overallStars) || 1));
    if (els.starEarnedCount) {
      els.starEarnedCount.textContent = `${stars}/10`;
    }
    AudioMgr.playSfx('happy', 1100);
    showScreen('starEarned');
  }

  function runPreloader() {
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const total = imgs.length;

    function tick() {
      done += 1;
      const pct = Math.min(100, Math.round((done / total) * 100));
      els.preloaderPercent.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (done >= total) {
        els.preloaderCard.classList.add('hidden');
        els.btnStartGame.classList.remove('hidden');
      }
    }

    imgs.forEach((rel) => {
      const img = new Image();
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        preloadedImages.push(img);
        tick();
      };
      const timer = setTimeout(finish, 2500);
      img.onload = () => {
        clearTimeout(timer);
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(finish);
        } else {
          finish();
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        finish();
      };
      img.src = resolveAssetUrl(rel);
    });
  }

  function getLevelAssets() {
    if (session && session.level === 2) {
      return {
        openLid: ASSETS.v2OpenLid,
        closedLid: ASSETS.v2ClosedLid,
        normalJar: ASSETS.v2NormalJar,
        contaminatedJar: ASSETS.v2ContaminatedJar
      };
    }
    return {
      openLid: ASSETS.openLid,
      closedLid: ASSETS.closedLid,
      normalJar: ASSETS.normalJar,
      contaminatedJar: ASSETS.contaminatedJar
    };
  }

  function setPedestalState(state) {
    if (!els.pedestalBase) return;
    els.pedestalBase.classList.remove('is-green', 'is-red');
    if (state === 'green') {
      els.pedestalBase.src = ASSETS.baseGreen;
      els.pedestalBase.classList.add('is-green');
    } else if (state === 'red') {
      els.pedestalBase.src = ASSETS.baseRed;
      els.pedestalBase.classList.add('is-red');
    } else {
      els.pedestalBase.src = ASSETS.baseBlue;
    }
  }

  function showFxBanner(text, isGood) {
    if (!els.outcomeFxLayer) return;
    const old = els.outcomeFxLayer.querySelector('.fx-banner');
    if (old) old.remove();
    const b = document.createElement('div');
    b.className = `fx-banner ${isGood ? 'is-good' : 'is-bad'}`;
    b.textContent = text;
    els.outcomeFxLayer.appendChild(b);
  }

  function clearAllTimers() {
    while (stepTimers.length) {
      clearTimeout(stepTimers.pop());
    }
    introPlaying = false;
  }

  function startRun(level) {
    clearAllTimers();
    AudioMgr.stopAll();
    const targetLevel = level === 2 ? 2 : 1;
    const excludeIds = targetLevel === 2 && Array.isArray(saveData.level1QuestionIds)
      ? saveData.level1QuestionIds
      : [];
    session = Core.createSession({ level: targetLevel, excludeIds });
    lastWholeSec = 7;
    if (els.sceneFrame) {
      els.sceneFrame.classList.toggle('level-2', targetLevel === 2);
    }
    if (els.levelPill) {
      els.levelPill.textContent = `LEVEL ${targetLevel}`;
    }
    setPedestalState('blue');
    showScreen('game');
    renderQuestion();
    startLoop();
  }

  function renderQuestion() {
    if (!session) return;
    clearAllTimers();
    const q = Core.getCurrentQuestion(session);
    if (!q) return;

    introPlaying = true;
    if (els.hudQCount) {
      els.hudQCount.textContent = `${session.currentIndex + 1}/${session.questions.length}`;
    } else if (els.hudQNum) {
      els.hudQNum.textContent = `Question ${session.currentIndex + 1}/${session.questions.length}`;
    }
    els.questionText.textContent = q.question;

    // Reset HUD into closed-inside-jar starting pose before sequential reveal
    if (els.qBadgeWrap) {
      els.qBadgeWrap.classList.remove('q-pop');
      void els.qBadgeWrap.offsetWidth;
      els.qBadgeWrap.classList.add('q-pop');
    }
    if (els.questionPanelWrap) {
      els.questionPanelWrap.classList.remove('q-enter');
      els.questionPanelWrap.classList.add('q-hidden-in-jar');
    }

    const activeChoices = ['A', 'B', 'C', 'D'].filter((k) => Boolean(q.choices[k]));
    const isQTall = (q.question || '').length > 74;
    if (els.sceneFrame) {
      els.sceneFrame.classList.toggle('two-choices', activeChoices.length === 2);
      els.sceneFrame.classList.toggle('q-tall', isQTall);
      els.sceneFrame.classList.remove('fx-celebrate', 'fx-danger', 'lid-closed-hud', 'wrong-showcase', 'correct-highlight');
    }

    ['A', 'B', 'C', 'D'].forEach((k) => {
      const txt = q.choices[k];
      const btn = els.choiceButtons[k];
      if (!txt) {
        btn.classList.add('hidden');
        btn.disabled = true;
        return;
      }
      const textEl = els.choiceTexts[k];
      btn.classList.remove('hidden', 'correct', 'wrong', 'wrong-hide', 'correct-showcase', 'suck-into-jar', 'ans-enter');
      btn.classList.add('ans-hidden-in-jar');
      textEl.style.fontSize = '';
      textEl.textContent = txt;
      btn.disabled = true;
    });

    // Reset jar, pedestal, germs & FX layer cleanly
    cancelActiveDrag();
    const lvAssets = getLevelAssets();
    setPedestalState('blue');
    els.jarAssembly.classList.remove('jar-shake');
    els.jarBody.src = lvAssets.normalJar;
    els.jarMood.classList.remove('is-happy', 'is-sad');
    els.jarMood.src = ASSETS.shockedGif;
    els.jarGermsInside.classList.add('hidden');
    els.jarGermsInside.classList.remove('fading');
    els.greenSmokeFx.classList.add('hidden');

    applyMonsterVariations(session.currentIndex);
    els.germs.forEach((g) => {
      g.style.removeProperty('--kill-delay');
      g.style.removeProperty('--kill-kx');
      g.style.removeProperty('--kill-kick-rot');
      g.style.removeProperty('--kill-rot');
    });
    [els.swarmTop, els.swarmDiagLeft, els.swarmDiagRight, els.swarmLeft, els.swarmRight].forEach((sw) => {
      if (!sw) return;
      if (typeof sw.getAnimations === 'function') {
        sw.getAnimations().forEach((a) => a.cancel());
      }
      sw.classList.remove('repelled', 'killed', 'grouping', 'entered');
    });
    els.bottleStage.style.setProperty('--rush', '0');
    if (els.outcomeFxLayer) els.outcomeFxLayer.innerHTML = '';

    // ===== SEQUENTIAL INTRO TIMELINE =====
    // Beat 0 (0ms): Start briefly with lid closed so every question visibly opens the jar
    els.jarLid.src = lvAssets.closedLid;
    els.jarLid.classList.remove('open', 'lid-pop-open', 'lid-snap-close');
    els.jarLid.classList.add('closed');

    // Beat 1 (160ms): Lid pops open
    scheduleStep(160, () => {
      els.jarLid.src = lvAssets.openLid;
      els.jarLid.classList.remove('closed', 'lid-pop-open', 'lid-snap-close');
      els.jarLid.classList.add('open');
      void els.jarLid.offsetWidth;
      els.jarLid.classList.add('lid-pop-open');
    });

    // Beat 2 (340ms): Question banner bursts out from deep inside the jar
    scheduleStep(340, () => {
      if (!els.questionPanelWrap) return;
      els.questionPanelWrap.classList.remove('q-hidden-in-jar');
      void els.questionPanelWrap.offsetWidth;
      els.questionPanelWrap.classList.add('q-enter');
      fitAllGameText();
    });

    // Beat 3 (620ms): Option panels burst out from inside the jar
    scheduleStep(620, () => {
      ['A', 'B', 'C', 'D'].forEach((k) => {
        const btn = els.choiceButtons[k];
        if (!btn || btn.classList.contains('hidden')) return;
        btn.classList.remove('ans-hidden-in-jar');
        void btn.offsetWidth;
        btn.classList.add('ans-enter');
      });
      fitAllGameText();
    });

    // Beat 4 (1320ms): Unlock input & start full 7.0s countdown
    scheduleStep(1320, () => {
      if (!session || session.bottleState !== 'open') return;
      introPlaying = false;
      ['A', 'B', 'C', 'D'].forEach((k) => {
        const btn = els.choiceButtons[k];
        if (!btn || btn.classList.contains('hidden')) return;
        btn.classList.remove('ans-enter');
        btn.disabled = false;
      });
    });

    fitAllGameText();
    requestAnimationFrame(fitAllGameText);
  }

  function fitTextToContainer(el, minPx, maxPx) {
    if (!el || !el.clientWidth || !el.clientHeight) return minPx;
    el.style.fontSize = '';
    let low = minPx;
    let high = Math.max(minPx, Math.floor(maxPx));
    let best = minPx;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      el.style.fontSize = `${mid}px`;
      if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    el.style.fontSize = `${best}px`;
    return best;
  }

  function fitAllGameText() {
    if (activeScreen !== 'game' || !els.sceneFrame) return;
    const sceneW = els.sceneFrame.clientWidth || 360;
    const sceneH = els.sceneFrame.clientHeight || 640;
    if (els.hudQNum) {
      const maxBadge = Math.min(26, Math.max(13, Math.round(sceneW * 0.04)));
      fitTextToContainer(els.hudQNum, 10, maxBadge);
    }
    if (els.questionText) {
      const maxQ = Math.min(28, Math.max(14, Math.round(sceneW * 0.044)));
      fitTextToContainer(els.questionText, 11, maxQ);
    }
    // Keep exact uniform CSS font size for ALL answers Q1-Q10; let grid stretch both sides equally
    const fixedAnsSize = `${Math.min(22, Math.max(13, Math.round(sceneW * 0.0385)))}px`;
    ['A', 'B', 'C', 'D'].forEach((k) => {
      const btn = els.choiceButtons[k];
      const txtEl = els.choiceTexts[k];
      if (!btn || !txtEl || btn.classList.contains('hidden')) return;
      txtEl.style.fontSize = fixedAnsSize;
    });
    if (els.answersRow && els.bottleStage) {
      const bottomPx = els.answersRow.offsetTop + els.answersRow.offsetHeight;
      const topPct = Math.max(31, Math.min(40, (bottomPx / sceneH) * 100 + 1.2));
      els.bottleStage.style.setProperty('--swarm-top-y', `${topPct.toFixed(1)}%`);
    }
  }

  function updateBacteriaRush() {
    if (!session) return;
    const limit = session.questionTimeLimit || Core.QUESTION_TIME_LIMIT;
    const rush = 1 - session.timeLeft / limit;
    els.bottleStage.style.setProperty('--rush', rush.toFixed(3));
  }

  function spawnEntryTrail() {
    if (!els.outcomeFxLayer || !els.sceneFrame) return;
    const w = els.sceneFrame.clientWidth || 800;
    const h = els.sceneFrame.clientHeight || 450;
    const mouthX = w * 0.5;
    const mouthY = h * 0.56;
    const insideY = h * 0.74;

    for (let i = 0; i < 18; i++) {
      const fromLeft = i % 2 === 0;
      const drop = document.createElement('span');
      drop.className = 'fx-trail-drop';
      const sxPct = fromLeft ? (37 + Math.random() * 5) : (58 + Math.random() * 5);
      const syPct = 52 + Math.random() * 5;
      const sx = (sxPct / 100) * w;
      const sy = (syPct / 100) * h;
      drop.style.setProperty('--sx', `${sxPct.toFixed(1)}%`);
      drop.style.setProperty('--sy', `${syPct.toFixed(1)}%`);
      drop.style.setProperty('--mx', `${Math.round(mouthX - sx)}px`);
      drop.style.setProperty('--my', `${Math.round(mouthY - sy)}px`);
      drop.style.setProperty('--ex', `${Math.round(mouthX - sx + (Math.random() - 0.5) * 14)}px`);
      drop.style.setProperty('--ey', `${Math.round(insideY - sy + (Math.random() - 0.5) * 16)}px`);
      drop.style.setProperty('--sz', `${Math.round(6 + Math.random() * 6)}px`);
      drop.style.setProperty('--delay', `${(i * 0.022).toFixed(3)}s`);
      els.outcomeFxLayer.appendChild(drop);
    }
  }

  function animateSwarmToJar(el, startTransform, keyframes) {
    if (!el) return;
    el.classList.add('entered');
    if (typeof el.animate === 'function') {
      el.animate([
        { opacity: 1, transform: startTransform },
        ...keyframes
      ], {
        duration: 1120,
        easing: 'cubic-bezier(0.32, 0.08, 0.24, 1)',
        fill: 'forwards'
      });
    }
  }

  function launchSwarmIntoJar() {
    const limit = (session && session.questionTimeLimit) || Core.QUESTION_TIME_LIMIT;
    const rush = session ? (1 - session.timeLeft / limit) : 1;
    const tScale = (1 - rush * 0.14).toFixed(3);
    const dScale = (1 - rush * 0.12).toFixed(3);
    // Compute exact px values (WAAPI cqw/cqh units are unreliable on iOS Safari 16/17 & some Android WebViews)
    const W = (els.sceneFrame && els.sceneFrame.clientWidth) || 360;
    const H = (els.sceneFrame && els.sceneFrame.clientHeight) || 640;
    const cw = (v) => `${(v * W / 100).toFixed(1)}px`;
    const ch = (v) => `${(v * H / 100).toFixed(1)}px`;

    animateSwarmToJar(els.swarmTop, `translate3d(-50%, ${ch(rush * 14)}, 0) scale(${tScale})`, [
      { opacity: 1, transform: `translate3d(-50%, ${ch(25)}, 0) scale(0.56)`, offset: 0.55 },
      { opacity: 0.9, transform: `translate3d(-50%, ${ch(34)}, 0) scale(0.32)`, offset: 0.85 },
      { opacity: 0, transform: `translate3d(-50%, ${ch(40)}, 0) scale(0.18)`, offset: 1 }
    ]);
    animateSwarmToJar(els.swarmDiagLeft, `translate3d(${cw(rush * 18)}, ${ch(rush * 14)}, 0) scale(${dScale})`, [
      { opacity: 1, transform: `translate3d(${cw(31)}, ${ch(22)}, 0) scale(0.56)`, offset: 0.55 },
      { opacity: 0.9, transform: `translate3d(${cw(41)}, ${ch(30)}, 0) scale(0.34)`, offset: 0.85 },
      { opacity: 0, transform: `translate3d(${cw(43)}, ${ch(36)}, 0) scale(0.18)`, offset: 1 }
    ]);
    animateSwarmToJar(els.swarmDiagRight, `scaleX(-1) translate3d(${cw(rush * 18)}, ${ch(rush * 14)}, 0) scale(${dScale})`, [
      { opacity: 1, transform: `scaleX(-1) translate3d(${cw(31)}, ${ch(22)}, 0) scale(0.56)`, offset: 0.55 },
      { opacity: 0.9, transform: `scaleX(-1) translate3d(${cw(41)}, ${ch(30)}, 0) scale(0.34)`, offset: 0.85 },
      { opacity: 0, transform: `scaleX(-1) translate3d(${cw(43)}, ${ch(36)}, 0) scale(0.18)`, offset: 1 }
    ]);
    animateSwarmToJar(els.swarmLeft, `translate3d(${cw(rush * 17)}, ${ch(rush * -7)}, 0) scale(${dScale})`, [
      { opacity: 1, transform: `translate3d(${cw(32)}, ${ch(-8)}, 0) scale(0.58)`, offset: 0.55 },
      { opacity: 0.9, transform: `translate3d(${cw(44)}, ${ch(-3)}, 0) scale(0.34)`, offset: 0.85 },
      { opacity: 0, transform: `translate3d(${cw(47)}, ${ch(8)}, 0) scale(0.18)`, offset: 1 }
    ]);
    animateSwarmToJar(els.swarmRight, `scaleX(-1) translate3d(${cw(rush * 17)}, ${ch(rush * -7)}, 0) scale(${dScale})`, [
      { opacity: 1, transform: `scaleX(-1) translate3d(${cw(32)}, ${ch(-8)}, 0) scale(0.58)`, offset: 0.55 },
      { opacity: 0.9, transform: `scaleX(-1) translate3d(${cw(44)}, ${ch(-3)}, 0) scale(0.34)`, offset: 0.85 },
      { opacity: 0, transform: `scaleX(-1) translate3d(${cw(47)}, ${ch(8)}, 0) scale(0.18)`, offset: 1 }
    ]);

    scheduleStep(300, spawnEntryTrail);
  }

  function killSwarmAnimated() {
    els.germs.forEach((g, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      const delay = ((idx % 7) * 0.032).toFixed(3);
      const kickX = Math.round(dir * (10 + (idx % 5) * 6));
      const kickRot = Math.round(dir * (22 + (idx % 4) * 8));
      const fullRot = Math.round(dir * (300 + (idx % 5) * 55));
      g.style.setProperty('--kill-delay', `${delay}s`);
      g.style.setProperty('--kill-kx', `${kickX}px`);
      g.style.setProperty('--kill-kick-rot', `${kickRot}deg`);
      g.style.setProperty('--kill-rot', `${fullRot}deg`);
    });
    [els.swarmTop, els.swarmDiagLeft, els.swarmDiagRight, els.swarmLeft, els.swarmRight].forEach((sw) => {
      if (sw) sw.classList.add('killed');
    });
  }

  function showBigMark(isTick) {
    if (!els.outcomeFxLayer) return;
    els.outcomeFxLayer.innerHTML = '';
    const mark = document.createElement('div');
    mark.className = `fx-big-mark ${isTick ? 'is-tick' : 'is-cross'}`;
    mark.textContent = isTick ? '✓' : '✕';
    els.outcomeFxLayer.appendChild(mark);
  }

  function spawnConfettiBurst() {
    if (!els.sceneFrame || !els.outcomeFxLayer) return;
    els.sceneFrame.classList.remove('fx-celebrate', 'fx-danger');
    els.outcomeFxLayer.innerHTML = '';
    void els.sceneFrame.offsetWidth;
    els.sceneFrame.classList.add('fx-celebrate');

    const colors = ['#34d399', '#facc15', '#38bdf8', '#f472b6', '#a78bfa', '#fb923c'];
    const symbols = ['★', '✦', '✨'];
    for (let i = 0; i < 32; i++) {
      const p = document.createElement('span');
      const angle = (Math.PI * 2 * i) / 32 + (Math.random() - 0.5) * 0.25;
      const dist = 70 + Math.random() * 165;
      p.className = i % 3 === 0 ? 'fx-confetti' : 'fx-confetti is-chip';
      p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 40)}px`);
      p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 360)}deg`);
      if (i % 3 === 0) {
        p.textContent = symbols[i % symbols.length];
        p.style.color = colors[i % colors.length];
      } else {
        p.style.background = colors[i % colors.length];
      }
      els.outcomeFxLayer.appendChild(p);
    }
  }

  function triggerDangerFlash() {
    if (!els.sceneFrame || !els.outcomeFxLayer) return;
    els.sceneFrame.classList.remove('fx-celebrate', 'fx-danger');
    void els.sceneFrame.offsetWidth;
    els.sceneFrame.classList.add('fx-danger');
  }

  function handleOutcome(outcome, chosenKey, correctKey) {
    clearAllTimers();
    cancelActiveDrag();
    const lvAssets = getLevelAssets();

    ['A', 'B', 'C', 'D'].forEach((k) => {
      els.choiceButtons[k].disabled = true;
      els.choiceButtons[k].classList.remove('ans-enter');
      if (k === correctKey) els.choiceButtons[k].classList.add('correct');
      else if (k === chosenKey && outcome === 'contaminated') els.choiceButtons[k].classList.add('wrong');
    });

    if (outcome === 'sealed') {
      // ===== STRICT SEQUENTIAL CORRECT TIMELINE =====
      // Beat 1 (0ms): Enlarge & center correct answer (hide wrong) + pedestal green + big green tick + tickCorrect (happy.mp3)
      AudioMgr.stopAll();
      AudioMgr.playSfx('tickCorrect', 720);
      setPedestalState('green');
      if (els.sceneFrame) els.sceneFrame.classList.add('correct-highlight');
      ['A', 'B', 'C', 'D'].forEach((k) => {
        const btn = els.choiceButtons[k];
        if (!btn || btn.classList.contains('hidden')) return;
        if (k === correctKey) {
          btn.classList.add('correct-showcase');
        } else {
          btn.classList.add('wrong-hide');
        }
      });
      showBigMark(true);

      // Beat 2 (750ms): Lid snaps shut, question banner hides, germs get zapped & tumble down + Correct-1-Moisturefall
      scheduleStep(750, () => {
        els.jarLid.src = lvAssets.closedLid;
        els.jarLid.classList.remove('open', 'lid-pop-open', 'lid-snap-close');
        els.jarLid.classList.add('closed');
        void els.jarLid.offsetWidth;
        els.jarLid.classList.add('lid-snap-close');
        if (els.sceneFrame) els.sceneFrame.classList.add('lid-closed-hud');
        killSwarmAnimated();
        AudioMgr.playSfx('correctFall');
      });

      // Beat 3 (1550ms): Jar celebrates (Happy) + confetti burst + Correct-2-Happy
      scheduleStep(1550, () => {
        els.jarMood.classList.remove('is-sad');
        els.jarMood.classList.add('is-happy');
        els.jarMood.src = ASSETS.happyGif;
        spawnConfettiBurst();
        AudioMgr.playSfx('correctHappy');
      });

      // Beat 4 (3650ms): Extra breathing time on Happy face before next question / Level Complete
      scheduleStep(3650, () => {
        if (!session) return;
        const adv = Core.nextQuestion(session);
        if (adv.finished) {
          if (session.level === 1) {
            showLevel1Complete();
          } else {
            showLevel2Complete();
          }
        } else {
          renderQuestion();
        }
      });
    } else {
      // ===== STRICT SEQUENTIAL WRONG / TIMEOUT TIMELINE =====
      // Beat 1 (0ms): Negative red flash + shake + big red cross slams in + crossWrong (sad.mp3)
      setPedestalState('red');
      AudioMgr.stopAll();
      AudioMgr.playSfx('crossWrong', 900);
      if (els.sceneFrame) els.sceneFrame.classList.add('wrong-showcase');
      showBigMark(false);
      triggerDangerFlash();

      // Beat 2 (950ms): Question banner hides, wrong hides & correct grows big/centered, germs rush into jar + Wrong-1-Moisturegetinjar
      scheduleStep(950, () => {
        if (els.outcomeFxLayer) els.outcomeFxLayer.innerHTML = '';
        if (els.sceneFrame) els.sceneFrame.classList.add('lid-closed-hud');
        ['A', 'B', 'C', 'D'].forEach((k) => {
          const btn = els.choiceButtons[k];
          if (!btn || btn.classList.contains('hidden')) return;
          if (k === correctKey) {
            btn.classList.add('correct-showcase');
          } else {
            btn.classList.add('wrong-hide');
          }
        });
        launchSwarmIntoJar();
        AudioMgr.playSfx('wrongEnter');
      });

      // Beat 3 (2050ms): Lid closes shut & germs react inside the jar + Wrong-2-Moisturereaction
      scheduleStep(2050, () => {
        els.jarLid.src = lvAssets.closedLid;
        els.jarLid.classList.remove('open', 'lid-pop-open', 'lid-snap-close');
        els.jarLid.classList.add('closed');
        void els.jarLid.offsetWidth;
        els.jarLid.classList.add('lid-snap-close');
        els.jarGermsInside.querySelectorAll('.inside-germ').forEach((g) => {
          g.style.left = `${Math.round(14 + Math.random() * 54)}%`;
          g.style.top = `${Math.round(14 + Math.random() * 44)}%`;
          g.style.right = 'auto';
        });
        els.jarGermsInside.classList.remove('hidden', 'fading');
        AudioMgr.playSfx('wrongReaction');
      });

      // Beat 4 (2600ms): Inside germs fade -> toxic rotting smoke rises + Wrong-3-Smoke
      scheduleStep(2600, () => {
        els.jarGermsInside.classList.add('fading');
      });
      scheduleStep(2800, () => {
        els.jarGermsInside.classList.add('hidden');
        els.jarGermsInside.classList.remove('fading');
        els.greenSmokeFx.classList.remove('hidden');
        els.greenSmokeFx.querySelectorAll('.gas-core-glow, .smoke-puff, .gas-bubble').forEach((el) => {
          el.style.animation = 'none';
          void el.offsetWidth;
          el.style.animation = '';
        });
        AudioMgr.playSfx('wrongSmoke');
      });

      // Beat 5 (3600ms): Smoke clears -> jar contaminated & cries (Sad.gif + shake + sad SFX)
      scheduleStep(3600, () => {
        els.greenSmokeFx.classList.add('hidden');
        els.jarBody.src = lvAssets.contaminatedJar;
        els.jarMood.classList.remove('is-happy');
        els.jarMood.classList.add('is-sad');
        els.jarMood.src = ASSETS.sadGif;
        els.jarAssembly.classList.remove('jar-shake');
        void els.jarAssembly.offsetWidth;
        els.jarAssembly.classList.add('jar-shake');
        AudioMgr.playSfx('wrongCry');
      });

      // Beat 6 (5800ms): After staying big & readable through germs/smoke/cry (~4.85s), pull correct answer into jar
      scheduleStep(5800, () => {
        const correctBtn = els.choiceButtons[correctKey];
        if (correctBtn) correctBtn.classList.add('suck-into-jar');
      });

      // Beat 7 (6700ms): Calm breathing beat after jar absorbs answer, then show Page 5 Level Failed
      scheduleStep(6700, () => {
        if (!session) return;
        session.status = 'finished';
        showFailedScreen(chosenKey === 'TIMEOUT');
      });
    }
  }

  function selectChoice(choiceKey) {
    if (!session || session.status !== 'playing' || session.bottleState !== 'open' || introPlaying) return;
    const res = Core.submitAnswer(session, choiceKey);
    if (!res.valid) return;
    handleOutcome(res.outcome, choiceKey, res.correctAnswer);
  }

  function showScoreboard() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    AudioMgr.stopAll();
    const stars = Core.calculateStars(session);

    saveData = Core.recordRunResult(saveData, session);
    Core.saveGameData(window.localStorage, saveData);

    els.sbTitle.textContent = session.level === 2
      ? 'Level 2 Clear! Master Lab Champion'
      : (stars >= 2 ? 'Sample Protected!' : 'Lab Run Complete');
    els.sbStars.textContent = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
    els.sbScore.textContent = session.score.toLocaleString();
    els.sbSealed.textContent = `${session.correctCount} / ${session.questions.length}`;
    els.sbContaminated.textContent = `${session.contaminatedCount} / ${session.questions.length}`;
    els.sbStreak.textContent = String(session.bestStreak);

    els.sbList.innerHTML = '';
    session.results.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'sb-row';
      row.innerHTML = `
        <span><strong>Q${idx + 1}:</strong> ${r.question}</span>
        <span class="sb-row-tag ${r.outcome}">${
          r.outcome === 'sealed' ? `SEALED (+${r.points})` : `CONTAMINATED (${r.correctAnswer})`
        }</span>
      `;
      els.sbList.appendChild(row);
    });

    showScreen('scoreboard');
  }

  function tickLoop(ts) {
    if (activeScreen !== 'game' || !session || session.status !== 'playing') {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 500px)').matches) {
      lastTs = ts;
      rafId = requestAnimationFrame(tickLoop);
      return;
    }

    if (session.bottleState === 'open' && !introPlaying) {
      const res = Core.tickTimer(session, dt);
      updateBacteriaRush();
      if (res.expired) {
        handleOutcome('contaminated', 'TIMEOUT', res.correctAnswer);
      }
    }
    rafId = requestAnimationFrame(tickLoop);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(tickLoop);
  }

  // ==================== DIRECT TAP / CLICK ANSWER INPUT ====================
  function cancelActiveDrag() {}

  function setupChoiceTap() {
    ['A', 'B', 'C', 'D'].forEach((k) => {
      const btn = els.choiceButtons[k];
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (!session || session.status !== 'playing' || session.bottleState !== 'open') return;
        if (btn.disabled || btn.classList.contains('hidden')) return;
        selectChoice(k);
      });
    });
  }

  setupChoiceTap();

  els.btnStartGame.addEventListener('click', () => {
    if (!saveData.demoSeen) {
      saveData.demoSeen = true;
      Core.saveGameData(window.localStorage, saveData);
      openDemo();
    } else {
      openHome();
    }
  });
  if (els.btnDemoNext) {
    els.btnDemoNext.addEventListener('click', () => {
      if (demoIndex + 1 < ASSETS.demoSlides.length) {
        renderDemoSlide(demoIndex + 1);
      } else {
        openHome();
      }
    });
  }
  if (els.btnHomeDemo) {
    els.btnHomeDemo.addEventListener('click', openDemo);
  }
  if (els.btnHomePlay) {
    els.btnHomePlay.addEventListener('click', () => {
      startRun(saveData.level2Unlocked ? 2 : 1);
    });
  }
  if (els.btnFailedRestart) {
    els.btnFailedRestart.addEventListener('click', () => {
      const lv = session ? session.level : 1;
      startRun(lv);
    });
  }
  if (els.btnL1PlayNext) {
    els.btnL1PlayNext.addEventListener('click', () => startRun(2));
  }
  if (els.btnL2Next) {
    els.btnL2Next.addEventListener('click', showStarEarnedScreen);
  }
  if (els.btnStarPlayAgain) {
    els.btnStarPlayAgain.addEventListener('click', () => {
      selectedHomeLevel = 1;
      openHome();
    });
  }
  const params = new URLSearchParams(window.location.search);
  const returnView = params.get('from') === 'games' ? 'games' : 'rc-games';
  const returnUrl = `../../index.html?view=${returnView}`;

  els.btnPlayAgain.addEventListener('click', () => startRun(1));
  els.btnSbGallery.addEventListener('click', () => { window.location.href = returnUrl; });
  els.btnGlobalMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteIcon();
  });
  if (els.btnGlobalFullscreen) {
    const docEl = document.documentElement;
    const canFullscreen = Boolean(
      (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      (docEl.requestFullscreen || docEl.webkitRequestFullscreen)
    );
    const isStandalonePwa = Boolean(
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone
    );
    if (!canFullscreen || isStandalonePwa) {
      // iPhone Safari does not support Fullscreen API on HTML elements, and installed PWAs are already fullscreen
      els.btnGlobalFullscreen.classList.add('hidden');
    } else {
      els.btnGlobalFullscreen.addEventListener('click', () => {
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        if (!fsEl) {
          const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
          if (req) {
            try {
              const p = req.call(docEl);
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch (_) {}
          }
        } else {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          if (exit) {
            try {
              const p = exit.call(document);
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch (_) {}
          }
        }
      });
    }
  }
  els.btnGlobalClose.addEventListener('click', () => {
    cancelActiveDrag();
    clearAllTimers();
    AudioMgr.stopAll();
    if (activeScreen === 'demo' || activeScreen === 'game' || activeScreen === 'failed' || activeScreen === 'level1Complete' || activeScreen === 'level2Complete' || activeScreen === 'starEarned' || activeScreen === 'scoreboard') {
      openHome();
    } else {
      window.location.href = returnUrl;
    }
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') {
      saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
      Core.saveGameData(window.localStorage, saveData);
      updateMuteIcon();
      return;
    }
    if (k === 'escape') { els.btnGlobalClose.click(); return; }
    if (activeScreen !== 'game' || !session || session.status !== 'playing') return;
    if (k === 'r') { startRun(session.level); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const q = Core.getCurrentQuestion(session);
      if (!q || session.bottleState !== 'open') return;
      if (e.key === 'ArrowUp') {
        selectChoice(q.answer);
      } else {
        const wrongKey = ['A', 'B', 'C', 'D'].find((key) => key !== q.answer && q.choices[key]);
        if (wrongKey) selectChoice(wrongKey);
      }
      return;
    }
    const keyMap = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
    if (keyMap[k]) selectChoice(keyMap[k]);
  });

  window.addEventListener('resize', () => requestAnimationFrame(fitAllGameText));
  window.addEventListener('orientationchange', () => setTimeout(fitAllGameText, 120));

  runPreloader();
})();
