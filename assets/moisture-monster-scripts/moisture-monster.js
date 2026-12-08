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
    game: document.getElementById('screen-game'),
    scoreboard: document.getElementById('screen-scoreboard')
  };

  const els = {
    globalCorners: document.getElementById('global-corners'),
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPercent: document.getElementById('preloader-percent'),
    preloaderFill: document.getElementById('preloader-fill'),
    btnGlobalClose: document.getElementById('btn-global-close'),
    btnGlobalMute: document.getElementById('btn-global-mute'),
    landscapeTip: document.getElementById('landscape-tip'),
    btnTipClose: document.getElementById('btn-tip-close'),
    btnStartGame: document.getElementById('btn-start-game'),
    sceneFrame: document.querySelector('.scene-frame'),
    qBadgeWrap: document.querySelector('.q-badge-wrap'),
    questionPanelWrap: document.querySelector('.question-panel-wrap'),
    hudQNum: document.getElementById('hud-q-num'),
    questionText: document.getElementById('question-text'),
    bottleStage: document.getElementById('bottle-stage'),
    jarAssembly: document.getElementById('jar-assembly'),
    jarLid: document.getElementById('jar-lid'),
    jarBody: document.getElementById('jar-body'),
    jarMood: document.getElementById('jar-mood'),
    jarGermsInside: document.getElementById('jar-germs-inside'),
    greenSmokeFx: document.getElementById('green-smoke-fx'),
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
    btnSbGallery: document.getElementById('btn-sb-gallery')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let session = null;
  let rafId = 0;
  let lastTs = 0;
  let lastWholeSec = 4;
  let transitionTimeout = 0;
  let insideTimeout = 0;
  let hideInsideTimeout = 0;
  let smokeTimeout = 0;
  let contaminateTimeout = 0;

  const ASSETS = {
    openLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-open-lid.webp',
    closedLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-closed-lid.webp',
    normalJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-normal-jar.webp',
    contaminatedJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-contaminated-jar.webp',
    shockedGif: '../moisture-monster-assets/gif/container gif/Shocked.gif',
    happyGif: '../moisture-monster-assets/gif/container gif/Happy.gif',
    sadGif: '../moisture-monster-assets/gif/container gif/Sad.gif',
    flyGif: '../moisture-monster-assets/gif/bacteria gif/water fly.gif'
  };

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
      screens[k].classList.toggle('active', k === name);
    });
    els.globalCorners.classList.toggle('gameplay-mode', name === 'game');
    AudioMgr.playBgm('main');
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

  function startRun() {
    clearTimeout(transitionTimeout);
    clearTimeout(insideTimeout);
    clearTimeout(hideInsideTimeout);
    clearTimeout(smokeTimeout);
    clearTimeout(contaminateTimeout);
    AudioMgr.stopAll();
    session = Core.createSession();
    lastWholeSec = 4;
    showScreen('game');
    renderQuestion();
    startLoop();
  }

  function renderQuestion() {
    if (!session) return;
    const q = Core.getCurrentQuestion(session);
    if (!q) return;

    els.hudQNum.textContent = `${session.currentIndex + 1} / ${session.questions.length}`;
    els.questionText.textContent = q.question;

    [els.qBadgeWrap, els.questionPanelWrap].forEach((el) => {
      if (!el) return;
      el.classList.remove('q-pop', 'q-enter');
      void el.offsetWidth;
    });
    if (els.qBadgeWrap) els.qBadgeWrap.classList.add('q-pop');
    if (els.questionPanelWrap) els.questionPanelWrap.classList.add('q-enter');

    const activeChoices = ['A', 'B', 'C', 'D'].filter((k) => Boolean(q.choices[k]));
    if (els.sceneFrame) {
      els.sceneFrame.classList.toggle('two-choices', activeChoices.length === 2);
    }

    ['A', 'B', 'C', 'D'].forEach((k) => {
      const txt = q.choices[k];
      const btn = els.choiceButtons[k];
      if (!txt) {
        btn.classList.add('hidden');
        btn.disabled = true;
        return;
      }
      btn.classList.remove('hidden', 'correct', 'wrong', 'ans-enter', 'long-text', 'xlong-text');
      if (txt.length > 42) btn.classList.add('xlong-text');
      else if (txt.length > 26) btn.classList.add('long-text');
      els.choiceTexts[k].textContent = txt;
      btn.disabled = false;
      void btn.offsetWidth;
      btn.classList.add('ans-enter');
    });

    // State 1: Water fly waiting + jar open & shocked
    els.jarAssembly.classList.remove('jar-shake');
    els.jarLid.src = ASSETS.openLid;
    els.jarLid.classList.remove('closed');
    els.jarLid.classList.add('open');
    els.jarBody.src = ASSETS.normalJar;
    els.jarMood.src = ASSETS.shockedGif;
    els.jarGermsInside.classList.add('hidden');
    els.jarGermsInside.classList.remove('fading');
    els.greenSmokeFx.classList.add('hidden');

    els.germs.forEach((g) => {
      if (!g.src.endsWith('water%20fly.gif') && !g.src.endsWith('water fly.gif')) {
        g.src = ASSETS.flyGif;
      }
    });
    els.swarmLeft.classList.remove('repelled', 'entered');
    els.swarmRight.classList.remove('repelled', 'entered');
    els.bottleStage.style.setProperty('--rush', '0');

    // Play Shocked audio synced to 4.0s open-jar waiting phase
    AudioMgr.playSfx(session.currentIndex % 2 === 0 ? 'shocked1' : 'shocked2', 3950);

    fitAllGameText();
    requestAnimationFrame(fitAllGameText);
  }

  function fitTextToContainer(el, minPx, maxPx) {
    if (!el || !el.clientWidth || !el.clientHeight) return minPx;
    let low = minPx;
    let high = Math.max(minPx, Math.floor(maxPx));
    let best = minPx;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      el.style.fontSize = `${mid}px`;
      if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth) {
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
    if (activeScreen !== 'game') return;
    if (els.hudQNum) {
      const maxBadge = Math.max(11, Math.round(els.hudQNum.clientHeight * 0.78));
      fitTextToContainer(els.hudQNum, 9, Math.min(28, maxBadge));
    }
    if (els.questionText) {
      const maxQ = Math.max(14, Math.round(els.questionText.clientHeight * 0.42));
      fitTextToContainer(els.questionText, 10, Math.min(34, maxQ));
    }
    const visibleAnswers = [];
    ['A', 'B', 'C', 'D'].forEach((k) => {
      const btn = els.choiceButtons[k];
      const txtEl = els.choiceTexts[k];
      if (!btn || !txtEl || btn.classList.contains('hidden')) return;
      const maxAns = Math.max(12, Math.round(txtEl.clientHeight * 0.44));
      const fitted = fitTextToContainer(txtEl, 9, Math.min(22, maxAns));
      visibleAnswers.push({ txtEl, fitted });
    });
    if (visibleAnswers.length > 1) {
      const uniformSize = Math.min(...visibleAnswers.map((v) => v.fitted));
      visibleAnswers.forEach(({ txtEl }) => {
        txtEl.style.fontSize = `${uniformSize}px`;
      });
    }
  }

  function updateBacteriaRush() {
    if (!session) return;
    const rush = 1 - session.timeLeft / Core.QUESTION_TIME_LIMIT;
    els.bottleStage.style.setProperty('--rush', rush.toFixed(3));
  }

  function triggerContaminationSequence() {
    // 1. Germs arc into jar mouth (~300ms) -> stay visible inside for 0.5s (300ms -> 800ms)
    els.bottleStage.style.setProperty('--rush', '1');
    els.swarmLeft.classList.add('entered');
    els.swarmRight.classList.add('entered');

    insideTimeout = setTimeout(() => {
      els.jarGermsInside.classList.remove('hidden', 'fading');
    }, 300);

    // 2. After 0.5s inside jar (800ms), fade out & hide germs completely
    hideInsideTimeout = setTimeout(() => {
      els.jarGermsInside.classList.add('fading');
    }, 800);

    // 3. Hide germs completely & show green smoke animation for 0.5s (950ms -> 1450ms)
    smokeTimeout = setTimeout(() => {
      els.jarGermsInside.classList.add('hidden');
      els.jarGermsInside.classList.remove('fading');
      els.greenSmokeFx.classList.remove('hidden');
      els.greenSmokeFx.querySelectorAll('.smoke-puff').forEach((el) => {
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
      });
    }, 950);

    // 4. After 0.5s green smoke (1450ms), hide smoke & show contaminated jar + Sad reaction + synced Sad audio (500ms)
    contaminateTimeout = setTimeout(() => {
      els.greenSmokeFx.classList.add('hidden');
      els.jarBody.src = ASSETS.contaminatedJar;
      els.jarMood.src = ASSETS.sadGif;
      els.jarAssembly.classList.remove('jar-shake');
      void els.jarAssembly.offsetWidth;
      els.jarAssembly.classList.add('jar-shake');
      AudioMgr.playSfx('sad', 500);
    }, 1450);
  }

  function handleOutcome(outcome, chosenKey, correctKey) {
    ['A', 'B', 'C', 'D'].forEach((k) => {
      els.choiceButtons[k].disabled = true;
      if (k === correctKey) els.choiceButtons[k].classList.add('correct');
      else if (k === chosenKey && outcome === 'contaminated') els.choiceButtons[k].classList.add('wrong');
    });

    if (outcome === 'sealed') {
      // Correct -> close jar lid flush on jar mouth + Happy reaction & synced Happy audio (900ms)
      AudioMgr.playSfx('happy', 900);
      els.jarLid.src = ASSETS.closedLid;
      els.jarLid.classList.remove('open');
      els.jarLid.classList.add('closed');
      els.jarMood.src = ASSETS.happyGif;
      els.swarmLeft.classList.add('repelled');
      els.swarmRight.classList.add('repelled');
    } else {
      AudioMgr.stopAll();
      triggerContaminationSequence();
    }

    clearTimeout(transitionTimeout);
    transitionTimeout = setTimeout(() => {
      if (!session) return;
      const adv = Core.nextQuestion(session);
      if (adv.finished) {
        showScoreboard();
      } else {
        renderQuestion();
      }
    }, outcome === 'sealed' ? 950 : 1980);
  }

  function selectChoice(choiceKey) {
    if (!session || session.status !== 'playing' || session.bottleState !== 'open') return;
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

    els.sbTitle.textContent = stars >= 2 ? 'Sample Protected!' : 'Lab Run Complete';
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

    if (session.bottleState === 'open') {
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

  ['A', 'B', 'C', 'D'].forEach((k) => {
    els.choiceButtons[k].addEventListener('click', () => selectChoice(k));
  });

  els.btnStartGame.addEventListener('click', startRun);
  els.btnPlayAgain.addEventListener('click', startRun);
  els.btnSbGallery.addEventListener('click', () => { window.location.href = '../../index.html'; });
  els.btnGlobalMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteIcon();
  });
  if (els.btnTipClose && els.landscapeTip) {
    els.btnTipClose.addEventListener('click', () => {
      els.landscapeTip.classList.add('dismissed');
    });
  }
  els.btnGlobalClose.addEventListener('click', () => {
    clearTimeout(transitionTimeout);
    clearTimeout(insideTimeout);
    clearTimeout(hideInsideTimeout);
    clearTimeout(smokeTimeout);
    clearTimeout(contaminateTimeout);
    AudioMgr.stopAll();
    if (activeScreen === 'game' || activeScreen === 'scoreboard') {
      showScreen('landing');
    } else {
      window.location.href = '../../index.html';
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
    if (k === 'r') { startRun(); return; }
    const keyMap = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
    if (keyMap[k]) selectChoice(keyMap[k]);
  });

  window.addEventListener('resize', () => requestAnimationFrame(fitAllGameText));
  window.addEventListener('orientationchange', () => setTimeout(fitAllGameText, 120));

  runPreloader();
})();
