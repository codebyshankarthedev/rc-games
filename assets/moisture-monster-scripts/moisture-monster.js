/**
 * Moisture Monster — UI Controller, Lid Snap, Green Smoke & Scoreboard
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
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPercent: document.getElementById('preloader-percent'),
    preloaderFill: document.getElementById('preloader-fill'),
    btnGlobalClose: document.getElementById('btn-global-close'),
    btnGlobalMute: document.getElementById('btn-global-mute'),
    btnPause: document.getElementById('btn-pause'),
    btnStartGame: document.getElementById('btn-start-game'),
    hudQNum: document.getElementById('hud-q-num'),
    timerBox: document.getElementById('timer-box'),
    hudTimer: document.getElementById('hud-timer'),
    timerFill: document.getElementById('timer-fill'),
    hudScore: document.getElementById('hud-score'),
    hudSealed: document.getElementById('hud-sealed'),
    questionText: document.getElementById('question-text'),
    bottleStage: document.getElementById('bottle-stage'),
    jarLid: document.getElementById('jar-lid'),
    jarBody: document.getElementById('jar-body'),
    jarMood: document.getElementById('jar-mood'),
    greenSmokeFx: document.getElementById('green-smoke-fx'),
    bottleStatusBadge: document.getElementById('bottle-status-badge'),
    bacteriaLeft: document.getElementById('bacteria-left'),
    bacteriaRight: document.getElementById('bacteria-right'),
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
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalActions: document.getElementById('modal-actions'),
    btnModalClose: document.getElementById('btn-modal-close')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let session = null;
  let paused = false;
  let rafId = 0;
  let lastTs = 0;
  let lastWholeSec = 4;
  let transitionTimeout = 0;
  let smokeTimeout = 0;

  const ASSETS = {
    openLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-open-lid.webp',
    closedLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-closed-lid.webp',
    normalJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-normal-jar.webp',
    contaminatedJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-contaminated-jar.webp',
    shockedGif: '../moisture-monster-assets/gif/container gif/Shocked.gif',
    happyGif: '../moisture-monster-assets/gif/container gif/Happy.gif',
    sadGif: '../moisture-monster-assets/gif/container gif/Sad.gif',
    flyGif: '../moisture-monster-assets/gif/bacteria gif/water fly.gif',
    angryGif: '../moisture-monster-assets/gif/bacteria gif/water angry.gif'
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
    els.btnPause.classList.toggle('hidden', name !== 'game');
    if (name === 'game') AudioMgr.playBgm('game');
    else AudioMgr.playBgm('menu');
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
    clearTimeout(smokeTimeout);
    session = Core.createSession();
    paused = false;
    lastWholeSec = 4;
    els.btnPause.textContent = '⏸';
    closeModal();
    showScreen('game');
    renderQuestion();
    startLoop();
  }

  function renderQuestion() {
    if (!session) return;
    const q = Core.getCurrentQuestion(session);
    if (!q) return;

    els.hudQNum.textContent = `${session.currentIndex + 1} / ${session.questions.length}`;
    els.hudScore.textContent = session.score.toLocaleString();
    els.hudSealed.textContent = String(session.correctCount);
    els.questionText.textContent = q.question;

    ['A', 'B', 'C', 'D'].forEach((k) => {
      els.choiceTexts[k].textContent = q.choices[k];
      els.choiceButtons[k].disabled = false;
      els.choiceButtons[k].classList.remove('correct', 'wrong');
    });

    // Reset jar to open condition
    els.jarLid.src = ASSETS.openLid;
    els.jarLid.classList.remove('closed');
    els.jarLid.classList.add('open');
    els.jarBody.src = ASSETS.normalJar;
    els.jarMood.src = ASSETS.shockedGif;
    els.greenSmokeFx.classList.add('hidden');

    els.bottleStatusBadge.classList.add('hidden');
    els.bottleStatusBadge.classList.remove('sealed', 'contaminated');

    els.bacteriaLeft.src = ASSETS.flyGif;
    els.bacteriaRight.src = ASSETS.flyGif;
    els.bacteriaLeft.classList.remove('repelled', 'entered');
    els.bacteriaRight.classList.remove('repelled', 'entered');
    els.bottleStage.style.setProperty('--rush', '0');

    lastWholeSec = 4;
    updateTimerUi();
  }

  function updateTimerUi() {
    if (!session) return;
    const t = session.timeLeft;
    const pct = Math.max(0, Math.min(100, (t / Core.QUESTION_TIME_LIMIT) * 100));
    els.hudTimer.textContent = `${t.toFixed(1)}s`;
    els.timerFill.style.width = `${pct}%`;
    els.timerBox.classList.toggle('urgent', t <= 1.5);

    const rush = 1 - t / Core.QUESTION_TIME_LIMIT;
    els.bottleStage.style.setProperty('--rush', rush.toFixed(3));
    if (session.bottleState === 'open' && t <= 1.5) {
      els.bacteriaLeft.src = ASSETS.angryGif;
      els.bacteriaRight.src = ASSETS.angryGif;
    }
  }

  function triggerGreenSmokeThenContaminate(chosenKey) {
    // Germs enter the open jar -> green smoke erupts -> jar turns contaminated
    els.bacteriaLeft.src = ASSETS.angryGif;
    els.bacteriaRight.src = ASSETS.angryGif;
    els.bottleStage.style.setProperty('--rush', '1');
    els.bacteriaLeft.classList.add('entered');
    els.bacteriaRight.classList.add('entered');

    els.greenSmokeFx.classList.remove('hidden');
    // Restart smoke CSS animation cleanly
    els.greenSmokeFx.querySelectorAll('.smoke-puff').forEach((el) => {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });

    smokeTimeout = setTimeout(() => {
      els.jarBody.src = ASSETS.contaminatedJar;
      els.jarMood.src = ASSETS.sadGif;
      els.bottleStatusBadge.textContent = chosenKey === 'TIMEOUT' ? 'TIME UP! CONTAMINATED' : 'CONTAMINATED!';
      els.bottleStatusBadge.classList.remove('hidden');
      els.bottleStatusBadge.classList.add('contaminated');
    }, 360);
  }

  function handleOutcome(outcome, chosenKey, correctKey, points) {
    ['A', 'B', 'C', 'D'].forEach((k) => {
      els.choiceButtons[k].disabled = true;
      if (k === correctKey) els.choiceButtons[k].classList.add('correct');
      else if (k === chosenKey && outcome === 'contaminated') els.choiceButtons[k].classList.add('wrong');
    });

    if (outcome === 'sealed') {
      AudioMgr.playSfx('correct');
      els.jarLid.src = ASSETS.closedLid;
      els.jarLid.classList.remove('open');
      els.jarLid.classList.add('closed');
      els.jarMood.src = ASSETS.happyGif;
      els.bottleStatusBadge.textContent = `SEALED! +${points}`;
      els.bottleStatusBadge.classList.remove('hidden');
      els.bottleStatusBadge.classList.add('sealed');
      els.bacteriaLeft.classList.add('repelled');
      els.bacteriaRight.classList.add('repelled');
    } else {
      AudioMgr.playSfx('wrong');
      triggerGreenSmokeThenContaminate(chosenKey);
    }

    els.hudScore.textContent = session.score.toLocaleString();
    els.hudSealed.textContent = String(session.correctCount);

    clearTimeout(transitionTimeout);
    transitionTimeout = setTimeout(() => {
      if (!session) return;
      const adv = Core.nextQuestion(session);
      if (adv.finished) {
        showScoreboard();
      } else {
        renderQuestion();
      }
    }, outcome === 'sealed' ? 950 : 1350);
  }

  function selectChoice(choiceKey) {
    if (!session || paused || session.status !== 'playing' || session.bottleState !== 'open') return;
    const res = Core.submitAnswer(session, choiceKey);
    if (!res.valid) return;
    handleOutcome(res.outcome, choiceKey, res.correctAnswer, res.points);
  }

  function showScoreboard() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    const stars = Core.calculateStars(session);
    AudioMgr.playSfx(stars >= 1 ? 'win' : 'lose');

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

    if (!paused && session.bottleState === 'open') {
      const res = Core.tickTimer(session, dt);
      updateTimerUi();
      const whole = Math.ceil(session.timeLeft);
      if (whole < lastWholeSec && whole >= 1) {
        lastWholeSec = whole;
        AudioMgr.playSfx('tick');
      }
      if (res.expired) {
        handleOutcome('contaminated', 'TIMEOUT', res.correctAnswer, 0);
      }
    }
    rafId = requestAnimationFrame(tickLoop);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(tickLoop);
  }

  function openModal(title, htmlBody, actions) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = htmlBody;
    els.modalActions.innerHTML = '';
    actions.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = act.primary ? 'btn-primary' : 'btn-secondary';
      btn.textContent = act.label;
      btn.addEventListener('click', act.onClick);
      els.modalActions.appendChild(btn);
    });
    els.modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('hidden');
  }

  function togglePause() {
    if (!session || session.status !== 'playing') return;
    paused = !paused;
    els.btnPause.textContent = paused ? '▶' : '⏸';
    if (paused) {
      openModal(
        'Game Paused',
        `<p>Question <strong>${session.currentIndex + 1} / ${session.questions.length}</strong></p><p>Score: <strong>${session.score.toLocaleString()}</strong></p>`,
        [
          { label: 'Resume', primary: true, onClick: () => { paused = false; els.btnPause.textContent = '⏸'; closeModal(); } },
          { label: 'Restart', primary: false, onClick: startRun }
        ]
      );
    } else {
      closeModal();
    }
  }

  ['A', 'B', 'C', 'D'].forEach((k) => {
    els.choiceButtons[k].addEventListener('click', () => selectChoice(k));
  });

  els.btnStartGame.addEventListener('click', startRun);
  els.btnPlayAgain.addEventListener('click', startRun);
  els.btnSbGallery.addEventListener('click', () => { window.location.href = '../../index.html'; });
  els.btnPause.addEventListener('click', togglePause);
  els.btnGlobalMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteIcon();
  });
  els.btnModalClose.addEventListener('click', () => {
    if (paused) togglePause();
    else closeModal();
  });
  els.btnGlobalClose.addEventListener('click', () => {
    if (!els.modalBackdrop.classList.contains('hidden')) {
      if (paused) togglePause();
      else closeModal();
      return;
    }
    clearTimeout(transitionTimeout);
    clearTimeout(smokeTimeout);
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
    if (k === 'p') { togglePause(); return; }
    if (k === 'r') { startRun(); return; }
    const keyMap = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
    if (keyMap[k]) selectChoice(keyMap[k]);
  });

  runPreloader();
})();
