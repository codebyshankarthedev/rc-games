/**
 * Bomber Blast (NES Classic) — UI Controller, Sprite Renderer & Multi-Device Input
 */
(function () {
  'use strict';

  const Core = window.BombermanCore;
  const AudioMgr = new window.BombermanAudio();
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
    mapTotalDefeated: document.getElementById('map-total-defeated'),
    skinsStrip: document.getElementById('skins-strip'),
    stageGrid: document.getElementById('stage-grid'),
    hudStageName: document.getElementById('hud-stage-name'),
    hudToast: document.getElementById('hud-toast'),
    hudTime: document.getElementById('hud-time'),
    hudEnemies: document.getElementById('hud-enemies'),
    hudLives: document.getElementById('hud-lives'),
    hudScore: document.getElementById('hud-score'),
    gearBombs: document.getElementById('gear-bombs'),
    gearFire: document.getElementById('gear-fire'),
    gearRemote: document.getElementById('gear-remote'),
    gearPass: document.getElementById('gear-pass'),
    arenaShell: document.getElementById('arena-shell'),
    canvas: document.getElementById('bomber-canvas'),
    btnBomb: document.getElementById('btn-bomb'),
    btnDetonate: document.getElementById('btn-detonate'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalActions: document.getElementById('modal-actions'),
    btnModalClose: document.getElementById('btn-modal-close')
  };

  const ctx = els.canvas.getContext('2d');
  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let session = null;
  let paused = false;
  let resultShown = false;
  let rafId = 0;
  let lastTs = 0;
  let shakeTimer = 0;
  let toastTimer = 0;
  let popups = [];
  let defeatedThisRun = 0;

  let canvasW = 390;
  let canvasH = 330;
  let tilePx = 30;

  const keysHeld = new Set();
  const dpadState = { up: false, down: false, left: false, right: false };

  AudioMgr.setMuted(!!saveData.muted);
  updateMuteIcon();

  function updateMuteIcon() {
    els.btnGlobalMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  }

  function resolveAssetUrl(relPath) {
    return '../../' + relPath;
  }

  function showToast(text) {
    els.hudToast.textContent = text;
    els.hudToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.hudToast.classList.add('hidden'), 2000);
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
    if (name === 'map') renderMap();
    els.btnGlobalBack.textContent = name === 'landing' ? '‹ Gallery' : '‹ Back';
  }

  // --- Concurrent Preloader ---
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
        els.preloaderStatus.textContent = 'Reactor grid armed!';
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

  // --- Stage Hub & Bomber Skins ---
  function renderMap() {
    const totalStars = Core.getTotalStars(saveData);
    els.mapTotalStars.textContent = `★ ${totalStars} / ${Core.STAGES.length * 3} Stars`;
    els.mapTotalDefeated.textContent = `💥 ${saveData.totalDefeated || 0} Defeated`;

    els.skinsStrip.innerHTML = '';
    Core.BOMBER_SKINS.forEach((skin) => {
      const unlocked = totalStars >= skin.unlockStars;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skin-chip${saveData.selectedSkin === skin.id ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      btn.innerHTML = `<span class="skin-dot" style="background:${skin.helmet}"></span>${
        unlocked ? skin.name : `🔒 ${skin.name} (${skin.unlockStars}★)`
      }`;
      if (unlocked) {
        btn.addEventListener('click', () => {
          saveData.selectedSkin = skin.id;
          Core.saveGameData(window.localStorage, saveData);
          renderMap();
        });
      }
      els.skinsStrip.appendChild(btn);
    });

    els.stageGrid.innerHTML = '';
    Core.STAGES.forEach((st) => {
      const unlocked = st.id <= (saveData.unlockedStage || 1);
      const stars = saveData.stageStars[String(st.id)] || 0;
      const best = saveData.stageBestScores[String(st.id)] || 0;
      const pMeta = Core.POWERUP_META[st.powerup];

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `stage-card${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <div class="stage-top">
          <span>STAGE ${st.id}</span>
          <span class="stage-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
        </div>
        <div class="stage-name">${unlocked ? st.name : '🔒 ' + st.name}</div>
        <div class="stage-desc">${st.subtitle}</div>
        <div class="stage-meta">
          <span>${pMeta.icon} ${pMeta.name}</span>
          <span>${best > 0 ? 'Best: ' + best.toLocaleString() : st.enemies.length + ' Enemies'}</span>
        </div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => startStage(st.id));
      }
      els.stageGrid.appendChild(card);
    });

    const endlessOk = Core.isEndlessUnlocked(saveData);
    const eBest = saveData.stageBestScores.endless || 0;
    const endlessCard = document.createElement('button');
    endlessCard.type = 'button';
    endlessCard.className = `stage-card endless-card${endlessOk ? '' : ' locked'}`;
    endlessCard.disabled = !endlessOk;
    endlessCard.innerHTML = `
      <div class="stage-top">
        <span>ENDLESS SURVIVAL</span>
        <span class="stage-stars">${endlessOk ? '∞ FLOORS' : '🔒 3★'}</span>
      </div>
      <div class="stage-name">${endlessOk ? 'Endless Reactor' : '🔒 Endless Reactor'}</div>
      <div class="stage-desc">Clear endless floors while keeping your Bomb, Fire &amp; Remote gear!</div>
      <div class="stage-meta">
        <span>Escalating Enemies</span>
        <span>${eBest > 0 ? 'Best: ' + eBest.toLocaleString() : 'Unlock at Stage 4 or 3★'}</span>
      </div>
    `;
    if (endlessOk) {
      endlessCard.addEventListener('click', () => startStage('endless'));
    }
    els.stageGrid.appendChild(endlessCard);
  }

  // --- Session Start & Endless Floor Advance ---
  function startStage(stageId, carryOpts) {
    const opts = {
      skinId: saveData.selectedSkin || 'classic',
      ...(carryOpts || {})
    };
    session = Core.createSession(stageId, opts);
    if (carryOpts && carryOpts.playerGear) {
      Object.assign(session.player, carryOpts.playerGear);
      session.player.x = 1.5;
      session.player.y = 1.5;
      session.player.invulnTimer = 1.5;
    }
    paused = false;
    resultShown = false;
    popups = [];
    shakeTimer = 0;
    if (!carryOpts) defeatedThisRun = 0;
    els.btnPause.textContent = '⏸';
    closeModal();
    showScreen('game');
    syncHud();
    startLoop();
  }

  function syncHud() {
    if (!session) return;
    const p = session.player;
    els.hudStageName.textContent =
      session.stageId === 'endless'
        ? `Endless Floor ${session.floorNum}`
        : `Stg ${session.config.id}: ${session.config.name}`;
    els.hudTime.textContent = String(Math.ceil(session.timeLeft));
    els.hudEnemies.textContent = String(session.enemies.length);
    els.hudLives.textContent = `♥ ${p.lives}`;
    els.hudScore.textContent = session.score.toLocaleString();

    els.gearBombs.textContent = `💣 ${p.maxBombs}`;
    els.gearFire.textContent = `🔥 ${p.fireRange}`;
    els.gearRemote.classList.toggle('hidden', !p.detonator);
    const passes = [p.bombPass ? '🥾' : '', p.wallPass ? '🧱' : '', p.flamePass ? '🛡️' : ''].filter(Boolean).join('');
    els.gearPass.classList.toggle('hidden', !passes);
    if (passes) els.gearPass.textContent = passes;

    els.btnDetonate.classList.toggle('disabled', !(p.detonator && session.bombs.length > 0));
  }

  // --- ResizeObserver Canvas Scaling (13:11 exact tile ratio) ---
  function resizeCanvas() {
    if (!els.arenaShell) return;
    const rect = els.arenaShell.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    tilePx = Math.max(16, Math.floor(Math.min(rect.width / Core.COLS, rect.height / Core.ROWS)));
    canvasW = tilePx * Core.COLS;
    canvasH = tilePx * Core.ROWS;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    els.canvas.style.width = `${canvasW}px`;
    els.canvas.style.height = `${canvasH}px`;
    els.canvas.width = Math.round(canvasW * dpr);
    els.canvas.height = Math.round(canvasH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => {
      if (activeScreen === 'game') resizeCanvas();
    });
    ro.observe(els.arenaShell);
  }
  window.addEventListener('resize', () => {
    if (activeScreen === 'game') resizeCanvas();
  });

  // --- Movement Vector from Keyboard + D-Pad ---
  function getInputVector() {
    let x = 0;
    let y = 0;
    if (keysHeld.has('arrowleft') || keysHeld.has('a') || dpadState.left) x -= 1;
    if (keysHeld.has('arrowright') || keysHeld.has('d') || dpadState.right) x += 1;
    if (keysHeld.has('arrowup') || keysHeld.has('w') || dpadState.up) y -= 1;
    if (keysHeld.has('arrowdown') || keysHeld.has('s') || dpadState.down) y += 1;
    return { x, y };
  }

  function handlePlaceBomb() {
    if (!session || paused || session.status !== 'playing') return;
    const b = Core.placeBomb(session);
    if (b) {
      AudioMgr.playSfx('place');
      syncHud();
    }
  }

  function handleDetonate() {
    if (!session || paused || session.status !== 'playing') return;
    if (Core.detonateRemote(session)) {
      processEvents(session.events);
      syncHud();
    }
  }

  function processEvents(evts) {
    if (!evts || evts.length === 0) return;
    for (const ev of evts) {
      if (ev.type === 'explode') {
        AudioMgr.playSfx('explode');
        shakeTimer = 0.14;
      } else if (ev.type === 'enemy_killed') {
        AudioMgr.playSfx('enemyPop');
        defeatedThisRun += 1;
        popups.push({ x: (ev.c + 0.5) * tilePx, y: (ev.r + 0.4) * tilePx, text: `+${ev.points}`, color: '#fde047', life: 0.85 });
      } else if (ev.type === 'powerup_collected') {
        AudioMgr.playSfx('powerup');
        const meta = Core.POWERUP_META[ev.powerup];
        showToast(`${meta.icon} ${meta.name}!`);
        popups.push({ x: session.player.x * tilePx, y: session.player.y * tilePx - 10, text: meta.name.toUpperCase(), color: '#38bdf8', life: 1.0 });
      } else if (ev.type === 'door_revealed') {
        AudioMgr.playSfx('doorOpen');
        showToast('Exit Door Found!');
      } else if (ev.type === 'penalty' || ev.type === 'pontan_swarm') {
        AudioMgr.playSfx('penalty');
        showToast(ev.type === 'pontan_swarm' ? 'TIME UP! PONTANS!' : 'PENALTY ENEMIES!');
      } else if (ev.type === 'player_hurt') {
        AudioMgr.playSfx('hurt');
        shakeTimer = 0.25;
        showToast('Ouch! Lost Gear');
      } else if (ev.type === 'stage_clear') {
        AudioMgr.playSfx('clear');
      } else if (ev.type === 'gameover') {
        AudioMgr.playSfx('gameover');
      }
    }
  }

  // --- Canvas Rendering ---
  function renderFrame(ts) {
    if (activeScreen !== 'game' || !session) {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    const timeSec = ts / 1000;

    if (!paused && session.status === 'playing') {
      const evts = Core.step(session, dt, getInputVector());
      processEvents(evts);
      syncHud();
      if (session.status === 'won' && session.stageId === 'endless') {
        // Advance immediately to next Endless floor carrying power-ups
        const p = session.player;
        startStage('endless', {
          floorNum: session.floorNum + 1,
          score: session.score,
          lives: p.lives,
          playerGear: {
            maxBombs: p.maxBombs,
            fireRange: p.fireRange,
            speed: p.speed,
            detonator: p.detonator,
            bombPass: p.bombPass,
            wallPass: p.wallPass,
            flamePass: p.flamePass
          }
        });
        return;
      } else if (session.status !== 'playing' && !resultShown) {
        showEndModal();
      }
    }

    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    popups = popups.filter((pp) => {
      pp.y -= 28 * dt;
      pp.life -= dt;
      return pp.life > 0;
    });

    ctx.save();
    if (shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    }

    // 1. Arena floor
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, canvasW, canvasH);

    for (let r = 0; r < Core.ROWS; r++) {
      for (let c = 0; c < Core.COLS; c++) {
        const x = c * tilePx;
        const y = r * tilePx;
        const t = session.grid[r][c];
        if (t === Core.TILE.EMPTY) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#166534' : '#15803d';
          ctx.fillRect(x, y, tilePx, tilePx);
        } else if (t === Core.TILE.SOLID) {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(x, y, tilePx, tilePx);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(x + 2, y + 2, tilePx - 4, tilePx * 0.22);
          ctx.fillStyle = '#334155';
          ctx.fillRect(x, y + tilePx * 0.82, tilePx, tilePx * 0.18);
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, tilePx - 1, tilePx - 1);
        } else if (t === Core.TILE.BRICK) {
          ctx.fillStyle = '#b45309';
          ctx.fillRect(x, y, tilePx, tilePx);
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = Math.max(1.5, tilePx * 0.06);
          ctx.strokeRect(x + 1, y + 1, tilePx - 2, tilePx - 2);
          ctx.beginPath();
          ctx.moveTo(x, y + tilePx * 0.5);
          ctx.lineTo(x + tilePx, y + tilePx * 0.5);
          ctx.moveTo(x + tilePx * 0.5, y);
          ctx.lineTo(x + tilePx * 0.5, y + tilePx * 0.5);
          ctx.moveTo(x + tilePx * 0.25, y + tilePx * 0.5);
          ctx.lineTo(x + tilePx * 0.25, y + tilePx);
          ctx.moveTo(x + tilePx * 0.75, y + tilePx * 0.5);
          ctx.lineTo(x + tilePx * 0.75, y + tilePx);
          ctx.stroke();
        }
      }
    }

    // 2. Crumbling brick particles
    for (const cb of session.crumblingBricks) {
      const a = cb.timer / 0.35;
      ctx.fillStyle = `rgba(217, 119, 6, ${a})`;
      const s = tilePx * 0.3 * a;
      ctx.fillRect(cb.c * tilePx + 4, cb.r * tilePx + 4, s, s);
      ctx.fillRect((cb.c + 0.6) * tilePx, (cb.r + 0.5) * tilePx, s, s);
    }

    // 3. Revealed Exit Door
    if (session.exitDoor.revealed) {
      const x = session.exitDoor.c * tilePx;
      const y = session.exitDoor.r * tilePx;
      const open = session.enemies.length === 0;
      ctx.save();
      ctx.fillStyle = open ? '#10b981' : '#78350f';
      ctx.strokeStyle = open ? '#a7f3d0' : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.fillRect(x + 3, y + 3, tilePx - 6, tilePx - 6);
      ctx.strokeRect(x + 3, y + 3, tilePx - 6, tilePx - 6);
      ctx.fillStyle = open ? '#ecfdf5' : '#451a03';
      ctx.fillRect(x + tilePx * 0.25, y + tilePx * 0.2, tilePx * 0.5, tilePx * 0.65);
      if (open && Math.sin(timeSec * 8) > 0) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 1, y + 1, tilePx - 2, tilePx - 2);
      }
      ctx.restore();
    }

    // 4. Revealed Power-Up
    const hp = session.hiddenPowerup;
    if (hp.revealed && !hp.collected && !hp.destroyed) {
      const x = hp.c * tilePx;
      const y = hp.r * tilePx;
      const meta = Core.POWERUP_META[hp.type];
      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, tilePx - 6, tilePx - 6, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = `${Math.round(tilePx * 0.55)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.icon, x + tilePx / 2, y + tilePx / 2 + 1);
      ctx.restore();
    }

    // 5. Bombs
    for (const b of session.bombs) {
      const cx = (b.c + 0.5) * tilePx;
      const cy = (b.r + 0.5) * tilePx;
      const pulse = 1 + 0.1 * Math.sin(timeSec * 12);
      const r = tilePx * 0.36 * pulse;
      ctx.save();
      ctx.fillStyle = b.remote ? '#7c2d12' : '#0f172a';
      ctx.strokeStyle = b.remote ? '#fb7185' : '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Spark
      ctx.fillStyle = Math.sin(timeSec * 24) > 0 ? '#fde047' : '#f97316';
      ctx.beginPath();
      ctx.arc(cx + r * 0.55, cy - r * 0.65, Math.max(2.5, tilePx * 0.11), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Flames
    for (const fl of session.flames) {
      const x = fl.c * tilePx;
      const y = fl.r * tilePx;
      const alpha = Math.min(1, fl.timer / 0.25);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x + 2, y + 2, tilePx - 4, tilePx - 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + tilePx * 0.22, y + tilePx * 0.22, tilePx * 0.56, tilePx * 0.56);
      ctx.restore();
    }

    // 7. Enemies
    for (const en of session.enemies) {
      const cx = en.x * tilePx;
      const cy = en.y * tilePx;
      const r = tilePx * 0.36;
      const bob = Math.sin(timeSec * 8 + en.id) * (tilePx * 0.04);
      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.fillStyle = en.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.15, r * 0.22, 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.15, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.15, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.3, -r * 0.15, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Player Sprite
    const pl = session.player;
    if (pl.alive && (pl.invulnTimer <= 0 || Math.floor(timeSec * 14) % 2 === 0)) {
      const skin = Core.BOMBER_SKINS.find((s) => s.id === session.skinId) || Core.BOMBER_SKINS[0];
      const cx = pl.x * tilePx;
      const cy = pl.y * tilePx;
      const r = tilePx * 0.36;
      ctx.save();
      ctx.translate(cx, cy);
      // Suit body
      ctx.fillStyle = skin.suit;
      ctx.beginPath();
      ctx.roundRect(-r * 0.65, r * 0.15, r * 1.3, r * 0.72, 4);
      ctx.fill();
      // Helmet
      ctx.fillStyle = skin.helmet;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Visor
      ctx.fillStyle = skin.visor;
      ctx.beginPath();
      ctx.roundRect(-r * 0.54, -r * 0.36, r * 1.08, r * 0.52, 4);
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-r * 0.28, -r * 0.24, r * 0.14, r * 0.28);
      ctx.fillRect(r * 0.14, -r * 0.24, r * 0.14, r * 0.28);
      // Antenna
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(0, -r * 1.05, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Popups
    for (const pp of popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pp.life / 0.4);
      ctx.font = `900 ${Math.max(10, Math.round(tilePx * 0.38))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(pp.text, pp.x + 1, pp.y + 1);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }

    ctx.restore();
    rafId = requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(renderFrame);
  }

  // --- Modals ---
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
      'Bomber Blast Rules',
      `
        <p><strong>Objective:</strong> Blast destructible brown bricks to uncover the hidden <strong>Power-Up</strong> and <strong>Exit Door</strong>, eliminate every enemy, and step into the Exit Door!</p>
        <p><strong>NES Tips:</strong> Blasting an already-revealed Exit Door or Power-Up spawns penalty enemies. If the 200s timer expires, fast <strong>Pontans</strong> swarm the arena!</p>
        <p><strong>Controls:</strong> Move with <kbd>Arrows</kbd> / <kbd>WASD</kbd> or D-Pad, plant bombs with <kbd>Space</kbd> / <strong>BOMB</strong>, trigger Remote Detonator with <kbd>E</kbd>/<kbd>B</kbd> / <strong>DET</strong>.</p>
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
        `<p>Stage: <strong>${session.config.name}</strong></p><p>Score: <strong>${session.score.toLocaleString()}</strong> | Enemies Left: <strong>${session.enemies.length}</strong></p>`,
        [
          { label: 'Resume', primary: true, onClick: () => { paused = false; els.btnPause.textContent = '⏸'; closeModal(); } },
          { label: 'Restart', primary: false, onClick: () => startStage(session.stageId) },
          { label: 'Stage Hub', primary: false, onClick: () => { closeModal(); showScreen('map'); } }
        ]
      );
    } else {
      closeModal();
    }
  }

  function showEndModal() {
    resultShown = true;
    const won = session.status === 'won';
    const stars = Core.calculateStars(session);

    saveData = Core.recordStageResult(saveData, session.stageId, session.score, stars, defeatedThisRun);
    Core.saveGameData(window.localStorage, saveData);

    const actions = [];
    if (won && typeof session.stageId === 'number' && session.stageId < Core.STAGES.length) {
      actions.push({ label: `Next Stage (${session.stageId + 1})`, primary: true, onClick: () => startStage(session.stageId + 1) });
      actions.push({ label: 'Replay', primary: false, onClick: () => startStage(session.stageId) });
    } else {
      actions.push({ label: 'Play Again', primary: true, onClick: () => startStage(session.stageId) });
    }
    actions.push({ label: 'Stage Hub', primary: false, onClick: () => { closeModal(); showScreen('map'); } });

    openModal(
      won ? 'Stage Cleared!' : 'Game Over!',
      `
        <div class="result-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        <div class="result-stats">
          <div class="result-stat"><span>Final Score</span><strong>${session.score.toLocaleString()}</strong></div>
          <div class="result-stat"><span>Enemies Defeated</span><strong>${defeatedThisRun}</strong></div>
          <div class="result-stat"><span>Time Left</span><strong>${Math.ceil(session.timeLeft)}s</strong></div>
          <div class="result-stat"><span>Max Fire / Bombs</span><strong>${session.player.fireRange} / ${session.player.maxBombs}</strong></div>
        </div>
      `,
      actions
    );
  }

  // --- Wire Touch D-Pad (Multi-Touch Safe) & Buttons ---
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.getAttribute('data-dir');
    const setActive = (on) => {
      dpadState[dir] = on;
      btn.classList.toggle('active', on);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      setActive(true);
    });
    btn.addEventListener('pointerup', () => setActive(false));
    btn.addEventListener('pointercancel', () => setActive(false));
    btn.addEventListener('lostpointercapture', () => setActive(false));
  });

  els.btnBomb.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handlePlaceBomb();
  });
  els.btnDetonate.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleDetonate();
  });

  els.btnGlobalBack.addEventListener('click', () => {
    if (!els.modalBackdrop.classList.contains('hidden')) {
      if (paused) togglePause();
      else closeModal();
      return;
    }
    if (activeScreen === 'game') showScreen('map');
    else if (activeScreen === 'map' || activeScreen === 'briefing') showScreen('landing');
    else window.location.href = '../../index.html';
  });

  els.btnGlobalRules.addEventListener('click', showRulesModal);
  els.btnGlobalMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteIcon();
  });

  els.btnQuickPlay.addEventListener('click', () => startStage(1));
  els.btnToBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnToMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingPlay.addEventListener('click', () => startStage(1));
  els.btnPause.addEventListener('click', togglePause);
  els.btnRestart.addEventListener('click', () => {
    if (session) startStage(session.stageId);
  });
  els.btnModalClose.addEventListener('click', () => {
    if (paused) togglePause();
    else closeModal();
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keysHeld.add(k);

    if (k === 'm') {
      saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
      Core.saveGameData(window.localStorage, saveData);
      updateMuteIcon();
      return;
    }
    if (k === '?' || k === 'i') {
      showRulesModal();
      return;
    }
    if (k === 'escape') {
      els.btnGlobalBack.click();
      return;
    }
    if (activeScreen !== 'game' || !session || session.status !== 'playing') return;
    if (k === 'p') { togglePause(); return; }
    if (k === 'r') { startStage(session.stageId); return; }
    if (k === ' ' || k === 'z' || k === 'enter') {
      e.preventDefault();
      handlePlaceBomb();
      return;
    }
    if (k === 'e' || k === 'b' || k === 'shift') {
      e.preventDefault();
      handleDetonate();
      return;
    }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    keysHeld.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    keysHeld.clear();
    Object.keys(dpadState).forEach((k) => { dpadState[k] = false; });
  });

  runPreloader();
})();
