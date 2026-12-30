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
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-2.webm',
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-3.webm',
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-4.webp',
      '../contamination-the-final-war-assets/cfw-page-2-demo/cfw-demo-2-5.webp'
    ],
    bullet: '../contamination-the-final-war-assets/sprites/bullet-golden.png',
    revolverBullet: '../contamination-the-final-war-assets/cfw-page-4-gameplay/cfw-bullet-1.webp',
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
    btnClose: document.getElementById('btn-close'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    btnMute: document.getElementById('btn-mute'),
    screens: {
      title: document.getElementById('screen-title'),
      demo: document.getElementById('screen-demo'),
      home: document.getElementById('screen-home'),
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
    demoVideo: document.getElementById('demo-video'),
    demoDots: document.getElementById('demo-dots'),
    btnDemoSkip: document.getElementById('btn-demo-skip'),
    btnDemoNext: document.getElementById('btn-demo-next'),

    // Home
    difficultyPicker: document.getElementById('difficulty-picker'),
    btnHomeDemo: document.getElementById('btn-home-demo'),
    btnHomePlay: document.getElementById('btn-home-play'),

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

    // Shared 10-Bullet Revolver HUD (Pages 4-1 & 4-2)
    revolverHud: document.getElementById('revolver-hud'),
    revolverWheel: document.getElementById('revolver-wheel'),
    revolverSlots: document.getElementById('revolver-slots'),
    revolverCount: document.getElementById('revolver-count'),

    // Reload Quiz Dock (Pages 5-1, 5-2, 5-3 + 1/10 Count Badge)
    questionOverlay: document.getElementById('question-overlay'),
    questionPanelBox: document.getElementById('question-panel-box'),
    questionInner: document.getElementById('question-inner'),
    questionCountBadge: document.getElementById('question-count-badge'),
    questionText: document.getElementById('question-text'),
    btnQOpt0: document.getElementById('btn-q-opt-0'),
    btnQOpt1: document.getElementById('btn-q-opt-1'),
    imgQOpt0: document.getElementById('img-q-opt-0'),
    imgQOpt1: document.getElementById('img-q-opt-1'),
    txtQOpt0: document.getElementById('txt-q-opt-0'),
    txtQOpt1: document.getElementById('txt-q-opt-1'),
    memorizeAnswerOverlay: document.getElementById('memorize-answer-overlay'),
    memorizeBackdrop: document.getElementById('memorize-backdrop'),
    memorizeCard: document.getElementById('memorize-card'),
    memorizePill: document.getElementById('memorize-pill'),
    memorizePillText: document.getElementById('memorize-pill-text'),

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
  let session = null;
  let rafId = 0;
  let lastTs = 0;
  let qLock = false;
  let qTimer = 0;
  let autoReloadTimer = 0;
  let bayTimer = 0;
  let qSwapTimer = 0;
  let memorizeTimer = 0;
  let memorizeReturnTimer = 0;
  let memorizeStartTransform = '';
  let memorizeSourceBtn = null;
  let bayTransitionState = 'revolver'; // 'revolver' | 'revolver-exiting' | 'quiz-entering' | 'quiz' | 'quiz-exiting' | 'revolver-entering'
  let breachTimer = 0;
  let breachStageTimers = [];
  let breachRafId = 0;
  let preloadedImages = [];
  const preloadedBlobUrls = new Map();
  let cannonEls = [];
  let revolverSlotEls = [];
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

  function showScreen(name) {
    activeScreen = name;
    document.body.setAttribute('data-screen', name);
    Object.keys(els.screens).forEach((k) => {
      if (els.screens[k]) els.screens[k].classList.toggle('active', k === name);
    });
    if (name !== 'demo' && els.demoVideo) {
      try { els.demoVideo.pause(); } catch (_e) {}
    }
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
        videoEls: els.demoVideo ? [els.demoVideo] : [],
        concurrency: 4,
        audioTimeoutMs: 25000,
        imageTimeoutMs: 10000,
        videoTimeoutMs: 20000,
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

  function syncDemoEdgeExtensions(src, hidden) {
    const core = els.demoImg ? els.demoImg.closest('.scene-core') : null;
    if (!core) return;
    core.querySelectorAll('.edge-fill').forEach((wrap) => {
      wrap.classList.toggle('hidden', !!hidden);
      if (!hidden && src) {
        const img = wrap.querySelector('img');
        if (img) img.src = src;
      }
    });
  }

  function renderDemoSlide() {
    const rawSlide = ASSETS.demos[demoIndex] || ASSETS.demos[0];
    const isVideo = /\.(webm|mp4)$/i.test(rawSlide);
    const nextSrc = resolveMedia(rawSlide);
    if (isVideo && els.demoVideo) {
      els.demoImg.classList.add('hidden');
      syncDemoEdgeExtensions('', true);
      els.demoVideo.classList.remove('hidden');
      els.demoVideo.muted = true;
      els.demoVideo.loop = true;
      els.demoVideo.playsInline = true;
      if (els.demoVideo.getAttribute('src') !== nextSrc && els.demoVideo.src !== nextSrc) {
        els.demoVideo.src = nextSrc;
      }
      try { els.demoVideo.currentTime = 0; } catch (_e) {}
      const p = els.demoVideo.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      if (els.demoVideo) {
        try { els.demoVideo.pause(); } catch (_e) {}
        els.demoVideo.classList.add('hidden');
      }
      els.demoImg.classList.remove('hidden');
      els.demoImg.src = nextSrc;
      syncDemoEdgeExtensions(nextSrc, false);
    }
    els.demoDots.innerHTML = ASSETS.demos
      .map((_, i) => `<span class="demo-dot${i === demoIndex ? ' active' : ''}"></span>`)
      .join('');
  }

  // Build 4 Portrait Cannons + Hitboxes + 10-Slot Revolver Magazine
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
        <div class="cannon-sprite-box">
          <img src="${resolveMedia(ASSETS.cannonIdle)}" alt="Cannon ${i + 1}" class="cannon-sprite">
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
        spriteEl: slot.querySelector('.cannon-sprite'),
        animState: 'idle',
        lastShotCount: 0
      });
    }

    if (els.revolverSlots) {
      els.revolverSlots.innerHTML = '';
      revolverSlotEls = [];
      const cx = 50.0;
      const cy = 50.2;
      const radiusPct = 30.1;
      for (let i = 0; i < Core.MAX_AMMO; i++) {
        const rad = (-90 + i * (360 / Core.MAX_AMMO)) * Math.PI / 180;
        const px = cx + radiusPct * Math.cos(rad);
        const py = cy + radiusPct * Math.sin(rad);
        const img = document.createElement('img');
        img.src = resolveMedia(ASSETS.revolverBullet);
        img.alt = '';
        img.className = 'revolver-slot';
        img.style.left = `${px.toFixed(2)}%`;
        img.style.top = `${py.toFixed(2)}%`;
        els.revolverSlots.appendChild(img);
        revolverSlotEls.push(img);
      }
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
    const ammo = session.ammo || 0;
    const isReloadingQuiz = session.status === 'reloading';
    const isActivelyLoading = (session.reloadTarget || 0) > ammo;
    const isEmpty = !isUnlimited && ammo <= 0 && !isActivelyLoading;

    // Update 4 portrait cannons (firing/damage GIFs & shared empty state)
    session.cannons.forEach((c, idx) => {
      const ui = cannonEls[idx];
      if (!ui) return;
      ui.slot.classList.toggle('is-empty', isEmpty);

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
    });

    // Switch strictly sequentially between Revolver (bullets) and Quiz Panel (Q&A) — zero overlap
    if (els.revolverHud) {
      const showRevolver = bayTransitionState === 'revolver' || bayTransitionState === 'revolver-exiting' || bayTransitionState === 'revolver-entering';
      els.revolverHud.classList.toggle('hidden', !showRevolver);
      els.revolverHud.classList.toggle('is-empty', isEmpty);
      els.revolverHud.classList.toggle('is-reloading', isActivelyLoading);
    }
    if (els.revolverCount) {
      els.revolverCount.textContent = ammo > 0 ? String(ammo) : '';
      els.revolverCount.classList.toggle('hidden', isEmpty);
    }
    revolverSlotEls.forEach((slotEl, pIdx) => {
      slotEl.classList.toggle('spent', pIdx >= ammo);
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

  function fitTextToBox(el, minPx, boundsEl) {
    if (!el) return 15;
    el.style.fontSize = '';
    const ref = boundsEl || el;
    const cs = window.getComputedStyle(ref);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    let size = parseFloat(window.getComputedStyle(el).fontSize) || 18;
    const maxW = Math.max(24, ref.clientWidth - padX);
    const maxH = Math.max(18, ref.clientHeight - padY);
    while (size > minPx && (el.scrollHeight > maxH + 1 || el.scrollWidth > maxW + 1)) {
      size -= 0.5;
      el.style.fontSize = `${size.toFixed(1)}px`;
    }
    return size;
  }

  function fitPopupTexts() {
    if (!els.questionOverlay || els.questionOverlay.classList.contains('hidden')) return;

    // 1. Reset dynamic sizing overrides cleanly
    els.questionOverlay.style.top = '';
    if (els.questionPanelBox) {
      els.questionPanelBox.style.height = '';
    }
    [els.btnQOpt0, els.btnQOpt1].forEach((b) => {
      if (!b) return;
      b.style.width = '';
      b.style.height = '';
    });

    const ovW = els.questionOverlay.clientWidth || 360;
    const ovH = els.questionOverlay.clientHeight || 240;

    // 2. Keep the large visible wooden panel size by default; only grow gently if lengthy (never shrink!)
    let qSize = fitTextToBox(els.questionText, 10.5, els.questionInner);
    const qLen = (els.questionText && els.questionText.textContent) ? els.questionText.textContent.length : 0;
    if (els.questionPanelBox && (qSize < 13.5 || qLen > 70)) {
      const baseH = els.questionPanelBox.getBoundingClientRect().height || ovH * 0.48;
      const optReserve = ovH * 0.45; // strict space reserved for Option A + Option B + gaps
      const maxSafePanelH = Math.max(baseH, Math.min(ovH * 0.52, ovH - optReserve));
      const targetPanelH = Math.min(maxSafePanelH, baseH * (qLen > 80 ? 1.08 : 1.04));
      if (targetPanelH > baseH) {
        els.questionPanelBox.style.height = `${targetPanelH.toFixed(1)}px`;
        qSize = fitTextToBox(els.questionText, 10.0, els.questionInner);
      }
    }

    // 3. Keep options bold & wide aligned with the question board; expand both identically when long
    const lenA = (els.txtQOpt0 && els.txtQOpt0.textContent) ? els.txtQOpt0.textContent.length : 0;
    const lenB = (els.txtQOpt1 && els.txtQOpt1.textContent) ? els.txtQOpt1.textContent.length : 0;
    const maxOptLen = Math.max(lenA, lenB);
    const sharedW = maxOptLen > 24 ? '93%' : '90%';
    [els.btnQOpt0, els.btnQOpt1].forEach((b) => {
      if (b) b.style.width = sharedW;
    });

    let size0 = fitTextToBox(els.txtQOpt0, 10.0, els.btnQOpt0);
    let size1 = fitTextToBox(els.txtQOpt1, 10.0, els.btnQOpt1);
    let sharedFont = Math.min(size0, size1);

    if ((sharedFont < 14.0 || maxOptLen > 26) && els.btnQOpt0 && els.btnQOpt1) {
      const panelRect = els.questionPanelBox ? els.questionPanelBox.getBoundingClientRect() : null;
      const ovRect = els.questionOverlay.getBoundingClientRect();
      const usedTop = panelRect ? Math.max(0, panelRect.bottom - ovRect.top) : ovRect.height * 0.42;
      const availForOpts = Math.max(72, ovRect.height - usedTop - 16);
      const tallPillH = Math.max(els.btnQOpt0.clientHeight || 36, Math.min(availForOpts * 0.44, ovW * 0.145));
      els.btnQOpt0.style.height = `${tallPillH.toFixed(1)}px`;
      els.btnQOpt1.style.height = `${tallPillH.toFixed(1)}px`;
      size0 = fitTextToBox(els.txtQOpt0, 10.0, els.btnQOpt0);
      size1 = fitTextToBox(els.txtQOpt1, 10.0, els.btnQOpt1);
      sharedFont = Math.min(size0, size1);
    }

    // Apply synchronized identical font size across Option A & Option B
    const syncedPx = `${sharedFont.toFixed(1)}px`;
    if (els.txtQOpt0) els.txtQOpt0.style.fontSize = syncedPx;
    if (els.txtQOpt1) els.txtQOpt1.style.fontSize = syncedPx;
  }

  function initEdgeExtensions() {
    document.querySelectorAll('.scene-core').forEach((coreEl) => {
      if (coreEl.querySelector('.edge-fill, .edge-fill-clip-top')) return;
      const mainBg = coreEl.querySelector('.bg-full');
      if (!mainBg) return;
      const src = mainBg.getAttribute('src');
      if (coreEl.id === 'game-frame') {
        // All 5 lawn rows are natively baked into cfw-page-4-gameplay-bg.webp (1080x2458)
        // so every device (iPhone SE through iPhone 16 Pro Max) renders the exact same 5 rows with zero extra seam
        return;
      }
      const topWrap = document.createElement('div');
      topWrap.className = 'edge-fill edge-fill-top';
      topWrap.setAttribute('aria-hidden', 'true');
      const topClone = document.createElement('img');
      topClone.src = src;
      topClone.alt = '';
      topWrap.appendChild(topClone);

      const botWrap = document.createElement('div');
      botWrap.className = 'edge-fill edge-fill-bottom';
      botWrap.setAttribute('aria-hidden', 'true');
      const botClone = document.createElement('img');
      botClone.src = src;
      botClone.alt = '';
      botWrap.appendChild(botClone);

      coreEl.insertBefore(botWrap, mainBg);
      coreEl.insertBefore(topWrap, mainBg);
    });
  }

  function syncStarEdgeExtensions(src) {
    const core = els.starBgImg ? els.starBgImg.closest('.scene-core') : null;
    if (!core) return;
    core.querySelectorAll('.edge-fill img').forEach((img) => {
      img.src = src;
    });
  }

  function clearMemorizeShowcase() {
    clearTimeout(memorizeTimer);
    clearTimeout(memorizeReturnTimer);
    memorizeTimer = 0;
    memorizeReturnTimer = 0;
    memorizeStartTransform = '';
    if (session) session.showingRightAnswer = false;
    if (memorizeSourceBtn) {
      memorizeSourceBtn.classList.remove('is-source-launched', 'is-source-landed');
      memorizeSourceBtn = null;
    }
    if (!els.memorizeAnswerOverlay) return;
    els.memorizeAnswerOverlay.classList.add('hidden');
    els.memorizeAnswerOverlay.setAttribute('aria-hidden', 'true');
    if (els.memorizeBackdrop) els.memorizeBackdrop.classList.remove('is-visible');
    if (els.memorizeCard) {
      els.memorizeCard.classList.remove('is-visible', 'is-returning');
      els.memorizeCard.style.transition = '';
      els.memorizeCard.style.transform = '';
    }
    if (els.memorizePillText) {
      els.memorizePillText.style.fontSize = '';
    }
  }

  function launchMemorizeAnswerShowcase(sourceBtn, answerText) {
    if (!els.memorizeAnswerOverlay || !els.memorizeCard || !els.memorizePillText) return;
    clearMemorizeShowcase();
    if (session) session.showingRightAnswer = true;
    memorizeSourceBtn = sourceBtn || null;
    els.memorizePillText.textContent = answerText;
    els.memorizeAnswerOverlay.classList.remove('hidden');
    els.memorizeAnswerOverlay.setAttribute('aria-hidden', 'false');
    els.memorizeCard.style.transition = 'none';
    els.memorizeCard.style.transform = 'none';
    fitTextToBox(els.memorizePillText, 12, els.memorizePill);

    const srcRect = sourceBtn ? sourceBtn.getBoundingClientRect() : null;
    const dstRect = els.memorizeCard.getBoundingClientRect();
    let startTransform = 'translate3d(0, 140px, 0) scale(0.76)';
    if (srcRect && srcRect.width > 0 && dstRect && dstRect.width > 0) {
      const dx = (srcRect.left + srcRect.width / 2) - (dstRect.left + dstRect.width / 2);
      const dy = (srcRect.top + srcRect.height / 2) - (dstRect.top + dstRect.height / 2);
      const sx = Math.max(0.45, Math.min(1.05, srcRect.width / dstRect.width));
      const sy = Math.max(0.45, Math.min(1.05, srcRect.height / dstRect.height));
      startTransform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    }
    memorizeStartTransform = startTransform;
    els.memorizeCard.style.transform = startTransform;
    if (memorizeSourceBtn) {
      memorizeSourceBtn.classList.add('is-source-launched');
    }
    void els.memorizeCard.offsetWidth;

    requestAnimationFrame(() => {
      if (!els.memorizeCard || els.memorizeAnswerOverlay.classList.contains('hidden')) return;
      els.memorizeCard.style.transition = 'transform 0.50s cubic-bezier(0.22, 1.16, 0.36, 1), opacity 0.28s ease';
      els.memorizeCard.style.transform = 'translate3d(0, 0, 0) scale(1)';
      els.memorizeCard.classList.add('is-visible');
      if (els.memorizeBackdrop) els.memorizeBackdrop.classList.add('is-visible');
    });
  }

  function returnMemorizeAnswerShowcase(onDone) {
    if (!els.memorizeAnswerOverlay || !els.memorizeCard || els.memorizeAnswerOverlay.classList.contains('hidden')) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    const targetBtn = memorizeSourceBtn;
    const returnTransform = memorizeStartTransform || 'translate3d(0, 140px, 0) scale(0.76)';
    els.memorizeCard.classList.add('is-returning');
    if (els.memorizeBackdrop) els.memorizeBackdrop.classList.remove('is-visible');
    els.memorizeCard.style.transition = 'transform 0.50s cubic-bezier(0.42, 0, 0.2, 1), opacity 0.30s ease 0.22s';
    els.memorizeCard.style.transform = returnTransform;

    memorizeReturnTimer = setTimeout(() => {
      if (targetBtn) {
        targetBtn.classList.remove('is-source-launched');
        targetBtn.classList.add('is-source-landed');
      }
      if (els.memorizeAnswerOverlay) {
        els.memorizeAnswerOverlay.classList.add('hidden');
        els.memorizeAnswerOverlay.setAttribute('aria-hidden', 'true');
      }
      if (els.memorizeCard) {
        els.memorizeCard.classList.remove('is-visible', 'is-returning');
        els.memorizeCard.style.transition = '';
        els.memorizeCard.style.transform = '';
      }
      memorizeStartTransform = '';
      memorizeSourceBtn = null;
      if (session) session.showingRightAnswer = false;
      if (typeof onDone === 'function') onDone();
    }, 520);
  }

  function markQuestionUsed(qId) {
    if (!qId) return;
    if (!Array.isArray(saveData.usedQuestionIds)) saveData.usedQuestionIds = [];
    if (!saveData.usedQuestionIds.includes(qId)) {
      saveData.usedQuestionIds.push(qId);
      if (saveData.usedQuestionIds.length >= Core.QUESTION_BANK.length) {
        saveData.usedQuestionIds = [qId];
      }
      Core.saveGameData(window.localStorage, saveData);
    }
  }

  function applyQuestionContent(q) {
    if (q && q.id) markQuestionUsed(q.id);
    if (els.questionCountBadge && session) {
      const totalQ = Math.max(1, session.totalQuestions || Core.REQUIRED_CORRECT_ANSWERS || 10);
      const qNum = Math.min(totalQ, (session.completedIds ? session.completedIds.length : 0) + 1);
      els.questionCountBadge.textContent = `${qNum}/${totalQ}`;
    }
    els.questionText.textContent = q.prompt;
    els.txtQOpt0.textContent = q.options[0].text;
    els.txtQOpt1.textContent = q.options[1].text;
    els.imgQOpt0.src = ASSETS.optDefault;
    els.imgQOpt1.src = ASSETS.optDefault;
    els.btnQOpt0.classList.remove('is-correct-choice', 'is-wrong-choice', 'is-source-launched', 'is-source-landed');
    els.btnQOpt1.classList.remove('is-correct-choice', 'is-wrong-choice', 'is-source-launched', 'is-source-landed');
    els.btnQOpt0.disabled = false;
    els.btnQOpt1.disabled = false;
    requestAnimationFrame(fitPopupTexts);
  }

  function renderQuestionInPanel(q, isBayOpen) {
    clearMemorizeShowcase();
    clearTimeout(qSwapTimer);
    qSwapTimer = 0;
    applyQuestionContent(q);
    els.questionOverlay.classList.remove('is-q-swapping-out', 'is-q-swapping-in', 'is-bay-exiting', 'is-bay-entering');
    if (isBayOpen) {
      clearTimeout(bayTimer);
      // Phase 1: Revolver exits completely first (Q&A stays hidden — zero overlap)
      bayTransitionState = 'revolver-exiting';
      els.questionOverlay.classList.add('hidden');
      if (els.revolverHud) {
        els.revolverHud.classList.remove('hidden', 'is-bay-entering');
        void els.revolverHud.offsetWidth;
        els.revolverHud.classList.add('is-bay-exiting');
      }
      bayTimer = setTimeout(() => {
        if (!session || session.status !== 'reloading') {
          bayTimer = 0;
          bayTransitionState = 'revolver';
          if (els.revolverHud) els.revolverHud.classList.remove('is-bay-exiting');
          return;
        }
        // Phase 2: Hide revolver completely, then enter Q&A
        bayTransitionState = 'quiz-entering';
        if (els.revolverHud) {
          els.revolverHud.classList.remove('is-bay-exiting');
          els.revolverHud.classList.add('hidden');
        }
        els.questionOverlay.classList.remove('hidden');
        void els.questionOverlay.offsetWidth;
        els.questionOverlay.classList.add('is-bay-entering');
        requestAnimationFrame(fitPopupTexts);
        bayTimer = setTimeout(() => {
          bayTimer = 0;
          bayTransitionState = 'quiz';
          els.questionOverlay.classList.remove('is-bay-entering');
        }, 600);
      }, 500);
    } else {
      bayTransitionState = 'quiz';
      els.questionOverlay.classList.remove('hidden');
      if (els.revolverHud) els.revolverHud.classList.add('hidden');
    }
    AudioMgr.setHeartbeat(true);
  }

  function swapToNextQuestion(nextQ) {
    if (!nextQ || !els.questionOverlay) return;
    clearTimeout(qSwapTimer);
    els.questionOverlay.classList.remove('is-q-swapping-in', 'is-bay-entering');
    els.questionOverlay.classList.add('is-q-swapping-out');
    qSwapTimer = setTimeout(() => {
      qSwapTimer = 0;
      if (!session || session.status !== 'reloading' || !session.activeQuestion) return;
      applyQuestionContent(session.activeQuestion);
      els.questionOverlay.classList.remove('is-q-swapping-out');
      void els.questionOverlay.offsetWidth;
      els.questionOverlay.classList.add('is-q-swapping-in');
      qSwapTimer = setTimeout(() => {
        qSwapTimer = 0;
        els.questionOverlay.classList.remove('is-q-swapping-in');
        qLock = false;
      }, 620);
    }, 500);
  }

  function animateBayToRevolver(onComplete) {
    clearTimeout(bayTimer);
    clearTimeout(qSwapTimer);
    // Phase 1: Q&A exits completely first (Revolver stays hidden — zero overlap)
    bayTransitionState = 'quiz-exiting';
    if (els.revolverHud) {
      els.revolverHud.classList.remove('is-bay-entering', 'is-bay-exiting');
      els.revolverHud.classList.add('hidden');
    }
    els.questionOverlay.classList.remove('is-bay-entering', 'is-q-swapping-in', 'is-q-swapping-out');
    void els.questionOverlay.offsetWidth;
    els.questionOverlay.classList.add('is-bay-exiting');

    bayTimer = setTimeout(() => {
      if (!session || session.status === 'gameover') {
        bayTimer = 0;
        els.questionOverlay.classList.remove('is-bay-exiting');
        els.questionOverlay.classList.add('hidden');
        return;
      }
      // Phase 2: Hide Q&A completely, resume gameplay & spin Revolver back in
      els.questionOverlay.classList.remove('is-bay-exiting');
      els.questionOverlay.classList.add('hidden');
      bayTransitionState = 'revolver-entering';
      if (typeof onComplete === 'function') onComplete();
      if (els.revolverHud) {
        els.revolverHud.classList.remove('hidden', 'is-bay-exiting');
        void els.revolverHud.offsetWidth;
        els.revolverHud.classList.add('is-bay-entering');
      }
      bayTimer = setTimeout(() => {
        bayTimer = 0;
        bayTransitionState = 'revolver';
        if (els.revolverHud) els.revolverHud.classList.remove('is-bay-entering');
      }, 520);
    }, 500);
  }

  function showReloadQuestion(laneIdx) {
    clearTimeout(qTimer);
    clearTimeout(autoReloadTimer);
    autoReloadTimer = 0;
    clearTimeout(qSwapTimer);
    clearMemorizeShowcase();
    qLock = false;
    const q = Core.openReloadQuestion(session, laneIdx);
    if (!q) return;
    renderQuestionInPanel(q, true);
    syncBattleDom();
  }

  function handleOptionAnswer(chosenIdx) {
    if (qLock || !session || session.status !== 'reloading' || !session.activeQuestion) return;
    qLock = true;
    dismissMobileKeyboard();
    const prevQ = session.activeQuestion;
    const correctIdx = (prevQ.options[0] && prevQ.options[0].id === prevQ.correctOptionId) ? 0 : 1;
    const correctText = prevQ.options[correctIdx] ? prevQ.options[correctIdx].text : '';

    const res = Core.answerReloadQuestion(session, chosenIdx);
    if (!res.valid) {
      qLock = false;
      return;
    }

    els.btnQOpt0.disabled = true;
    els.btnQOpt1.disabled = true;

    const pickedImg = chosenIdx === 0 ? els.imgQOpt0 : els.imgQOpt1;
    const pickedBtn = chosenIdx === 0 ? els.btnQOpt0 : els.btnQOpt1;

    if (res.correct) {
      session.showingRightAnswer = true;
      AudioMgr.setHeartbeat(false);
      AudioMgr.playSfx('correct');
      AudioMgr.playSfx('reload');
      pickedImg.src = ASSETS.optCorrect;
      pickedBtn.classList.add('is-correct-choice');

      qTimer = setTimeout(() => {
        if (!session || session.status === 'gameover') return;
        qLock = false;
        animateBayToRevolver(() => {
          if (!session || session.status === 'gameover') return;
          session.showingRightAnswer = false;
          Core.resumeFromReload(session);
          syncBattleDom();
          if (session.status === 'won') {
            showStarOutcome();
            rafId = 0;
          }
        });
      }, 360);
    } else {
      session.showingRightAnswer = true;
      AudioMgr.playSfx('wrong');
      pickedImg.src = ASSETS.optWrong;
      pickedBtn.classList.add('is-wrong-choice');

      const correctBtn = correctIdx === 0 ? els.btnQOpt0 : els.btnQOpt1;
      const correctImg = correctIdx === 0 ? els.imgQOpt0 : els.imgQOpt1;
      if (correctImg && correctBtn) {
        correctImg.src = ASSETS.optCorrect;
        correctBtn.classList.add('is-correct-choice');
      }

      // Highlight right answer green, fly up to screen center, hold clearly, then return back to its exact origin button
      memorizeTimer = setTimeout(() => {
        if (!session || session.status !== 'reloading' || !session.activeQuestion) return;
        launchMemorizeAnswerShowcase(correctBtn, correctText);
        memorizeTimer = setTimeout(() => {
          if (!session || session.status !== 'reloading' || !session.activeQuestion) return;
          returnMemorizeAnswerShowcase(() => {
            if (!session || session.status !== 'reloading' || !session.activeQuestion) return;
            qTimer = setTimeout(() => {
              if (!session || session.status !== 'reloading' || !session.activeQuestion) return;
              swapToNextQuestion(session.activeQuestion);
            }, 220);
          });
        }, 1300);
      }, 200);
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
      if (res.nowEmpty && !autoReloadTimer) {
        // Automatically open the reload quiz right after the 10th shot — no tap on gun or revolver required
        autoReloadTimer = setTimeout(() => {
          autoReloadTimer = 0;
          if (!session || activeScreen !== 'game' || session.status !== 'playing' || session.ammo > 0) return;
          showReloadQuestion(laneIdx);
        }, 260);
      }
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

    const starBg = res.starEarnedNow ? ASSETS.starBgEarned : ASSETS.starBgLocked;
    els.starBgImg.src = starBg;
    syncStarEdgeExtensions(starBg);
    if (res.starEarnedNow) {
      els.starImg.classList.remove('is-greyed');
      els.starAura.classList.remove('hidden');
    } else {
      els.starImg.classList.add('is-greyed');
      els.starAura.classList.add('hidden');
    }
    AudioMgr.setHeartbeat(false);
    showScreen('star');
  }

  function spawnBreachExplosion(laneIdx, stage) {
    // Strictly confine all explosion VFX & smoke to the single breached gun lane (never spill onto nearby guns)
    const xPct = Core.LANE_CENTERS_PCT[laneIdx >= 0 ? laneIdx : 1];
    const yPct = stage === 'final' ? 62.62 : 60.67;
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
    clearTimeout(autoReloadTimer);
    autoReloadTimer = 0;
    clearTimeout(bayTimer);
    clearTimeout(qSwapTimer);
    bayTimer = 0;
    qSwapTimer = 0;
    bayTransitionState = 'revolver';
    clearMemorizeShowcase();
    clearTimeout(breachTimer);
    clearBreachStageTimers();
    cancelAnimationFrame(breachRafId);
    qLock = true;
    AudioMgr.setHeartbeat(false);
    updateDangerEffects(null);
    els.questionOverlay.classList.remove('is-bay-entering', 'is-bay-exiting', 'is-q-swapping-in', 'is-q-swapping-out');
    els.questionOverlay.classList.add('hidden');
    if (els.revolverHud) {
      els.revolverHud.classList.remove('is-bay-entering', 'is-bay-exiting');
    }
    els.hazardLineImg.classList.add('is-breached');
    els.breachBanner.classList.remove('hidden');

    const laneX = Core.LANE_CENTERS_PCT[breachedLane >= 0 ? breachedLane : 1];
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
    spawnFxBurst(laneX, 56.37, '#f97316', 14, '#fecaca');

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
    clearTimeout(autoReloadTimer);
    autoReloadTimer = 0;
    clearTimeout(bayTimer);
    clearTimeout(qSwapTimer);
    bayTimer = 0;
    qSwapTimer = 0;
    bayTransitionState = 'revolver';
    clearMemorizeShowcase();
    clearTimeout(breachTimer);
    clearBreachStageTimers();
    cancelAnimationFrame(breachRafId);
    breachRafId = 0;
    dyingTimers.forEach((t) => clearTimeout(t));
    dyingTimers = [];
    qLock = false;
    AudioMgr.setHeartbeat(false);
    updateDangerEffects(null);
    els.enemiesLayer.innerHTML = '';
    els.bulletsLayer.innerHTML = '';
    enemyDomMap.clear();
    bulletDomMap.clear();
    particles = [];
    els.questionOverlay.classList.remove('is-bay-entering', 'is-bay-exiting', 'is-q-swapping-in', 'is-q-swapping-out');
    els.questionOverlay.classList.add('hidden');
    if (els.revolverHud) {
      els.revolverHud.classList.remove('hidden', 'is-bay-entering', 'is-bay-exiting');
    }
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
    showScreen('game');
    // Launch always uses 'normal' unless the commented #difficulty-picker testing UI is enabled
    session = Core.createBattleSession({
      videoEntry: vid,
      usedQuestionIds: saveData.usedQuestionIds || [],
      difficulty: els.difficultyPicker ? (saveData.difficulty || 'normal') : 'normal',
      spawnYPct: Core.ENEMY_SPAWN_Y_PCT
    });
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

    if ((session.status === 'playing' || session.status === 'reloading') && !session.paused) {
      const ev = Core.tickBattle(session, dt);
      ev.hits.forEach((h) => {
        if (h.tier === 'super' && typeof AudioMgr.playSuperHit === 'function') {
          AudioMgr.playSuperHit(h.typeKey, h.hitCount);
        } else if (typeof AudioMgr.playNormalHit === 'function') {
          AudioMgr.playNormalHit(h.typeKey);
        } else {
          AudioMgr.playSfx(h.tier === 'super' ? 'hitSuper' : 'hit');
        }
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
          const slotEl = revolverSlotEls[lb.ammo - 1];
          if (slotEl) {
            slotEl.classList.remove('just-loaded');
            void slotEl.offsetWidth;
            slotEl.classList.add('just-loaded');
          }
        });
      }
      syncBattleDom();
      updateDangerEffects(session.danger);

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

  ['gesturestart', 'gesturechange', 'gestureend', 'selectstart', 'contextmenu'].forEach((evtName) => {
    document.addEventListener(evtName, (e) => {
      e.preventDefault();
    }, { passive: false });
  });

  document.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('pointerdown', (e) => {
    if (e.isPrimary === false) {
      e.preventDefault();
    }
    setTimeout(dismissMobileKeyboard, 0);
  }, { passive: false });

  document.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length > 1) {
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    e.preventDefault();
  }, { passive: false });

  let lastTouchEndTs = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    const tapTarget = e.target && e.target.closest
      ? e.target.closest('button, .cannon-slot, .lane-hitbox, .revolver-wheel')
      : null;
    if (now - lastTouchEndTs < 450) {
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

  // Sync TRUE visible viewport height across Android browsers, WebViews, iOS Safari & in-app browsers
  // Prevents inflated 100dvh from clipping bottom buttons or the 2nd quiz option behind OS/browser bars
  function syncViewportHeight() {
    const vvH = (window.visualViewport && window.visualViewport.height) ? window.visualViewport.height : Infinity;
    const winH = window.innerHeight || Infinity;
    const docH = (document.documentElement && document.documentElement.clientHeight) ? document.documentElement.clientHeight : Infinity;
    const realH = Math.min(vvH, winH, docH);
    if (Number.isFinite(realH) && realH > 200) {
      document.documentElement.style.setProperty('--app-h', `${Math.floor(realH)}px`);
    }
  }
  syncViewportHeight();
  window.addEventListener('resize', syncViewportHeight);
  window.addEventListener('orientationchange', () => setTimeout(syncViewportHeight, 120));
  window.addEventListener('pageshow', syncViewportHeight);

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      syncViewportHeight();
      if (window.visualViewport.scale && window.visualViewport.scale > 1.01) {
        window.scrollTo(0, 0);
      }
      fitPopupTexts();
    });
  }

  initEdgeExtensions();

  // Native browser Fullscreen toggle — never alters or stretches the game layout on any device
  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function supportsNativeFullscreen() {
    const docEl = document.documentElement;
    if (!docEl) return false;
    const enabled = (document.fullscreenEnabled !== false) && (document.webkitFullscreenEnabled !== false);
    return enabled && typeof (docEl.requestFullscreen || docEl.webkitRequestFullscreen) === 'function';
  }

  function syncFullscreenButton() {
    const btn = els.btnFullscreen;
    if (!btn) return;
    if (!supportsNativeFullscreen()) {
      btn.classList.add('hidden');
      return;
    }
    const active = !!getFullscreenElement();
    btn.classList.remove('hidden');
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.title = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
    const enterIcon = btn.querySelector('.fs-enter');
    const exitIcon = btn.querySelector('.fs-exit');
    if (enterIcon) enterIcon.classList.toggle('hidden', active);
    if (exitIcon) exitIcon.classList.toggle('hidden', !active);
  }

  function toggleNativeFullscreen() {
    dismissMobileKeyboard();
    if (!supportsNativeFullscreen()) return;
    const activeEl = getFullscreenElement();
    try {
      if (activeEl) {
        const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
        if (exitFn) {
          const p = exitFn.call(document);
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } else {
        const docEl = document.documentElement;
        if (docEl.requestFullscreen) {
          const p = docEl.requestFullscreen({ navigationUI: 'hide' });
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              try {
                const p2 = docEl.requestFullscreen();
                if (p2 && typeof p2.catch === 'function') p2.catch(() => {});
              } catch (_) {}
            });
          }
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
        }
      }
    } catch (_) {}
  }

  function onFullscreenChange() {
    syncFullscreenButton();
    syncViewportHeight();
    fitPopupTexts();
    setTimeout(() => {
      syncViewportHeight();
      fitPopupTexts();
    }, 120);
  }

  syncFullscreenButton();
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);

  if (els.btnFullscreen) {
    els.btnFullscreen.addEventListener('click', () => {
      AudioMgr.unlock();
      AudioMgr.playSfx('click');
      toggleNativeFullscreen();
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
    if (activeScreen === 'game' || activeScreen === 'gameover' || activeScreen === 'star') {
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
    // First opening -> Demo; Subsequent launches -> Home directly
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

  function drawFreshBattleDeck() {
    const seen = Array.isArray(saveData.usedQuestionIds) ? saveData.usedQuestionIds : [];
    const remainingUnseen = Core.QUESTION_BANK.filter((q) => !seen.includes(q.id));
    if (remainingUnseen.length < Core.TOTAL_QUESTIONS_PER_VIDEO) {
      // Finish cycle gracefully by letting selectRandomVideo take leftover unseen + fresh reshuffle, then reset history to newly picked
      const freshVid = Core.selectRandomVideo(false, null, seen);
      if (freshVid && Array.isArray(freshVid.questions)) {
        saveData.usedQuestionIds = freshVid.questions.map((q) => q.id);
        Core.saveGameData(window.localStorage, saveData);
      }
      return freshVid;
    }
    return Core.selectRandomVideo(false, null, seen);
  }

  els.btnHomePlay.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('click');
    selectedVideo = drawFreshBattleDeck();
    startBattle(selectedVideo);
  });

  if (els.revolverWheel) {
    els.revolverWheel.addEventListener('click', () => {
      if (!session || activeScreen !== 'game' || session.status !== 'playing') return;
      if ((session.ammo || 0) < Core.MAX_AMMO) {
        AudioMgr.playSfx('click');
        showReloadQuestion(0);
      }
    });
  }

  els.btnQOpt0.addEventListener('click', () => handleOptionAnswer(0));
  els.btnQOpt1.addEventListener('click', () => handleOptionAnswer(1));

  els.btnRetry.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    selectedVideo = drawFreshBattleDeck();
    startBattle(selectedVideo);
  });

  els.btnStarHome.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    showScreen('home');
  });

  els.btnStarPlayAgain.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    showScreen('home');
  });

  // Prevent elapsed-time jumps when tab hidden/minimized or blurred
  document.addEventListener('visibilitychange', () => {
    if (!session) return;
    if (document.hidden) {
      session.paused = true;
      updateDangerEffects(null);
      AudioMgr.setHeartbeat(false);
    } else {
      session.paused = false;
      lastTs = 0;
      if (activeScreen === 'game' && session.status === 'reloading' && !qLock) {
        AudioMgr.setHeartbeat(true);
      }
    }
  });

  window.addEventListener('resize', fitPopupTexts);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') els.btnMute.click();
    else if (k === 'escape') els.btnClose.click();
    else if (activeScreen === 'game' && ['1', '2', '3', '4'].includes(k)) {
      handleLaneTap(Number(k) - 1);
    }
  });

  runPreloader();
})();
