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
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-3-demo.webp?v=4',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-4-demo.webp?v=3',
    '../jet-set-go-assets/jsg-page-2-demo/jsg-page-2-5-demo.webp?v=3',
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
    fpFrom: document.getElementById('fp-from'),
    fpTo: document.getElementById('fp-to'),
    fpDist: document.getElementById('fp-dist'),
    journeyFrom: document.getElementById('journey-from'),
    journeyTo: document.getElementById('journey-to'),
    planeStage: document.getElementById('plane-stage'),
    planeTurbulence: document.getElementById('plane-turbulence'),
    jetSprite: document.getElementById('jet-sprite'),
    gameFrame: document.getElementById('game-frame'),
    crashBgCanvas: document.getElementById('crash-bg-canvas'),
    crashCanvas: document.getElementById('crash-fx-canvas'),
    statusBadgeImg: document.getElementById('status-badge-img'),
    suspenseOverlay: document.getElementById('suspense-overlay'),
    suspenseCount: document.getElementById('suspense-count'),
    questionDock: document.querySelector('.question-dock'),
    qDrainFill: document.getElementById('q-drain-fill'),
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
    baseSpeed: [24, 32, 28][i % 3],
    vSpeed: [24, 32, 28][i % 3],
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
    baseSpeed: [68, 86, 74, 96, 80, 90, 72][i % 7]
  }));
  let visualSpeedMult = 1;
  let turboBoost = 0;
  let takeoffActive = false;
  let takeoffFallbackTimer = 0;
  let takeoffFadeTimer = 0;
  let suspenseTimers = [];
  let readingTimers = [];
  let optionsUnlocked = false;
  let readElapsed = 0;
  let checkActive = false;
  let checkTimeLeft = 0;
  let transitionTimer = 0;
  let crashRafId = 0;
  let popupReqId = 0;
  let statusReqId = 0;
  let starReqId = 0;
  let activeRoute = Core.createRandomRoute();
  const preloadedImages = [];

  function applyRouteToUi(route) {
    const r = route || Core.ROUTE;
    const setCard = (el, code, name) => {
      if (!el) return;
      const strong = el.querySelector('strong');
      const span = el.querySelector('span');
      if (strong) strong.textContent = code;
      if (span) span.textContent = name;
    };
    setCard(els.fpFrom, r.fromCode, r.fromCity);
    setCard(els.fpTo, r.toCode, r.toCity);
    if (els.journeyFrom) {
      const s = els.journeyFrom.querySelector('strong');
      if (s) s.textContent = r.fromCode;
    }
    if (els.journeyTo) {
      const s = els.journeyTo.querySelector('strong');
      if (s) s.textContent = r.toCode;
    }
    if (els.fpDist) els.fpDist.textContent = `${r.totalKm.toLocaleString()} km`;
  }

  function computeFitFontPx(el, minPx, maxPx) {
    if (!el || !el.clientWidth || !el.clientHeight) return maxPx;
    const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
    const padX = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
    const padY = cs ? (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) : 0;
    const availW = Math.max(20, el.clientWidth - padX);
    const availH = Math.max(16, el.clientHeight - padY);
    const range = document.createRange ? document.createRange() : null;
    let lo = minPx;
    let hi = maxPx;
    let best = minPx;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) * 0.5;
      el.style.fontSize = `${mid.toFixed(1)}px`;
      let fits = el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1;
      if (fits && range) {
        range.selectNodeContents(el);
        const tr = range.getBoundingClientRect();
        if (tr.width > availW - 2 || tr.height > availH - 2) fits = false;
      }
      if (fits) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    el.style.fontSize = `${best.toFixed(1)}px`;
    return best;
  }

  function fitCardTexts() {
    if (!els.gameFrame) return;
    const fw = els.gameFrame.clientWidth || 380;
    if (els.qText) {
      computeFitFontPx(els.qText, fw * 0.040, fw * 0.095);
    }
    if (els.textOptA && els.textOptB) {
      const fA = computeFitFontPx(els.textOptA, fw * 0.036, fw * 0.072);
      const fB = computeFitFontPx(els.textOptB, fw * 0.036, fw * 0.072);
      const shared = Math.min(fA, fB);
      els.textOptA.style.fontSize = `${shared.toFixed(1)}px`;
      els.textOptB.style.fontSize = `${shared.toFixed(1)}px`;
    }
  }

  const flightPhys = {
    xPct: 46,
    yPct: 40,
    vx: 0,
    vy: 0,
    pitch: 0,
    pitchVel: 0,
    targetPitch: 0,
    targetY: 40,
    targetX: 46,
    airspeed: 1.0,
    targetSpeed: 1.0,
    scale: 0.94,
    targetScale: 0.94,
    mode: 'cruise',
    turbAmp: 0.25,
    time: 0,
    crashAngle: 0,
    crashSpeed: 0
  };

  function resetFlightPhysics() {
    flightPhys.xPct = 46;
    flightPhys.yPct = 40;
    flightPhys.vx = 0;
    flightPhys.vy = 0;
    flightPhys.pitch = 0;
    flightPhys.pitchVel = 0;
    flightPhys.targetPitch = -1.5;
    flightPhys.targetY = 40;
    flightPhys.targetX = 46;
    flightPhys.airspeed = 1.0;
    flightPhys.targetSpeed = 1.0;
    flightPhys.scale = 0.94;
    flightPhys.targetScale = 0.94;
    flightPhys.mode = 'cruise';
    flightPhys.crashAngle = 0;
    flightPhys.crashSpeed = 0;
    flightPhys.turbAmp = 0.25;
    flightPhys.time = 0;
  }

  function waitForImageReady(imgEl, maxWaitMs = 2500) {
    return new Promise((resolve) => {
      if (!imgEl || !imgEl.getAttribute('src')) { resolve(); return; }
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      const timer = setTimeout(finish, maxWaitMs);
      const tryDecode = () => {
        if (typeof imgEl.decode === 'function') {
          imgEl.decode().then(() => { clearTimeout(timer); finish(); }).catch(() => { clearTimeout(timer); finish(); });
        } else {
          clearTimeout(timer);
          finish();
        }
      };
      if (imgEl.complete && imgEl.naturalWidth > 0) {
        tryDecode();
      } else {
        imgEl.addEventListener('load', tryDecode, { once: true });
        imgEl.addEventListener('error', () => { clearTimeout(timer); finish(); }, { once: true });
      }
    });
  }

  function whenImagesReady(imgEls, maxWaitMs = 2500) {
    return Promise.all((imgEls || []).map((el) => waitForImageReady(el, maxWaitMs)));
  }

  AudioMgr.setMuted(!!saveData.muted);
  els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';

  function showScreen(name, opts) {
    activeScreen = name;
    if (name === 'home') {
      activeRoute = Core.createRandomRoute();
      applyRouteToUi(activeRoute);
    }
    Object.keys(screens).forEach((k) => {
      if (!screens[k]) return;
      screens[k].classList.remove('fading-out');
      screens[k].classList.toggle('active', k === name);
    });
    if (els.globalCorners) els.globalCorners.classList.toggle('in-game', name === 'game');
    if (name === 'takeoff') {
      if (typeof AudioMgr.holdForTakeoff === 'function') {
        AudioMgr.holdForTakeoff(380);
      } else {
        AudioMgr.fadeOutBgm(420);
      }
    } else if (name === 'game') {
      const fadeMs = opts && opts.fadeMs ? opts.fadeMs : 520;
      AudioMgr.playBgm('game', fadeMs);
      AudioMgr.playAmbience(fadeMs);
    } else {
      AudioMgr.stopAmbience(480);
      AudioMgr.setLowAltitudeAlert(false);
      AudioMgr.playBgm('menu', 520);
    }
  }

  function runPreloader() {
    const finishPreload = () => {
      els.preloaderCard.classList.add('hidden');
      els.btnTitleNext.classList.remove('hidden');
    };
    const configPromise = typeof Core.loadConfig === 'function'
      ? Core.loadConfig('jet-set-go-config.json?v=1').catch(() => null)
      : Promise.resolve(null);
    if (window.JetSetGoPreloader && typeof window.JetSetGoPreloader.preloadAll === 'function') {
      const mediaPromise = window.JetSetGoPreloader.preloadAll({
        manifest: Core.ASSET_MANIFEST,
        audioMgr: AudioMgr,
        videoEls: [els.takeoffVideo],
        onItem: (_item, res) => {
          if (res && res.image) preloadedImages.push(res.image);
        },
        onProgress: ({ pct }) => {
          els.preloaderPct.textContent = `${pct}%`;
          els.preloaderFill.style.width = `${pct}%`;
        }
      });
      Promise.all([mediaPromise, configPromise]).then(finishPreload);
      return;
    }
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const tick = () => {
      done += 1;
      const pct = Math.min(100, Math.round((done / imgs.length) * 100));
      els.preloaderPct.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (done >= imgs.length) configPromise.then(finishPreload);
    };
    imgs.forEach((rel) => {
      const img = new Image();
      preloadedImages.push(img);
      let settled = false;
      const fin = () => { if (!settled) { settled = true; tick(); } };
      const t = setTimeout(fin, 4000);
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => { clearTimeout(t); fin(); });
        } else {
          clearTimeout(t);
          fin();
        }
      };
      img.onerror = () => { clearTimeout(t); fin(); };
      img.src = rel.startsWith('assets/') ? '../' + rel.slice('assets/'.length) : rel;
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
    const totalKm = session.totalDistanceKm || Core.TOTAL_DISTANCE_KM;
    const pct = Math.min(100, Math.round((session.distanceKm / totalKm) * 100));
    const planeLeft = session.distanceKm <= 0 ? 9 : Math.max(9, Math.min(91, pct));
    els.journeyFill.style.width = `${pct}%`;
    els.journeyPlane.style.left = `${planeLeft}%`;
  }

  function clearFlightMotionClasses() {
    if (tensionVignette) tensionVignette.classList.remove('is-wait-tense', 'is-crit-tense');
    if (els.planeTurbulence) els.planeTurbulence.classList.remove('is-tremor', 'is-turbulent');
    if (els.planeStage) els.planeStage.classList.remove('turbo');
  }

  function stopCrashSequence() {
    if (crashRafId) {
      cancelAnimationFrame(crashRafId);
      crashRafId = 0;
    }
    flightPhys.crashAngle = 0;
    flightPhys.crashSpeed = 0;
    if (els.gameFrame) els.gameFrame.classList.remove('is-impact-shake', 'is-crashing');
    if (els.crashBgCanvas) {
      const bgCtx = els.crashBgCanvas.getContext('2d');
      if (bgCtx) bgCtx.clearRect(0, 0, els.crashBgCanvas.width, els.crashBgCanvas.height);
      els.crashBgCanvas.classList.add('hidden');
    }
    if (els.crashCanvas) {
      const ctx = els.crashCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, els.crashCanvas.width, els.crashCanvas.height);
      els.crashCanvas.classList.add('hidden');
    }
    if (els.planeStage) {
      els.planeStage.classList.remove('crash-physics', 'crash-wrecked');
      els.planeStage.style.left = '';
      els.planeStage.style.transform = '';
      els.planeStage.style.opacity = '';
    }
  }

  function drawCrashTerrain(ctx, w, h, revealT, crater) {
    ctx.clearRect(0, 0, w, h);
    if (revealT <= 0) return;
    const tClamped = Math.min(1, revealT);
    const skyEase = 1 - Math.pow(1 - tClamped, 2);
    const groundEase = Math.pow(tClamped, 1.45);
    const shiftY = (1 - groundEase) * h * 0.42;

    // Atmospheric twilight-smoke sky gradient matching the crash landscape mood
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.85);
    skyGrad.addColorStop(0, `rgba(6, 22, 54, ${(0.52 * skyEase).toFixed(3)})`);
    skyGrad.addColorStop(0.58, `rgba(14, 46, 88, ${(0.64 * skyEase).toFixed(3)})`);
    skyGrad.addColorStop(1, `rgba(38, 78, 92, ${(0.82 * skyEase).toFixed(3)})`);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Distant blue-slate mountain ridge
    const mY = h * 0.68 + shiftY;
    ctx.fillStyle = '#18365c';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, mY + h * 0.03);
    ctx.quadraticCurveTo(w * 0.22, mY - h * 0.04, w * 0.45, mY + h * 0.015);
    ctx.quadraticCurveTo(w * 0.72, mY - h * 0.055, w, mY + h * 0.01);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Mid rolling dark-green hills
    const hillY = h * 0.745 + shiftY;
    const hillGrad = ctx.createLinearGradient(0, hillY - 12, 0, h);
    hillGrad.addColorStop(0, '#2f6f1f');
    hillGrad.addColorStop(1, '#1d4912');
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, hillY + h * 0.015);
    ctx.bezierCurveTo(w * 0.3, hillY - h * 0.035, w * 0.62, hillY + h * 0.025, w, hillY - h * 0.02);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Foreground grassy meadow ground
    const landY = h * 0.815 + shiftY;
    const landGrad = ctx.createLinearGradient(0, landY, 0, h);
    landGrad.addColorStop(0, '#4d9222');
    landGrad.addColorStop(0.35, '#3b7719');
    landGrad.addColorStop(1, '#244d0e');
    ctx.fillStyle = landGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, landY + h * 0.012);
    ctx.quadraticCurveTo(w * 0.35, landY - h * 0.018, w * 0.72, landY + h * 0.008);
    ctx.quadraticCurveTo(w * 0.88, landY + h * 0.018, w, landY);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit grass highlight strip along ridge
    ctx.strokeStyle = 'rgba(132, 204, 22, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, landY + h * 0.012);
    ctx.quadraticCurveTo(w * 0.35, landY - h * 0.018, w * 0.72, landY + h * 0.008);
    ctx.quadraticCurveTo(w * 0.88, landY + h * 0.018, w, landY);
    ctx.stroke();

    // Ground scorch crater shadow behind aircraft once impacted
    if (crater && crater.active) {
      const scorch = ctx.createRadialGradient(crater.x, crater.y, 4, crater.x, crater.y, crater.r);
      scorch.addColorStop(0, `rgba(18, 12, 8, ${Math.min(0.92, crater.alpha)})`);
      scorch.addColorStop(0.55, `rgba(54, 34, 18, ${(crater.alpha * 0.75).toFixed(3)})`);
      scorch.addColorStop(1, 'rgba(42, 28, 14, 0)');
      ctx.save();
      ctx.translate(crater.x, crater.y);
      ctx.scale(1.45, 0.34);
      ctx.fillStyle = scorch;
      ctx.beginPath();
      ctx.arc(0, 0, crater.r / 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function triggerCrashSequence() {
    stopCrashSequence();
    clearReadingCountdown();
    statusReqId += 1;
    if (els.statusBadgeImg) els.statusBadgeImg.classList.add('hidden');
    AudioMgr.stopAmbience(420);
    AudioMgr.setLowAltitudeAlert(false);
    AudioMgr.playSfx('crash');
    turboBoost = 0;
    clearFlightMotionClasses();
    if (tensionVignette) tensionVignette.classList.add('is-crit-tense');
    if (els.planeTurbulence) els.planeTurbulence.classList.add('is-turbulent');

    const canvas = els.crashCanvas;
    const bgCanvas = els.crashBgCanvas;
    const frame = els.gameFrame;
    if (!canvas || !frame) {
      const totalKm = (session && session.totalDistanceKm) || Core.TOTAL_DISTANCE_KM;
      const rem = Math.max(0, totalKm - session.distanceKm);
      outcomeTimeout = setTimeout(() => {
        showOutcomePopup('failed', [`${session.distanceKm} km`, `${rem} km`, `${session.correctCount} / 10`], 'retry');
      }, 1500);
      return;
    }

    frame.classList.add('is-crashing');
    const rect = frame.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(560, Math.round(rect.height));
    canvas.width = w;
    canvas.height = h;
    canvas.classList.remove('hidden');
    const ctx = canvas.getContext('2d');

    let bgCtx = null;
    if (bgCanvas) {
      bgCanvas.width = w;
      bgCanvas.height = h;
      bgCanvas.classList.remove('hidden');
      bgCtx = bgCanvas.getContext('2d');
    }

    const spriteW = 0.92 * w;
    const spriteAspect = (els.jetSprite && els.jetSprite.naturalWidth)
      ? (els.jetSprite.naturalHeight / els.jetSprite.naturalWidth)
      : 0.34;
    const spriteH = spriteW * spriteAspect;
    const groundY = 0.875 * h;

    const getWorldPoints = (xPct, yPct, angleDeg, scaleVal) => {
      const cx = (xPct / 100) * w;
      const cy = (yPct / 100) * h;
      const rad = (angleDeg * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      const noseLX = 0.44 * spriteW;
      const noseLY = 0.06 * spriteH;
      const engLX = 0.06 * spriteW;
      const engLY = 0.21 * spriteH;
      return {
        noseX: cx + scaleVal * (noseLX * cosA - noseLY * sinA),
        noseY: cy + scaleVal * (noseLX * sinA + noseLY * cosA),
        engX: cx + scaleVal * (engLX * cosA - engLY * sinA),
        engY: cy + scaleVal * (engLX * sinA + engLY * cosA)
      };
    };

    const startX = flightPhys.xPct || 46;
    const startY = Math.min(48, flightPhys.yPct || 40);
    const startAngle = Math.max(20, flightPhys.pitch);
    const targetDiveSec = 2.0;
    const initialVy = Math.max(4.4, (flightPhys.vy || 0) + 3.8);
    const estCenterDrop = Math.max(16, 70.0 - startY);
    const diveGravity = Math.max(6.8, (2 * (estCenterDrop - initialVy * targetDiveSec)) / (targetDiveSec * targetDiveSec));
    const phys = {
      xPct: startX,
      yPct: startY,
      vx: 3.6,
      vy: initialVy,
      gravity: diveGravity,
      angle: startAngle,
      targetAngle: 64,
      scale: flightPhys.scale || 0.94,
      opacity: 1,
      elapsed: 0,
      trailAcc: 0,
      smokeAcc: 0,
      impacted: false,
      impactAt: 0,
      impactX: w * 0.58,
      impactY: groundY,
      cookOffDone: false,
      popupShown: false,
      flashAlpha: 0,
      craterHeat: 0
    };
    flightPhys.crashAngle = startAngle;
    flightPhys.crashSpeed = 4.4;
    const crater = { active: false, x: 0, y: groundY, r: 78, alpha: 0 };
    const shockwaves = [];
    const dirt = [];
    const fireballs = [];
    const sparks = [];
    const smoke = [];

    els.planeStage.classList.add('crash-physics');

    const emitDiveTrail = (ex, ey, vxPx, vyPx) => {
      // Dark oily engine smoke plume trailing behind diving jet
      smoke.push({
        x: ex + (Math.random() - 0.5) * 8,
        y: ey + (Math.random() - 0.5) * 8,
        vx: -vxPx * 0.25 + (Math.random() - 0.5) * 28,
        vy: -vyPx * 0.22 - 18 - Math.random() * 26,
        r: 9 + Math.random() * 9,
        grow: 22 + Math.random() * 14,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45,
        shade: 34 + Math.floor(Math.random() * 22),
        alphaScale: 0.52,
        wobbleSeed: Math.random() * 6.28,
        lit: true
      });
      // Sputtering engine fire licks
      if (Math.random() < 0.72) {
        fireballs.push({
          x: ex + (Math.random() - 0.5) * 6,
          y: ey + (Math.random() - 0.5) * 6,
          vx: -vxPx * 0.2 + (Math.random() - 0.5) * 20,
          vy: -vyPx * 0.2 - 8,
          r: 6 + Math.random() * 7,
          grow: 10,
          buoyancy: -25,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.14,
          seed: Math.random() * 6.28
        });
      }
    };

    const spawnFireBurst = (ix, iy, count, speedScale, sizeScale, delayVy) => {
      for (let i = 0; i < count; i++) {
        const spread = -Math.PI + Math.random() * Math.PI;
        const spd = (24 + Math.random() * 145) * speedScale;
        fireballs.push({
          x: ix + (Math.random() - 0.5) * 34 * sizeScale,
          y: iy - 4 - Math.random() * 14,
          vx: Math.cos(spread) * spd * 0.85,
          vy: Math.sin(spread) * spd * 0.78 - (52 + Math.random() * 70) * delayVy,
          r: (14 + Math.random() * 20) * sizeScale,
          grow: 32 * sizeScale,
          buoyancy: -120 - Math.random() * 70,
          life: 0,
          maxLife: 0.52 + Math.random() * 0.48,
          seed: Math.random() * 6.28
        });
      }
    };

    const spawnGroundExplosion = (ix, iy) => {
      phys.impactX = ix;
      phys.impactY = iy;
      phys.flashAlpha = 1;
      phys.craterHeat = 1;
      crater.active = true;
      crater.x = ix;
      crater.y = iy;
      crater.r = w * 0.22;
      crater.alpha = 0.95;

      // Ground-hugging dust & supersonic air wave
      shockwaves.push({
        kind: 'ground',
        x: ix,
        y: iy + 3,
        rx: 18,
        speed: w * 1.45,
        life: 0,
        maxLife: 0.58
      });
      shockwaves.push({
        kind: 'air',
        x: ix,
        y: iy - 8,
        rx: 16,
        speed: w * 1.85,
        life: 0,
        maxLife: 0.44
      });

      // Ejected brown dirt clods & dark soil fragments from the crater
      for (let i = 0; i < 38; i++) {
        const ang = -Math.PI * (0.12 + Math.random() * 0.76);
        const spd = 110 + Math.random() * 340;
        const pts = [];
        const baseR = 3 + Math.random() * 6.5;
        const sides = 5;
        for (let k = 0; k < sides; k++) {
          const a = (k / sides) * Math.PI * 2;
          const rr = baseR * (0.65 + Math.random() * 0.55);
          pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
        }
        dirt.push({
          x: ix + (Math.random() - 0.5) * 34,
          y: iy + (Math.random() - 0.5) * 8,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 50,
          g: 780,
          rot: Math.random() * 6.28,
          vRot: (Math.random() - 0.5) * 14,
          pts,
          color: Math.random() < 0.7 ? '#4a2c14' : (Math.random() < 0.5 ? '#2d1a0b' : '#475569'),
          life: 0,
          maxLife: 1.15 + Math.random() * 0.65
        });
      }

      // Primary fireball burst
      spawnFireBurst(ix, iy, 28, 1.0, 1.0, 1.0);

      // Luminous velocity-streaked sparks & burning embers
      for (let i = 0; i < 56; i++) {
        const ang = -Math.PI * (0.06 + Math.random() * 0.88);
        const spd = 150 + Math.random() * 440;
        const sx = ix + (Math.random() - 0.5) * 26;
        const sy = iy - 2;
        sparks.push({
          x: sx,
          y: sy,
          px: sx,
          py: sy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          g: 640,
          w: 1.6 + Math.random() * 2.4,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.85
        });
      }

      // Initial heavy billowing soot & dust clouds
      for (let i = 0; i < 24; i++) {
        const ang = -Math.PI * (0.1 + Math.random() * 0.8);
        const spd = 30 + Math.random() * 145;
        smoke.push({
          x: ix + (Math.random() - 0.5) * 46,
          y: iy - 4 - Math.random() * 16,
          vx: Math.cos(ang) * spd * 0.85 - 8,
          vy: Math.sin(ang) * spd * 0.75 - 45 - Math.random() * 55,
          r: 20 + Math.random() * 24,
          grow: 24 + Math.random() * 18,
          life: 0,
          maxLife: 1.65 + Math.random() * 0.95,
          shade: 26 + Math.floor(Math.random() * 26),
          alphaScale: 0.72,
          wobbleSeed: Math.random() * 6.28,
          lit: true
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
      phys.elapsed += dt;

      // Render rising green terrain behind plane (~2.0s smooth accelerating reveal before impact)
      const revealT = Math.min(1, phys.elapsed / 2.0);
      if (bgCtx) {
        drawCrashTerrain(bgCtx, w, h, revealT, crater);
      }

      if (!phys.impacted) {
        phys.vy += phys.gravity * dt;
        phys.vx *= (1 - 0.55 * dt);
        phys.xPct += phys.vx * dt;
        phys.yPct += phys.vy * dt;
        phys.angle += (phys.targetAngle - phys.angle) * Math.min(1, dt * 2.45);
        phys.scale = Math.max(0.84, phys.scale - 0.05 * dt);
        flightPhys.crashAngle = phys.angle;
        flightPhys.crashSpeed = Math.min(9.6, 4.4 + phys.elapsed * 2.6);

        const wobble = Math.sin(phys.elapsed * 20) * 1.6;
        els.planeStage.style.left = `${phys.xPct.toFixed(2)}%`;
        els.planeStage.style.top = `${phys.yPct.toFixed(2)}%`;
        els.planeStage.style.transform = `translate(-50%, -50%) rotate(${(phys.angle + wobble).toFixed(1)}deg) scale(${phys.scale.toFixed(3)})`;

        const pts = getWorldPoints(phys.xPct, phys.yPct, phys.angle + wobble, phys.scale);
        if (speedLinesLayer) {
          speedLinesLayer.style.transform = `rotate(${(phys.angle * 0.96).toFixed(2)}deg)`;
          speedLinesLayer.style.opacity = '0.96';
        }

        phys.trailAcc += dt;
        while (phys.trailAcc >= 0.022) {
          phys.trailAcc -= 0.022;
          emitDiveTrail(pts.engX, pts.engY, (phys.vx / 100) * w, (phys.vy / 100) * h);
        }

        if (pts.noseY >= groundY) {
          phys.impacted = true;
          phys.impactAt = ts;
          if (speedLinesLayer) speedLinesLayer.style.opacity = '0';
          if (els.planeTurbulence) els.planeTurbulence.classList.remove('is-turbulent', 'is-tremor');
          els.planeStage.classList.add('crash-wrecked');
          // Settle plane nose cleanly embedded into the dirt crater
          phys.angle = 29;
          els.planeStage.style.transform = `translate(-50%, -50%) rotate(29deg) scale(${phys.scale.toFixed(3)})`;

          AudioMgr.playExplosion();
          frame.classList.add('is-impact-shake');
          spawnGroundExplosion(pts.noseX, groundY);
        }
      } else {
        const sinceImpact = (ts - phys.impactAt) / 1000;
        phys.craterHeat = Math.max(0, 1 - sinceImpact / 1.7);

        // Secondary fuel-tank cook-off eruption ~170ms after impact
        if (!phys.cookOffDone && sinceImpact >= 0.17) {
          phys.cookOffDone = true;
          spawnFireBurst(phys.impactX, phys.impactY - 6, 18, 0.85, 0.9, 1.3);
        }

        // Continuous burning crater flames + billowing smoke column
        if (sinceImpact < 1.65) {
          phys.smokeAcc += dt;
          while (phys.smokeAcc >= 0.045) {
            phys.smokeAcc -= 0.045;
            smoke.push({
              x: phys.impactX + (Math.random() - 0.5) * 32,
              y: phys.impactY - 6,
              vx: -10 + (Math.random() - 0.5) * 26,
              vy: -78 - Math.random() * 58,
              r: 14 + Math.random() * 14,
              grow: 22 + Math.random() * 14,
              life: 0,
              maxLife: 1.5 + Math.random() * 0.7,
              shade: 28 + Math.floor(Math.random() * 24),
              alphaScale: 0.65,
              wobbleSeed: Math.random() * 6.28,
              lit: true
            });
            if (sinceImpact < 1.25 && Math.random() < 0.75) {
              fireballs.push({
                x: phys.impactX + (Math.random() - 0.5) * 26,
                y: phys.impactY - 4,
                vx: (Math.random() - 0.5) * 28,
                vy: -40 - Math.random() * 55,
                r: 10 + Math.random() * 12,
                grow: 14,
                buoyancy: -85,
                life: 0,
                maxLife: 0.34 + Math.random() * 0.25,
                seed: Math.random() * 6.28
              });
            }
          }
        }

        // Gently sink/obscure the grounded plane only as smoke fills & before popup fades in
        if (sinceImpact > 1.25) {
          phys.opacity = Math.max(0, 1 - (sinceImpact - 1.25) / 0.85);
          els.planeStage.style.opacity = phys.opacity.toFixed(2);
        }
      }

      ctx.clearRect(0, 0, w, h);

      // 1. Expanding ground dust ring & atmospheric shockwave
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life += dt;
        if (sw.life >= sw.maxLife) {
          shockwaves.splice(i, 1);
          continue;
        }
        const t = sw.life / sw.maxLife;
        const alpha = (1 - t) * (1 - t);
        sw.rx += sw.speed * (1 - t * 0.55) * dt;
        ctx.save();
        ctx.translate(sw.x, sw.y);
        if (sw.kind === 'ground') {
          ctx.scale(1, 0.24);
          ctx.strokeStyle = `rgba(214, 185, 140, ${(alpha * 0.65).toFixed(3)})`;
          ctx.lineWidth = Math.max(2, 22 * (1 - t));
          ctx.beginPath();
          ctx.arc(0, 0, sw.rx, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.scale(1, 0.85);
          ctx.strokeStyle = `rgba(255, 245, 220, ${(alpha * 0.42).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, 6 * (1 - t));
          ctx.beginPath();
          ctx.arc(0, 0, sw.rx, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Ballistic dirt clods & rock debris bouncing off ground
      for (let i = dirt.length - 1; i >= 0; i--) {
        const d = dirt[i];
        d.life += dt;
        if (d.life >= d.maxLife) {
          dirt.splice(i, 1);
          continue;
        }
        d.vy += d.g * dt;
        d.vx *= 0.992;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.vRot * dt;
        if (d.y > groundY + 4) {
          d.y = groundY + 4;
          d.vy *= -0.22;
          d.vx *= 0.55;
          d.vRot *= 0.4;
        }
        const a = d.life > d.maxLife * 0.7 ? 1 - (d.life - d.maxLife * 0.7) / (d.maxLife * 0.3) : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, a);
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        d.pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        });
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. Torn dirt crater lip in front of impacted nose
      if (crater.active) {
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#4a2e16';
        for (let k = -4; k <= 4; k++) {
          const mx = phys.impactX + k * 11;
          const mh = 7 + (4 - Math.abs(k)) * 1.8;
          ctx.beginPath();
          ctx.ellipse(mx, groundY + 3, 10, mh, 0, Math.PI, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Volumetric billowing charcoal smoke (with warm orange under-lighting from ground fire)
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          smoke.splice(i, 1);
          continue;
        }
        const t = s.life / s.maxLife;
        s.vx += Math.sin(phys.elapsed * 3.5 + s.wobbleSeed) * 18 * dt;
        s.vx *= 0.985;
        s.vy -= 14 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const rad = s.r + s.grow * s.life;
        const alpha = Math.min(1, s.life * 6) * (1 - Math.pow(t, 1.35)) * s.alphaScale;
        if (alpha <= 0.01) continue;

        const sg = ctx.createRadialGradient(s.x - rad * 0.15, s.y - rad * 0.2, rad * 0.12, s.x, s.y, rad);
        sg.addColorStop(0, `rgba(${s.shade}, ${s.shade + 2}, ${s.shade + 6}, ${alpha.toFixed(3)})`);
        sg.addColorStop(0.55, `rgba(${s.shade + 12}, ${s.shade + 14}, ${s.shade + 18}, ${(alpha * 0.72).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(30, 34, 42, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
        ctx.fill();

        // Warm fire under-glow on lower smoke clouds while crater burns
        if (s.lit && phys.craterHeat > 0.08 && s.y > groundY - h * 0.28) {
          const distFade = Math.max(0, 1 - (groundY - s.y) / (h * 0.28));
          const ugAlpha = alpha * phys.craterHeat * distFade * 0.65;
          if (ugAlpha > 0.015) {
            const ug = ctx.createRadialGradient(s.x, s.y + rad * 0.35, 1, s.x, s.y + rad * 0.25, rad * 0.8);
            ug.addColorStop(0, `rgba(251, 146, 60, ${ugAlpha.toFixed(3)})`);
            ug.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = ug;
            ctx.beginPath();
            ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. Additive thermal blast, fireballs & burning velocity-streaked sparks
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      if (phys.flashAlpha > 0) {
        phys.flashAlpha = Math.max(0, phys.flashAlpha - dt * 5.8);
        const fg = ctx.createRadialGradient(phys.impactX, phys.impactY - 10, 4, phys.impactX, phys.impactY - 10, w * 0.62);
        fg.addColorStop(0, `rgba(255, 253, 240, ${(phys.flashAlpha * 0.95).toFixed(3)})`);
        fg.addColorStop(0.28, `rgba(254, 215, 102, ${(phys.flashAlpha * 0.62).toFixed(3)})`);
        fg.addColorStop(0.65, `rgba(249, 115, 22, ${(phys.flashAlpha * 0.26).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
      }

      for (let i = fireballs.length - 1; i >= 0; i--) {
        const f = fireballs[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          fireballs.splice(i, 1);
          continue;
        }
        const t = f.life / f.maxLife;
        f.vx += Math.sin(phys.elapsed * 11 + f.seed) * 32 * dt;
        f.vx *= 0.96;
        f.vy += f.buoyancy * dt;
        f.vy *= 0.975;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        const rad = Math.max(2, f.r + f.grow * f.life);
        const heat = 1 - t;
        const alpha = Math.pow(heat, 0.75);

        const fg = ctx.createRadialGradient(f.x, f.y, rad * 0.08, f.x, f.y, rad);
        if (heat > 0.6) {
          fg.addColorStop(0, `rgba(255, 252, 232, ${(alpha * 0.95).toFixed(3)})`);
          fg.addColorStop(0.35, `rgba(253, 186, 56, ${(alpha * 0.85).toFixed(3)})`);
          fg.addColorStop(0.72, `rgba(239, 68, 28, ${(alpha * 0.5).toFixed(3)})`);
        } else {
          fg.addColorStop(0, `rgba(251, 146, 60, ${(alpha * 0.8).toFixed(3)})`);
          fg.addColorStop(0.45, `rgba(220, 58, 18, ${(alpha * 0.55).toFixed(3)})`);
          fg.addColorStop(0.8, `rgba(127, 29, 29, ${(alpha * 0.2).toFixed(3)})`);
        }
        fg.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        sp.px = sp.x;
        sp.py = sp.y;
        sp.vy += sp.g * dt;
        sp.vx *= 0.985;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.y >= groundY + 2) {
          sp.y = groundY + 2;
          sp.vy *= -0.35;
          sp.vx *= 0.68;
        }
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.strokeStyle = alpha > 0.5
          ? `rgba(254, 240, 138, ${alpha.toFixed(3)})`
          : `rgba(249, 115, 22, ${alpha.toFixed(3)})`;
        ctx.lineWidth = sp.w * (0.4 + 0.6 * alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.px, sp.py);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
      }

      ctx.restore();

      if (phys.impacted && !phys.popupShown && ts - phys.impactAt >= 2050) {
        phys.popupShown = true;
        const totalKm = (session && session.totalDistanceKm) || Core.TOTAL_DISTANCE_KM;
        const rem = Math.max(0, totalKm - session.distanceKm);
        showOutcomePopup('failed', [`${session.distanceKm} km`, `${rem} km`, `${session.correctCount} / 10`], 'retry');
      }

      if (phys.popupShown && smoke.length === 0 && fireballs.length === 0 && sparks.length === 0 && dirt.length === 0) {
        if (crashRafId) {
          cancelAnimationFrame(crashRafId);
          crashRafId = 0;
        }
        return;
      }
      crashRafId = requestAnimationFrame(step);
    };
    crashRafId = requestAnimationFrame(step);
  }

  function clearReadingCountdown() {
    readingTimers.forEach((id) => clearTimeout(id));
    readingTimers = [];
    readElapsed = 0;
    optionsUnlocked = false;
    if (els.qDrainFill) els.qDrainFill.classList.remove('is-draining');
    if (els.suspenseOverlay) els.suspenseOverlay.classList.add('hidden');
  }

  function startReadingCountdown() {
    clearReadingCountdown();
    if (!els.questionDock) {
      optionsUnlocked = true;
      els.btnOptA.disabled = false;
      els.btnOptB.disabled = false;
      return;
    }
    els.questionDock.classList.remove('is-phase-options', 'is-phase-standby');
    els.questionDock.classList.add('is-phase-question');
    els.btnOptA.disabled = true;
    els.btnOptB.disabled = true;

    if (els.qDrainFill) {
      els.qDrainFill.classList.remove('is-draining');
      void els.qDrainFill.offsetWidth;
      els.qDrainFill.classList.add('is-draining');
    }

    const readMs = (Core.QUESTION_READ_LIMIT || 5) * 1000;

    // After 5s reading question -> hide question to clean flight console & run 3-2-1 dimmed countdown (1s per step)
    readingTimers.push(setTimeout(() => {
      if (!session || activeScreen !== 'game') return;
      els.questionDock.classList.remove('is-phase-question');
      els.questionDock.classList.add('is-phase-standby');
      if (els.suspenseOverlay) {
        els.suspenseOverlay.classList.remove('hidden');
        showSuspenseStep(3);
      }
    }, readMs));

    readingTimers.push(setTimeout(() => {
      if (!session || activeScreen !== 'game') return;
      showSuspenseStep(2);
    }, readMs + 1000));

    readingTimers.push(setTimeout(() => {
      if (!session || activeScreen !== 'game') return;
      showSuspenseStep(1);
    }, readMs + 2000));

    readingTimers.push(setTimeout(() => {
      if (!session || activeScreen !== 'game') return;
      readingTimers = [];
      if (els.suspenseOverlay) els.suspenseOverlay.classList.add('hidden');
      AudioMgr.setLowAltitudeAlert(true);
      els.questionDock.classList.remove('is-phase-standby', 'is-phase-question');
      els.questionDock.classList.add('is-phase-options');
      optionsUnlocked = true;
      els.btnOptA.disabled = false;
      els.btnOptB.disabled = false;
      flightPhys.mode = 'descend-wait';
      updateFlightHud();
      fitCardTexts();
    }, readMs + 3000));
  }

  function clearSuspense() {
    suspenseTimers.forEach((id) => clearTimeout(id));
    suspenseTimers = [];
    checkActive = false;
    checkTimeLeft = 0;
    if (els.suspenseOverlay) {
      els.suspenseOverlay.classList.add('hidden');
    }
    [els.btnOptA, els.btnOptB].forEach((b) => { if (b) b.classList.remove('is-pending'); });
  }

  function clearQuestionTransition() {
    clearTimeout(transitionTimer);
    transitionTimer = 0;
    if (els.questionDock) els.questionDock.classList.remove('is-q-exit', 'is-q-enter');
    if (els.statusBadgeImg) els.statusBadgeImg.classList.remove('is-fading-out');
  }

  function renderQuestion(animateEnter, skipPopupSfx) {
    const q = Core.getCurrentQuestion(session);
    if (!q) return;
    clearSuspense();
    clearReadingCountdown();
    clearQuestionTransition();
    stopCrashSequence();
    const isLowAlt = session.altitudeFt < Core.MAX_ALTITUDE_FT;
    AudioMgr.setLowAltitudeAlert(isLowAlt);
    popupReqId += 1;
    statusReqId += 1;
    clearFlightMotionClasses();
    flightPhys.mode = isLowAlt ? 'wait-tense' : 'cruise';
    if (isLowAlt) {
      if (tensionVignette) tensionVignette.classList.add('is-wait-tense');
      if (els.planeTurbulence) els.planeTurbulence.classList.add('is-tremor');
    }
    els.popupOverlay.classList.add('hidden');
    if (els.statusBadgeImg) els.statusBadgeImg.classList.add('hidden');
    [els.btnOptA, els.btnOptB].forEach((b) => {
      b.classList.remove('is-correct', 'is-wrong');
      const bdg = b.querySelector('.opt-badge');
      if (bdg) bdg.classList.add('hidden');
      b.disabled = true;
    });
    els.qText.textContent = q.question;
    els.textOptA.textContent = q.A;
    els.textOptB.textContent = q.B;
    fitCardTexts();
    updateFlightHud();
    if (!skipPopupSfx) AudioMgr.playSfx('popup');
    if (animateEnter && els.questionDock) {
      void els.questionDock.offsetWidth;
      els.questionDock.classList.add('is-q-enter');
      transitionTimer = setTimeout(() => {
        if (els.questionDock) els.questionDock.classList.remove('is-q-enter');
      }, 580);
    }
    startReadingCountdown();
  }

  function scheduleQuestionAdvance(delayMs) {
    clearTimeout(outcomeTimeout);
    outcomeTimeout = setTimeout(() => {
      if (!session || activeScreen !== 'game') return;
      if (els.statusBadgeImg && !els.statusBadgeImg.classList.contains('hidden')) {
        els.statusBadgeImg.classList.add('is-fading-out');
      }
      // Smoothly return plane toward level flight while next card glides in
      if (els.planeStage) els.planeStage.classList.remove('turbo');
      flightPhys.mode = session.altitudeFt < Core.MAX_ALTITUDE_FT ? 'wait-tense' : 'cruise';

      if (els.questionDock) {
        els.questionDock.classList.remove('is-q-enter');
        els.questionDock.classList.add('is-q-exit');
      }
      clearTimeout(transitionTimer);
      transitionTimer = setTimeout(() => {
        if (!session || activeScreen !== 'game') return;
        const adv = Core.nextQuestion(session);
        if (adv.finished) {
          clearQuestionTransition();
          clearReadingCountdown();
          if (els.statusBadgeImg) els.statusBadgeImg.classList.add('hidden');
          const totalKm = (session && session.totalDistanceKm) || Core.TOTAL_DISTANCE_KM;
          showOutcomePopup('complete', [`${totalKm} km`, `${session.correctCount} / 10`], 'continue');
        } else {
          renderQuestion(true);
        }
      }, 360);
    }, delayMs);
  }

  function cancelTakeoff() {
    clearTimeout(takeoffFallbackTimer);
    clearTimeout(takeoffFadeTimer);
    takeoffActive = false;
    if (els.takeoffVideo) {
      AudioMgr.cancelFade(els.takeoffVideo);
      try {
        els.takeoffVideo.pause();
        els.takeoffVideo.currentTime = 0;
        els.takeoffVideo.volume = 1;
      } catch (e) {}
    }
    if (screens.takeoff) screens.takeoff.classList.remove('active', 'fading-out');
  }

  function completeTakeoffToGame() {
    if (!takeoffActive) return;
    clearTimeout(takeoffFallbackTimer);
    takeoffActive = false;
    if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
    startFlight(false, true);
    if (screens.takeoff) {
      screens.takeoff.classList.add('active');
      void screens.takeoff.offsetWidth;
      screens.takeoff.classList.add('fading-out');
      if (els.takeoffVideo) {
        els.takeoffVideo.muted = true;
        AudioMgr.fadeVolume(els.takeoffVideo, 0, 720, () => {
          try {
            els.takeoffVideo.pause();
            els.takeoffVideo.currentTime = 0;
            els.takeoffVideo.volume = 1;
          } catch (e) {}
        });
      }
      takeoffFadeTimer = setTimeout(() => {
        if (screens.takeoff) screens.takeoff.classList.remove('active', 'fading-out');
      }, 780);
    }
  }

  function startTakeoffSequence() {
    if (takeoffActive) return;
    if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
    cancelTakeoff();
    if (!els.takeoffVideo) {
      startFlight(false, false);
      return;
    }
    takeoffActive = true;
    showScreen('takeoff');
    els.takeoffVideo.playsInline = true;
    els.takeoffVideo.setAttribute('playsinline', '');
    els.takeoffVideo.setAttribute('webkit-playsinline', '');
    els.takeoffVideo.muted = !!AudioMgr.muted;
    els.takeoffVideo.volume = AudioMgr.muted ? 0 : 1;
    try { els.takeoffVideo.currentTime = 0; } catch (e) {}
    takeoffFallbackTimer = setTimeout(completeTakeoffToGame, 8000);
    setTimeout(() => {
      if (takeoffActive && els.takeoffVideo && els.takeoffVideo.currentTime < 0.05 && !els.takeoffVideo.ended) {
        completeTakeoffToGame();
      }
    }, 2400);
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
    const isNear = index === 2 || Math.random() < 0.45;
    c.el.classList.toggle('is-near', isNear);
    const widthPct = isNear
      ? 52 + Math.floor(Math.random() * 22)
      : 28 + Math.floor(Math.random() * 14);
    const opacity = isNear
      ? 0.82 + Math.random() * 0.14
      : 0.72 + Math.random() * 0.16;
    c.el.style.width = `${widthPct}%`;
    c.el.style.opacity = opacity.toFixed(2);
    c.baseSpeed = isNear ? 30 + Math.random() * 14 : 19 + Math.random() * 11;
    c.vSpeed = isNear ? 32 + Math.random() * 12 : 20 + Math.random() * 10;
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

  function startFlight(rerollRoute, fromTakeoff) {
    clearTimeout(outcomeTimeout);
    clearSuspense();
    clearReadingCountdown();
    clearQuestionTransition();
    stopCrashSequence();
    AudioMgr.setLowAltitudeAlert(false);
    popupReqId += 1;
    statusReqId += 1;
    starReqId += 1;
    visualSpeedMult = 1;
    turboBoost = 0;
    resetFlightPhysics();
    resetClouds();
    clearFlightMotionClasses();
    if (rerollRoute || !activeRoute) {
      activeRoute = Core.createRandomRoute();
    }
    session = Core.createFlightSession({ route: activeRoute });
    applyRouteToUi(session.route);
    showScreen('game', fromTakeoff ? { fadeMs: 900 } : undefined);
    renderQuestion(false, !!fromTakeoff);
    if (fromTakeoff) {
      setTimeout(() => {
        if (session && activeScreen === 'game' && session.currentIndex === 0 && !optionsUnlocked) {
          AudioMgr.playSfx('popup');
        }
      }, 520);
    }
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(tickLoop);
  }

  function showStarScreen() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    const req = ++starReqId;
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
    whenImagesReady([els.starBgImg, els.starEmblem]).then(() => {
      if (req !== starReqId) return;
      showScreen('star');
    });
  }

  function showOutcomePopup(mode, slots, ctaMode) {
    const req = ++popupReqId;
    const map = { complete: POPUPS.complete, failed: POPUPS.failed, timeout: POPUPS.timeout };
    AudioMgr.setLowAltitudeAlert(false);
    if (mode === 'complete') {
      AudioMgr.stopAmbience(520);
      AudioMgr.playSfx('destination');
      logFeedSessionSummary('flight-complete');
    } else if (mode === 'failed' || mode === 'timeout') {
      AudioMgr.stopAmbience(460);
      logFeedSessionSummary(mode === 'failed' ? 'flight-crashed' : 'flight-timeout');
    }
    if (ctaMode === 'retry' && typeof AudioMgr.setBgmVolume === 'function') {
      AudioMgr.setBgmVolume(0.2, 320);
    }
    els.popupOverlay.className = 'popup-overlay hidden';
    els.popupImg.src = map[mode] || POPUPS.complete;
    els.popupCtaImg.src = ctaMode === 'retry'
      ? '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-retry-button.webp'
      : '../jet-set-go-assets/jsg-page-5-pop-ups/jsg-continue-button.webp';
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
    els.btnPopupAction.onclick = ctaMode === 'retry' ? () => startFlight(true) : showStarScreen;

    whenImagesReady([els.popupImg, els.popupCtaImg]).then(() => {
      if (req !== popupReqId || activeScreen !== 'game') return;
      els.popupOverlay.className = `popup-overlay ${mode === 'timeout' ? 'is-timeout' : `is-fullscreen is-${mode}`}`;
    });
  }

  function showInlineStatus(imgPath) {
    if (!els.statusBadgeImg) return;
    const req = ++statusReqId;
    els.statusBadgeImg.classList.add('hidden');
    els.statusBadgeImg.src = imgPath;
    waitForImageReady(els.statusBadgeImg, 1500).then(() => {
      if (req !== statusReqId || activeScreen !== 'game') return;
      els.statusBadgeImg.classList.remove('hidden');
    });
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
      clearFlightMotionClasses();
      turboBoost = res.recovered ? 2.1 : 3.2;
      flightPhys.mode = res.recovered ? 'recover' : 'climb';
      els.planeStage.classList.add('turbo');
      updateFlightHud();
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-correct');
      const bdg = chosenBtn.querySelector('.opt-badge');
      if (bdg) { bdg.textContent = '✓'; bdg.classList.remove('hidden'); }
      fitCardTexts();
      showInlineStatus(res.recovered ? POPUPS.recovered : POPUPS.correct);
      scheduleQuestionAdvance(res.recovered ? 3050 : 2350);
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
      clearFlightMotionClasses();
      flightPhys.mode = 'descend';
      if (tensionVignette) tensionVignette.classList.add('is-crit-tense');
      if (els.planeTurbulence) els.planeTurbulence.classList.add('is-turbulent');
      updateFlightHud();
      const chosenBtn = choiceKey === 'A' ? els.btnOptA : els.btnOptB;
      const rightBtn = res.correctAnswer === 'A' ? els.btnOptA : els.btnOptB;
      chosenBtn.classList.add('is-wrong');
      const wBdg = chosenBtn.querySelector('.opt-badge');
      if (wBdg) { wBdg.textContent = '✕'; wBdg.classList.remove('hidden'); }
      rightBtn.classList.add('is-correct');
      const rBdg = rightBtn.querySelector('.opt-badge');
      if (rBdg) { rBdg.textContent = '✓'; rBdg.classList.remove('hidden'); }
      fitCardTexts();
      showInlineStatus(res.critical ? POPUPS.critical : POPUPS.wrong);
      scheduleQuestionAdvance(2050);
    }
  }

  function logFeedPoints(eventType, feed) {
    if (!session || !feed) return;
    console.log('[JetSetGo Feed Points]', {
      event: eventType,
      questionIndex: feed.questionIndex,
      questionId: feed.questionId,
      correct: feed.isCorrect,
      timedOut: feed.timedOut,
      timeWindowSec: feed.timeWindowSec,
      remainingSec: feed.remainingSec,
      exactTimeRemainingSec: feed.exactTimeLeftSec,
      responseTimeSec: feed.responseTimeSec,
      formula: feed.formula,
      points: feed.points,
      exactPoints: feed.exactPoints,
      cumulativeFeedPoints: feed.cumulativeFeedPoints,
      answeredAt: feed.answeredAt
    });
  }

  function logFeedSessionSummary(eventType) {
    if (!session) return;
    console.log('[JetSetGo Feed Summary]', {
      event: eventType,
      status: session.status,
      route: session.route ? `${session.route.fromCode}-${session.route.toCode}` : null,
      correctCount: session.correctCount,
      wrongCount: session.wrongCount,
      totalQuestions: session.questions ? session.questions.length : 10,
      totalFeedPoints: session.feedPoints || 0,
      feedLog: session.feedLog || []
    });
  }

  function handleAnswer(choiceKey) {
    if (!session || session.status !== 'playing' || !optionsUnlocked || session.awaitingNext) return;
    const res = Core.submitAnswer(session, choiceKey);
    if (!res.valid) return;
    logFeedPoints('answer', res.feed);
    optionsUnlocked = false;
    els.btnOptA.disabled = true;
    els.btnOptB.disabled = true;

    AudioMgr.setLowAltitudeAlert(res.correct || res.crashed ? false : true);
    clearFlightMotionClasses();
    revealAnswerOutcome(choiceKey, res);
  }

  function updateFlightPhysics(dt) {
    if (!els.planeStage || els.planeStage.classList.contains('crash-physics')) return;
    flightPhys.time += dt;
    const correctCount = session ? session.correctCount : 0;

    switch (flightPhys.mode) {
      case 'climb':
        flightPhys.targetPitch = -26;
        flightPhys.targetY = 33.0;
        flightPhys.targetX = 48.5;
        flightPhys.targetSpeed = 2.8 + correctCount * 0.25;
        flightPhys.targetScale = 0.98;
        flightPhys.turbAmp = 0.35;
        break;
      case 'recover':
        flightPhys.targetPitch = -24;
        flightPhys.targetY = 35.5;
        flightPhys.targetX = 47.5;
        flightPhys.targetSpeed = 2.35 + correctCount * 0.2;
        flightPhys.targetScale = 0.97;
        flightPhys.turbAmp = 0.45;
        break;
      case 'descend':
        flightPhys.targetPitch = 50;
        flightPhys.targetY = 51.0;
        flightPhys.targetX = 47.0;
        flightPhys.targetSpeed = 2.75;
        flightPhys.targetScale = 0.91;
        flightPhys.turbAmp = 1.65;
        break;
      case 'descend-wait':
        flightPhys.targetPitch = 34;
        flightPhys.targetY = 47.0;
        flightPhys.targetX = 46.5;
        flightPhys.targetSpeed = 2.05;
        flightPhys.targetScale = 0.925;
        flightPhys.turbAmp = 0.95;
        break;
      case 'urgent-tense':
        flightPhys.targetPitch = 44;
        flightPhys.targetY = 49.5;
        flightPhys.targetX = 46.5;
        flightPhys.targetSpeed = 2.15;
        flightPhys.targetScale = 0.92;
        flightPhys.turbAmp = 1.35;
        break;
      case 'wait-tense':
        flightPhys.targetPitch = 25;
        flightPhys.targetY = 45.5;
        flightPhys.targetX = 46.0;
        flightPhys.targetSpeed = 1.75;
        flightPhys.targetScale = 0.93;
        flightPhys.turbAmp = 0.8;
        break;
      case 'leveling':
        flightPhys.targetPitch = 0;
        flightPhys.targetY = 39.0;
        flightPhys.targetX = 46.5 + Math.min(6.0, correctCount * 0.6);
        flightPhys.targetSpeed = 2.0 + correctCount * 0.45;
        flightPhys.targetScale = 0.945;
        flightPhys.turbAmp = 0.2;
        break;
      default:
        flightPhys.targetPitch = -1.5;
        flightPhys.targetY = 39.0;
        flightPhys.targetX = 46.5 + Math.min(6.5, correctCount * 0.65);
        flightPhys.targetSpeed = 2.15 + correctCount * 0.55;
        flightPhys.targetScale = 0.95;
        flightPhys.turbAmp = 0.2;
        break;
    }

    // Spring-damper rotational inertia for nose pitch (climb / dive feel)
    const springK = flightPhys.mode === 'descend' ? 14.5 : flightPhys.mode === 'climb' ? 12.0 : 8.5;
    const dampK = flightPhys.mode === 'descend' ? 5.0 : 5.4;
    flightPhys.pitchVel += ((flightPhys.targetPitch - flightPhys.pitch) * springK - flightPhys.pitchVel * dampK) * dt;
    flightPhys.pitch += flightPhys.pitchVel * dt;

    // Thrust & airspeed spooling
    flightPhys.airspeed += (flightPhys.targetSpeed - flightPhys.airspeed) * Math.min(1, dt * 4.8);

    // Aerodynamic lift & sink coupled to instantaneous pitch angle + altitude spring
    const pitchRad = (flightPhys.pitch * Math.PI) / 180;
    const aeroAccelY = Math.sin(pitchRad) * flightPhys.airspeed * 24 + (flightPhys.targetY - flightPhys.yPct) * 3.4 - flightPhys.vy * 3.2;
    flightPhys.vy += aeroAccelY * dt;
    flightPhys.yPct = Math.max(24, Math.min(54, flightPhys.yPct + flightPhys.vy * dt));

    const aeroAccelX = (flightPhys.targetX - flightPhys.xPct) * 5.2 - flightPhys.vx * 3.8;
    flightPhys.vx += aeroAccelX * dt;
    flightPhys.xPct += flightPhys.vx * dt;
    flightPhys.scale += (flightPhys.targetScale - flightPhys.scale) * Math.min(1, dt * 3.2);

    // Dual-harmonic aerodynamic float & stall buffeting
    const t = flightPhys.time;
    const hoverFloatY = Math.sin(t * 2.1) * 0.65;
    const hoverRoll = Math.sin(t * 1.7) * 1.1;
    const turbY = (Math.sin(t * 9.3) * 0.55 + Math.sin(t * 17.1) * 0.35) * flightPhys.turbAmp;
    const turbRot = (Math.sin(t * 11.4) + 0.5 * Math.cos(t * 19.7)) * flightPhys.turbAmp * 1.1;

    const renderX = flightPhys.xPct;
    const renderY = flightPhys.yPct + hoverFloatY + turbY;
    const renderRot = flightPhys.pitch + hoverRoll + turbRot;

    els.planeStage.style.left = `${renderX.toFixed(2)}%`;
    els.planeStage.style.top = `${renderY.toFixed(2)}%`;
    els.planeStage.style.transform = `translate(-50%, -50%) rotate(${renderRot.toFixed(2)}deg) scale(${flightPhys.scale.toFixed(3)})`;
  }

  function updateClouds(dt) {
    const correctCount = session ? session.correctCount : 0;
    if (turboBoost > 0) turboBoost = Math.max(0, turboBoost - dt * 0.72);
    const isWrecked = els.planeStage && els.planeStage.classList.contains('crash-wrecked');
    const isCrashing = !isWrecked && !!(els.planeStage && els.planeStage.classList.contains('crash-physics'));
    const isPhysicsActive = !isWrecked && !isCrashing;
    const pitchDeg = isPhysicsActive ? flightPhys.pitch : (isCrashing ? (flightPhys.crashAngle || 52) : 0);
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const physSpeed = isWrecked
      ? 0.28
      : (isCrashing
          ? (flightPhys.crashSpeed || 5.2)
          : (isPhysicsActive ? flightPhys.airspeed + turboBoost * 0.55 : (1.5 + correctCount * 1.25)));
    visualSpeedMult += (physSpeed - visualSpeedMult) * Math.min(1, dt * 6.5);

    const sinPitch = Math.sin(pitchRad);
    const cosPitch = Math.max(0.45, Math.cos(pitchRad));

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

      c.xPct -= c.baseSpeed * visualSpeedMult * cosPitch * dt;
      c.yPct -= c.vSpeed * visualSpeedMult * sinPitch * 1.55 * dt;

      // Wrap cleanly across expanded open sky (14% .. 66%)
      if (c.xPct < -45) {
        if (idx === 2 && Math.random() < 0.45) {
          c.cooldownSec = 0.8 + Math.random() * 1.6;
          c.el.style.display = 'none';
        }
        spawnRandomCloud(c, idx, undefined, 108 + Math.random() * 16);
      } else if (sinPitch > 0.08 && c.yPct < -22) {
        spawnRandomCloud(c, idx, 66, 20 + Math.random() * 82);
      } else if (sinPitch < -0.08 && c.yPct > 66) {
        spawnRandomCloud(c, idx, -22, 22 + Math.random() * 82);
      } else {
        c.el.style.left = `${c.xPct.toFixed(2)}%`;
        c.el.style.top = `${c.yPct.toFixed(2)}%`;
      }
    });

    if (speedLinesLayer && !(els.planeStage && els.planeStage.classList.contains('crash-physics'))) {
      const pitchIntensity = Math.min(1, Math.abs(pitchDeg) / 38);
      const windOpacity = isWrecked
        ? 0
        : Math.min(0.95, 0.24 + pitchIntensity * 0.56 + turboBoost * 0.12 + correctCount * 0.04);
      speedLinesLayer.style.opacity = windOpacity.toFixed(2);
      speedLinesLayer.style.transform = `rotate(${(pitchDeg * 0.96).toFixed(2)}deg)`;
    }
    const streakMult = visualSpeedMult * (1 + Math.abs(sinPitch) * 0.75);
    windStates.forEach((w) => {
      w.xPct -= w.baseSpeed * streakMult * dt;
      if (w.xPct < -42) w.xPct = 112;
      w.el.style.left = `${w.xPct.toFixed(2)}%`;
      w.el.style.top = `${w.baseTop}%`;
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
    updateFlightPhysics(dt);
    updateClouds(dt);
    if (!session.awaitingNext) {
      if (!optionsUnlocked) {
        readElapsed += dt;
        const isLowAlt = session.altitudeFt < Core.MAX_ALTITUDE_FT;
        const isStandbyCountdown = !!(els.questionDock && els.questionDock.classList.contains('is-phase-standby'));
        const isTense = isLowAlt || isStandbyCountdown;
        flightPhys.mode = isTense ? 'wait-tense' : 'cruise';
        if (tensionVignette) {
          tensionVignette.classList.toggle('is-wait-tense', isTense);
          tensionVignette.classList.remove('is-crit-tense');
        }
        if (els.planeTurbulence) {
          els.planeTurbulence.classList.toggle('is-tremor', isTense);
          els.planeTurbulence.classList.remove('is-turbulent');
        }
        updateFlightHud();
      } else {
        const tRes = Core.tickTimer(session, dt);
        const isUrgentWait = session.timeLeft <= 2.5 && !tRes.expired;
        const isLowAlt = session.altitudeFt < Core.MAX_ALTITUDE_FT;

        if (!tRes.expired) {
          flightPhys.mode = isUrgentWait ? 'urgent-tense' : 'descend-wait';
        }
        if (tensionVignette) {
          tensionVignette.classList.toggle('is-crit-tense', isUrgentWait);
          tensionVignette.classList.toggle('is-wait-tense', !isUrgentWait);
        }
        if (els.planeTurbulence) {
          els.planeTurbulence.classList.toggle('is-turbulent', isUrgentWait);
          els.planeTurbulence.classList.toggle('is-tremor', !isUrgentWait);
        }
        AudioMgr.setLowAltitudeAlert(!tRes.expired);
        updateFlightHud();
        if (tRes.expired) {
          logFeedPoints('timeout', tRes.feed);
          AudioMgr.setLowAltitudeAlert(false);
          optionsUnlocked = false;
          els.btnOptA.disabled = true;
          els.btnOptB.disabled = true;
          clearFlightMotionClasses();
          if (tRes.crashed) {
            triggerCrashSequence();
          } else {
            AudioMgr.playSfx('timeout');
            turboBoost = 0;
            flightPhys.mode = 'descend';
            if (tensionVignette) tensionVignette.classList.add('is-crit-tense');
            if (els.planeTurbulence) els.planeTurbulence.classList.add('is-turbulent');
            updateFlightHud();
            showOutcomePopup('timeout', [`${session.distanceKm} km`, `${session.correctCount} / 10`], 'retry');
          }
        }
      }
    }
    rafId = requestAnimationFrame(tickLoop);
  }

  els.btnTitleNext.addEventListener('click', () => {
    if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
    if (!saveData.demoSeen) {
      demoIndex = 0;
      updateDemoSlide();
      showScreen('demo');
    } else {
      showScreen('home');
    }
  });
  els.btnDemoNext.addEventListener('click', () => {
    if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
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
      if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
      demoIndex = 0;
      updateDemoSlide();
      showScreen('demo');
    });
  }
  if (els.takeoffVideo) {
    els.takeoffVideo.addEventListener('timeupdate', () => {
      if (!takeoffActive) return;
      const dur = els.takeoffVideo.duration;
      if (Number.isFinite(dur) && dur > 1.2 && els.takeoffVideo.currentTime >= dur - 0.6) {
        completeTakeoffToGame();
      }
    });
    els.takeoffVideo.addEventListener('ended', completeTakeoffToGame);
    els.takeoffVideo.addEventListener('error', completeTakeoffToGame);
  }
  els.btnBeginFlight.addEventListener('click', startTakeoffSequence);
  els.btnOptA.addEventListener('click', () => {
    if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
    handleAnswer('A');
  });
  els.btnOptB.addEventListener('click', () => {
    if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
    handleAnswer('B');
  });
  els.btnPlayAgain.addEventListener('click', () => {
    if (typeof AudioMgr.unlock === 'function') AudioMgr.unlock();
    showScreen('home');
  });

  els.btnMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
    if (els.takeoffVideo) els.takeoffVideo.muted = !!AudioMgr.muted;
  });
  els.btnClose.addEventListener('click', () => {
    clearTimeout(outcomeTimeout);
    clearSuspense();
    clearReadingCountdown();
    clearQuestionTransition();
    stopCrashSequence();
    AudioMgr.setLowAltitudeAlert(false);
    popupReqId += 1;
    statusReqId += 1;
    starReqId += 1;
    cancelAnimationFrame(rafId);
    cancelTakeoff();
    if (activeScreen === 'game' || activeScreen === 'star' || activeScreen === 'takeoff') showScreen('home');
    else if (activeScreen === 'home' || activeScreen === 'demo') showScreen('title');
    else if (window.location && window.location.pathname && window.location.pathname.includes('/assets/jet-set-go-scripts/')) {
      const fromParam = new URLSearchParams(window.location.search).get('from') || 'rc-games';
      window.location.href = '../../index.html?view=' + encodeURIComponent(fromParam);
    } else {
      showScreen('title');
    }
  });

  window.addEventListener('resize', () => {
    if (activeScreen === 'game') fitCardTexts();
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
