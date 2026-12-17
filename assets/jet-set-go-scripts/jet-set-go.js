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
    takeoff: document.getElementById('screen-takeoff'),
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
    takeoffVideo: document.getElementById('takeoff-video'),

    journeyFill: document.getElementById('journey-fill'),
    journeyPlane: document.getElementById('journey-plane'),
    journeyKm: document.getElementById('journey-km'),
    hudTimer: document.getElementById('hud-timer'),
    timerWrap: document.getElementById('timer-wrap'),
    altitudeWrap: document.getElementById('altitude-wrap'),
    hudAlt: document.getElementById('hud-alt'),
    altArrow: document.getElementById('alt-arrow'),
    planeStage: document.getElementById('plane-stage'),
    planeTurbulence: document.getElementById('plane-turbulence'),
    gameFrame: document.getElementById('game-frame'),
    crashCanvas: document.getElementById('crash-fx-canvas'),
    kmFloat: document.getElementById('km-float'),
    statusBadgeImg: document.getElementById('status-badge-img'),
    suspenseOverlay: document.getElementById('suspense-overlay'),
    suspenseCount: document.getElementById('suspense-count'),
    hudQNum: document.getElementById('hud-q-num'),
    qText: document.getElementById('q-text'),
    btnOptA: document.getElementById('btn-opt-A'),
    btnOptB: document.getElementById('btn-opt-B'),
    textOptA: document.getElementById('text-opt-A'),
    textOptB: document.getElementById('text-opt-B'),

    popupOverlay: document.getElementById('popup-overlay'),
    popupImg: document.getElementById('popup-img'),
    popupSlot1: document.getElementById('popup-slot-1'),
    popupSlot2: document.getElementById('popup-slot-2'),
    popupSlot3: document.getElementById('popup-slot-3'),
    btnPopupAction: document.getElementById('btn-popup-action'),
    popupCtaImg: document.getElementById('popup-cta-img'),

    starBgImg: document.getElementById('star-bg-img'),
    starEmblem: document.getElementById('star-emblem'),
    btnPlayAgain: document.getElementById('btn-play-again')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'title';
  let demoIndex = 0;
  let session = null;
  let rafId = 0;
  let lastTs = 0;
  let outcomeTimeout = 0;

  const CLOUD_ASSETS = [1, 2, 3, 4, 5, 6, 7, 8].map(
    (n) => `../jet-set-go-assets/jsg-page-4-gameplay-page/jsg-cloud-${n}.webp`
  );
  const cloudEls = Array.from(document.querySelectorAll('.clouds-layer .cloud'));
  const cloudBaseTops = [18, 32, 43];
  const cloudStates = cloudEls.map((el, i) => ({
    el,
    xPct: [14, 72, 118][i % 3],
    yPct: cloudBaseTops[i % 3],
    baseTop: cloudBaseTops[i % 3],
    baseSpeed: [15, 21, 18][i % 3],
    vSpeed: [19, 25, 22][i % 3],
    cooldownSec: i === 2 ? 1.4 : 0,
    lastAssetIdx: i % 8
  }));
  const speedLinesLayer = document.getElementById('speed-lines-layer');
  const tensionVignette = document.getElementById('tension-vignette');
  const windEls = Array.from(document.querySelectorAll('#speed-lines-layer .wind-streak'));
  const windBaseTops = [14, 28, 43, 56, 68, 80, 91];
  const windStates = windEls.map((el, i) => ({
    el,
    xPct: [12, 48, 76, 30, 62, 88, 5][i % 7],
    yPct: windBaseTops[i % 7],
    baseTop: windBaseTops[i % 7],
    baseSpeed: [48, 62, 54, 70, 58, 66, 50][i % 7]
  }));
  let visualSpeedMult = 1;
  let turboBoost = 0;
  let descendFactor = 0;
  let takeoffActive = false;
  let takeoffFallbackTimer = 0;
  let takeoffFadeTimer = 0;
  let suspenseTimers = [];
  let crashRafId = 0;

  AudioMgr.setMuted(!!saveData.muted);
  els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';

  function showScreen(name) {
    activeScreen = name;
    Object.keys(screens).forEach((k) => {
      if (!screens[k]) return;
      screens[k].classList.remove('fading-out');
      screens[k].classList.toggle('active', k === name);
    });
    if (els.globalCorners) els.globalCorners.classList.toggle('in-game', name === 'game');
    if (name === 'takeoff') AudioMgr.stopBgm();
    else AudioMgr.playBgm(name === 'game' ? 'game' : 'menu');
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
    const planeLeft = session.distanceKm <= 0 ? 6 : Math.min(96, pct);
    els.journeyFill.style.width = `${pct}%`;
    els.journeyPlane.style.left = `${planeLeft}%`;
    els.journeyKm.textContent = `${session.distanceKm} / ${Core.TOTAL_DISTANCE_KM} km`;
    els.hudTimer.textContent = `00:${String(Math.ceil(session.timeLeft)).padStart(2, '0')}`;
    els.hudAlt.textContent = `${session.altitudeFt.toLocaleString()} ft`;
    const isWarn = session.altitudeFt > 10000 && session.altitudeFt < Core.MAX_ALTITUDE_FT;
    const isCrit = session.altitudeFt <= 10000;
    els.hudAlt.classList.toggle('is-crit', isCrit);
    const altNorm = Math.max(0, Math.min(1, session.altitudeFt / Core.MAX_ALTITUDE_FT));
    const arrowTop = 38 + (1 - altNorm) * 51;
    els.altArrow.style.top = `${arrowTop.toFixed(1)}%`;
    els.altArrow.classList.toggle('is-warn', isWarn);
    els.altArrow.classList.toggle('is-crit', isCrit);
    if (!els.planeStage.classList.contains('reset-cruise') && !els.planeStage.classList.contains('crash-physics')) {
      let stageTop = 31.5 + (1 - altNorm) * 9.0;
      if (els.planeStage.classList.contains('crash')) {
        stageTop = 53.0;
      } else if (els.planeStage.classList.contains('climb')) {
        stageTop = 32.5;
      } else if (els.planeStage.classList.contains('descend')) {
        stageTop = Math.min(36.0, stageTop + 1.5);
      } else if (els.planeStage.classList.contains('waiting-descend')) {
        stageTop = Math.min(36.0, stageTop + 1.5);
      }
      els.planeStage.style.top = `${stageTop.toFixed(1)}%`;
    }
  }

  function clearFlightMotionClasses() {
    if (speedLinesLayer) speedLinesLayer.classList.remove('is-descending', 'is-wait-descend', 'is-climbing');
    if (tensionVignette) tensionVignette.classList.remove('is-wait-tense', 'is-crit-tense');
    if (els.timerWrap) els.timerWrap.classList.remove('is-urgent');
    if (els.altitudeWrap) els.altitudeWrap.classList.remove('is-danger');
    if (els.planeTurbulence) els.planeTurbulence.classList.remove('is-tremor', 'is-turbulent');
  }

  function stopCrashSequence() {
    if (crashRafId) {
      cancelAnimationFrame(crashRafId);
      crashRafId = 0;
    }
    if (els.gameFrame) els.gameFrame.classList.remove('is-impact-shake');
    if (els.crashCanvas) {
      const ctx = els.crashCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, els.crashCanvas.width, els.crashCanvas.height);
      els.crashCanvas.classList.add('hidden');
    }
    if (els.planeStage) {
      els.planeStage.classList.remove('crash-physics', 'crash');
      els.planeStage.style.left = '';
      els.planeStage.style.transform = '';
      els.planeStage.style.opacity = '';
    }
  }

  function triggerCrashSequence() {
    stopCrashSequence();
    AudioMgr.playSfx('crash');
    turboBoost = 0;
    descendFactor = 1.65;
    clearFlightMotionClasses();
    if (speedLinesLayer) speedLinesLayer.classList.add('is-descending');
    if (tensionVignette) tensionVignette.classList.add('is-crit-tense');
    if (els.altitudeWrap) els.altitudeWrap.classList.add('is-danger');
    if (els.planeTurbulence) els.planeTurbulence.classList.add('is-turbulent');
    els.planeStage.classList.remove('waiting-descend', 'climb', 'recovering', 'turbo', 'descend');
    showInlineStatus(POPUPS.critical);

    const canvas = els.crashCanvas;
    const frame = els.gameFrame;
    if (!canvas || !frame) {
      const rem = Math.max(0, Core.TOTAL_DISTANCE_KM - session.distanceKm);
      outcomeTimeout = setTimeout(() => {
        showOutcomePopup('failed', [`${session.distanceKm} km`, `${rem} km`, `${session.correctCount} / 10`], 'retry');
      }, 1200);
      return;
    }

    const rect = frame.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(560, Math.round(rect.height));
    canvas.width = w;
    canvas.height = h;
    canvas.classList.remove('hidden');
    const ctx = canvas.getContext('2d');

    const startY = parseFloat(els.planeStage.style.top) || 33.5;
    const phys = {
      xPct: 39.5,
      yPct: startY,
      vx: 14,
      vy: 14,
      gravity: 96,
      angle: 14,
      scale: 0.96,
      opacity: 1,
      impacted: false,
      impactAt: 0,
      popupShown: false,
      shockR: 0,
      shockAlpha: 0
    };
    const particles = [];

    els.planeStage.classList.add('crash-physics');
    const spawnTrail = (px, py) => {
      for (let i = 0; i < 2; i++) {
        particles.push({
          kind: Math.random() < 0.35 ? 'spark' : 'smoke',
          x: px + (Math.random() - 0.5) * 14,
          y: py + (Math.random() - 0.5) * 12,
          vx: -30 - Math.random() * 65,
          vy: -35 - Math.random() * 50,
          r: Math.random() * 9 + 6,
          grow: 16,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          g: 15
        });
      }
    };
    const spawnExplosion = (ix, iy) => {
      phys.shockR = 12;
      phys.shockAlpha = 1;
      for (let i = 0; i < 20; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 145;
        particles.push({
          kind: 'fire',
          x: ix + (Math.random() - 0.5) * 26,
          y: iy + (Math.random() - 0.5) * 16,
          vx: Math.cos(ang) * spd * 0.9,
          vy: Math.sin(ang) * spd * 0.7 - 55,
          r: 16 + Math.random() * 24,
          grow: 38,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.4,
          g: -38
        });
      }
      for (let i = 0; i < 30; i++) {
        const ang = -Math.PI + Math.random() * Math.PI;
        const spd = 90 + Math.random() * 240;
        particles.push({
          kind: 'spark',
          x: ix + (Math.random() - 0.5) * 20,
          y: iy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          r: 2.5 + Math.random() * 4,
          grow: -2,
          life: 0,
          maxLife: 0.6 + Math.random() * 0.5,
          g: 320
        });
      }
      for (let i = 0; i < 22; i++) {
        particles.push({
          kind: 'smoke',
          x: ix + (Math.random() - 0.5) * 44,
          y: iy + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 65,
          vy: -45 - Math.random() * 95,
          r: 18 + Math.random() * 24,
          grow: 26,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.6,
          g: -22
        });
      }
    };

    let prevTs = 0;
    const step = (ts) => {
      if (activeScreen !== 'game') {
        stopCrashSequence();
        return;
      }
      const dt = prevTs ? Math.min(0.04, (ts - prevTs) / 1000) : 0.016;
      prevTs = ts;

      if (!phys.impacted) {
        phys.vy += phys.gravity * dt;
        phys.xPct += phys.vx * dt;
        phys.yPct += phys.vy * dt;
        phys.angle = Math.min(68, phys.angle + 115 * dt);
        phys.scale = Math.max(0.86, phys.scale - 0.14 * dt);

        els.planeStage.style.left = `${phys.xPct.toFixed(2)}%`;
        els.planeStage.style.top = `${phys.yPct.toFixed(2)}%`;
        els.planeStage.style.transform = `translate(-50%, -50%) rotate(${phys.angle.toFixed(1)}deg) scale(${phys.scale.toFixed(3)})`;

        const tailX = (phys.xPct - 14) / 100 * w;
        const tailY = (phys.yPct - 4) / 100 * h;
        spawnTrail(tailX, tailY);

        if (phys.yPct >= 54.0) {
          phys.impacted = true;
          phys.impactAt = ts;
          AudioMgr.playExplosion();
          frame.classList.add('is-impact-shake');
          spawnExplosion((phys.xPct + 8) / 100 * w, 0.56 * h);
        }
      } else {
        phys.opacity = Math.max(0, phys.opacity - dt * 5.5);
        els.planeStage.style.opacity = phys.opacity.toFixed(2);
        phys.yPct += 10 * dt;
        els.planeStage.style.top = `${phys.yPct.toFixed(2)}%`;
      }

      ctx.clearRect(0, 0, w, h);
      if (phys.shockAlpha > 0) {
        phys.shockR += 480 * dt;
        phys.shockAlpha = Math.max(0, phys.shockAlpha - dt * 2.1);
        const sx = (phys.xPct + 8) / 100 * w;
        const sy = 0.56 * h;
        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, phys.shockR * 0.65);
        grad.addColorStop(0, `rgba(255, 251, 235, ${phys.shockAlpha * 0.9})`);
        grad.addColorStop(0.4, `rgba(251, 146, 60, ${phys.shockAlpha * 0.55})`);
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, phys.shockR * 0.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(254, 215, 170, ${phys.shockAlpha * 0.75})`;
        ctx.lineWidth = Math.max(1.5, 6 * phys.shockAlpha);
        ctx.beginPath();
        ctx.arc(sx, sy, phys.shockR, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const t = p.life / p.maxLife;
        p.vy += p.g * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const rad = Math.max(1, p.r + p.grow * p.life);
        const alpha = 1 - t;

        if (p.kind === 'fire') {
          const g = ctx.createRadialGradient(p.x, p.y, rad * 0.1, p.x, p.y, rad);
          g.addColorStop(0, `rgba(254, 249, 195, ${alpha})`);
          g.addColorStop(0.45, `rgba(249, 115, 22, ${alpha * 0.9})`);
          g.addColorStop(1, `rgba(185, 28, 28, 0)`);
          ctx.fillStyle = g;
        } else if (p.kind === 'spark') {
          ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
        } else {
          ctx.fillStyle = `rgba(51, 65, 85, ${alpha * 0.58})`;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      if (phys.impacted && !phys.popupShown && ts - phys.impactAt >= 1050) {
        phys.popupShown = true;
        const rem = Math.max(0, Core.TOTAL_DISTANCE_KM - session.distanceKm);
        showOutcomePopup('failed', [`${session.distanceKm} km`, `${rem} km`, `${session.correctCount} / 10`], 'retry');
      }

      if (phys.popupShown && particles.length === 0 && phys.shockAlpha <= 0) {
        stopCrashSequence();
        return;
      }
      crashRafId = requestAnimationFrame(step);
    };
    crashRafId = requestAnimationFrame(step);
  }

  function clearSuspense() {
    suspenseTimers.forEach((id) => clearTimeout(id));
    suspenseTimers = [];
    AudioMgr.stopSuspense();
    if (els.suspenseOverlay) els.suspenseOverlay.classList.add('hidden');
    els.planeStage.classList.remove('reset-cruise');
    [els.btnOptA, els.btnOptB].forEach((b) => { if (b) b.classList.remove('is-pending'); });
  }

  function renderQuestion() {
    const q = Core.getCurrentQuestion(session);
    if (!q) return;
    clearSuspense();
    stopCrashSequence();
    els.planeStage.classList.remove('climb', 'recovering', 'descend', 'turbo', 'waiting-descend', 'crash');
    if (els.altArrow) els.altArrow.classList.remove('is-recovering');
    clearFlightMotionClasses();
    const isLowAlt = session.altitudeFt < Core.MAX_ALTITUDE_FT;
    descendFactor = isLowAlt ? 0.35 : 0;
    if (isLowAlt) {
      if (tensionVignette) tensionVignette.classList.add('is-wait-tense');
      if (els.altitudeWrap) els.altitudeWrap.classList.add('is-danger');
      if (els.planeTurbulence) els.planeTurbulence.classList.add('is-tremor');
    }
    els.popupOverlay.classList.add('hidden');
    if (els.kmFloat) els.kmFloat.classList.add('hidden');
    if (els.statusBadgeImg) els.statusBadgeImg.classList.add('hidden');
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

  function cancelTakeoff() {
    clearTimeout(takeoffFallbackTimer);
    clearTimeout(takeoffFadeTimer);
    takeoffActive = false;
    if (els.takeoffVideo) {
      try {
        els.takeoffVideo.pause();
        els.takeoffVideo.currentTime = 0;
      } catch (e) {}
    }
    if (screens.takeoff) screens.takeoff.classList.remove('active', 'fading-out');
  }

  function completeTakeoffToGame() {
    if (!takeoffActive) return;
    clearTimeout(takeoffFallbackTimer);
    takeoffActive = false;
    startFlight();
    if (screens.takeoff) {
      screens.takeoff.classList.add('active');
      void screens.takeoff.offsetWidth;
      screens.takeoff.classList.add('fading-out');
      takeoffFadeTimer = setTimeout(() => {
        if (screens.takeoff) screens.takeoff.classList.remove('active', 'fading-out');
      }, 460);
    }
  }

  function startTakeoffSequence() {
    if (takeoffActive) return;
    cancelTakeoff();
    if (!els.takeoffVideo) {
      startFlight();
      return;
    }
    takeoffActive = true;
    showScreen('takeoff');
    els.takeoffVideo.muted = !!AudioMgr.muted;
    try { els.takeoffVideo.currentTime = 0; } catch (e) {}
    takeoffFallbackTimer = setTimeout(completeTakeoffToGame, 8000);
    const playPromise = els.takeoffVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        els.takeoffVideo.muted = true;
        const retry = els.takeoffVideo.play();
        if (retry && typeof retry.catch === 'function') {
          retry.catch(completeTakeoffToGame);
        }
      });
    }
  }

  function spawnRandomCloud(c, index, yStart, xStart) {
    let idx = Math.floor(Math.random() * CLOUD_ASSETS.length);
    if (idx === c.lastAssetIdx) idx = (idx + 1) % CLOUD_ASSETS.length;
    c.lastAssetIdx = idx;
    c.el.src = CLOUD_ASSETS[idx];
    const widthPct = 26 + Math.floor(Math.random() * 14);
    const opacity = 0.78 + Math.random() * 0.16;
    c.el.style.width = `${widthPct}%`;
    c.el.style.opacity = opacity.toFixed(2);
    c.baseSpeed = 14 + Math.random() * 10;
    c.vSpeed = 18 + Math.random() * 10;
    const laneTops = [16, 29, 41];
    c.yPct = yStart !== undefined ? yStart : (laneTops[index % 3] + (Math.random() * 6 - 3));
    c.xPct = xStart !== undefined ? xStart : 108 + Math.random() * 18;
    c.el.style.left = `${c.xPct.toFixed(2)}%`;
    c.el.style.top = `${c.yPct.toFixed(2)}%`;
  }

  function resetClouds() {
    cloudStates.forEach((c, i) => {
      c.cooldownSec = i === 2 ? 1.2 + Math.random() * 1.4 : 0;
      const startX = i === 0 ? 12 + Math.random() * 20 : i === 1 ? 66 + Math.random() * 20 : 114;
      spawnRandomCloud(c, i, cloudBaseTops[i % 3], startX);
      c.el.style.display = c.cooldownSec > 0 ? 'none' : '';
      c.el.style.transform = '';
    });
    windStates.forEach((w) => {
      w.yPct = w.baseTop;
      w.el.style.top = `${w.yPct}%`;
    });
  }

  function startFlight() {
    clearTimeout(outcomeTimeout);
    clearSuspense();
    stopCrashSequence();
    visualSpeedMult = 1;
    turboBoost = 0;
    descendFactor = 0;
    resetClouds();
    clearFlightMotionClasses();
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
      els.starEmblem.classList.remove('hidden', 'is-greyed');
    } else {
      els.starBgImg.src = '../jet-set-go-assets/jsg-page-6-star-earned/jsg-page-6-2-star-already-earned-page-bg.webp';
      els.starEmblem.classList.remove('hidden');
      els.starEmblem.classList.add('is-greyed');
    }
    showScreen('star');
  }

  function showOutcomePopup(mode, slots, ctaMode) {
    const map = { complete: POPUPS.complete, failed: POPUPS.failed, timeout: POPUPS.timeout };
    els.popupImg.src = map[mode] || POPUPS.complete;
    els.popupOverlay.className = `popup-overlay ${mode === 'timeout' ? 'is-timeout' : `is-fullscreen is-${mode}`}`;
    const slotEls = [els.popupSlot1, els.popupSlot2, els.popupSlot3];
    slotEls.forEach((el, idx) => {
      if (!el) return;
      if (slots && slots[idx] !== undefined) {
        el.textContent = slots[idx];
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });
    els.btnPopupAction.classList.remove('hidden');
    els.popupCtaImg.src = ctaMode === 'retry'
      ? '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-retry-button.webp'
      : '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-continue-button.webp';
    els.btnPopupAction.onclick = ctaMode === 'retry' ? startFlight : showStarScreen;
  }

  function showInlineStatus(imgPath) {
    if (!els.statusBadgeImg) return;
    els.statusBadgeImg.src = imgPath;
    els.statusBadgeImg.classList.remove('hidden');
  }

  function showSuspenseStep(num) {
    if (!els.suspenseCount) return;
    els.suspenseCount.textContent = String(num);
    els.suspenseCount.classList.remove('is-pop');
    void els.suspenseCount.offsetWidth;
    els.suspenseCount.classList.add('is-pop');
  }

  function revealAnswerOutcome(choiceKey, res) {
    clearSuspense();
    updateFlightHud();

    if (res.correct) {
      AudioMgr.playSfx('correct');
      descendFactor = 0;
      clearFlightMotionClasses();
      if (speedLinesLayer) speedLinesLayer.classList.add('is-climbing');
      turboBoost = res.recovered ? 2.0 : 3.2;
      els.planeStage.classList.remove('waiting-descend', 'descend', 'crash');
      if (res.recovered) {
        els.planeStage.classList.add('climb', 'recovering');
        if (els.altArrow) els.altArrow.classList.add('is-recovering');
      } else {
        els.planeStage.classList.add('climb', 'turbo');
      }
      updateFlightHud();
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-correct');
      const bdg = chosenBtn.querySelector('.opt-badge');
      if (bdg) { bdg.textContent = '✓'; bdg.classList.remove('hidden'); }
      if (els.kmFloat) {
        els.kmFloat.textContent = `+ ${Math.round(Core.TOTAL_DISTANCE_KM / session.questions.length)} km`;
        els.kmFloat.classList.remove('hidden');
      }
      showInlineStatus(res.recovered ? POPUPS.recovered : POPUPS.correct);
      clearTimeout(outcomeTimeout);
      outcomeTimeout = setTimeout(() => {
        const adv = Core.nextQuestion(session);
        if (adv.finished) {
          showOutcomePopup('complete', [`${Core.TOTAL_DISTANCE_KM} km`, `${session.correctCount} / 10`], 'continue');
        } else {
          renderQuestion();
        }
      }, res.recovered ? 3400 : 2650);
    } else if (res.crashed) {
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      const rightBtn = res.correctAnswer === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-wrong');
      const bdg = chosenBtn.querySelector('.opt-badge');
      if (bdg) { bdg.textContent = '✕'; bdg.classList.remove('hidden'); }
      if (rightBtn && rightBtn !== chosenBtn) {
        rightBtn.classList.add('is-correct');
        const rBdg = rightBtn.querySelector('.opt-badge');
        if (rBdg) { rBdg.textContent = '✓'; rBdg.classList.remove('hidden'); }
      }
      triggerCrashSequence();
    } else {
      AudioMgr.playSfx('wrong');
      turboBoost = 0;
      descendFactor = 1;
      clearFlightMotionClasses();
      if (speedLinesLayer) speedLinesLayer.classList.add('is-descending');
      if (tensionVignette) tensionVignette.classList.add('is-crit-tense');
      if (els.altitudeWrap) els.altitudeWrap.classList.add('is-danger');
      if (els.planeTurbulence) els.planeTurbulence.classList.add('is-turbulent');
      els.planeStage.classList.remove('waiting-descend', 'climb', 'recovering', 'turbo');
      els.planeStage.classList.add('descend');
      updateFlightHud();
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      const rightBtn = res.correctAnswer === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-wrong');
      const wBdg = chosenBtn.querySelector('.opt-badge');
      if (wBdg) { wBdg.textContent = '✕'; wBdg.classList.remove('hidden'); }
      rightBtn.classList.add('is-correct');
      const rBdg = rightBtn.querySelector('.opt-badge');
      if (rBdg) { rBdg.textContent = '✓'; rBdg.classList.remove('hidden'); }
      showInlineStatus(res.critical ? POPUPS.critical : POPUPS.wrong);
      clearTimeout(outcomeTimeout);
      outcomeTimeout = setTimeout(() => {
        const adv = Core.nextQuestion(session);
        if (adv.finished) {
          showOutcomePopup('complete', [`${Core.TOTAL_DISTANCE_KM} km`, `${session.correctCount} / 10`], 'continue');
        } else {
          renderQuestion();
        }
      }, 2300);
    }
  }

  function handleAnswer(choiceKey) {
    if (!session || session.status !== 'playing' || session.awaitingNext || suspenseTimers.length) return;
    const res = Core.submitAnswer(session, choiceKey);
    if (!res.valid) return;
    els.btnOptA.disabled = true;
    els.btnOptB.disabled = true;

    const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
    if (chosenBtn) chosenBtn.classList.add('is-pending');

    // Return flight smoothly to start cruise position (3 o'clock, 0deg) during 3-2-1 suspense
    clearFlightMotionClasses();
    descendFactor = 0;
    turboBoost = 0;
    els.planeStage.classList.remove('waiting-descend', 'descend', 'climb', 'recovering', 'turbo', 'crash');
    els.planeStage.classList.add('reset-cruise');
    els.planeStage.style.top = '31.5%';

    AudioMgr.playSuspense();
    if (els.suspenseOverlay) {
      els.suspenseOverlay.classList.remove('hidden');
      showSuspenseStep(3);
      suspenseTimers.push(setTimeout(() => showSuspenseStep(2), 800));
      suspenseTimers.push(setTimeout(() => showSuspenseStep(1), 1600));
      suspenseTimers.push(setTimeout(() => revealAnswerOutcome(choiceKey, res), 2400));
    } else {
      revealAnswerOutcome(choiceKey, res);
    }
  }

  function updateClouds(dt) {
    const correctCount = session ? session.correctCount : 0;
    if (turboBoost > 0) turboBoost = Math.max(0, turboBoost - dt * 2.8);
    const isClimbing = els.planeStage && els.planeStage.classList.contains('climb');
    const cruiseMult = 1 + correctCount * 1.15 + turboBoost;
    const descendBoost = descendFactor > 0 ? (descendFactor >= 1 ? 2.4 : 1.35) : 0;
    const targetMult = descendFactor > 0 ? Math.max(cruiseMult, 1.4) + descendBoost : cruiseMult;
    visualSpeedMult += (targetMult - visualSpeedMult) * Math.min(1, dt * 6);

    cloudStates.forEach((c, idx) => {
      if (c.cooldownSec > 0) {
        c.cooldownSec -= dt;
        if (c.cooldownSec <= 0) {
          c.cooldownSec = 0;
          c.el.style.display = '';
        } else {
          return;
        }
      }

      c.xPct -= c.baseSpeed * visualSpeedMult * dt;
      if (descendFactor > 0) {
        c.yPct -= c.vSpeed * (descendFactor * 2.15) * dt;
      } else if (isClimbing) {
        c.yPct += c.vSpeed * 0.85 * dt;
      }

      // Respawn naturally with 2 or 3 visible clouds rotating across all 8 cloud shapes
      if (c.xPct < -45) {
        if (idx === 2 && Math.random() < 0.45) {
          c.cooldownSec = 0.8 + Math.random() * 1.6;
          c.el.style.display = 'none';
        }
        spawnRandomCloud(c, idx, undefined, 108 + Math.random() * 16);
      } else if (descendFactor > 0 && c.yPct < -22) {
        spawnRandomCloud(c, idx, 56, 20 + Math.random() * 82);
      } else if (isClimbing && c.yPct > 56) {
        spawnRandomCloud(c, idx, -22, 22 + Math.random() * 82);
      } else {
        c.el.style.left = `${c.xPct.toFixed(2)}%`;
        c.el.style.top = `${c.yPct.toFixed(2)}%`;
      }
    });

    if (speedLinesLayer) {
      const windOpacity = descendFactor >= 1
        ? 0.94
        : descendFactor > 0
          ? 0.65
          : Math.min(0.92, 0.22 + correctCount * 0.08 + turboBoost * 0.16);
      speedLinesLayer.style.opacity = windOpacity.toFixed(2);
    }
    const streakMult = descendFactor > 0 ? visualSpeedMult * 1.45 : visualSpeedMult;
    windStates.forEach((w) => {
      w.xPct -= w.baseSpeed * streakMult * dt;
      if (w.xPct < -42) w.xPct = 112;
      if (descendFactor > 0) {
        w.yPct -= 62 * descendFactor * dt;
        if (w.yPct < -12) w.yPct = 108;
      } else if (isClimbing) {
        w.yPct += 26 * dt;
        if (w.yPct > 108) w.yPct = -12;
      }
      w.el.style.left = `${w.xPct.toFixed(2)}%`;
      w.el.style.top = `${w.yPct.toFixed(2)}%`;
    });
  }

  function tickLoop(ts) {
    const popupHidden = !els.popupOverlay || els.popupOverlay.classList.contains('hidden');
    if (activeScreen !== 'game' || !session || (session.status !== 'playing' && !(session.status === 'crashed' && popupHidden))) {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    updateClouds(dt);
    if (!session.awaitingNext) {
      const tRes = Core.tickTimer(session, dt);
      const elapsed = Core.QUESTION_TIME_LIMIT - session.timeLeft;
      const shouldWaitDescend = elapsed >= 2.0 && !tRes.expired;
      const isUrgentWait = session.timeLeft <= 6.0 && !tRes.expired;
      const isLowAlt = session.altitudeFt < Core.MAX_ALTITUDE_FT;

      if (shouldWaitDescend !== els.planeStage.classList.contains('waiting-descend')) {
        els.planeStage.classList.toggle('waiting-descend', shouldWaitDescend);
      }
      if (speedLinesLayer) {
        speedLinesLayer.classList.toggle('is-wait-descend', shouldWaitDescend && !isUrgentWait);
        speedLinesLayer.classList.toggle('is-descending', isUrgentWait);
      }
      if (tensionVignette) {
        tensionVignette.classList.toggle('is-crit-tense', isUrgentWait);
        tensionVignette.classList.toggle('is-wait-tense', !isUrgentWait && (shouldWaitDescend || isLowAlt));
      }
      if (els.timerWrap) els.timerWrap.classList.toggle('is-urgent', isUrgentWait);
      if (els.altitudeWrap) els.altitudeWrap.classList.toggle('is-danger', isLowAlt || isUrgentWait);
      if (els.planeTurbulence) {
        els.planeTurbulence.classList.toggle('is-turbulent', isUrgentWait);
        els.planeTurbulence.classList.toggle('is-tremor', !isUrgentWait && (shouldWaitDescend || isLowAlt));
      }
      if (!tRes.expired) {
        descendFactor = isUrgentWait ? 0.95 : shouldWaitDescend ? 0.68 : isLowAlt ? 0.35 : 0;
      }
      updateFlightHud();
      if (tRes.expired) {
        els.btnOptA.disabled = true;
        els.btnOptB.disabled = true;
        els.planeStage.classList.remove('waiting-descend', 'climb', 'recovering', 'turbo');
        clearFlightMotionClasses();
        if (tRes.crashed) {
          triggerCrashSequence();
        } else {
          AudioMgr.playSfx('timeout');
          turboBoost = 0;
          descendFactor = 1;
          if (speedLinesLayer) speedLinesLayer.classList.add('is-descending');
          if (tensionVignette) tensionVignette.classList.add('is-crit-tense');
          if (els.altitudeWrap) els.altitudeWrap.classList.add('is-danger');
          if (els.planeTurbulence) els.planeTurbulence.classList.add('is-turbulent');
          els.planeStage.classList.add('descend');
          updateFlightHud();
          showOutcomePopup('timeout', [`${session.distanceKm} km`, `${session.correctCount} / 10`], 'retry');
        }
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
  if (els.takeoffVideo) {
    els.takeoffVideo.addEventListener('ended', completeTakeoffToGame);
    els.takeoffVideo.addEventListener('error', completeTakeoffToGame);
  }
  els.btnBeginFlight.addEventListener('click', startTakeoffSequence);
  els.btnOptA.addEventListener('click', () => handleAnswer('A'));
  els.btnOptB.addEventListener('click', () => handleAnswer('B'));
  els.btnPlayAgain.addEventListener('click', () => showScreen('home'));

  els.btnMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
    if (els.takeoffVideo) els.takeoffVideo.muted = !!AudioMgr.muted;
  });
  els.btnClose.addEventListener('click', () => {
    clearTimeout(outcomeTimeout);
    clearSuspense();
    stopCrashSequence();
    cancelAnimationFrame(rafId);
    cancelTakeoff();
    if (activeScreen === 'game' || activeScreen === 'star' || activeScreen === 'takeoff') showScreen('home');
    else if (activeScreen === 'home' || activeScreen === 'demo') showScreen('title');
    else {
      const fromParam = new URLSearchParams(window.location.search).get('from') || 'rc-games';
      window.location.href = '../../index.html?view=' + encodeURIComponent(fromParam);
    }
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
