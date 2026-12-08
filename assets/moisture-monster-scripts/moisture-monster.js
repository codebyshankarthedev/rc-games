/**
 * Moisture Monster — UI Controller, 4-Second Bacteria Rush & Scoreboard
 */
(function () {
  'use strict';

  const Core = window.MoistureMonsterCore;
  const AudioMgr = new window.MoistureMonsterAudio();
  const preloadedImages = [];

  const screens = {
    landing: document.getElementById('screen-landing'),
    briefing: document.getElementById('screen-briefing'),
    game: document.getElementById('screen-game'),
    scoreboard: document.getElementById('screen-scoreboard')
  };

  const els = {
    preloaderPercent: document.getElementById('preloader-percent'),
    preloaderFill: document.getElementById('preloader-fill'),
    preloaderStatus: document.getElementById('preloader-status'),
    landingCtaStack: document.getElementById('landing-cta-stack'),
    btnGlobalBack: document.getElementById('btn-global-back'),
    btnGlobalRules: document.getElementById('btn-global-rules'),
    btnGlobalMute: document.getElementById('btn-global-mute'),
    btnStartGame: document.getElementById('btn-start-game'),
    btnToBriefing: document.getElementById('btn-to-briefing'),
    btnBriefingPlay: document.getElementById('btn-briefing-play'),
    hudQNum: document.getElementById('hud-q-num'),
    timerBox: document.getElementById('timer-box'),
    hudTimer: document.getElementById('hud-timer'),
    timerFill: document.getElementById('timer-fill'),
    hudScore: document.getElementById('hud-score'),
    hudSealed: document.getElementById('hud-sealed'),
    btnPause: document.getElementById('btn-pause'),
    questionText: document.getElementById('question-text'),
    bottleStage: document.getElementById('bottle-stage'),
    bottleImg: document.getElementById('bottle-img'),
    bottleMood: document.getElementById('bottle-mood'),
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

  const ASSETS = {
    openLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-open-lid.webp',
    closedLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-closed-lid.webp',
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
    if (name === 'game') AudioMgr.playBgm('game');
    else AudioMgr.playBgm('menu');
    els.btnGlobalBack.textContent = name === 'landing' ? '‹ Gallery' : '‹ Back';
  }

  function runPreloader() {
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const total = imgs.length;

    function tick(msg) {
      done += 1;
      const pct = Math.min(100, Math.round((done / total) * 100));
      els.preloaderPercent.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (msg) els.preloaderStatus.textContent = msg;
      if (done >= total) {
        els.preloaderStatus.textContent = 'Lab bench ready!';
        els.landingCtaStack.classList.remove('hidden');
      }
    }

    imgs.forEach((rel) => {
      const img = new Image();
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        preloadedImages.push(img);
        tick(ok ? `Loaded ${rel.split('/').pop()}` : 'Ready');
      };
      const timer = setTimeout(() => finish(false), 2500);
      img.onload = () => {
        clearTimeout(timer);
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => finish(true));
        } else {
          finish(true);
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        finish(false);
      };
      img.src = resolveAssetUrl(rel);
    });
  }

  function startRun() {
    clearTimeout(transitionTimeout);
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

    els.hudQNum.textContent = `QUESTION ${session.currentIndex + 1} / ${session.questions.length}`;
    els.hudScore.textContent = session.score.toLocaleString();
    els.hudSealed.textContent = String(session.correctCount);
    els.questionText.textContent = q.question;

    ['A', 'B', 'C', 'D'].forEach((k) => {
      els.choiceTexts[k].textContent = q.choices[k];
      els.choiceButtons[k].disabled = false;
      els.choiceButtons[k].classList.remove('correct', 'wrong');
    });

    els.bottleImg.src = ASSETS.openLid;
    els.bottleMood.src = ASSETS.shockedGif;
    els.bottleMood.classList.remove('hidden');
    els.bottleStatusBadge.classList.add('hidden');
    els.bottleStatusBadge.classList.remove('sealed', 'contaminated');

    els.bacteriaLeft.src = ASSETS.flyGif;
    els.bacteriaRight.src = ASSETS.flyGif;
    els.bacteriaLeft.classList.remove('repelled');
    els.bacteriaRight.classList.remove('repelled');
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

  function handleOutcome(outcome, chosenKey, correctKey, points) {
    ['A', 'B', 'C', 'D'].forEach((k) => {
      els.choiceButtons[k].disabled = true;
      if (k === correctKey) els.choiceButtons[k].classList.add('correct');
      else if (k === chosenKey && outcome === 'contaminated') els.choiceButtons[k].classList.add('wrong');
    });

    if (outcome === 'sealed') {
      AudioMgr.playSfx('correct');
      els.bottleImg.src = ASSETS.closedLid;
      els.bottleMood.src = ASSETS.happyGif;
      els.bottleStatusBadge.textContent = `SEALED! +${points}`;
      els.bottleStatusBadge.classList.remove('hidden');
      els.bottleStatusBadge.classList.add('sealed');
      els.bacteriaLeft.classList.add('repelled');
      els.bacteriaRight.classList.add('repelled');
    } else {
      AudioMgr.playSfx('wrong');
      els.bottleImg.src = ASSETS.contaminatedJar;
      els.bottleMood.src = ASSETS.sadGif;
      els.bacteriaLeft.src = ASSETS.angryGif;
      els.bacteriaRight.src = ASSETS.angryGif;
      els.bottleStage.style.setProperty('--rush', '1');
      els.bottleStatusBadge.textContent = chosenKey === 'TIMEOUT' ? 'TIME UP! CONTAMINATED' : 'CONTAMINATED!';
      els.bottleStatusBadge.classList.remove('hidden');
      els.bottleStatusBadge.classList.add('contaminated');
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
    }, 1050);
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

  function showRulesModal() {
    openModal(
      'Moisture Monster Rules',
      `
        <p><strong>Open Bottle Defense:</strong> Each question starts with an open sample bottle and bacteria swarming in.</p>
        <p><strong>4-Second Timer:</strong> Answer <strong>A, B, C, or D</strong> within <strong>4.0 seconds</strong> to snap the lid closed and keep the sample safe.</p>
        <p><strong>Contamination:</strong> If time runs out or you pick a wrong option, bacteria enter and contaminate the sample!</p>
        <p><strong>Controls:</strong> Tap A–D or press <kbd>A</kbd>/<kbd>B</kbd>/<kbd>C</kbd>/<kbd>D</kbd> (or <kbd>1</kbd>–<kbd>4</kbd>).</p>
      `,
      [{ label: 'Got It', primary: true, onClick: closeModal }]
    );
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

  // Wire buttons & keyboard
  ['A', 'B', 'C', 'D'].forEach((k) => {
    els.choiceButtons[k].addEventListener('click', () => selectChoice(k));
  });

  els.btnStartGame.addEventListener('click', startRun);
  els.btnToBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnBriefingPlay.addEventListener('click', startRun);
  els.btnPlayAgain.addEventListener('click', startRun);
  els.btnSbGallery.addEventListener('click', () => { window.location.href = '../../index.html'; });
  els.btnPause.addEventListener('click', togglePause);
  els.btnGlobalRules.addEventListener('click', showRulesModal);
  els.btnGlobalMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteIcon();
  });
  els.btnModalClose.addEventListener('click', () => {
    if (paused) togglePause();
    else closeModal();
  });
  els.btnGlobalBack.addEventListener('click', () => {
    if (!els.modalBackdrop.classList.contains('hidden')) {
      if (paused) togglePause();
      else closeModal();
      return;
    }
    clearTimeout(transitionTimeout);
    if (activeScreen === 'game' || activeScreen === 'briefing' || activeScreen === 'scoreboard') {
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
    if (k === '?' || k === 'i') { showRulesModal(); return; }
    if (k === 'escape') { els.btnGlobalBack.click(); return; }
    if (activeScreen !== 'game' || !session || session.status !== 'playing') return;
    if (k === 'p') { togglePause(); return; }
    if (k === 'r') { startRun(); return; }
    const keyMap = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
    if (keyMap[k]) selectChoice(keyMap[k]);
  });

  runPreloader();
})();
