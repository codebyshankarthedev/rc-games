/**
 * Candy Drop Saga — Canvas Renderer, Juice & Multi-Device Input Controller
 */
(function () {
  'use strict';

  const Core = window.CandyDropCore;
  const AudioMgr = new window.CandyDropAudio();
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
    mapTotalRescued: document.getElementById('map-total-rescued'),
    themesStrip: document.getElementById('themes-strip'),
    levelGrid: document.getElementById('level-grid'),
    hudLevelName: document.getElementById('hud-level-name'),
    hudToast: document.getElementById('hud-toast'),
    hudGoalCard: document.getElementById('hud-goal-card'),
    hudGoalLabel: document.getElementById('hud-goal-label'),
    hudGoal: document.getElementById('hud-goal'),
    hudMoves: document.getElementById('hud-moves'),
    hudScore: document.getElementById('hud-score'),
    starMeterFill: document.getElementById('star-meter-fill'),
    starIcons: [
      document.getElementById('star-icon-1'),
      document.getElementById('star-icon-2'),
      document.getElementById('star-icon-3')
    ],
    boardShell: document.getElementById('board-shell'),
    canvas: document.getElementById('candy-canvas'),
    btnHint: document.getElementById('btn-hint'),
    btnRestart: document.getElementById('btn-restart'),
    btnPause: document.getElementById('btn-pause'),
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
  let renderBoard = null;
  let selectedCell = null;
  let kbCursor = { r: 0, c: 0, active: false };
  let hintPair = null;
  let idleSeconds = 0;
  let paused = false;
  let animating = false;
  let resultShown = false;

  // Layout geometry in CSS pixels
  let boardPx = 360;
  let cellPx = 42;
  let padX = 12;
  let padY = 12;
  let exitStripPx = 22;

  // Animation containers
  let swapAnim = null; // { r1, c1, r2, c2, progress, duration, revert }
  let pieceAnims = new Map(); // id -> { dx, dy, bounce }
  let particles = [];
  let popups = [];
  let beams = [];
  let exitingSprites = [];
  let dragStart = null;
  let rafId = 0;
  let lastTs = 0;
  let toastTimer = 0;

  const COLOR_PALETTE = {
    red: { base: '#ef4444', light: '#fca5a5', dark: '#991b1b', stroke: '#fecaca' },
    yellow: { base: '#eab308', light: '#fef08a', dark: '#a16207', stroke: '#fef9c3' },
    green: { base: '#22c55e', light: '#86efac', dark: '#15803d', stroke: '#dcfce7' },
    blue: { base: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', stroke: '#dbeafe' },
    purple: { base: '#a855f7', light: '#d8b4fe', dark: '#6b21a8', stroke: '#f3e8ff' },
    orange: { base: '#f97316', light: '#fdba74', dark: '#c2410c', stroke: '#ffedd5' }
  };

  AudioMgr.setMuted(!!saveData.muted);
  updateMuteIcon();

  function updateMuteIcon() {
    els.btnGlobalMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  }

  function resolveAssetUrl(relPath) {
    return '../../' + relPath;
  }

  function cloneGrid(board) {
    return board.map((row) =>
      row.map((cell) => ({
        void: cell.void,
        exit: cell.exit,
        blocker: cell.blocker ? { ...cell.blocker } : null,
        locked: cell.locked,
        piece: cell.piece ? { ...cell.piece } : null
      }))
    );
  }

  function showToast(text) {
    els.hudToast.textContent = text;
    els.hudToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.hudToast.classList.add('hidden'), 1800);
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
        els.preloaderStatus.textContent = 'Candy Kingdom ready!';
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

  // --- Level Hub & Collectible Themes (Page 3) ---
  function renderMap() {
    const totalStars = Core.getTotalStars(saveData);
    els.mapTotalStars.textContent = `★ ${totalStars} / ${Core.LEVELS.length * 3} Stars`;
    els.mapTotalRescued.textContent = `🐉 ${saveData.totalRescued || 0} Rescued`;

    els.themesStrip.innerHTML = '';
    Core.COLLECTIBLE_THEMES.forEach((theme) => {
      const unlocked = totalStars >= theme.unlockStars;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-chip${saveData.selectedTheme === theme.id ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      btn.textContent = unlocked
        ? `${theme.icon} ${theme.name}`
        : `🔒 ${theme.name} (${theme.unlockStars}★)`;
      if (unlocked) {
        btn.addEventListener('click', () => {
          saveData.selectedTheme = theme.id;
          Core.saveGameData(window.localStorage, saveData);
          renderMap();
        });
      }
      els.themesStrip.appendChild(btn);
    });

    els.levelGrid.innerHTML = '';
    Core.LEVELS.forEach((lvl) => {
      const unlocked = lvl.id <= (saveData.unlockedLevel || 1);
      const stars = saveData.levelStars[String(lvl.id)] || 0;
      const best = saveData.levelBestScores[String(lvl.id)] || 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <div class="level-top">
          <span>LEVEL ${lvl.id}</span>
          <span class="level-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
        </div>
        <div class="level-name">${unlocked ? lvl.name : '🔒 ' + lvl.name}</div>
        <div class="level-desc">${lvl.subtitle}</div>
        <div class="level-meta">
          <span>Goal: ${lvl.targetCollectibles} Drops</span>
          <span>${best > 0 ? 'Best: ' + best.toLocaleString() : lvl.moves + ' Moves'}</span>
        </div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => startLevel(lvl.id));
      }
      els.levelGrid.appendChild(card);
    });

    const endlessOk = Core.isEndlessUnlocked(saveData);
    const eBest = saveData.levelBestScores.endless || 0;
    const endlessCard = document.createElement('button');
    endlessCard.type = 'button';
    endlessCard.className = `level-card endless-card${endlessOk ? '' : ' locked'}`;
    endlessCard.disabled = !endlessOk;
    endlessCard.innerHTML = `
      <div class="level-top">
        <span>ENDLESS MODE</span>
        <span class="level-stars">${endlessOk ? '∞ WAVES' : '🔒 3★'}</span>
      </div>
      <div class="level-name">${endlessOk ? 'Endless Drop Rush' : '🔒 Endless Drop Rush'}</div>
      <div class="level-desc">Clear waves of Gummy Dragons to earn +8 bonus moves per wave!</div>
      <div class="level-meta">
        <span>6 Candy Colors</span>
        <span>${eBest > 0 ? 'Best: ' + eBest.toLocaleString() : 'Unlock at Lv.4 or 3★'}</span>
      </div>
    `;
    if (endlessOk) {
      endlessCard.addEventListener('click', () => startLevel('endless'));
    }
    els.levelGrid.appendChild(endlessCard);
  }

  // --- Session Lifecycle ---
  function startLevel(levelId) {
    session = Core.createSession(levelId, { themeId: saveData.selectedTheme || 'dragon' });
    renderBoard = cloneGrid(session.board);
    selectedCell = null;
    hintPair = null;
    idleSeconds = 0;
    paused = false;
    animating = false;
    resultShown = false;
    swapAnim = null;
    pieceAnims.clear();
    particles = [];
    popups = [];
    beams = [];
    exitingSprites = [];
    els.btnPause.innerHTML = '⏸ <span>Pause</span>';
    closeModal();
    showScreen('game');
    syncHud();
    startLoop();
  }

  function syncHud() {
    if (!session) return;
    const theme = Core.COLLECTIBLE_THEMES.find((t) => t.id === (session.themeId || saveData.selectedTheme)) || Core.COLLECTIBLE_THEMES[0];
    els.hudLevelName.textContent =
      session.levelId === 'endless'
        ? `Endless • Wave ${session.waveNumber}`
        : `Lv.${session.config.id} ${session.config.name}`;
    els.hudGoalLabel.textContent = theme.name.toUpperCase();
    els.hudGoal.textContent = `${session.collected} / ${session.targetCollectibles}`;
    els.hudMoves.textContent = String(session.movesLeft);
    els.hudScore.textContent = session.score.toLocaleString();

    const targets = session.config.starTargets;
    const pct = Math.min(100, Math.round((session.score / targets[2]) * 100));
    els.starMeterFill.style.width = `${pct}%`;
    targets.forEach((t, i) => {
      const earned = session.score >= t;
      els.starIcons[i].textContent = earned ? '★' : '☆';
      els.starIcons[i].classList.toggle('earned', earned);
    });
  }

  function bumpGoalHud() {
    els.hudGoalCard.classList.remove('bump');
    void els.hudGoalCard.offsetWidth;
    els.hudGoalCard.classList.add('bump');
  }

  // --- ResizeObserver Responsive Canvas ---
  function resizeCanvas() {
    if (!els.boardShell) return;
    const rect = els.boardShell.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const side = Math.max(200, Math.floor(Math.min(rect.width, rect.height)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    els.canvas.style.width = `${side}px`;
    els.canvas.style.height = `${side}px`;
    els.canvas.width = Math.round(side * dpr);
    els.canvas.height = Math.round(side * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    boardPx = side;
    exitStripPx = Math.max(18, Math.round(side * 0.065));
    const usable = side - 16;
    const maxCellW = Math.floor(usable / Core.GRID_SIZE);
    const maxCellH = Math.floor((usable - exitStripPx) / Core.GRID_SIZE);
    cellPx = Math.max(20, Math.min(maxCellW, maxCellH));
    const gridW = cellPx * Core.GRID_SIZE;
    padX = Math.floor((side - gridW) / 2);
    padY = Math.floor((side - (gridW + exitStripPx)) / 2);
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => {
      if (activeScreen === 'game') resizeCanvas();
    });
    ro.observe(els.boardShell);
  }
  window.addEventListener('resize', () => {
    if (activeScreen === 'game') resizeCanvas();
  });

  // --- Swap & Async Animation Sequencing ---
  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function cellCenter(r, c) {
    return {
      x: padX + c * cellPx + cellPx / 2,
      y: padY + r * cellPx + cellPx / 2
    };
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 45 + Math.random() * 110;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        r: 2.5 + Math.random() * 3,
        color,
        life: 0.48 + Math.random() * 0.25,
        maxLife: 0.73
      });
    }
  }

  function spawnPopup(x, y, text, color) {
    popups.push({ x, y, text, color: color || '#fde68a', life: 0.9, maxLife: 0.9 });
  }

  async function attemptSwap(r1, c1, r2, c2) {
    if (!session || session.status !== 'playing' || animating || paused) return;
    if (!Core.canCellsSwap(session.board, r1, c1, r2, c2)) return;

    animating = true;
    selectedCell = null;
    hintPair = null;
    idleSeconds = 0;

    const prevBoard = cloneGrid(session.board);
    const res = Core.executeSwap(session, r1, c1, r2, c2);

    if (!res.valid) {
      AudioMgr.playSfx('invalid');
      swapAnim = { r1, c1, r2, c2, progress: 0, duration: 0.22, revert: true };
      await delay(230);
      swapAnim = null;
      animating = false;
      return;
    }

    AudioMgr.playSfx('swap');
    swapAnim = { r1, c1, r2, c2, progress: 0, duration: 0.14, revert: false };
    await delay(145);
    swapAnim = null;

    // Reflect swapped pieces on renderBoard before waves begin
    const tmpPiece = renderBoard[r1][c1].piece;
    renderBoard[r1][c1].piece = renderBoard[r2][c2].piece;
    renderBoard[r2][c2].piece = tmpPiece;

    const praiseWords = ['Sweet!', 'Tasty!', 'Divine!', 'Delicious!', 'Sugar Crush!'];

    for (const wave of res.waves) {
      // 1. Visual burst for cleared pieces, blockers & unlocked cages
      if (wave.type === 'special_combo' || wave.createdSpecials.length > 0) {
        AudioMgr.playSfx('special');
      } else if (wave.cascadeIndex > 1) {
        AudioMgr.playSfx('combo');
      } else if (wave.cleared.length > 0) {
        AudioMgr.playSfx('match');
      }

      if (wave.damagedBlockers.length > 0 || wave.unlocked.length > 0) {
        AudioMgr.playSfx('blocker');
      }

      for (const cl of wave.cleared) {
        const pt = cellCenter(cl.r, cl.c);
        const pal = cl.piece && cl.piece.color ? COLOR_PALETTE[cl.piece.color] : null;
        spawnParticles(pt.x, pt.y, pal ? pal.light : '#fde047', 8);
        if (cl.piece && cl.piece.special === 'striped_h') {
          beams.push({ kind: 'h', y: pt.y, life: 0.28, maxLife: 0.28, color: pal ? pal.light : '#fff' });
        } else if (cl.piece && cl.piece.special === 'striped_v') {
          beams.push({ kind: 'v', x: pt.x, life: 0.28, maxLife: 0.28, color: pal ? pal.light : '#fff' });
        } else if (cl.piece && cl.piece.special === 'wrapped') {
          beams.push({ kind: 'ring', x: pt.x, y: pt.y, life: 0.32, maxLife: 0.32, color: '#fbbf24' });
        }
        renderBoard[cl.r][cl.c].piece = null;
      }

      for (const db of wave.damagedBlockers) {
        const pt = cellCenter(db.r, db.c);
        spawnParticles(pt.x, pt.y, '#e2e8f0', 9);
        if (db.destroyed) renderBoard[db.r][db.c].blocker = null;
        else if (renderBoard[db.r][db.c].blocker) renderBoard[db.r][db.c].blocker.hp = db.remainingHp;
      }

      for (const ul of wave.unlocked) {
        const pt = cellCenter(ul.r, ul.c);
        spawnParticles(pt.x, pt.y, '#cbd5e1', 8);
        renderBoard[ul.r][ul.c].locked = false;
      }

      for (const cs of wave.createdSpecials) {
        renderBoard[cs.r][cs.c].piece = { ...cs.piece };
        const pt = cellCenter(cs.r, cs.c);
        spawnParticles(pt.x, pt.y, '#fde047', 12);
      }

      if (wave.cascadeIndex >= 2) {
        const label = praiseWords[Math.min(praiseWords.length - 1, wave.cascadeIndex - 2)];
        showToast(`${label} ${wave.cascadeIndex}x`);
        spawnPopup(boardPx / 2, padY + cellPx * 2.5, `${label} ${wave.cascadeIndex}x`, '#f472b6');
      }

      await delay(160);

      // 2. Gravity fall & spawn interpolation using piece IDs from prevBoard -> wave.afterBoard
      const prevPosById = new Map();
      for (let rr = 0; rr < Core.GRID_SIZE; rr++) {
        for (let cc = 0; cc < Core.GRID_SIZE; cc++) {
          const p = renderBoard[rr][cc].piece;
          if (p) prevPosById.set(p.id, { r: rr, c: cc });
        }
      }

      const nextBoard = cloneGrid(wave.afterBoard);
      pieceAnims.clear();

      for (let rr = 0; rr < Core.GRID_SIZE; rr++) {
        for (let cc = 0; cc < Core.GRID_SIZE; cc++) {
          const p = nextBoard[rr][cc].piece;
          if (!p) continue;
          const prev = prevPosById.get(p.id);
          if (prev) {
            if (prev.r !== rr || prev.c !== cc) {
              pieceAnims.set(p.id, {
                dx: (prev.c - cc) * cellPx,
                dy: (prev.r - rr) * cellPx,
                bounce: 1
              });
            }
          } else {
            // Newly spawned at top
            pieceAnims.set(p.id, {
              dx: 0,
              dy: -(rr + 1.5) * cellPx,
              bounce: 1
            });
          }
        }
      }

      renderBoard = nextBoard;

      // Animate drops settling
      const dropDuration = 210;
      const startDrop = performance.now();
      while (true) {
        const elapsed = performance.now() - startDrop;
        const t = Math.min(1, elapsed / dropDuration);
        const ease = 1 - Math.pow(1 - t, 3);
        for (const [id, anim] of pieceAnims.entries()) {
          if (anim.origDx === undefined) {
            anim.origDx = anim.dx;
            anim.origDy = anim.dy;
          }
          anim.dx = anim.origDx * (1 - ease);
          anim.dy = anim.origDy * (1 - ease);
          anim.bounce = t < 1 ? 1 : 0;
        }
        if (t >= 1) break;
        await delay(16);
      }
      pieceAnims.clear();

      // 3. Exit collection animation!
      if (wave.collected && wave.collected.length > 0) {
        AudioMgr.playSfx('collect');
        bumpGoalHud();
        for (const col of wave.collected) {
          const pt = cellCenter(col.r, col.c);
          exitingSprites.push({
            x: pt.x,
            y: pt.y,
            life: 0.45,
            maxLife: 0.45
          });
          spawnParticles(pt.x, pt.y + cellPx * 0.45, '#34d399', 18);
          spawnPopup(pt.x, pt.y, `+${col.points}`, '#6ee7b7');
        }
        showToast('Rescued! +1,000');
        await delay(240);
      }

      if (wave.type === 'endless_wave') {
        showToast(`Wave ${session.waveNumber}! +8 Moves`);
        spawnPopup(boardPx / 2, boardPx / 2, `WAVE ${session.waveNumber}! +8 MOVES`, '#fbbf24');
      }

      syncHud();
    }

    if (res.shuffled) {
      renderBoard = cloneGrid(session.board);
      showToast('Reshuffling Board!');
      spawnPopup(boardPx / 2, boardPx / 2, 'No Moves — Reshuffled!', '#38bdf8');
      await delay(280);
    }

    renderBoard = cloneGrid(session.board);
    syncHud();
    animating = false;

    if (session.status !== 'playing' && !resultShown) {
      showEndModal();
    }
  }

  // --- Pointer / Touch / Keyboard Input ---
  function pointerToCell(clientX, clientY) {
    const rect = els.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const c = Math.floor((x - padX) / cellPx);
    const r = Math.floor((y - padY) / cellPx);
    if (r < 0 || r >= Core.GRID_SIZE || c < 0 || c >= Core.GRID_SIZE) return null;
    if (!renderBoard || renderBoard[r][c].void) return null;
    return { r, c, x, y };
  }

  els.canvas.addEventListener('pointerdown', (e) => {
    if (activeScreen !== 'game' || animating || paused || !session || session.status !== 'playing') return;
    const hit = pointerToCell(e.clientX, e.clientY);
    if (!hit) return;
    els.canvas.setPointerCapture(e.pointerId);
    dragStart = { r: hit.r, c: hit.c, x: hit.x, y: hit.y, swapped: false };
    kbCursor.active = false;
  });

  els.canvas.addEventListener('pointermove', (e) => {
    if (!dragStart || dragStart.swapped || animating || paused) return;
    const rect = els.canvas.getBoundingClientRect();
    const dx = (e.clientX - rect.left) - dragStart.x;
    const dy = (e.clientY - rect.top) - dragStart.y;
    const thresh = Math.max(12, cellPx * 0.28);
    if (Math.abs(dx) < thresh && Math.abs(dy) < thresh) return;

    let tr = dragStart.r;
    let tc = dragStart.c;
    if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
    else tr += dy > 0 ? 1 : -1;

    dragStart.swapped = true;
    attemptSwap(dragStart.r, dragStart.c, tr, tc);
  });

  els.canvas.addEventListener('pointerup', (e) => {
    if (!dragStart) return;
    const wasSwapped = dragStart.swapped;
    const startR = dragStart.r;
    const startC = dragStart.c;
    dragStart = null;
    if (wasSwapped || animating || paused) return;

    const hit = pointerToCell(e.clientX, e.clientY);
    const r = hit ? hit.r : startR;
    const c = hit ? hit.c : startC;
    if (!selectedCell) {
      if (renderBoard[r][c].piece && !renderBoard[r][c].locked) {
        selectedCell = { r, c };
      }
      return;
    }
    if (selectedCell.r === r && selectedCell.c === c) {
      selectedCell = null;
      return;
    }
    if (Math.abs(selectedCell.r - r) + Math.abs(selectedCell.c - c) === 1) {
      attemptSwap(selectedCell.r, selectedCell.c, r, c);
    } else if (renderBoard[r][c].piece && !renderBoard[r][c].locked) {
      selectedCell = { r, c };
    } else {
      selectedCell = null;
    }
  });

  els.canvas.addEventListener('pointercancel', () => {
    dragStart = null;
  });

  // --- Drawing Helpers ---
  function drawRoundedRect(x, y, w, h, rad) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
  }

  function drawCandyShape(cx, cy, radius, color, special) {
    const pal = COLOR_PALETTE[color] || COLOR_PALETTE.red;
    const grad = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, radius * 0.15, cx, cy, radius * 1.05);
    grad.addColorStop(0, pal.light);
    grad.addColorStop(0.55, pal.base);
    grad.addColorStop(1, pal.dark);

    ctx.save();
    ctx.fillStyle = grad;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = Math.max(1.2, radius * 0.1);

    ctx.beginPath();
    if (color === 'red') {
      ctx.arc(cx, cy, radius * 0.88, 0, Math.PI * 2);
    } else if (color === 'yellow') {
      // Teardrop / Lemon
      ctx.moveTo(cx, cy - radius * 0.92);
      ctx.quadraticCurveTo(cx + radius * 0.95, cy, cx, cy + radius * 0.9);
      ctx.quadraticCurveTo(cx - radius * 0.95, cy, cx, cy - radius * 0.92);
      ctx.closePath();
    } else if (color === 'green') {
      // Rounded cushion
      ctx.roundRect(cx - radius * 0.82, cy - radius * 0.82, radius * 1.64, radius * 1.64, radius * 0.44);
    } else if (color === 'blue') {
      // Sapphire oval
      ctx.ellipse(cx, cy, radius * 0.72, radius * 0.92, 0, 0, Math.PI * 2);
    } else if (color === 'purple') {
      // Hexagon gem
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = cx + Math.cos(a) * radius * 0.88;
        const py = cy + Math.sin(a) * radius * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      // Orange diamond
      ctx.moveTo(cx, cy - radius * 0.92);
      ctx.lineTo(cx + radius * 0.9, cy);
      ctx.lineTo(cx, cy + radius * 0.92);
      ctx.lineTo(cx - radius * 0.9, cy);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Specular shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx - radius * 0.26, cy - radius * 0.3, radius * 0.28, radius * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Special overlays
    if (special === 'striped_h' || special === 'striped_v') {
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = Math.max(2, radius * 0.22);
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        if (special === 'striped_h') {
          ctx.moveTo(cx - radius, cy + k * radius * 0.45);
          ctx.lineTo(cx + radius, cy + k * radius * 0.45);
        } else {
          ctx.moveTo(cx + k * radius * 0.45, cy - radius);
          ctx.lineTo(cx + k * radius * 0.45, cy + radius);
        }
        ctx.stroke();
      }
    } else if (special === 'wrapped') {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.max(1.8, radius * 0.14);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.roundRect(cx - radius * 0.96, cy - radius * 0.96, radius * 1.92, radius * 1.92, radius * 0.38);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawColorBomb(cx, cy, radius, timeSec) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
    grad.addColorStop(0, '#78350f');
    grad.addColorStop(0.65, '#451a03');
    grad.addColorStop(1, '#1c0a00');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(1.8, radius * 0.11);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const dots = ['#ef4444', '#38bdf8', '#4ade80', '#facc15', '#e879f9', '#fb923c'];
    dots.forEach((col, i) => {
      const a = timeSec * 1.6 + (Math.PI * 2 * i) / dots.length;
      const dx = cx + Math.cos(a) * radius * 0.46;
      const dy = cy + Math.sin(a) * radius * 0.46;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(2, radius * 0.16), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawCollectible(cx, cy, radius, themeId, timeSec) {
    const bob = Math.sin(timeSec * 3.5) * (radius * 0.06);
    ctx.save();
    ctx.translate(cx, cy + bob);

    if (themeId === 'cherry') {
      // Stem
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = Math.max(2, radius * 0.12);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.3, -radius * 0.05);
      ctx.quadraticCurveTo(0, -radius * 0.95, radius * 0.32, -radius * 0.05);
      ctx.stroke();
      // Twin cherries
      [-0.32, 0.32].forEach((ox) => {
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#fecaca';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ox * radius, radius * 0.25, radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (themeId === 'hazelnut') {
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, radius * 0.12, radius * 0.68, radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(0, -radius * 0.38, radius * 0.72, radius * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (themeId === 'star') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? radius * 0.92 : radius * 0.42;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Cute Emerald Gummy Dragon!
      // Wings
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.45, -radius * 0.1);
      ctx.lineTo(-radius * 0.96, -radius * 0.56);
      ctx.lineTo(-radius * 0.72, radius * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(radius * 0.45, -radius * 0.1);
      ctx.lineTo(radius * 0.96, -radius * 0.56);
      ctx.lineTo(radius * 0.72, radius * 0.24);
      ctx.closePath();
      ctx.fill();

      // Body
      const dg = ctx.createRadialGradient(-radius * 0.2, -radius * 0.25, radius * 0.1, 0, 0, radius);
      dg.addColorStop(0, '#6ee7b7');
      dg.addColorStop(0.6, '#10b981');
      dg.addColorStop(1, '#047857');
      ctx.fillStyle = dg;
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, radius * 0.08, radius * 0.74, radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Belly
      ctx.fillStyle = 'rgba(167, 243, 208, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, radius * 0.28, radius * 0.42, radius * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-radius * 0.25, -radius * 0.08, radius * 0.13, 0, Math.PI * 2);
      ctx.arc(radius * 0.25, -radius * 0.08, radius * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-radius * 0.21, -radius * 0.12, radius * 0.05, 0, Math.PI * 2);
      ctx.arc(radius * 0.29, -radius * 0.12, radius * 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Smile
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = Math.max(1.4, radius * 0.09);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, radius * 0.12, radius * 0.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPiece(p, cx, cy, timeSec) {
    const r = cellPx * 0.42;
    if (p.kind === 'collectible') {
      drawCollectible(cx, cy, r, session ? session.themeId : 'dragon', timeSec);
    } else if (p.kind === 'bomb') {
      drawColorBomb(cx, cy, r, timeSec);
    } else {
      drawCandyShape(cx, cy, r, p.color, p.special);
    }
  }

  function renderFrame(ts) {
    if (activeScreen !== 'game' || !session || !renderBoard) {
      rafId = 0;
      return;
    }

    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    const timeSec = ts / 1000;

    // Idle auto-hint
    if (!animating && !paused && session.status === 'playing') {
      idleSeconds += dt;
      if (idleSeconds >= 4.5 && !hintPair) {
        hintPair = Core.getHintMove(session);
      }
    }

    if (swapAnim) {
      swapAnim.progress = Math.min(1, swapAnim.progress + dt / swapAnim.duration);
    }

    // Update particles, popups, beams, exiting sprites
    particles = particles.filter((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 180 * dt;
      pt.life -= dt;
      return pt.life > 0;
    });
    popups = popups.filter((pp) => {
      pp.y -= 34 * dt;
      pp.life -= dt;
      return pp.life > 0;
    });
    beams = beams.filter((bm) => {
      bm.life -= dt;
      return bm.life > 0;
    });
    exitingSprites = exitingSprites.filter((es) => {
      es.y += cellPx * 2.2 * dt;
      es.life -= dt;
      return es.life > 0;
    });

    // Draw board backdrop
    ctx.clearRect(0, 0, boardPx, boardPx);
    ctx.fillStyle = 'rgba(13, 10, 34, 0.88)';
    drawRoundedRect(0, 0, boardPx, boardPx, 16);
    ctx.fill();

    // Draw cells
    for (let r = 0; r < Core.GRID_SIZE; r++) {
      for (let c = 0; c < Core.GRID_SIZE; c++) {
        const cell = renderBoard[r][c];
        if (cell.void) continue;
        const x = padX + c * cellPx;
        const y = padY + r * cellPx;
        const isEven = (r + c) % 2 === 0;
        ctx.fillStyle = isEven ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.04)';
        drawRoundedRect(x + 1.5, y + 1.5, cellPx - 3, cellPx - 3, 7);
        ctx.fill();

        // Highlight exit cells
        if (cell.exit) {
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
          ctx.lineWidth = 2;
          drawRoundedRect(x + 2, y + 2, cellPx - 4, cellPx - 4, 7);
          ctx.stroke();

          // Glowing Green Exit Arrow below cell
          const bob = Math.sin(timeSec * 4 + c * 0.5) * 2.5;
          const ax = x + cellPx / 2;
          const ay = y + cellPx + exitStripPx * 0.45 + bob;
          ctx.save();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = Math.max(2.5, cellPx * 0.08);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(ax, ay - 6);
          ctx.lineTo(ax, ay + 5);
          ctx.moveTo(ax - 6, ay);
          ctx.lineTo(ax, ay + 6);
          ctx.lineTo(ax + 6, ay);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Draw pieces & blockers
    for (let r = 0; r < Core.GRID_SIZE; r++) {
      for (let c = 0; c < Core.GRID_SIZE; c++) {
        const cell = renderBoard[r][c];
        if (cell.void) continue;
        const x = padX + c * cellPx;
        const y = padY + r * cellPx;

        if (cell.blocker) {
          ctx.save();
          ctx.fillStyle = cell.blocker.hp >= 2 ? '#cbd5e1' : '#f1f5f9';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          drawRoundedRect(x + 3, y + 3, cellPx - 6, cellPx - 6, 8);
          ctx.fill();
          ctx.stroke();
          if (cell.blocker.hp === 1) {
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x + cellPx * 0.3, y + cellPx * 0.22);
            ctx.lineTo(x + cellPx * 0.55, y + cellPx * 0.5);
            ctx.lineTo(x + cellPx * 0.4, y + cellPx * 0.78);
            ctx.stroke();
          } else {
            ctx.fillStyle = '#475569';
            ctx.font = `800 ${Math.max(10, Math.round(cellPx * 0.28))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('2', x + cellPx / 2, y + cellPx / 2);
          }
          ctx.restore();
          continue;
        }

        if (!cell.piece) continue;
        let cx = x + cellPx / 2;
        let cy = y + cellPx / 2;

        // Swap animation offset
        if (swapAnim) {
          let t = swapAnim.progress;
          if (swapAnim.revert) t = t < 0.5 ? t * 1.1 : (1 - t) * 1.1;
          if (r === swapAnim.r1 && c === swapAnim.c1) {
            cx += (swapAnim.c2 - swapAnim.c1) * cellPx * t;
            cy += (swapAnim.r2 - swapAnim.r1) * cellPx * t;
          } else if (r === swapAnim.r2 && c === swapAnim.c2) {
            cx += (swapAnim.c1 - swapAnim.c2) * cellPx * t;
            cy += (swapAnim.r1 - swapAnim.r2) * cellPx * t;
          }
        }

        const pAnim = pieceAnims.get(cell.piece.id);
        if (pAnim) {
          cx += pAnim.dx;
          cy += pAnim.dy;
        }

        // Hint pulse
        let scale = 1;
        if (
          hintPair &&
          ((r === hintPair.r1 && c === hintPair.c1) || (r === hintPair.r2 && c === hintPair.c2))
        ) {
          scale = 1 + 0.1 * Math.sin(timeSec * 8);
        }

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        drawPiece(cell.piece, 0, 0, timeSec);
        ctx.restore();

        // Sugar Cage overlay
        if (cell.locked) {
          ctx.save();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = Math.max(2, cellPx * 0.06);
          drawRoundedRect(x + 4, y + 4, cellPx - 8, cellPx - 8, 7);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 6);
          ctx.lineTo(x + cellPx - 6, y + cellPx - 6);
          ctx.moveTo(x + cellPx - 6, y + 6);
          ctx.lineTo(x + 6, y + cellPx - 6);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Selected cell ring & keyboard cursor
    if (selectedCell) {
      const x = padX + selectedCell.c * cellPx;
      const y = padY + selectedCell.r * cellPx;
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      drawRoundedRect(x + 2, y + 2, cellPx - 4, cellPx - 4, 8);
      ctx.stroke();
      ctx.restore();
    }

    if (kbCursor.active) {
      const x = padX + kbCursor.c * cellPx;
      const y = padY + kbCursor.r * cellPx;
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.setLineDash([5, 3]);
      ctx.lineWidth = 2.5;
      drawRoundedRect(x + 3, y + 3, cellPx - 6, cellPx - 6, 8);
      ctx.stroke();
      ctx.restore();
    }

    // Exiting Collectibles
    for (const es of exitingSprites) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, es.life / es.maxLife);
      drawCollectible(es.x, es.y, cellPx * 0.44, session.themeId, timeSec);
      ctx.restore();
    }

    // Special Beams & Rings
    for (const bm of beams) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, bm.life / bm.maxLife);
      ctx.strokeStyle = bm.color;
      if (bm.kind === 'h') {
        ctx.lineWidth = cellPx * 0.38;
        ctx.beginPath();
        ctx.moveTo(padX, bm.y);
        ctx.lineTo(padX + cellPx * Core.GRID_SIZE, bm.y);
        ctx.stroke();
      } else if (bm.kind === 'v') {
        ctx.lineWidth = cellPx * 0.38;
        ctx.beginPath();
        ctx.moveTo(bm.x, padY);
        ctx.lineTo(bm.x, padY + cellPx * Core.GRID_SIZE);
        ctx.stroke();
      } else if (bm.kind === 'ring') {
        const prog = 1 - bm.life / bm.maxLife;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(bm.x, bm.y, cellPx * (0.6 + prog * 1.6), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Particles
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Popups
    for (const pp of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
      ctx.font = `900 ${Math.max(12, Math.round(cellPx * 0.34))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(pp.text, pp.x + 1, pp.y + 1);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(renderFrame);
  }

  // --- Modals (Rules, Pause, End) ---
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
      'Candy Drop Rules',
      `
        <p><strong>Goal:</strong> Clear candies, frosting, and sugar cages beneath each <strong>Gummy Dragon / Collectible</strong> so gravity drops it onto a glowing <strong>Green Exit Arrow (⬇)</strong>.</p>
        <p><strong>Special Candies:</strong> Match <strong>4</strong> for a Striped line-clearer, <strong>T/L</strong> for a double-blast Wrapped candy, or <strong>5</strong> for a Color Bomb. Swap two specials for mega combos!</p>
        <p><strong>Controls:</strong> Swipe or tap two adjacent candies, or use <kbd>Arrows</kbd> + <kbd>Space</kbd>. Press <kbd>H</kbd> for Hint, <kbd>P</kbd> Pause, <kbd>R</kbd> Restart.</p>
      `,
      [{ label: 'Got It', primary: true, onClick: closeModal }]
    );
  }

  function togglePause() {
    if (!session || session.status !== 'playing') return;
    paused = !paused;
    els.btnPause.innerHTML = paused ? '▶ <span>Resume</span>' : '⏸ <span>Pause</span>';
    if (paused) {
      openModal(
        'Game Paused',
        `<p>Current Score: <strong>${session.score.toLocaleString()}</strong></p><p>Collected: <strong>${session.collected} / ${session.targetCollectibles}</strong></p>`,
        [
          { label: 'Resume', primary: true, onClick: () => { paused = false; els.btnPause.innerHTML = '⏸ <span>Pause</span>'; closeModal(); } },
          { label: 'Restart', primary: false, onClick: () => startLevel(session.levelId) },
          { label: 'Level Map', primary: false, onClick: () => { closeModal(); showScreen('map'); } }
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
    AudioMgr.playSfx(won ? 'win' : 'lose');

    saveData = Core.recordLevelResult(saveData, session.levelId, session.score, stars, session.collected);
    Core.saveGameData(window.localStorage, saveData);

    const actions = [];
    if (won && typeof session.levelId === 'number' && session.levelId < Core.LEVELS.length) {
      actions.push({ label: `Next Level (${session.levelId + 1})`, primary: true, onClick: () => startLevel(session.levelId + 1) });
    } else {
      actions.push({ label: 'Play Again', primary: true, onClick: () => startLevel(session.levelId) });
    }
    if (!won || (typeof session.levelId === 'number' && session.levelId < Core.LEVELS.length)) {
      if (won) actions.push({ label: 'Replay', primary: false, onClick: () => startLevel(session.levelId) });
    }
    actions.push({ label: 'Level Map', primary: false, onClick: () => { closeModal(); showScreen('map'); } });

    openModal(
      won ? 'Sugar Crush Victory!' : 'Out of Moves!',
      `
        <div class="result-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        <div class="result-stats">
          <div class="result-stat"><span>Final Score</span><strong>${session.score.toLocaleString()}</strong></div>
          <div class="result-stat"><span>Rescued</span><strong>${session.collected} / ${session.targetCollectibles}</strong></div>
          <div class="result-stat"><span>Unused Move Bonus</span><strong>+${session.sugarCrushBonus.toLocaleString()}</strong></div>
          <div class="result-stat"><span>Best Cascade</span><strong>${Math.max(1, session.bestCascade)}x</strong></div>
        </div>
      `,
      actions
    );
  }

  // --- Wire UI Buttons & Shortcuts ---
  els.btnGlobalBack.addEventListener('click', () => {
    if (!els.modalBackdrop.classList.contains('hidden')) {
      closeModal();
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

  els.btnQuickPlay.addEventListener('click', () => startLevel(1));
  els.btnToBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnToMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingPlay.addEventListener('click', () => startLevel(1));

  els.btnHint.addEventListener('click', () => {
    if (!session || animating || paused) return;
    hintPair = Core.getHintMove(session);
    if (hintPair) showToast('Try the glowing swap!');
  });
  els.btnRestart.addEventListener('click', () => {
    if (session) startLevel(session.levelId);
  });
  els.btnPause.addEventListener('click', togglePause);
  els.btnModalClose.addEventListener('click', () => {
    if (paused) togglePause();
    else closeModal();
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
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
      if (!els.modalBackdrop.classList.contains('hidden')) {
        if (paused) togglePause();
        else closeModal();
      } else if (selectedCell) {
        selectedCell = null;
      } else {
        els.btnGlobalBack.click();
      }
      return;
    }
    if (activeScreen !== 'game' || !session || session.status !== 'playing') return;
    if (k === 'p') { togglePause(); return; }
    if (k === 'r') { startLevel(session.levelId); return; }
    if (k === 'h') {
      hintPair = Core.getHintMove(session);
      if (hintPair) showToast('Try the glowing swap!');
      return;
    }

    const dirMap = {
      arrowup: [-1, 0], w: [-1, 0],
      arrowdown: [1, 0], s: [1, 0],
      arrowleft: [0, -1], a: [0, -1],
      arrowright: [0, 1], d: [0, 1]
    };
    if (dirMap[k]) {
      e.preventDefault();
      kbCursor.active = true;
      const [dr, dc] = dirMap[k];
      const nr = Math.max(0, Math.min(Core.GRID_SIZE - 1, kbCursor.r + dr));
      const nc = Math.max(0, Math.min(Core.GRID_SIZE - 1, kbCursor.c + dc));
      if (selectedCell) {
        attemptSwap(selectedCell.r, selectedCell.c, nr, nc);
      } else {
        kbCursor.r = nr;
        kbCursor.c = nc;
      }
    } else if (k === ' ' || k === 'enter') {
      e.preventDefault();
      if (!kbCursor.active) kbCursor.active = true;
      if (selectedCell) {
        selectedCell = null;
      } else if (renderBoard && !renderBoard[kbCursor.r][kbCursor.c].void && !renderBoard[kbCursor.r][kbCursor.c].locked) {
        selectedCell = { r: kbCursor.r, c: kbCursor.c };
      }
    }
  });

  runPreloader();
})();
