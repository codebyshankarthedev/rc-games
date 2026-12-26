/**
 * Contamination: The Final War — Tactical Defense, Video Preview & Reload Quiz UI
 */
(function () {
  'use strict';

  const Core = window.ContaminationCore;
  const AudioMgr = new window.ContaminationAudio();

  const ASSETS = {
    demos: [
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-1.webp',
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-2.webp',
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-3.webp',
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-4.webp',
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-5.webp'
    ],
    bullet: '../contamination-the-final-war-assets/sprites/bullet-golden.png',
    cannonIdle: '../contamination-the-final-war-assets/sprites/cannon-idle.png',
    cannonFire: '../contamination-the-final-war-assets/sprites/cannon-fire.gif',
    cannonDamage: '../contamination-the-final-war-assets/sprites/cannon-damage.gif',
    healthFrame: '../contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-health-bar-panel.webp',
    reloadBadge: '../contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-answer-to-reload-panel.webp',
    optDefault: '../contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-1-option-panel.webp',
    optCorrect: '../contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-2-correct-option-panel.webp',
    optWrong: '../contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-2-wrong-option-panel.webp',
    bannerCorrect: '../contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-2-correct-answer-panel.webp',
    bannerWrong: '../contamination-the-final-war-assets/cfw-page-5-pop-ups/cfw-page-5-3-wrong-answer-panel.webp',
    starBgEarned: '../contamination-the-final-war-assets/cfw-page-7-star-earned/cfw-page-7-1-star-earned-bg.webp',
    starBgLocked: '../contamination-the-final-war-assets/cfw-page-7-star-earned/cfw-page-7-2-star-already-earned-bg.webp'
  };

  const els = {
    ambientBg: document.getElementById('ambient-bg'),
    btnClose: document.getElementById('btn-close'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    btnMute: document.getElementById('btn-mute'),
    screens: {
      title: document.getElementById('screen-title'),
      demo: document.getElementById('screen-demo'),
      home: document.getElementById('screen-home'),
      video: document.getElementById('screen-video'),
      game: document.getElementById('screen-game'),
      gameover: document.getElementById('screen-gameover'),
      star: document.getElementById('screen-star')
    },
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPct: document.getElementById('preloader-pct'),
    preloaderFill: document.getElementById('preloader-fill'),
    btnTitleNext: document.getElementById('btn-title-next'),

    // Demo
    demoImg: document.getElementById('demo-img'),
    demoDots: document.getElementById('demo-dots'),
    btnDemoSkip: document.getElementById('btn-demo-skip'),
    btnDemoNext: document.getElementById('btn-demo-next'),

    // Home
    difficultyPicker: document.getElementById('difficulty-picker'),
    btnHomeDemo: document.getElementById('btn-home-demo'),
    btnHomePlay: document.getElementById('btn-home-play'),

    // Video Briefing
    briefingCanvas: document.getElementById('briefing-canvas'),
    btnBriefingToggle: document.getElementById('btn-briefing-toggle'),
    btnBriefingMini: document.getElementById('btn-briefing-mini'),
    briefingTrack: document.getElementById('briefing-track'),
    briefingFill: document.getElementById('briefing-fill'),
    briefingTime: document.getElementById('briefing-time'),
    btnVideoNext: document.getElementById('btn-video-next'),

    // Gameplay
    gameFrame: document.getElementById('game-frame'),
    hazardLineImg: document.getElementById('hazard-line-img'),
    labDestructionOverlay: document.getElementById('lab-destruction-overlay'),
    dangerVignette: document.getElementById('danger-vignette'),
    breachBanner: document.getElementById('breach-banner'),
    enemiesLayer: document.getElementById('enemies-layer'),
    bulletsLayer: document.getElementById('bullets-layer'),
    fxCanvas: document.getElementById('fx-canvas'),
    cannonsDeck: document.getElementById('cannons-deck'),
    laneHitboxes: document.getElementById('lane-hitboxes'),

    // Reload Question Overlay
    questionOverlay: document.getElementById('question-overlay'),
    feedbackBannerImg: document.getElementById('feedback-banner-img'),
    questionText: document.getElementById('question-text'),
    quizReloaderBadge: document.getElementById('quiz-reloader-badge'),
    btnQOpt0: document.getElementById('btn-q-opt-0'),
    btnQOpt1: document.getElementById('btn-q-opt-1'),
    imgQOpt0: document.getElementById('img-q-opt-0'),
    imgQOpt1: document.getElementById('img-q-opt-1'),
    iconQOpt0: document.getElementById('icon-q-opt-0'),
    iconQOpt1: document.getElementById('icon-q-opt-1'),
    txtQOpt0: document.getElementById('txt-q-opt-0'),
    txtQOpt1: document.getElementById('txt-q-opt-1'),

    // Game Over & Star
    btnRetry: document.getElementById('btn-retry'),
    starBgImg: document.getElementById('star-bg-img'),
    starAura: document.getElementById('star-aura'),
    starImg: document.getElementById('star-img'),
    btnStarHome: document.getElementById('btn-star-home'),
    btnStarPlayAgain: document.getElementById('btn-star-play-again')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'title';
  let demoIndex = 0;
  let selectedVideo = null;
  let sessionVideoCompleted = false;
  let videoWatchedComplete = false;
  let watchedMaxSec = 0;
  let session = null;
  let rafId = 0;
  let lastTs = 0;
  let briefingRafId = 0;
  let briefingPlaying = false;
  let briefingTime = 0;
  let qLock = false;
  let qTimer = 0;
  let breachTimer = 0;
  let breachStageTimers = [];
  let breachRafId = 0;
  let preloadedImages = [];
  const preloadedBlobUrls = new Map();
  let cannonEls = [];
  let enemyDomMap = new Map();
  let bulletDomMap = new Map();
  let dyingTimers = [];
  let particles = [];

  AudioMgr.setMuted(!!saveData.muted);
  els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';

  function syncDifficultyUi() {
    if (!els.difficultyPicker) return;
    const current = Core.resolveDifficulty(saveData.difficulty).id;
    saveData.difficulty = current;
    const btns = els.difficultyPicker.querySelectorAll('.diff-btn');
    btns.forEach((b) => {
      const active = b.dataset.difficulty === current;
      b.classList.toggle('is-selected', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  syncDifficultyUi();

  function syncAmbientBackdrop(screenName) {
    if (!els.ambientBg) return;
    const screenEl = els.screens[screenName || activeScreen];
    if (!screenEl) return;
    const bgImg = screenEl.querySelector('.bg-full');
    if (bgImg && bgImg.getAttribute('src') && els.ambientBg.getAttribute('src') !== bgImg.getAttribute('src')) {
      els.ambientBg.setAttribute('src', bgImg.getAttribute('src'));
    }
  }

  function showScreen(name) {
    activeScreen = name;
    Object.keys(els.screens).forEach((k) => {
      if (els.screens[k]) els.screens[k].classList.toggle('active', k === name);
    });
    syncAmbientBackdrop(name);
    if (name !== 'video') stopBriefing();
    if (name === 'game') {
      AudioMgr.playBgm('battle', 450);
    } else {
      AudioMgr.playBgm('menu', 450);
    }
  }

  function toAssetUrl(p) {
    return p && p.startsWith('assets/') ? '../../' + p : p;
  }

  function toHtmlSpriteUrl(p) {
    if (!p) return '';
    return p.startsWith('assets/contamination-the-final-war-assets/')
      ? '../contamination-the-final-war-assets/' + p.slice('assets/contamination-the-final-war-assets/'.length)
      : p;
  }

  function resolveMedia(relOrRoot, salt) {
    const htmlUrl = toHtmlSpriteUrl(relOrRoot);
    const rootRel = htmlUrl.startsWith('../contamination-the-final-war-assets/')
      ? '../../assets/contamination-the-final-war-assets/' + htmlUrl.slice('../contamination-the-final-war-assets/'.length)
      : htmlUrl;
    const base = preloadedBlobUrls.get(rootRel) || preloadedBlobUrls.get(relOrRoot) || htmlUrl;
    if (salt && base && base.startsWith('blob:')) {
      return `${base}#r=${salt}`;
    }
    return base;
  }

  function runPreloader() {
    const finish = () => {
      els.preloaderCard.classList.add('hidden');
      els.btnTitleNext.classList.remove('hidden');
      // Arm menu BGM cleanly so first user tap unlocks and starts immediately on iOS/mobile
      AudioMgr.playBgm('menu', 450);
    };
    if (window.RCMedia && typeof window.RCMedia.preloadAll === 'function') {
      const resolvedManifest = {
        images: (Core.ASSET_MANIFEST.images || []).map(toAssetUrl),
        animations: (Core.ASSET_MANIFEST.animations || []).map(toAssetUrl),
        videos: (Core.ASSET_MANIFEST.videos || []).map(toAssetUrl),
        audio: (Core.ASSET_MANIFEST.audio || []).map(toAssetUrl)
      };
      window.RCMedia.preloadAll({
        manifest: resolvedManifest,
        audioMgr: AudioMgr,
        concurrency: 4,
        audioTimeoutMs: 25000,
        imageTimeoutMs: 10000,
        onItem: (item, res) => {
          if (res && res.image) preloadedImages.push(res.image);
          if (res && res.blobUrl && item && item.rawSrc) {
            preloadedBlobUrls.set(item.rawSrc, res.blobUrl);
          }
        },
        onProgress: ({ pct }) => {
          els.preloaderPct.textContent = `${pct}%`;
          els.preloaderFill.style.width = `${pct}%`;
        }
      }).then(finish);
      return;
    }
    finish();
  }

  function renderDemoSlide() {
    els.demoImg.src = ASSETS.demos[demoIndex] || ASSETS.demos[0];
    els.demoDots.innerHTML = ASSETS.demos
      .map((_, i) => `<span class="demo-dot${i === demoIndex ? ' active' : ''}"></span>`)
      .join('');
    syncAmbientBackdrop('demo');
  }

  // Interactive Topic-Driven Briefing Gate on Page 4.1 (GDD §2.2, VID-01..VID-03)
  function stopBriefing() {
    briefingPlaying = false;
    cancelAnimationFrame(briefingRafId);
    briefingRafId = 0;
  }

  function formatSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function setVideoNextUnlocked(unlocked) {
    videoWatchedComplete = !!unlocked;
    els.btnVideoNext.disabled = !videoWatchedComplete;
    els.btnVideoNext.classList.toggle('is-disabled', !videoWatchedComplete);
    els.btnVideoNext.title = videoWatchedComplete
      ? 'Start Battle'
      : 'Watch full briefing to unlock';
  }

  function drawBriefingFrame(progress) {
    const c = els.briefingCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    const vid = selectedVideo || Core.VIDEO_CATALOG[0];
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0f294d');
    grad.addColorStop(1, '#08172d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle checkered defense grid preview in background
    const cols = 5;
    const rows = 4;
    const cw = w / cols;
    const ch = (h * 0.62) / rows;
    ctx.save();
    ctx.globalAlpha = 0.25;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? '#166534' : '#15803d';
        ctx.fillRect(col * cw, r * ch + h * 0.14, cw + 1, ch + 1);
      }
    }
    ctx.restore();

    // Header badge with assigned random briefing module
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(42, 24, w - 84, 78);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 24, w - 84, 78);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 26px Trebuchet MS, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`TRAINING BRIEFING: ${vid.title.toUpperCase()}`, w / 2, 58);

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 17px Trebuchet MS, Arial, sans-serif';
    ctx.fillText(vid.topic, w / 2, 86);

    // Current SOP point across 3 timed segments
    const keyIdx = Math.min(vid.keyPoints.length - 1, Math.floor(progress * vid.keyPoints.length));
    const point = vid.keyPoints[keyIdx] || '';

    ctx.fillStyle = 'rgba(255, 247, 230, 0.96)';
    ctx.fillRect(68, h * 0.31, w - 136, 114);
    ctx.strokeStyle = '#9a5822';
    ctx.lineWidth = 6;
    ctx.strokeRect(68, h * 0.31, w - 136, 114);

    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 18px Trebuchet MS, Arial, sans-serif';
    ctx.fillText(`KEY TAKEAWAY ${keyIdx + 1} OF ${vid.keyPoints.length}`, w / 2, h * 0.31 + 36);

    ctx.fillStyle = '#1f1104';
    ctx.font = 'bold 24px Trebuchet MS, Arial, sans-serif';
    ctx.fillText(point, w / 2, h * 0.31 + 80);

    // Animated microbe targets + defense lasers below card
    for (let i = 0; i < 5; i++) {
      const cx = (i + 0.5) * cw;
      const pulse = Math.sin(progress * Math.PI * 6 + i * 1.3) * 8;
      ctx.fillStyle = ['#38bdf8', '#f43f5e', '#a3e635', '#c084fc', '#fb923c'][i];
      ctx.beginPath();
      ctx.arc(cx, h * 0.66 + pulse, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx, h * 0.77 - ((progress * 190 + i * 35) % 90), 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom status text
    ctx.fillStyle = videoWatchedComplete ? '#4ade80' : '#facc15';
    ctx.font = 'bold 18px Trebuchet MS, Arial, sans-serif';
    ctx.fillText(
      videoWatchedComplete
        ? 'Briefing complete! Press NEXT to begin defense!'
        : `Watch the full briefing to unlock cannons (${Math.min(100, Math.round(progress * 100))}%)`,
      w / 2,
      h - 86
    );
  }

  function updateBriefingUi() {
    const dur = (selectedVideo && selectedVideo.durationSec) || 12;
    const pct = Math.min(100, Math.max(0, (briefingTime / dur) * 100));
    els.briefingFill.style.width = `${pct.toFixed(1)}%`;
    if (els.briefingTime) {
      els.briefingTime.textContent = `${formatSec(briefingTime)} / ${formatSec(dur)}`;
    }
    if (!videoWatchedComplete && watchedMaxSec >= dur - 0.05) {
      setVideoNextUnlocked(true);
    }
    drawBriefingFrame(briefingTime / dur);
  }

  function runBriefingTick() {
    let prev = 0;
    const step = (ts) => {
      if (!briefingPlaying || activeScreen !== 'video') return;
      const dt = prev ? Math.min(0.05, (ts - prev) / 1000) : 0.016;
      prev = ts;
      const dur = (selectedVideo && selectedVideo.durationSec) || 12;
      briefingTime = Math.min(dur, briefingTime + dt);
      if (briefingTime > watchedMaxSec) {
        watchedMaxSec = briefingTime;
      }
      updateBriefingUi();
      if (briefingTime >= dur) {
        briefingPlaying = false;
        els.btnBriefingToggle.classList.remove('is-playing');
        els.btnBriefingMini.textContent = '▶';
        return;
      }
      briefingRafId = requestAnimationFrame(step);
    };
    briefingRafId = requestAnimationFrame(step);
  }

  function startBriefing() {
    stopBriefing();
    briefingTime = 0;
    watchedMaxSec = 0;
    setVideoNextUnlocked(false);
    briefingPlaying = true;
    els.btnBriefingToggle.classList.add('is-playing');
    els.btnBriefingMini.textContent = '❚❚';
    updateBriefingUi();
    runBriefingTick();
  }

  function toggleBriefing() {
    AudioMgr.playSfx('click');
    const dur = (selectedVideo && selectedVideo.durationSec) || 12;
    if (briefingPlaying) {
      briefingPlaying = false;
      cancelAnimationFrame(briefingRafId);
      els.btnBriefingToggle.classList.remove('is-playing');
      els.btnBriefingMini.textContent = '▶';
    } else {
      if (briefingTime >= dur) briefingTime = 0;
      briefingPlaying = true;
      els.btnBriefingToggle.classList.add('is-playing');
      els.btnBriefingMini.textContent = '❚❚';
      runBriefingTick();
    }
  }

  // Build 5 Cannons + Hitboxes
  function buildDeck() {
    els.cannonsDeck.innerHTML = '';
    els.laneHitboxes.innerHTML = '';
    cannonEls = [];

    for (let i = 0; i < Core.LANE_COUNT; i++) {
      const leftPct = Core.LANE_CENTERS_PCT[i];
      const slot = document.createElement('div');
      slot.className = 'cannon-slot';
      slot.style.left = `${leftPct}%`;
      slot.innerHTML = `
        <img src="${ASSETS.reloadBadge}" alt="Answer to reload" class="reload-callout hidden">
        <div class="cannon-sprite-box">
          <img src="${resolveMedia(ASSETS.cannonIdle)}" alt="Cannon ${i + 1}" class="cannon-sprite">
        </div>
        <div class="gun-reloader"><div class="gun-reloader-fill"></div></div>
        <div class="ammo-tray">
          ${Array.from({ length: Core.MAX_AMMO }, () => `<img src="${resolveMedia(ASSETS.bullet)}" alt="" class="ammo-pip">`).join('')}
        </div>
      `;
      slot.addEventListener('click', () => handleLaneTap(i));
      els.cannonsDeck.appendChild(slot);

      const hitbox = document.createElement('div');
      hitbox.className = 'lane-hitbox';
      hitbox.style.left = `${leftPct}%`;
      hitbox.addEventListener('click', () => handleLaneTap(i));
      els.laneHitboxes.appendChild(hitbox);

      cannonEls.push({
        slot,
        reloadEl: slot.querySelector('.reload-callout'),
        spriteEl: slot.querySelector('.cannon-sprite'),
        reloaderFillEl: slot.querySelector('.gun-reloader-fill'),
        trayEl: slot.querySelector('.ammo-tray'),
        pips: Array.from(slot.querySelectorAll('.ammo-pip')),
        animState: 'idle',
        lastShotCount: 0
      });
    }
  }

  function spawnMuzzleBlast(laneIdx) {
    const xPct = Core.LANE_CENTERS_PCT[laneIdx];
    const yPct = Core.CANNON_MUZZLE_Y_PCT - 0.6;
    // Compact golden-white muzzle flash tight at the cannon barrel mouth
    particles.push({
      kind: 'flash',
      xPct,
      yPct,
      dx: 0,
      dy: -2,
      vx: 0,
      vy: -24,
      r: 13,
      color: '#fff7ed',
      life: 0,
      maxLife: 0.11
    });
    // Light subtle muzzle smoke wisps right above barrel tip (no giant circles)
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.85;
      const spd = 28 + Math.random() * 38;
      particles.push({
        kind: 'smoke',
        xPct,
        yPct: yPct - 0.4,
        dx: (Math.random() - 0.5) * 5,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 4 + Math.random() * 3,
        grow: 8 + Math.random() * 5,
        color: 'rgba(226, 232, 240, 0.34)',
        life: 0,
        maxLife: 0.28 + Math.random() * 0.1
      });
    }
    // Crisp hot sparks exiting muzzle
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.65;
      const spd = 140 + Math.random() * 120;
      particles.push({
        kind: 'spark',
        xPct,
        yPct,
        dx: 0,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 1.8 + Math.random() * 1.4,
        color: '#fef08a',
        life: 0,
        maxLife: 0.18 + Math.random() * 0.08
      });
    }
  }

  function spawnHitFireBurst(xPct, yPct, color) {
    // Fiery bullet-impact flash + ring + hot sparks (gives normal & super germs visible fire impact)
    particles.push({
      kind: 'flash',
      xPct,
      yPct,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: -8,
      r: 18,
      color: '#fff7ed',
      life: 0,
      maxLife: 0.18
    });
    spawnFxBurst(xPct, yPct, color || '#fde047', 10, '#fb923c');
    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 140;
      particles.push({
        kind: 'spark',
        xPct,
        yPct,
        dx: (Math.random() - 0.5) * 4,
        dy: (Math.random() - 0.5) * 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.2 + Math.random() * 2.2,
        color: i % 2 === 0 ? '#fde047' : '#f97316',
        life: 0,
        maxLife: 0.28 + Math.random() * 0.16
      });
    }
  }

  function spawnGermBlastExplosion(kill) {
    const xPct = kill.xPct;
    const yPct = kill.yPct;
    particles.push({
      kind: 'flash',
      xPct,
      yPct,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: -6,
      r: 26,
      color: '#fff7ed',
      life: 0,
      maxLife: 0.26
    });
    particles.push({
      kind: 'ring',
      xPct,
      yPct,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
      r: 10,
      grow: 112,
      color: '#fb923c',
      life: 0,
      maxLife: 0.36
    });
    spawnFxBurst(xPct, yPct, kill.burstColor || '#fb923c', 22, kill.ringColor || '#fde047');
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 170;
      particles.push({
        kind: 'spark',
        xPct,
        yPct,
        dx: (Math.random() - 0.5) * 5,
        dy: (Math.random() - 0.5) * 5,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.4 + Math.random() * 2.4,
        color: i % 3 === 0 ? '#fff7ed' : (i % 2 === 0 ? '#fde047' : '#ef4444'),
        life: 0,
        maxLife: 0.38 + Math.random() * 0.22
      });
    }
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const spd = 18 + Math.random() * 44;
      particles.push({
        kind: 'smoke',
        xPct: xPct + (Math.random() - 0.5) * 2.5,
        yPct: yPct + (Math.random() - 0.5) * 2.0,
        dx: 0,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 9 + Math.random() * 8,
        grow: 24 + Math.random() * 12,
        color: 'rgba(251, 146, 60, 0.52)',
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25
      });
    }
  }

  function spawnFxBurst(xPct, yPct, color, count, ringColor) {
    if (ringColor) {
      particles.push({
        kind: 'ring',
        xPct,
        yPct,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        r: 8,
        grow: 88,
        color: ringColor,
        life: 0,
        maxLife: 0.26
      });
    }
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 155;
      particles.push({
        kind: 'dot',
        xPct,
        yPct,
        dx: 0,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 3.5 + Math.random() * 5.5,
        color,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.22
      });
    }
  }

  function renderParticles(dt) {
    const c = els.fxCanvas;
    if (!c || !els.gameFrame) return;
    const rect = els.gameFrame.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Draw clean realistic golden tracer wake behind live bullets (no geometric air-tear wings)
    if (session && session.bullets && session.bullets.length) {
      for (let i = 0; i < session.bullets.length; i++) {
        const b = session.bullets[i];
        const bx = (b.xPct / 100) * w;
        const by = (b.yPct / 100) * h;

        // Occasional tiny glowing ember specks trailing from the shell base
        if (Math.random() < 0.45) {
          particles.push({
            kind: 'spark',
            xPct: b.xPct + (Math.random() - 0.5) * 0.4,
            yPct: b.yPct + 1.8,
            dx: 0,
            dy: 0,
            vx: (Math.random() - 0.5) * 20,
            vy: 45 + Math.random() * 40,
            r: 1.5,
            color: 'rgba(254, 240, 138, 0.85)',
            life: 0,
            maxLife: 0.16
          });
        }

        ctx.save();
        // Smooth tapered golden propellant wake below shell base
        const grad = ctx.createLinearGradient(bx, by + 4, bx, by + 36);
        grad.addColorStop(0, 'rgba(255, 251, 235, 0.82)');
        grad.addColorStop(0.35, 'rgba(251, 191, 36, 0.48)');
        grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(bx - 3.6, by + 4);
        ctx.lineTo(bx + 3.6, by + 4);
        ctx.lineTo(bx + 0.6, by + 36);
        ctx.lineTo(bx - 0.6, by + 36);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      const prog = p.life / p.maxLife;
      const alpha = 1 - prog;
      if (p.kind === 'smoke' || p.kind === 'vapor') {
        p.vx *= Math.exp(-3.5 * dt);
        p.vy *= Math.exp(-2.8 * dt);
      } else if (p.kind === 'debris') {
        p.vy += 320 * dt;
        p.vx *= Math.exp(-0.9 * dt);
        p.rot = (p.rot || 0) + (p.vrot || 4) * dt;
      }
      p.dx += p.vx * dt;
      p.dy += p.vy * dt;

      const px = (p.xPct / 100) * w + p.dx;
      const py = (p.yPct / 100) * h + p.dy;

      ctx.save();
      if (p.kind === 'flash') {
        ctx.globalAlpha = Math.max(0, alpha);
        const rad = p.r * (1 + prog * 0.9);
        const rg = ctx.createRadialGradient(px, py, 1, px, py, rad);
        rg.addColorStop(0, '#ffffff');
        rg.addColorStop(0.45, '#fde047');
        rg.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = Math.max(0, alpha * 0.85);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 4 * alpha);
        ctx.beginPath();
        ctx.arc(px, py, p.r + prog * (p.grow || 60), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'arc') {
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        const midX = px + p.arcDx * 0.5 + (Math.random() - 0.5) * 14;
        const midY = py + p.arcDy * 0.5 + (Math.random() - 0.5) * 14;
        ctx.lineTo(midX, midY);
        ctx.lineTo(px + p.arcDx, py + p.arcDy);
        ctx.stroke();
      } else if (p.kind === 'debris') {
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(px, py);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.65, p.r * 2, p.r * 1.3);
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.r;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - p.vx * 0.032, py - p.vy * 0.032);
        ctx.stroke();
      } else if (p.kind === 'smoke' || p.kind === 'vapor') {
        ctx.globalAlpha = Math.max(0, alpha * 0.75);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.r + prog * (p.grow || 18), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.r * (1 - prog * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function syncBattleDom() {
    if (!session) return;
    const isUnlimited = !!session.unlimitedAmmo;

    // Update cannons, firing/damage GIFs, animated gun reloaders & 5-bullet trays
    session.cannons.forEach((c, idx) => {
      const ui = cannonEls[idx];
      if (!ui) return;
      const isActivelyLoading = c.reloadTarget > c.ammo;
      const isEmpty = !isUnlimited && c.ammo <= 0 && !isActivelyLoading;
      const hasReloaderPulse = !isActivelyLoading && c.reloaderPulse > 0;

      ui.slot.classList.toggle('is-empty', isEmpty);
      ui.slot.classList.toggle('is-reloading', isActivelyLoading);
      ui.slot.classList.toggle('is-reloader-pulse', hasReloaderPulse);
      ui.slot.classList.toggle('is-unlimited', isUnlimited);
      ui.reloadEl.classList.toggle('hidden', !isEmpty);

      if (c.damageAnimTimer > 0) {
        if (ui.animState !== 'damage') {
          ui.animState = 'damage';
          ui.spriteEl.classList.remove('is-firing');
          ui.spriteEl.classList.add('is-damaged');
          ui.spriteEl.src = resolveMedia(ASSETS.cannonDamage, `d${session.elapsed.toFixed(1)}`);
        }
      } else if (c.fireAnimTimer > 0) {
        if (ui.animState !== 'fire' || ui.lastShotCount !== c.shotCount) {
          ui.animState = 'fire';
          ui.lastShotCount = c.shotCount;
          ui.spriteEl.classList.remove('is-damaged');
          ui.spriteEl.classList.add('is-firing');
          ui.spriteEl.src = resolveMedia(ASSETS.cannonFire, `s${c.shotCount}`);
        }
      } else if (ui.animState !== 'idle') {
        ui.animState = 'idle';
        ui.spriteEl.classList.remove('is-firing', 'is-damaged');
        ui.spriteEl.src = resolveMedia(ASSETS.cannonIdle);
      }

      const kickY = (c.recoil * 10).toFixed(1);
      const squashY = (1 - c.recoil * 0.06).toFixed(3);
      ui.spriteEl.style.transform = `translateX(-50%) translateY(${kickY}px) scaleY(${squashY})`;

      if (ui.reloaderFillEl) {
        if (isActivelyLoading) {
          const interval = Math.max(0.05, c.reloadIntervalSec || 0.22);
          const pct = Math.max(0, Math.min(100, ((interval - Math.max(0, c.reloadTimer)) / interval) * 100));
          ui.reloaderFillEl.style.width = `${pct.toFixed(0)}%`;
        } else if (hasReloaderPulse) {
          ui.reloaderFillEl.style.width = '100%';
        } else {
          ui.reloaderFillEl.style.width = '0%';
        }
      }

      if (ui.trayEl) ui.trayEl.classList.toggle('is-unlimited', isUnlimited);
      // Reflect real-time ammo count on all 5 bullet pips (so every shot visibly decreases ammo)
      ui.pips.forEach((pip, pIdx) => {
        pip.classList.remove('hidden');
        pip.classList.toggle('spent', pIdx >= c.ammo);
      });
    });

    // Sync Enemies (animated GIFs for walk/hit/attack + knockback recoil)
    const liveEnemyIds = new Set();
    session.enemies.forEach((e) => {
      liveEnemyIds.add(e.id);
      let el = enemyDomMap.get(e.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'enemy-entity';
        if (e.tier === 'super') el.classList.add('is-super');
        if (Core.SUPER_GERM_COLORS && Core.SUPER_GERM_COLORS.includes(e.typeKey)) {
          el.classList.add('is-gif-super');
        }
        if (e.typeKey === 'pinkSpiky') el.classList.add('is-char1');
        else if (e.typeKey === 'purpleTentacle') el.classList.add('is-char2');
        else if (e.typeKey === 'blueSlime') el.classList.add('is-char3');
        else if (e.typeKey === 'yellowTickler') el.classList.add('is-char4');
        else if (e.typeKey === 'orangeNacheee') el.classList.add('is-char5');
        el._animKey = 'walk';
        el._lastHitCount = 0;
        el.innerHTML = `
          <div class="enemy-hp-wrap">
            <div class="enemy-hp-track"><div class="enemy-hp-fill"></div></div>
            <img src="${ASSETS.healthFrame}" alt="" class="enemy-hp-frame">
          </div>
          <img src="${resolveMedia(e.sprite)}" alt="${e.name}" class="enemy-sprite">
        `;
        els.enemiesLayer.appendChild(el);
        enemyDomMap.set(e.id, el);
      }

      const spriteImg = el.querySelector('.enemy-sprite');
      if (spriteImg) {
        const isBreacher = session.status === 'gameover' && session.breachedEnemy && session.breachedEnemy.id === e.id;
        let nextKey = 'walk';
        let nextPath = e.sprite;
        if (isBreacher && e.attackSprite) {
          nextKey = 'attack';
          nextPath = e.attackSprite;
        } else if (e.hitAnimTimer > 0 && (e.hitLeftSprite || e.hitRightSprite)) {
          const useLeft = (e.hitCount % 2) === 1;
          nextKey = useLeft ? 'hitLeft' : 'hitRight';
          nextPath = (useLeft ? e.hitLeftSprite : e.hitRightSprite) || e.sprite;
        }
        if (el._animKey !== nextKey || (nextKey !== 'walk' && el._lastHitCount !== e.hitCount)) {
          el._animKey = nextKey;
          el._lastHitCount = e.hitCount;
          spriteImg.src = resolveMedia(nextPath, nextKey === 'walk' ? '' : `${nextKey}_${e.hitCount}`);
        }
      }

      const hs = e.hitScale || 0;
      const waddle = Math.sin(e.walkPhase) * (hs > 0.1 ? 1.0 : 3.5) - hs * 9.5;
      const sx = (1 + hs * 0.18).toFixed(3);
      const sy = (1 - hs * 0.15).toFixed(3);
      el.style.left = `${e.xPct.toFixed(2)}%`;
      el.style.top = `${e.yPct.toFixed(2)}%`;
      el.style.transform = `translate(-50%, -62%) rotate(${waddle.toFixed(1)}deg) scale(${sx}, ${sy})`;
      el.classList.toggle('is-hit', e.hitFlash > 0.15);
      const useFallbackHitAnim = e.hitAnimTimer > 0 && !e.hitLeftSprite && !e.hitRightSprite;
      el.classList.toggle('is-hit-left', useFallbackHitAnim && (e.hitCount % 2) === 1);
      el.classList.toggle('is-hit-right', useFallbackHitAnim && (e.hitCount % 2) === 0);
      const fill = el.querySelector('.enemy-hp-fill');
      if (fill) {
        fill.style.width = `${Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100)).toFixed(1)}%`;
      }
    });
    for (const [id, el] of enemyDomMap.entries()) {
      if (!liveEnemyIds.has(id)) {
        el.remove();
        enemyDomMap.delete(id);
      }
    }

    // Sync Bullets
    const liveBulletIds = new Set();
    session.bullets.forEach((b) => {
      liveBulletIds.add(b.id);
      let el = bulletDomMap.get(b.id);
      if (!el) {
        el = document.createElement('img');
        el.className = 'bullet-sprite';
        el.src = resolveMedia(ASSETS.bullet);
        els.bulletsLayer.appendChild(el);
        bulletDomMap.set(b.id, el);
      }
      el.style.left = `${b.xPct.toFixed(2)}%`;
      el.style.top = `${b.yPct.toFixed(2)}%`;
    });
    for (const [id, el] of bulletDomMap.entries()) {
      if (!liveBulletIds.has(id)) {
        el.remove();
        bulletDomMap.delete(id);
      }
    }
  }

  function fitTextToBox(el, minPx) {
    if (!el) return;
    el.style.fontSize = '';
    let size = parseFloat(window.getComputedStyle(el).fontSize) || 18;
    const maxW = Math.max(24, el.clientWidth + 1);
    const maxH = Math.max(18, el.clientHeight + 1);
    while (size > minPx && (el.scrollHeight > maxH || el.scrollWidth > maxW)) {
      size -= 0.5;
      el.style.fontSize = `${size.toFixed(1)}px`;
    }
  }

  function fitPopupTexts() {
    if (!els.questionOverlay || els.questionOverlay.classList.contains('hidden')) return;
    fitTextToBox(els.questionText, 11);
    fitTextToBox(els.txtQOpt0, 10);
    fitTextToBox(els.txtQOpt1, 10);
  }

  function updateQuizReloaderUi(isCorrectDone) {
    const badge = els.quizReloaderBadge;
    if (!badge || !session) return;
    badge.classList.remove('is-fast', 'is-medium', 'is-slow', 'is-answered');
    if (isCorrectDone) {
      badge.classList.add('is-answered');
      return;
    }
    const elapsedQ = Math.max(0, session.elapsed - (session.questionOpenElapsed || 0));
    if (elapsedQ <= 2.5) badge.classList.add('is-fast');
    else if (elapsedQ <= 5.0) badge.classList.add('is-medium');
    else badge.classList.add('is-slow');
  }

  function renderQuestionInPanel(q) {
    els.feedbackBannerImg.classList.add('hidden');
    els.questionText.textContent = q.prompt;
    els.txtQOpt0.textContent = q.options[0].text;
    els.txtQOpt1.textContent = q.options[1].text;
    els.imgQOpt0.src = ASSETS.optDefault;
    els.imgQOpt1.src = ASSETS.optDefault;
    els.iconQOpt0.classList.add('hidden');
    els.iconQOpt1.classList.add('hidden');
    els.iconQOpt0.textContent = '';
    els.iconQOpt1.textContent = '';
    els.btnQOpt0.classList.remove('is-correct-choice', 'is-wrong-choice');
    els.btnQOpt1.classList.remove('is-correct-choice', 'is-wrong-choice');
    els.btnQOpt0.disabled = false;
    els.btnQOpt1.disabled = false;
    updateQuizReloaderUi(false);
    els.questionOverlay.classList.remove('hidden');
    requestAnimationFrame(fitPopupTexts);
  }

  function showReloadQuestion(laneIdx) {
    clearTimeout(qTimer);
    qLock = false;
    const q = Core.openReloadQuestion(session, laneIdx);
    if (!q) return;
    renderQuestionInPanel(q);
  }

  function handleOptionAnswer(chosenIdx) {
    if (qLock || !session || session.status !== 'reloading') return;
    qLock = true;
    const res = Core.answerReloadQuestion(session, chosenIdx);
    if (!res.valid) return;

    els.btnQOpt0.disabled = true;
    els.btnQOpt1.disabled = true;

    const pickedImg = chosenIdx === 0 ? els.imgQOpt0 : els.imgQOpt1;
    const pickedBtn = chosenIdx === 0 ? els.btnQOpt0 : els.btnQOpt1;
    const pickedIcon = chosenIdx === 0 ? els.iconQOpt0 : els.iconQOpt1;

    if (res.correct) {
      AudioMgr.playSfx('correct');
      AudioMgr.playSfx('reload');
      updateQuizReloaderUi(true);
      pickedImg.src = ASSETS.optCorrect;
      pickedBtn.classList.add('is-correct-choice');
      pickedIcon.textContent = '✓';
      pickedIcon.classList.remove('hidden');
      els.feedbackBannerImg.src = ASSETS.bannerCorrect;
      els.feedbackBannerImg.classList.remove('hidden');
      syncBattleDom();

      qTimer = setTimeout(() => {
        if (!session || session.status === 'gameover') return;
        Core.resumeFromReload(session);
        els.questionOverlay.classList.add('hidden');
        syncBattleDom();
        if (session.status === 'won') {
          showStarOutcome();
          rafId = 0;
        }
      }, 580);
    } else {
      AudioMgr.playSfx('wrong');
      pickedImg.src = ASSETS.optWrong;
      pickedBtn.classList.add('is-wrong-choice');
      pickedIcon.textContent = '✕';
      pickedIcon.classList.remove('hidden');
      els.feedbackBannerImg.src = ASSETS.bannerWrong;
      els.feedbackBannerImg.classList.remove('hidden');

      qTimer = setTimeout(() => {
        if (!session || session.status !== 'reloading' || !session.activeQuestion) return;
        qLock = false;
        renderQuestionInPanel(session.activeQuestion);
      }, 750);
    }
  }

  function handleLaneTap(laneIdx) {
    if (!session || activeScreen !== 'game' || session.status !== 'playing') return;
    const res = Core.fireCannon(session, laneIdx);
    if (res.empty) {
      AudioMgr.playSfx('empty');
      showReloadQuestion(laneIdx);
      return;
    }
    if (res.fired) {
      AudioMgr.playSfx('shoot');
      spawnMuzzleBlast(laneIdx);
      syncBattleDom();
    }
  }

  function updateDangerEffects(danger) {
    const active = !!(danger && danger.active && activeScreen === 'game' && session && (session.status === 'playing' || session.status === 'reloading') && !session.paused);
    const intensity = active ? (danger.intensity || 0) : 0;
    if (els.dangerVignette) els.dangerVignette.classList.toggle('hidden', !active);
    if (els.hazardLineImg) els.hazardLineImg.classList.toggle('is-danger', active);
    AudioMgr.setDangerWarning(active, intensity);
  }

  function showStarOutcome() {
    updateDangerEffects(null);
    const res = Core.recordVictoryStar(saveData, session);
    saveData = res.save;
    Core.saveGameData(window.localStorage, saveData);
    AudioMgr.playSfx('victory');

    if (res.starEarnedNow) {
      els.starBgImg.src = ASSETS.starBgEarned;
      els.starImg.classList.remove('is-greyed');
      els.starAura.classList.remove('hidden');
    } else {
      els.starBgImg.src = ASSETS.starBgLocked;
      els.starImg.classList.add('is-greyed');
      els.starAura.classList.add('hidden');
    }
    showScreen('star');
  }

  function spawnBreachExplosion(laneIdx, stage) {
    // Strictly confine all explosion VFX & smoke to the single breached gun lane (never spill onto nearby guns)
    const xPct = Core.LANE_CENTERS_PCT[laneIdx >= 0 ? laneIdx : 2];
    const yPct = stage === 'final' ? 80.5 : 77.5;
    const flashRadius = stage === 'final' ? 36 : stage === 'primary' ? 30 : 22;

    // White-hot core fireball + shockwave ring tight on this gun
    particles.push({
      kind: 'flash',
      xPct,
      yPct,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: -12,
      r: flashRadius,
      color: '#fff7ed',
      life: 0,
      maxLife: 0.3
    });
    particles.push({
      kind: 'ring',
      xPct,
      yPct,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
      r: 10,
      grow: stage === 'final' ? 68 : 54,
      color: stage === 'secondary' ? '#38bdf8' : '#fb923c',
      life: 0,
      maxLife: 0.42
    });

    // Flying charred metal debris chunks staying mostly within the damaged cannon bay
    const debrisCount = stage === 'final' ? 10 : 8;
    for (let i = 0; i < debrisCount; i++) {
      const ang = -Math.PI * 0.8 + Math.random() * Math.PI * 0.6;
      const spd = 48 + Math.random() * 95;
      particles.push({
        kind: 'debris',
        xPct: xPct + (Math.random() - 0.5) * 3,
        yPct,
        dx: 0,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        r: 2.8 + Math.random() * 3.0,
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 14,
        color: i % 3 === 0 ? '#94a3b8' : (i % 3 === 1 ? '#334155' : '#ea580c'),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35
      });
    }

    // Electrical short-circuit lightning arcs localized to this breached cannon
    for (let i = 0; i < 5; i++) {
      particles.push({
        kind: 'arc',
        xPct: xPct + (Math.random() - 0.5) * 4.5,
        yPct: yPct + (Math.random() - 0.5) * 5,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        arcDx: (Math.random() - 0.5) * 32,
        arcDy: (Math.random() - 0.5) * 26,
        color: i % 2 === 0 ? '#7dd3fc' : '#fef08a',
        life: 0,
        maxLife: 0.22 + Math.random() * 0.12
      });
    }

    // Flying fiery embers
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 65 + Math.random() * 115;
      particles.push({
        kind: 'spark',
        xPct: xPct + (Math.random() - 0.5) * 3,
        yPct,
        dx: 0,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.2 + Math.random() * 2.0,
        color: i % 2 === 0 ? '#fde047' : '#fb923c',
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3
      });
    }

    // Rising smoke column strictly centered over the breached cannon (without obscuring neighbor cannons)
    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.55;
      const spd = 28 + Math.random() * 52;
      particles.push({
        kind: 'smoke',
        xPct: xPct + (Math.random() - 0.5) * 2.6,
        yPct: yPct + (Math.random() - 0.5) * 2.5,
        dx: 0,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 8 + Math.random() * 7,
        grow: 18 + Math.random() * 12,
        color: i % 2 === 0 ? 'rgba(30, 41, 59, 0.74)' : 'rgba(71, 85, 105, 0.62)',
        life: 0,
        maxLife: 0.75 + Math.random() * 0.4
      });
    }
  }

  function clearBreachStageTimers() {
    breachStageTimers.forEach((t) => clearTimeout(t));
    breachStageTimers = [];
  }

  function triggerBreachSequence(breachedLane) {
    clearTimeout(qTimer);
    clearTimeout(breachTimer);
    clearBreachStageTimers();
    cancelAnimationFrame(breachRafId);
    qLock = true;
    updateDangerEffects(null);
    els.questionOverlay.classList.add('hidden');
    els.hazardLineImg.classList.add('is-breached');
    els.breachBanner.classList.remove('hidden');

    const laneX = Core.LANE_CENTERS_PCT[breachedLane >= 0 ? breachedLane : 2];
    if (els.labDestructionOverlay) {
      els.labDestructionOverlay.style.setProperty('--breach-x', `${laneX}%`);
      els.labDestructionOverlay.classList.remove('hidden');
    }

    // Stage 1 (0ms): Germ slams hazard wall & ONLY that lane's cannon, shockwave impact + shake
    if (session && session.breachedEnemy) {
      const bEl = enemyDomMap.get(session.breachedEnemy.id);
      if (bEl) bEl.classList.add('is-breacher');
    }
    if (cannonEls[breachedLane] && cannonEls[breachedLane].slot) {
      cannonEls[breachedLane].slot.classList.add('is-destroyed');
    }
    if (els.gameFrame) els.gameFrame.classList.add('is-breaching', 'is-breach-shake');
    AudioMgr.playSfx('smash');
    spawnFxBurst(laneX, 70, '#f97316', 14, '#fecaca');

    // Stage 2 (170ms): Primary cannon fireball, sparks & smoke strictly on the breached gun
    breachStageTimers.push(setTimeout(() => {
      if (activeScreen !== 'game') return;
      AudioMgr.playSfx('gunDestroyed');
      spawnBreachExplosion(breachedLane, 'primary');
    }, 170));

    // Stage 3 (540ms): Short-circuit sparks & secondary blast inside the SAME breached gun bay
    breachStageTimers.push(setTimeout(() => {
      if (activeScreen !== 'game') return;
      spawnBreachExplosion(breachedLane, 'secondary');
    }, 540));

    // Stage 4 (940ms): Final rupture of ONLY that destroyed cannon before Game Over
    breachStageTimers.push(setTimeout(() => {
      if (activeScreen !== 'game') return;
      spawnBreachExplosion(breachedLane, 'final');
    }, 940));

    // Smooth canvas particle simulation across the full 1.5s lab destruction window
    let bPrev = 0;
    const stepFx = (ts) => {
      if (activeScreen !== 'game') return;
      const dtFx = bPrev ? Math.min(0.05, (ts - bPrev) / 1000) : 0.016;
      bPrev = ts;
      renderParticles(dtFx);
      breachRafId = requestAnimationFrame(stepFx);
    };
    breachRafId = requestAnimationFrame(stepFx);

    // Exact 1.5s transition to Game Over screen
    breachTimer = setTimeout(() => {
      cancelAnimationFrame(breachRafId);
      breachRafId = 0;
      clearBreachStageTimers();
      if (activeScreen !== 'game') return;
      els.breachBanner.classList.add('hidden');
      if (els.labDestructionOverlay) els.labDestructionOverlay.classList.add('hidden');
      els.hazardLineImg.classList.remove('is-breached');
      if (els.gameFrame) els.gameFrame.classList.remove('is-breaching', 'is-breach-shake');
      AudioMgr.playSfx('gameover');
      showScreen('gameover');
    }, 1500);
  }

  function spawnDyingCorpse(kill) {
    if (!kill) return;
    if (!kill.deathSprite) {
      if (!kill.sprite) return;
      const holder = document.createElement('div');
      holder.className = 'dying-enemy is-standard-blast';
      holder.style.left = `${kill.xPct.toFixed(2)}%`;
      holder.style.top = `${kill.yPct.toFixed(2)}%`;
      const img = document.createElement('img');
      img.alt = '';
      img.src = resolveMedia(kill.sprite);
      holder.appendChild(img);
      els.enemiesLayer.appendChild(holder);
      const tid = setTimeout(() => {
        holder.remove();
      }, 480);
      dyingTimers.push(tid);
      return;
    }
    const holder = document.createElement('div');
    holder.className = 'dying-enemy';
    if (kill.typeKey === 'pinkSpiky') holder.classList.add('is-char1');
    else if (kill.typeKey === 'purpleTentacle') holder.classList.add('is-char2');
    else if (kill.typeKey === 'blueSlime') holder.classList.add('is-char3');
    else if (kill.typeKey === 'yellowTickler') holder.classList.add('is-char4');
    else if (kill.typeKey === 'orangeNacheee') holder.classList.add('is-char5');
    holder.style.left = `${kill.xPct.toFixed(2)}%`;
    holder.style.top = `${kill.yPct.toFixed(2)}%`;
    const img = document.createElement('img');
    img.alt = '';
    img.src = resolveMedia(kill.deathSprite, `death_${kill.id || Date.now()}`);
    holder.appendChild(img);
    els.enemiesLayer.appendChild(holder);
    const tid = setTimeout(() => {
      holder.remove();
    }, 1550);
    dyingTimers.push(tid);
  }

  function clearBattleDom() {
    clearTimeout(qTimer);
    clearTimeout(breachTimer);
    clearBreachStageTimers();
    cancelAnimationFrame(breachRafId);
    breachRafId = 0;
    dyingTimers.forEach((t) => clearTimeout(t));
    dyingTimers = [];
    qLock = false;
    updateDangerEffects(null);
    els.enemiesLayer.innerHTML = '';
    els.bulletsLayer.innerHTML = '';
    enemyDomMap.clear();
    bulletDomMap.clear();
    particles = [];
    els.questionOverlay.classList.add('hidden');
    els.breachBanner.classList.add('hidden');
    if (els.labDestructionOverlay) els.labDestructionOverlay.classList.add('hidden');
    els.hazardLineImg.classList.remove('is-breached');
    if (els.gameFrame) els.gameFrame.classList.remove('is-breaching', 'is-breach-shake');
  }

  function startBattle(videoObj) {
    const vid = videoObj && Core.validateVideoEntry(videoObj).valid
      ? videoObj
      : Core.selectRandomVideo(false);
    selectedVideo = vid;
    clearBattleDom();
    buildDeck();
    // Launch always uses 'normal' unless the commented #difficulty-picker testing UI is enabled
    session = Core.createBattleSession({
      videoEntry: vid,
      difficulty: els.difficultyPicker ? (saveData.difficulty || 'normal') : 'normal'
    });
    showScreen('game');
    syncBattleDom();
    lastTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tickLoop);
  }

  function tickLoop(ts) {
    if (activeScreen !== 'game' || !session) {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    // GDD §3.1 & §3.4: Enemies continue advancing even while reload question / feedback panel is open!
    if ((session.status === 'playing' || session.status === 'reloading') && !session.paused) {
      const ev = Core.tickBattle(session, dt);
      ev.hits.forEach((h) => {
        AudioMgr.playSfx('hit');
        spawnHitFireBurst(h.xPct, h.yPct, h.burstColor || (h.tier === 'super' ? '#e879f9' : '#fde047'));
      });
      ev.kills.forEach((k) => {
        AudioMgr.playSfx('splat');
        if (k.deathSprite) {
          spawnFxBurst(k.xPct, k.yPct, k.burstColor || (k.tier === 'super' ? '#c084fc' : '#84cc16'), 20, k.ringColor || (k.tier === 'super' ? '#a855f7' : '#4ade80'));
        } else {
          spawnGermBlastExplosion(k);
        }
        spawnDyingCorpse(k);
      });
      if (ev.loadedBullets && ev.loadedBullets.length) {
        AudioMgr.playSfx('reload');
        ev.loadedBullets.forEach((lb) => {
          const ui = cannonEls[lb.lane];
          const pip = ui && ui.pips && ui.pips[lb.ammo - 1];
          if (pip) {
            pip.classList.remove('just-loaded');
            void pip.offsetWidth;
            pip.classList.add('just-loaded');
          }
        });
      }
      syncBattleDom();
      updateDangerEffects(session.danger);
      if (session.status === 'reloading' && !qLock) {
        updateQuizReloaderUi(false);
      }

      if (ev.breached) {
        triggerBreachSequence(ev.breachedLane);
        rafId = 0;
        return;
      }
      if (ev.won) {
        showStarOutcome();
        rafId = 0;
        return;
      }
    }
    renderParticles(dt);
    rafId = requestAnimationFrame(tickLoop);
  }

  // Prevent mobile zoom-in lockups (iOS/Android pinch & rapid double-tap) and block accidental keypad/keyboard popups
  function dismissMobileKeyboard() {
    const ae = document.activeElement;
    if (ae && ae !== document.body && typeof ae.blur === 'function') {
      ae.blur();
    }
  }

  function toggleFullscreen() {
    dismissMobileKeyboard();
    const active = document.body.classList.toggle('is-stretched-fullscreen');
    const btn = els.btnFullscreen;
    if (btn) {
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.title = active ? 'Show Actual Asset Aspect (16:9)' : 'Stretch to Full Screen';
      const enterIcon = btn.querySelector('.fs-enter');
      const exitIcon = btn.querySelector('.fs-exit');
      if (enterIcon) enterIcon.classList.toggle('hidden', active);
      if (exitIcon) exitIcon.classList.toggle('hidden', !active);
    }
    fitPopupTexts();
  }

  if (els.btnFullscreen) {
    els.btnFullscreen.addEventListener('click', () => {
      AudioMgr.unlock();
      AudioMgr.playSfx('click');
      toggleFullscreen();
    });
  }

  ['gesturestart', 'gesturechange', 'gestureend'].forEach((evtName) => {
    document.addEventListener(evtName, (e) => {
      e.preventDefault();
    }, { passive: false });
  });

  document.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length > 1) {
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1) {
      e.preventDefault();
    }
  }, { passive: false });

  let lastTouchEndTs = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    const tapTarget = e.target && e.target.closest
      ? e.target.closest('button, .cannon-slot, .lane-hitbox')
      : null;
    if (now - lastTouchEndTs < 420) {
      e.preventDefault();
      if (tapTarget && !tapTarget.disabled && typeof tapTarget.click === 'function') {
        tapTarget.click();
      }
    }
    lastTouchEndTs = now;
    dismissMobileKeyboard();
  }, { passive: false });

  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (t && t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA') {
      setTimeout(dismissMobileKeyboard, 0);
    }
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      if (window.visualViewport.scale && window.visualViewport.scale > 1.01) {
        window.scrollTo(0, 0);
      }
      fitPopupTexts();
    });
  }

  // Event Listeners
  els.btnMute.addEventListener('click', () => {
    dismissMobileKeyboard();
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  });

  els.btnClose.addEventListener('click', () => {
    clearBattleDom();
    cancelAnimationFrame(rafId);
    rafId = 0;
    stopBriefing();
    if (activeScreen === 'game' || activeScreen === 'video' || activeScreen === 'gameover' || activeScreen === 'star') {
      showScreen('home');
    } else if (activeScreen === 'home' || activeScreen === 'demo') {
      showScreen('title');
    } else {
      const fromParam = new URLSearchParams(window.location.search).get('from') || 'rc-games';
      window.location.href = '../../index.html?view=' + encodeURIComponent(fromParam);
    }
  });

  els.btnTitleNext.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('click');
    // GDD §2.1 NAV-01/NAV-02: First opening -> Demo; Subsequent launches -> Home directly
    if (!saveData.demoCompleted) {
      demoIndex = 0;
      els.btnDemoSkip.classList.add('hidden');
      renderDemoSlide();
      showScreen('demo');
    } else {
      showScreen('home');
    }
  });

  els.btnDemoNext.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    if (demoIndex < ASSETS.demos.length - 1) {
      demoIndex += 1;
      renderDemoSlide();
    } else {
      saveData = Core.markDemoCompleted(saveData);
      Core.saveGameData(window.localStorage, saveData);
      showScreen('home');
    }
  });

  els.btnDemoSkip.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    showScreen('home');
  });

  // Testing-only Difficulty Selector listener (active when #difficulty-picker is uncommented in contamination-the-final-war.html)
  if (els.difficultyPicker) {
    els.difficultyPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.diff-btn');
      if (!btn) return;
      AudioMgr.unlock();
      AudioMgr.playSfx('click');
      saveData.difficulty = Core.resolveDifficulty(btn.dataset.difficulty).id;
      Core.saveGameData(window.localStorage, saveData);
      syncDifficultyUi();
    });
  }

  els.btnHomeDemo.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('click');
    demoIndex = 0;
    els.btnDemoSkip.classList.toggle('hidden', !saveData.demoCompleted);
    renderDemoSlide();
    showScreen('demo');
  });

  els.btnHomePlay.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('click');
    if (sessionVideoCompleted && selectedVideo) {
      startBattle(selectedVideo);
      return;
    }
    selectedVideo = Core.selectRandomVideo(false, selectedVideo ? selectedVideo.id : null);
    showScreen('video');
    startBriefing();
  });

  els.btnBriefingToggle.addEventListener('click', toggleBriefing);
  els.btnBriefingMini.addEventListener('click', toggleBriefing);

  // Allow rewinding to already-watched portion of video, block forward skipping past watchedMaxSec
  if (els.briefingTrack) {
    els.briefingTrack.addEventListener('click', (e) => {
      if (!selectedVideo) return;
      const r = els.briefingTrack.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      const targetSec = frac * (selectedVideo.durationSec || 12);
      if (targetSec <= watchedMaxSec) {
        briefingTime = targetSec;
        updateBriefingUi();
      }
    });
  }

  els.btnVideoNext.addEventListener('click', () => {
    if (!videoWatchedComplete) return;
    AudioMgr.playSfx('click');
    sessionVideoCompleted = true;
    startBattle(selectedVideo);
  });

  els.btnQOpt0.addEventListener('click', () => handleOptionAnswer(0));
  els.btnQOpt1.addEventListener('click', () => handleOptionAnswer(1));

  // GDD §2.1 RET-01: Retry restarts same video/bank immediately without rewatching video
  els.btnRetry.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    startBattle(selectedVideo);
  });

  // GDD §2.1 RET-02: Both Home and Play Again return to Home so next Play picks a fresh video
  els.btnStarHome.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    showScreen('home');
  });

  els.btnStarPlayAgain.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    showScreen('home');
  });

  // GDD §9.3 PERF-01: Prevent elapsed-time jumps when tab hidden/minimized or blurred
  document.addEventListener('visibilitychange', () => {
    if (!session) return;
    if (document.hidden) {
      session.paused = true;
      updateDangerEffects(null);
    } else {
      session.paused = false;
      lastTs = 0;
    }
  });

  window.addEventListener('resize', fitPopupTexts);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') els.btnMute.click();
    else if (k === 'escape') els.btnClose.click();
    else if (activeScreen === 'game' && ['1', '2', '3', '4', '5'].includes(k)) {
      handleLaneTap(Number(k) - 1);
    }
  });

  runPreloader();
})();
