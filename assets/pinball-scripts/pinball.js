/**
 * Neon Pinball — UI Controller, Canvas Renderer & Multi-Device Input
 */
(function () {
  'use strict';

  const Core = window.PinballCore;
  const AudioMgr = new window.PinballAudio();
  const preloadedImages = [];

  const screens = {
    landing: document.getElementById('screen-landing'),
    briefing: document.getElementById('screen-briefing'),
    map: document.getElementById('screen-map'),
    game: document.getElementById('screen-game')
  };

  const els = {
    preloaderPercent: document.getElementById('preloader-percent'),
    preloaderFill: document.getElementById('preloader-fill'),
    preloaderStatus: document.getElementById('preloader-status'),
    landingCtaStack: document.getElementById('landing-cta-stack'),
    btnGlobalBack: document.getElementById('btn-global-back'),
    btnGlobalRules: document.getElementById('btn-global-rules'),
    btnGlobalMute: document.getElementById('btn-global-mute'),
    btnQuickPlay: document.getElementById('btn-quick-play'),
    btnToBriefing: document.getElementById('btn-to-briefing'),
    btnToMap: document.getElementById('btn-to-map'),
    btnBriefingMap: document.getElementById('btn-briefing-map'),
    btnBriefingPlay: document.getElementById('btn-briefing-play'),
    mapTotalStars: document.getElementById('map-total-stars'),
    mapBestScore: document.getElementById('map-best-score'),
    skinsStrip: document.getElementById('skins-strip'),
    sectorGrid: document.getElementById('sector-grid'),
    hudScore: document.getElementById('hud-score'),
    hudTarget: document.getElementById('hud-target'),
    hudBalls: document.getElementById('hud-balls'),
    hudMult: document.getElementById('hud-mult'),
    hudBallSave: document.getElementById('hud-ball-save'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    playfieldShell: document.getElementById('playfield-shell'),
    canvas: document.getElementById('pinball-canvas'),
    btnFlipLeftSide: document.getElementById('btn-flip-left-side'),
    btnFlipRightSide: document.getElementById('btn-flip-right-side'),
    btnNudgeSide: document.getElementById('btn-nudge-side'),
    btnLaunchSide: document.getElementById('btn-launch-side'),
    plungerMeterSide: document.getElementById('plunger-meter-side'),
    btnFlipLeftPort: document.getElementById('btn-flip-left-port'),
    btnFlipRightPort: document.getElementById('btn-flip-right-port'),
    btnCenterPort: document.getElementById('btn-center-port'),
    centerPortLabel: document.getElementById('center-port-label'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalActions: document.getElementById('modal-actions'),
    btnModalClose: document.getElementById('btn-modal-close')
  };

  const ctx = els.canvas.getContext('2d');
  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let gameState = null;
  let rafId = 0;
  let lastTs = 0;
  let resultShown = false;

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
    if (name === 'game') {
      AudioMgr.playBgm('game');
      resizeCanvas();
    } else {
      AudioMgr.playBgm('menu');
    }
    if (name === 'map') {
      renderMap();
    }
    els.btnGlobalBack.textContent = name === 'landing' ? '‹ Gallery' : '‹ Back';
  }

  // --- Concurrent Preloader (Page 1) ---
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
        els.preloaderStatus.textContent = 'Table calibrated. Ready to launch!';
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

  // --- Sector Map & Skins (Page 3) ---
  function renderMap() {
    const totalStars = Core.getTotalStars(saveData);
    const bestOverall = Math.max(0, ...Object.values(saveData.highScores || {}).map(Number));
    els.mapTotalStars.textContent = `★ ${totalStars} / ${Core.LEVELS.length * 3} Stars`;
    els.mapBestScore.textContent = `Best: ${bestOverall.toLocaleString()}`;

    // Skins
    els.skinsStrip.innerHTML = '';
    Core.BALL_SKINS.forEach((skin) => {
      const unlocked = totalStars >= skin.unlockStars;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-chip' +
        (saveData.equippedSkin === skin.id ? ' active' : '') +
        (!unlocked ? ' locked' : '');
      btn.innerHTML = `<span class="skin-dot" style="background:${skin.rim}"></span>` +
        `<span>${skin.name}${unlocked ? '' : ` (${skin.unlockStars}★)`}</span>`;
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        saveData.equippedSkin = skin.id;
        Core.saveGameData(window.localStorage, saveData);
        renderMap();
      });
      els.skinsStrip.appendChild(btn);
    });

    // Levels + Endless
    els.sectorGrid.innerHTML = '';
    Core.LEVELS.forEach((lvl) => {
      const unlocked = (saveData.unlockedLevels || [1]).includes(lvl.id);
      const stars = saveData.levelStars[lvl.id] || 0;
      const best = saveData.highScores[String(lvl.id)] || 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'sector-card' + (unlocked ? '' : ' locked');
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      card.innerHTML = `
        <div class="sector-top">
          <span>${lvl.sector}</span>
          <span class="sector-stars">${unlocked ? starStr : '🔒'}</span>
        </div>
        <div class="sector-title">${lvl.title}</div>
        <div class="sector-meta">Target: ${lvl.targetScore.toLocaleString()} • Best: ${best.toLocaleString()}</div>
      `;
      card.addEventListener('click', () => {
        if (!unlocked) return;
        startMission(lvl.id);
      });
      els.sectorGrid.appendChild(card);
    });

    const endlessUnlocked = !!saveData.endlessUnlocked;
    const endlessBest = saveData.highScores.endless || 0;
    const endlessCard = document.createElement('button');
    endlessCard.type = 'button';
    endlessCard.className = 'sector-card' + (endlessUnlocked ? '' : ' locked');
    endlessCard.innerHTML = `
      <div class="sector-top">
        <span>ENDLESS ARCADE</span>
        <span class="sector-stars">${endlessUnlocked ? '∞' : '🔒 Beat L3'}</span>
      </div>
      <div class="sector-title">Endless Overdrive</div>
      <div class="sector-meta">High Score Chase • Best: ${endlessBest.toLocaleString()}</div>
    `;
    endlessCard.addEventListener('click', () => {
      if (!endlessUnlocked) return;
      startMission('endless');
    });
    els.sectorGrid.appendChild(endlessCard);
  }

  // --- Game Start & Loop ---
  function startMission(levelId) {
    closeModal();
    gameState = Core.createGameState(levelId);
    resultShown = false;
    lastTs = performance.now();
    showScreen('game');
    updateHud();
    if (!rafId) {
      rafId = requestAnimationFrame(gameLoop);
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    els.canvas.width = Core.TABLE_WIDTH * dpr;
    els.canvas.height = Core.TABLE_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (els.playfieldShell) {
      const availW = Math.max(120, els.playfieldShell.clientWidth - 4);
      const availH = Math.max(180, els.playfieldShell.clientHeight - 4);
      const scale = Math.min(availW / Core.TABLE_WIDTH, availH / Core.TABLE_HEIGHT);
      els.canvas.style.width = `${Math.floor(Core.TABLE_WIDTH * scale)}px`;
      els.canvas.style.height = `${Math.floor(Core.TABLE_HEIGHT * scale)}px`;
    }
  }

  function gameLoop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (activeScreen === 'game' && gameState) {
      const events = Core.stepSimulation(gameState, dt);
      handleSimEvents(events);
      updateHud();
      drawTable(gameState);

      if ((gameState.status === 'won' || gameState.status === 'gameover') && !resultShown) {
        resultShown = true;
        handleMissionEnd();
      }
    }

    rafId = requestAnimationFrame(gameLoop);
  }

  function handleSimEvents(events) {
    for (const ev of events) {
      if (ev.type === 'bumper') AudioMgr.playSfx('bumper');
      else if (ev.type === 'slingshot') AudioMgr.playSfx('slingshot');
      else if (ev.type === 'target' || ev.type === 'rollover') AudioMgr.playSfx('target');
      else if (ev.type === 'ramp' || ev.type === 'bankClear') AudioMgr.playSfx('ramp');
      else if (ev.type === 'multiball') AudioMgr.playSfx('multiball');
      else if (ev.type === 'drain') AudioMgr.playSfx('drain');
      else if (ev.type === 'flipperHit') AudioMgr.playSfx('flipper');
    }
  }

  function updateHud() {
    if (!gameState) return;
    els.hudScore.textContent = gameState.score.toLocaleString();
    els.hudTarget.textContent = gameState.config.targetScore.toLocaleString();
    els.hudBalls.textContent = `${gameState.ballsRemaining} / ${gameState.config.balls}`;
    els.hudMult.textContent = `${gameState.multiplier}x`;
    els.hudBallSave.classList.toggle('hidden', gameState.ballSaveTimer <= 0);

    const pct = Math.round(gameState.plungerCharge * 100);
    els.plungerMeterSide.style.width = `${pct}%`;

    const hasPlungerBall = gameState.balls.some((b) => b.inPlunger);
    els.centerPortLabel.textContent = hasPlungerBall ? '🚀 HOLD LAUNCH' : '⚡ NUDGE TABLE';
  }

  function handleMissionEnd() {
    const stars = Core.calculateStars(gameState.score, gameState.config);
    saveData = Core.recordLevelResult(saveData, gameState.levelId, gameState.score, stars);
    Core.saveGameData(window.localStorage, saveData);

    if (gameState.status === 'won') {
      AudioMgr.playSfx('win');
      const starIcons = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      const nextId = typeof gameState.levelId === 'number' && gameState.levelId < Core.LEVELS.length
        ? gameState.levelId + 1
        : null;
      const actions = [
        { label: '↻ Replay', cls: 'btn-secondary', fn: () => startMission(gameState.levelId) },
        { label: '🗺️ Sectors', cls: 'btn-secondary', fn: () => { closeModal(); showScreen('map'); } }
      ];
      if (nextId) {
        actions.push({ label: 'Next Sector ➜', cls: 'btn-primary', fn: () => startMission(nextId) });
      }
      openModal(
        `${gameState.config.title} Cleared!`,
        `<div class="modal-stars">${starIcons}</div>
         <p>Final Score: <strong>${gameState.score.toLocaleString()}</strong></p>
         <p>Target Score: ${gameState.config.targetScore.toLocaleString()}</p>`,
        actions
      );
    } else {
      AudioMgr.playSfx('gameover');
      openModal(
        'Out of Balls',
        `<div class="modal-stars">☆☆☆</div>
         <p>Final Score: <strong>${gameState.score.toLocaleString()}</strong></p>
         <p>Needed ${gameState.config.targetScore.toLocaleString()} to clear this sector.</p>`,
        [
          { label: '🗺️ Sectors', cls: 'btn-secondary', fn: () => { closeModal(); showScreen('map'); } },
          { label: '↻ Try Again', cls: 'btn-primary', fn: () => startMission(gameState.levelId) }
        ]
      );
    }
  }

  // --- Canvas Renderer ---
  function drawTable(state) {
    ctx.save();
    ctx.clearRect(0, 0, Core.TABLE_WIDTH, Core.TABLE_HEIGHT);

    if (state.nudgeShake > 0) {
      const mag = state.nudgeShake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Playfield background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, Core.TABLE_HEIGHT);
    bgGrad.addColorStop(0, '#071229');
    bgGrad.addColorStop(0.55, '#050b1c');
    bgGrad.addColorStop(1, '#080e24');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, Core.TABLE_WIDTH, Core.TABLE_HEIGHT);

    // Subtle neon grid lines
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 40; x < Core.PLAYFIELD_RIGHT; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 680);
      ctx.stroke();
    }
    for (let y = 60; y < 680; y += 40) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(Core.PLAYFIELD_RIGHT, y);
      ctx.stroke();
    }

    // Ball Save Shield Strip at Drain
    if (state.ballSaveTimer > 0) {
      const pulse = 0.4 + 0.4 * Math.sin(performance.now() * 0.012);
      ctx.strokeStyle = `rgba(16, 185, 129, ${pulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(154, 682);
      ctx.lineTo(260, 682);
      ctx.stroke();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BALL SAVE', 207, 698);
    }

    // Top Rollovers
    state.rollovers.forEach((ro) => {
      ctx.beginPath();
      ctx.arc(ro.x, ro.y, ro.radius, 0, Math.PI * 2);
      ctx.fillStyle = ro.lit ? 'rgba(0, 240, 255, 0.35)' : 'rgba(15, 29, 58, 0.85)';
      ctx.fill();
      ctx.strokeStyle = ro.lit ? '#00f0ff' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = ro.lit ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ro.label, ro.x, ro.y + 1);
    });

    // Left Orbit Spinner
    const sp = state.spinner;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(sp.spinEnergy * 6);
    ctx.strokeStyle = sp.spinEnergy > 0.1 ? '#ffd32a' : '#a855f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.7)';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPIN', sp.x, sp.y + 24);

    // Center Multiball Core Lock Target
    const mb = state.multiballTarget;
    ctx.beginPath();
    ctx.arc(mb.x, mb.y, mb.radius + mb.flash * 4, 0, Math.PI * 2);
    ctx.fillStyle = mb.flash > 0.1 ? 'rgba(236, 72, 153, 0.5)' : 'rgba(88, 28, 135, 0.55)';
    ctx.fill();
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fdf2f8';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`LOCK ${state.multiballHits}/3`, mb.x, mb.y);

    // Static Walls
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    state.walls.forEach((w) => {
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    });
    ctx.shadowBlur = 0;

    // One-way gate indicator
    ctx.strokeStyle = 'rgba(255, 211, 42, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(398, 120);
    ctx.lineTo(398, 195);
    ctx.stroke();
    ctx.setLineDash([]);

    // Drop Targets
    state.dropTargets.forEach((dtObj) => {
      if (!dtObj.active) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dtObj.x, dtObj.y, dtObj.radius - 2, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }
      ctx.beginPath();
      ctx.arc(dtObj.x, dtObj.y, dtObj.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd32a';
      ctx.fill();
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Slingshots
    state.slingshots.forEach((sl) => {
      const pts = sl.points;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.closePath();
      ctx.fillStyle = sl.flash > 0.1 ? 'rgba(0, 240, 255, 0.45)' : 'rgba(15, 36, 72, 0.85)';
      ctx.fill();
      ctx.strokeStyle = sl.flash > 0.1 ? '#ffffff' : '#00f0ff';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Pop Bumpers
    state.bumpers.forEach((bmp) => {
      const r = bmp.radius + bmp.flash * 5;
      ctx.save();
      ctx.shadowColor = bmp.color;
      ctx.shadowBlur = 14 + bmp.flash * 12;
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2);
      ctx.fillStyle = bmp.flash > 0.1 ? bmp.color : '#111d3a';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = bmp.color;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    });

    // Plunger Spring
    const plungerTop = 668 + state.plungerCharge * 22;
    ctx.strokeStyle = '#ffd32a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(416, plungerTop);
    ctx.lineTo(416, 688);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(405, plungerTop - 4, 22, 7);

    // Flippers
    [state.flippers.left, state.flippers.right].forEach((f) => {
      const tipX = f.pivotX + Math.cos(f.angle) * f.length;
      const tipY = f.pivotY + Math.sin(f.angle) * f.length;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.shadowColor = f.side === 'left' ? '#00f0ff' : '#ec4899';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = f.side === 'left' ? '#00f0ff' : '#ec4899';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(f.pivotX, f.pivotY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(f.pivotX, f.pivotY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.restore();
    });

    // Particles
    state.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Balls + Skin Trail
    const skin = Core.BALL_SKINS.find((s) => s.id === saveData.equippedSkin) || Core.BALL_SKINS[0];
    state.balls.forEach((ball) => {
      if (ball.trail.length > 1) {
        for (let i = 0; i < ball.trail.length; i++) {
          const pt = ball.trail[i];
          ctx.globalAlpha = ((i + 1) / ball.trail.length) * 0.45;
          ctx.fillStyle = skin.trail;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ball.radius * ((i + 1) / ball.trail.length), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      const grad = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, ball.radius);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, skin.core);
      grad.addColorStop(1, skin.rim);
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    });

    // Floating Score Popups
    state.floatingTexts.forEach((ft) => {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = '900 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1;

    // Tilt warning banner inside canvas (non-blocking)
    if (state.tilted) {
      ctx.fillStyle = 'rgba(255, 23, 68, 0.85)';
      ctx.fillRect(110, 400, 194, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TABLE TILTED', 207, 422);
    }

    ctx.restore();
  }

  // --- Modal Helpers ---
  function openModal(title, htmlBody, actions) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = htmlBody;
    els.modalActions.innerHTML = '';
    actions.forEach((act) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = act.cls || 'btn-secondary';
      b.textContent = act.label;
      b.addEventListener('click', act.fn);
      els.modalActions.appendChild(b);
    });
    els.modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('hidden');
    if (gameState && gameState.status === 'paused') {
      gameState.status = gameState.ballsLaunched > 0 ? 'playing' : 'ready';
    }
  }

  function showRulesModal() {
    if (gameState && gameState.status === 'playing') {
      gameState.status = 'paused';
    }
    openModal(
      'Neon Pinball Rules',
      `<p><strong>Goal:</strong> Score points to earn 1–3 Stars and unlock all 6 sectors + Endless Mode.</p>
       <p><strong>Flippers:</strong> <kbd>←</kbd>/<kbd>A</kbd> (Left) &amp; <kbd>→</kbd>/<kbd>D</kbd> (Right), or tap Left/Right buttons &amp; screen halves.</p>
       <p><strong>Plunger:</strong> Hold <kbd>Space</kbd> / Launch button to charge and release.</p>
       <p><strong>Multiball &amp; Multipliers:</strong> Clear Left/Right Drop Target Banks or top R-C-★ lanes to raise multiplier up to <strong>5x</strong>. Hit the center Core Lock 3 times for <strong>Multiball</strong>!</p>`,
      [{ label: 'Got It', cls: 'btn-primary', fn: closeModal }]
    );
  }

  function togglePauseModal() {
    if (!gameState || gameState.status === 'won' || gameState.status === 'gameover') return;
    if (gameState.status === 'paused') {
      closeModal();
      return;
    }
    gameState.status = 'paused';
    openModal(
      'Game Paused',
      `<p>Sector: <strong>${gameState.config.title}</strong></p>
       <p>Current Score: <strong>${gameState.score.toLocaleString()}</strong></p>`,
      [
        { label: 'Resume', cls: 'btn-primary', fn: closeModal },
        { label: 'Restart', cls: 'btn-secondary', fn: () => startMission(gameState.levelId) },
        { label: 'Sectors', cls: 'btn-secondary', fn: () => { closeModal(); showScreen('map'); } }
      ]
    );
  }

  // --- Input Binding (Multi-Touch Safe + Keyboard) ---
  function bindHoldButton(btn, onDown, onUp) {
    let activeId = null;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      activeId = e.pointerId;
      btn.classList.add('pressed');
      onDown();
    });
    window.addEventListener('pointerup', (e) => {
      if (e.pointerId === activeId) {
        activeId = null;
        btn.classList.remove('pressed');
        onUp();
      }
    });
    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId === activeId) {
        activeId = null;
        btn.classList.remove('pressed');
        onUp();
      }
    });
  }

  function pressFlipper(side, down) {
    if (!gameState) return;
    const triggered = Core.setFlipperPressed(gameState, side, down);
    if (triggered) AudioMgr.playSfx('flipper');
  }

  function triggerLaunchStart() {
    if (!gameState) return;
    Core.startPlungerCharge(gameState);
  }

  function triggerLaunchRelease() {
    if (!gameState) return;
    if (Core.releasePlunger(gameState)) {
      AudioMgr.playSfx('launch');
    }
  }

  bindHoldButton(els.btnFlipLeftSide, () => pressFlipper('left', true), () => pressFlipper('left', false));
  bindHoldButton(els.btnFlipRightSide, () => pressFlipper('right', true), () => pressFlipper('right', false));
  bindHoldButton(els.btnFlipLeftPort, () => pressFlipper('left', true), () => pressFlipper('left', false));
  bindHoldButton(els.btnFlipRightPort, () => pressFlipper('right', true), () => pressFlipper('right', false));
  bindHoldButton(els.btnLaunchSide, triggerLaunchStart, triggerLaunchRelease);

  els.btnNudgeSide.addEventListener('click', () => {
    if (gameState) Core.nudgeTable(gameState);
  });

  bindHoldButton(
    els.btnCenterPort,
    () => {
      if (!gameState) return;
      if (gameState.balls.some((b) => b.inPlunger)) triggerLaunchStart();
      else Core.nudgeTable(gameState);
    },
    () => {
      if (gameState && gameState.plungerCharging) triggerLaunchRelease();
    }
  );

  // Direct Canvas Touch Controls (Left/Right half flippers + Plunger lane drag)
  const canvasPointers = new Map();
  els.canvas.addEventListener('pointerdown', (e) => {
    if (!gameState || activeScreen !== 'game') return;
    e.preventDefault();
    const rect = els.canvas.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * Core.TABLE_WIDTH;

    if (normX >= Core.PLAYFIELD_RIGHT - 10 && gameState.balls.some((b) => b.inPlunger)) {
      canvasPointers.set(e.pointerId, { mode: 'plunger', startY: e.clientY });
      Core.startPlungerCharge(gameState);
    } else if (normX < Core.PLAYFIELD_RIGHT / 2) {
      canvasPointers.set(e.pointerId, { mode: 'left' });
      pressFlipper('left', true);
    } else {
      canvasPointers.set(e.pointerId, { mode: 'right' });
      pressFlipper('right', true);
    }
  });

  window.addEventListener('pointermove', (e) => {
    const info = canvasPointers.get(e.pointerId);
    if (!info || info.mode !== 'plunger' || !gameState) return;
    const pull = Math.max(0.15, Math.min(1, (e.clientY - info.startY) / 90 + 0.35));
    gameState.plungerCharge = pull;
  });

  function endCanvasPointer(e) {
    const info = canvasPointers.get(e.pointerId);
    if (!info) return;
    canvasPointers.delete(e.pointerId);
    if (info.mode === 'left') pressFlipper('left', false);
    else if (info.mode === 'right') pressFlipper('right', false);
    else if (info.mode === 'plunger') triggerLaunchRelease();
  }
  window.addEventListener('pointerup', endCanvasPointer);
  window.addEventListener('pointercancel', endCanvasPointer);

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') {
      AudioMgr.setMuted(!AudioMgr.muted);
      saveData.muted = AudioMgr.muted;
      Core.saveGameData(window.localStorage, saveData);
      updateMuteIcon();
      return;
    }
    if (k === 'escape') {
      if (!els.modalBackdrop.classList.contains('hidden')) closeModal();
      else if (activeScreen === 'game') showScreen('map');
      else if (activeScreen === 'map' || activeScreen === 'briefing') showScreen('landing');
      return;
    }

    if (activeScreen === 'landing' && (e.code === 'Space' || e.code === 'Enter')) {
      if (!els.landingCtaStack.classList.contains('hidden')) {
        e.preventDefault();
        startMission(1);
      }
      return;
    }

    if (activeScreen !== 'game' || !gameState) return;
    if (k === 'arrowleft' || k === 'a' || k === 'z' || e.code === 'ShiftLeft') {
      e.preventDefault();
      pressFlipper('left', true);
    } else if (k === 'arrowright' || k === 'd' || k === '/' || e.code === 'ShiftRight') {
      e.preventDefault();
      pressFlipper('right', true);
    } else if (e.code === 'Space' || e.code === 'Enter' || k === 'arrowdown' || k === 's') {
      e.preventDefault();
      if (!e.repeat) triggerLaunchStart();
    } else if (k === 'arrowup' || k === 'w') {
      e.preventDefault();
      Core.nudgeTable(gameState);
    } else if (k === 'p') {
      togglePauseModal();
    } else if (k === 'r') {
      startMission(gameState.levelId);
    } else if (k === 'i' || k === '?') {
      showRulesModal();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (activeScreen !== 'game' || !gameState) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a' || k === 'z' || e.code === 'ShiftLeft') {
      pressFlipper('left', false);
    } else if (k === 'arrowright' || k === 'd' || k === '/' || e.code === 'ShiftRight') {
      pressFlipper('right', false);
    } else if (e.code === 'Space' || e.code === 'Enter' || k === 'arrowdown' || k === 's') {
      triggerLaunchRelease();
    }
  });

  // Navigation & Modal Button Listeners
  els.btnGlobalBack.addEventListener('click', () => {
    if (activeScreen === 'landing') {
      const fromRc = new URLSearchParams(window.location.search).get('from') === 'rc-games';
      window.location.href = fromRc ? '../../index.html#rc-games' : '../../index.html#games';
    } else if (activeScreen === 'game') {
      showScreen('map');
    } else {
      showScreen('landing');
    }
  });
  els.btnGlobalRules.addEventListener('click', showRulesModal);
  els.btnGlobalMute.addEventListener('click', () => {
    AudioMgr.setMuted(!AudioMgr.muted);
    saveData.muted = AudioMgr.muted;
    Core.saveGameData(window.localStorage, saveData);
    updateMuteIcon();
  });
  els.btnQuickPlay.addEventListener('click', () => startMission(1));
  els.btnToBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnToMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingPlay.addEventListener('click', () => startMission(1));
  els.btnPause.addEventListener('click', togglePauseModal);
  els.btnRestart.addEventListener('click', () => gameState && startMission(gameState.levelId));
  els.btnModalClose.addEventListener('click', closeModal);
  els.modalBackdrop.addEventListener('click', (e) => {
    if (e.target === els.modalBackdrop) closeModal();
  });

  window.addEventListener('resize', () => {
    if (activeScreen === 'game') resizeCanvas();
  });

  if (typeof ResizeObserver !== 'undefined' && els.playfieldShell) {
    new ResizeObserver(() => {
      if (activeScreen === 'game') resizeCanvas();
    }).observe(els.playfieldShell);
  }

  runPreloader();
})();
