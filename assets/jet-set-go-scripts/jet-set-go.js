/**
 * Jet Set Go — UI, 7-Step Demo, Flight Animations & Pop-Up Controller
 */
(function () {
  'use strict';

  const Core = window.JetSetGoCore;
  const AudioMgr = new window.JetSetGoAudio();

  const DEMO_SLIDES = [
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-1-demo.webp',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-2-demo.gif',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-3-demo.webp',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-4-demo.webp',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-5-demo.webp',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-6-demo.webp',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-7-demo.webp'
  ];

  const POPUPS = {
    correct: '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-1-correct-answer-pop-up.webp',
    wrong: '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-2-wrong-answer-pop-up.webp',
    timeout: '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-3-time-up-panel.webp',
    recovered: '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-4-altitude-recovered-panel.webp',
    critical: '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-5-critical-altitude-panel.webp',
    failed: '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-6-level-failed-panel.webp',
    complete: '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-page-5-7-level-complete-panel.webp'
  };

  const screens = {
    title: document.getElementById('screen-title'),
    demo: document.getElementById('screen-demo'),
    home: document.getElementById('screen-home'),
    game: document.getElementById('screen-game'),
    star: document.getElementById('screen-star')
  };

  const els = {
    globalCorners: document.getElementById('global-corners'),
    btnClose: document.getElementById('btn-close'),
    btnMute: document.getElementById('btn-mute'),
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPct: document.getElementById('preloader-pct'),
    preloaderFill: document.getElementById('preloader-fill'),
    btnTitleNext: document.getElementById('btn-title-next'),
    demoImg: document.getElementById('demo-img'),
    demoBtnImg: document.getElementById('demo-btn-img'),
    btnDemoNext: document.getElementById('btn-demo-next'),
    btnBeginFlight: document.getElementById('btn-begin-flight'),
    btnReplayDemo: document.getElementById('btn-replay-demo'),

    journeyFill: document.getElementById('journey-fill'),
    journeyPlane: document.getElementById('journey-plane'),
    journeyKm: document.getElementById('journey-km'),
    hudTimer: document.getElementById('hud-timer'),
    hudAlt: document.getElementById('hud-alt'),
    altArrow: document.getElementById('alt-arrow'),
    planeStage: document.getElementById('plane-stage'),
    kmFloat: document.getElementById('km-float'),
    statusPill: document.getElementById('status-pill'),
    hudQNum: document.getElementById('hud-q-num'),
    qText: document.getElementById('q-text'),
    btnOptA: document.getElementById('btn-opt-A'),
    btnOptB: document.getElementById('btn-opt-B'),
    textOptA: document.getElementById('text-opt-A'),
    textOptB: document.getElementById('text-opt-B'),

    popupOverlay: document.getElementById('popup-overlay'),
    popupImg: document.getElementById('popup-img'),
    popupInfo: document.getElementById('popup-info'),
    btnPopupAction: document.getElementById('btn-popup-action'),
    popupCtaImg: document.getElementById('popup-cta-img'),

    starBgImg: document.getElementById('star-bg-img'),
    starEmblem: document.getElementById('star-emblem'),
    starTitle: document.getElementById('star-title'),
    starSub: document.getElementById('star-sub'),
    btnPlayAgain: document.getElementById('btn-play-again')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'title';
  let demoIndex = 0;
  let session = null;
  let rafId = 0;
  let lastTs = 0;
  let outcomeTimeout = 0;

  AudioMgr.setMuted(!!saveData.muted);
  els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';

  function showScreen(name) {
    activeScreen = name;
    Object.keys(screens).forEach((k) => screens[k].classList.toggle('active', k === name));
    if (els.globalCorners) els.globalCorners.classList.toggle('in-game', name === 'game');
    AudioMgr.playBgm(name === 'game' ? 'game' : 'menu');
  }

  function runPreloader() {
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const tick = () => {
      done += 1;
      const pct = Math.min(100, Math.round((done / imgs.length) * 100));
      els.preloaderPct.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (done >= imgs.length) {
        els.preloaderCard.classList.add('hidden');
        els.btnTitleNext.classList.remove('hidden');
      }
    };
    imgs.forEach((rel) => {
      const img = new Image();
      let settled = false;
      const fin = () => { if (!settled) { settled = true; tick(); } };
      const t = setTimeout(fin, 1500);
      img.onload = () => { clearTimeout(t); fin(); };
      img.onerror = () => { clearTimeout(t); fin(); };
      img.src = '../../' + rel;
    });
  }

  function updateDemoSlide() {
    els.demoImg.src = DEMO_SLIDES[demoIndex];
    els.demoBtnImg.src = demoIndex === DEMO_SLIDES.length - 1
      ? '../jet-set-go-assets/jsg-page-3-home-page/jsg-play-button.webp'
      : '../jet-set-go-assets/jsg-next-button.webp';
  }

  function updateFlightHud() {
    if (!session) return;
    const pct = Math.min(100, Math.round((session.distanceKm / Core.TOTAL_DISTANCE_KM) * 100));
    els.journeyFill.style.width = `${pct}%`;
    els.journeyPlane.style.left = `${pct}%`;
    els.journeyKm.textContent = `${session.distanceKm} / ${Core.TOTAL_DISTANCE_KM} km`;
    els.hudTimer.textContent = `00:${String(Math.ceil(session.timeLeft)).padStart(2, '0')}`;
    els.hudAlt.textContent = `${session.altitudeFt.toLocaleString()} ft`;
    const arrowTop = 28 + (1 - session.altitudeFt / Core.MAX_ALTITUDE_FT) * 52;
    els.altArrow.style.top = `${arrowTop.toFixed(1)}%`;
  }

  function renderQuestion() {
    const q = Core.getCurrentQuestion(session);
    if (!q) return;
    els.planeStage.classList.remove('climb', 'descend');
    els.popupOverlay.classList.add('hidden');
    if (els.kmFloat) els.kmFloat.classList.add('hidden');
    if (els.statusPill) els.statusPill.classList.add('hidden');
    [els.btnOptA, els.btnOptB].forEach((b) => {
      b.classList.remove('is-correct', 'is-wrong');
      const bdg = b.querySelector('.opt-badge');
      if (bdg) bdg.classList.add('hidden');
      b.disabled = false;
    });
    els.hudQNum.textContent = `Q ${session.currentIndex + 1} / ${session.questions.length}`;
    els.qText.textContent = q.question;
    els.textOptA.textContent = q.A;
    els.textOptB.textContent = q.B;
    updateFlightHud();
  }

  function startFlight() {
    clearTimeout(outcomeTimeout);
    AudioMgr.playSfx('takeoff');
    session = Core.createFlightSession();
    showScreen('game');
    renderQuestion();
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(tickLoop);
  }

  function showStarScreen() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    const res = Core.recordLandingResult(saveData, session);
    saveData = res.save;
    Core.saveGameData(window.localStorage, saveData);
    AudioMgr.playSfx('star');

    if (res.starEarnedNow) {
      els.starBgImg.src = '../jet-set-go-assets/jsg-page-6-star-earned/jsg-page-6-1-star-earned-page-bg.webp';
      els.starEmblem.classList.remove('hidden');
      els.starTitle.textContent = 'You earned a star!';
      els.starSub.textContent = `HYD → VIZG (545 km) Safe Landing! Total Stars: ${saveData.totalStars}`;
    } else {
      els.starBgImg.src = '../jet-set-go-assets/jsg-page-6-star-earned/jsg-page-6-2-star-already-earned-page-bg.webp';
      els.starEmblem.classList.add('hidden');
      els.starTitle.textContent = 'Daily star limit reached.';
      els.starSub.textContent = `You already earned today's star! Total Stars: ${saveData.totalStars}`;
    }
    showScreen('star');
  }

  function showOutcomePopup(imgPath, infoText, ctaMode) {
    els.popupImg.src = imgPath;
    els.popupInfo.textContent = infoText || '';
    els.popupOverlay.classList.remove('hidden');

    if (ctaMode) {
      els.btnPopupAction.classList.remove('hidden');
      els.popupCtaImg.src = ctaMode === 'retry'
        ? '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-retry-button.webp'
        : '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-continue-button.webp';
      els.btnPopupAction.onclick = ctaMode === 'retry' ? startFlight : showStarScreen;
    } else {
      els.btnPopupAction.classList.add('hidden');
      clearTimeout(outcomeTimeout);
      outcomeTimeout = setTimeout(() => {
        const adv = Core.nextQuestion(session);
        if (adv.finished) {
          if (adv.status === 'landed') {
            showOutcomePopup(POPUPS.complete, `545 / 545 km · ${session.correctCount}/10 Correct`, 'continue');
          } else {
            showOutcomePopup(POPUPS.failed, `Distance: ${session.distanceKm} / 545 km · ${session.correctCount}/10`, 'retry');
          }
        } else {
          renderQuestion();
        }
      }, 1350);
    }
  }

  function handleAnswer(choiceKey) {
    if (!session || session.status !== 'playing' || session.awaitingNext) return;
    const res = Core.submitAnswer(session, choiceKey);
    if (!res.valid) return;
    els.btnOptA.disabled = true;
    els.btnOptB.disabled = true;
    updateFlightHud();

    if (res.correct) {
      AudioMgr.playSfx('correct');
      els.planeStage.classList.add('climb');
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-correct');
      const bdg = chosenBtn.querySelector('.opt-badge');
      if (bdg) { bdg.textContent = '✓'; bdg.classList.remove('hidden'); }
      if (els.kmFloat) {
        els.kmFloat.textContent = `+${Math.round(Core.TOTAL_DISTANCE_KM / session.questions.length)} km`;
        els.kmFloat.classList.remove('hidden');
      }
      if (els.statusPill) {
        els.statusPill.textContent = res.recovered ? '✓ ALTITUDE RECOVERED' : '✓ SAFE ALTITUDE';
        els.statusPill.className = 'status-pill is-good';
      }
      clearTimeout(outcomeTimeout);
      outcomeTimeout = setTimeout(() => {
        const adv = Core.nextQuestion(session);
        if (adv.finished) {
          showOutcomePopup(POPUPS.complete, `545 / 545 km · ${session.correctCount}/10 Correct`, 'continue');
        } else {
          renderQuestion();
        }
      }, 1250);
    } else if (res.crashed) {
      AudioMgr.playSfx('crash');
      els.planeStage.classList.add('descend');
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-wrong');
      const bdg = chosenBtn.querySelector('.opt-badge');
      if (bdg) { bdg.textContent = '✕'; bdg.classList.remove('hidden'); }
      const rem = Math.max(0, Core.TOTAL_DISTANCE_KM - session.distanceKm);
      showOutcomePopup(POPUPS.failed, `Covered: ${session.distanceKm} km · Remaining: ${rem} km · Correct: ${session.correctCount}/10`, 'retry');
    } else {
      AudioMgr.playSfx('wrong');
      els.planeStage.classList.add('descend');
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      const rightBtn = res.correctAnswer === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-wrong');
      const wBdg = chosenBtn.querySelector('.opt-badge');
      if (wBdg) { wBdg.textContent = '✕'; wBdg.classList.remove('hidden'); }
      rightBtn.classList.add('is-correct');
      const rBdg = rightBtn.querySelector('.opt-badge');
      if (rBdg) { rBdg.textContent = '✓'; rBdg.classList.remove('hidden'); }
      if (els.statusPill) {
        els.statusPill.textContent = res.critical ? '⚠ CRITICAL ALTITUDE' : '⚠ LOSING ALTITUDE';
        els.statusPill.className = 'status-pill is-bad';
      }
      clearTimeout(outcomeTimeout);
      outcomeTimeout = setTimeout(() => {
        const adv = Core.nextQuestion(session);
        if (adv.finished) {
          showOutcomePopup(POPUPS.complete, `545 / 545 km · ${session.correctCount}/10 Correct`, 'continue');
        } else {
          renderQuestion();
        }
      }, 1350);
    }
  }

  function tickLoop(ts) {
    if (activeScreen !== 'game' || !session || session.status !== 'playing') { rafId = 0; return; }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    if (!session.awaitingNext) {
      const tRes = Core.tickTimer(session, dt);
      updateFlightHud();
      if (tRes.expired) {
        els.btnOptA.disabled = true;
        els.btnOptB.disabled = true;
        els.planeStage.classList.add('descend');
        AudioMgr.playSfx('timeout');
        showOutcomePopup(POPUPS.timeout, '', 'retry');
      }
    }
    rafId = requestAnimationFrame(tickLoop);
  }

  els.btnTitleNext.addEventListener('click', () => {
    if (!saveData.demoSeen) {
      demoIndex = 0;
      updateDemoSlide();
      showScreen('demo');
    } else {
      showScreen('home');
    }
  });
  els.btnDemoNext.addEventListener('click', () => {
    if (demoIndex < DEMO_SLIDES.length - 1) {
      demoIndex += 1;
      updateDemoSlide();
    } else {
      saveData.demoSeen = true;
      Core.saveGameData(window.localStorage, saveData);
      showScreen('home');
    }
  });
  if (els.btnReplayDemo) {
    els.btnReplayDemo.addEventListener('click', () => {
      demoIndex = 0;
      updateDemoSlide();
      showScreen('demo');
    });
  }
  els.btnBeginFlight.addEventListener('click', startFlight);
  els.btnOptA.addEventListener('click', () => handleAnswer('A'));
  els.btnOptB.addEventListener('click', () => handleAnswer('B'));
  els.btnPlayAgain.addEventListener('click', () => showScreen('home'));

  els.btnMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  });
  els.btnClose.addEventListener('click', () => {
    clearTimeout(outcomeTimeout);
    cancelAnimationFrame(rafId);
    if (activeScreen === 'game' || activeScreen === 'star') showScreen('home');
    else if (activeScreen === 'home' || activeScreen === 'demo') showScreen('title');
    else window.location.href = '../../index.html';
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') els.btnMute.click();
    else if (k === 'escape') els.btnClose.click();
    else if (activeScreen === 'game') {
      if (k === 'a' || k === '1') handleAnswer('A');
      else if (k === 'b' || k === '2') handleAnswer('B');
    }
  });

  runPreloader();
})();
