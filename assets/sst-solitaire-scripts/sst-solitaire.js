/**
 * SST Spider Solitaire — UI Controller, Animations, Drag/Tap Input & 16-Page Flow
 */
(function () {
  'use strict';

  const Core = window.SSTSolitaireCore;
  const AudioMgr = window.SSTAudioManager;

  // Keep decoded Image objects in memory to prevent browser bitmap eviction
  const preloadedImagesCache = [];

  // Screen & Modal state
  let currentPage = 1;
  let demoSlideIdx = 0;
  let demoAnimTimer = null;
  let progress = Core.loadProgress(window.localStorage);
  let selectedLevelId = getDefaultSelectedLevel(progress);
  let gameState = null;

  // Timers & RAF handles
  let timerIntervalId = null;
  let timerPaused = false;
  let mistakeTimeoutId = null;
  let toastTimeoutId = null;
  let hintTimeoutId = null;
  let activeHint = null;
  let resizeRafId = null;

  // Tap-to-Select state
  let selectedLoc = null; // { type: 'col' | 'slot', index: number }

  // Drag state
  let dragCtx = null;

  // Cached DOM refs
  const els = {
    stage: document.getElementById('app-stage'),
    btnExit: document.getElementById('btn-global-exit'),
    btnMute: document.getElementById('btn-global-mute'),
    muteIcon: document.getElementById('mute-icon'),

    page1: document.getElementById('page-1'),
    loaderWrap: document.getElementById('loader-status-wrap'),
    loaderFill: document.getElementById('loader-fill'),
    loaderPercent: document.getElementById('loader-percent'),
    btnP1Next: document.getElementById('btn-p1-next'),

    page2: document.getElementById('page-2'),
    demoSlides: [
      document.getElementById('demo-slide-1'),
      document.getElementById('demo-slide-2'),
    ],
    demoDots: [
      document.getElementById('demo-dot-0'),
      document.getElementById('demo-dot-1'),
    ],
    demoRsCount: document.getElementById('demo-rsd-count'),
    btnDemoSkip: document.getElementById('btn-demo-skip'),
    btnDemoNext: document.getElementById('btn-demo-next'),

    page3: document.getElementById('page-3'),
    levelsGrid: document.getElementById('levels-grid'),
    btnHubDemo: document.getElementById('btn-hub-demo'),
    btnHubPlay: document.getElementById('btn-hub-play'),
    starsBasic: document.getElementById('stars-basic'),
    starsAdv: document.getElementById('stars-advanced'),
    starsPro: document.getElementById('stars-pro'),
    badgeBasicStatus: document.getElementById('badge-basic-status'),
    badgeAdvStatus: document.getElementById('badge-adv-status'),
    badgeProStatus: document.getElementById('badge-pro-status'),
    lockAdv: document.getElementById('lock-advanced'),
    lockPro: document.getElementById('lock-pro'),

    page4: document.getElementById('page-4'),
    hudLevelPill: document.getElementById('hud-level-pill'),
    hudSetsPill: document.getElementById('hud-sets-pill'),
    hudTimer: document.getElementById('hud-timer'),
    collectedStrip: document.getElementById('collected-strip'),
    tableauGrid: document.getElementById('tableau-grid'),
    holdingSlotsWrap: document.getElementById('holding-slots-wrap'),
    btnUndo: document.getElementById('btn-undo'),
    btnHint: document.getElementById('btn-hint'),
    btnDeal: document.getElementById('btn-deal'),
    dealCountBadge: document.getElementById('deal-count-badge'),
    boardToast: document.getElementById('board-toast'),
    fxLayer: document.getElementById('fx-layer'),
    dragLayer: document.getElementById('drag-layer'),

    modalBackdrop: document.getElementById('board-modal-backdrop'),
    modalCard: document.getElementById('board-modal-card'),
    modalBadge: document.getElementById('modal-badge'),
    modalTitle: document.getElementById('modal-title'),
    modalSubtitle: document.getElementById('modal-subtitle'),
    modalDetail: document.getElementById('modal-detail'),
    modalStars: document.getElementById('modal-stars'),
    modalActions: document.getElementById('modal-actions'),
  };

  function getDefaultSelectedLevel(prog) {
    if (prog.proUnlocked) return 'pro';
    if (prog.advancedUnlocked) return 'advanced';
    return 'basic';
  }

  function getReturnGalleryUrl() {
    const params = new URLSearchParams(window.location.search);
    const from = params.get('from');
    return from === 'games' ? '../../index.html#games' : '../../index.html#rc-games';
  }

  function updateMuteIcon() {
    els.muteIcon.textContent = AudioMgr.muted ? '🔇' : '🔊';
    els.btnMute.setAttribute('aria-label', AudioMgr.muted ? 'Unmute Audio' : 'Mute Audio');
  }

  // --- SVG Icon Library for SST Cards & UI ---
  function getSetSvgIcon(iconName) {
    switch (iconName) {
      case 'percent':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/></svg>';
      case 'peaks':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 19h20M4 19c2 0 3-13 4.5-13S11 19 13 19c1.5 0 2.5-9 4-9s2.5 9 4 9"/></svg>';
      case 'columns':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="10" width="4" height="9" rx="1"/><rect x="10" y="5" width="4" height="14" rx="1"/><rect x="16" y="8" width="4" height="11" rx="1"/></svg>';
      case 'symmetry':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="3" x2="12" y2="21" stroke-dasharray="2 2"/><path d="M3 18c4 0 5-12 9-12s5 12 9 12"/></svg>';
      case 'clock':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><polyline points="12 8 12 12 15 14"/></svg>';
      case 'balance':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 4v16M6 7h12M4 14l2-7 2 7a2 2 0 0 1-4 0Zm12 0l2-7 2 7a2 2 0 0 1-4 0Z"/></svg>';
      case 'signal':
      default:
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 15h4l2-6 3 10 3-14 2 10h6"/></svg>';
    }
  }

  // --- Screen Management ---
  function showScreen(pageNumber) {
    currentPage = pageNumber;
    const map = { 1: els.page1, 2: els.page2, 3: els.page3, 4: els.page4 };
    Object.entries(map).forEach(([num, el]) => {
      el.classList.toggle('active', Number(num) === pageNumber);
    });

    if (pageNumber !== 2 && demoAnimTimer) {
      clearInterval(demoAnimTimer);
      demoAnimTimer = null;
    }
    if (pageNumber !== 4) {
      stopGameplayTimers();
      closeModal();
      clearDrag();
    }

    if (pageNumber === 2) {
      setDemoSlide(0);
      AudioMgr.switchBgm('menu');
    } else if (pageNumber === 3) {
      refreshHubUI();
      AudioMgr.switchBgm('menu');
    } else if (pageNumber === 4) {
      AudioMgr.switchBgm('game');
    }
  }

  function stopGameplayTimers() {
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
    if (mistakeTimeoutId) {
      clearTimeout(mistakeTimeoutId);
      mistakeTimeoutId = null;
    }
    if (hintTimeoutId) {
      clearTimeout(hintTimeoutId);
      hintTimeoutId = null;
    }
    activeHint = null;
    timerPaused = false;
  }

  // --- PAGE 1: Concurrent Asset Preloader ---
  function preloadAllAssets() {
    const images = Core.ASSET_MANIFEST.images.map((p) => `../../${p}`);
    const total = images.length;
    let done = 0;

    function tickProgress() {
      done += 1;
      const pct = Math.min(100, Math.round((done / total) * 100));
      els.loaderFill.style.width = `${pct}%`;
      els.loaderPercent.textContent = `Loading Assets… ${pct}%`;
      if (done >= total) {
        setTimeout(() => {
          els.loaderWrap.classList.add('hidden');
          els.btnP1Next.classList.remove('hidden');
        }, 180);
      }
    }

    images.forEach((src) => {
      const img = new Image();
      preloadedImagesCache.push(img);
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        tickProgress();
      };
      const timeout = setTimeout(finish, 3500);
      img.onload = () => {
        if (typeof img.decode === 'function' && !src.toLowerCase().endsWith('.gif')) {
          img.decode().catch(() => {}).finally(() => {
            clearTimeout(timeout);
            finish();
          });
        } else {
          clearTimeout(timeout);
          finish();
        }
      };
      img.onerror = () => {
        clearTimeout(timeout);
        finish();
      };
      img.src = src;
    });
  }

  // --- PAGE 2: Animated Demo ---
  function setDemoSlide(idx) {
    demoSlideIdx = idx;
    els.demoSlides.forEach((s, i) => s.classList.toggle('active', i === idx));
    els.demoDots.forEach((d, i) => d.classList.toggle('active', i === idx));
    els.btnDemoNext.textContent = idx === 0 ? 'Next ➜' : 'Start Playing ➜';

    if (demoAnimTimer) clearInterval(demoAnimTimer);
    if (idx === 0) {
      let step = 0;
      els.demoRsCount.textContent = '0/2';
      demoAnimTimer = setInterval(() => {
        step = (step + 1) % 2;
        els.demoRsCount.textContent = step === 1 ? '1/2' : '0/2';
      }, 2100);
    }
  }

  function finishDemo() {
    progress.hasSeenDemo = true;
    Core.saveProgress(window.localStorage, progress);
    showScreen(3);
  }

  // --- PAGE 3: Level Select Hub ---
  function renderStarRow(container, earned, total) {
    container.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const span = document.createElement('span');
      span.className = `hub-star ${i < earned ? 'earned' : ''}`;
      span.textContent = '★';
      container.appendChild(span);
    }
  }

  function refreshHubUI(newlyUnlockedTier = null) {
    progress = Core.loadProgress(window.localStorage);

    // Basic
    renderStarRow(els.starsBasic, progress.basicStars, 3);
    els.badgeBasicStatus.textContent = progress.basicCompleted ? 'Completed ✓' : `${progress.basicStars}/3 ★`;
    els.badgeBasicStatus.classList.toggle('completed', progress.basicCompleted);

    // Advanced
    const advCard = els.levelsGrid.querySelector('[data-level="advanced"]');
    advCard.classList.toggle('locked', !progress.advancedUnlocked);
    els.lockAdv.classList.toggle('hidden', progress.advancedUnlocked);
    renderStarRow(els.starsAdv, progress.advancedStars, 3);
    els.badgeAdvStatus.textContent = !progress.advancedUnlocked
      ? 'Locked'
      : progress.advancedCompleted
        ? 'Completed ✓'
        : `${progress.advancedStars}/3 ★`;
    els.badgeAdvStatus.classList.toggle('completed', progress.advancedCompleted);
    if (newlyUnlockedTier === 'advanced') {
      advCard.classList.add('just-unlocked');
      setTimeout(() => advCard.classList.remove('just-unlocked'), 1400);
    }

    // Pro
    const proCard = els.levelsGrid.querySelector('[data-level="pro"]');
    proCard.classList.toggle('locked', !progress.proUnlocked);
    els.lockPro.classList.toggle('hidden', progress.proUnlocked);
    els.starsPro.innerHTML = `<span class="pro-daily-pill">Today's Stars: <strong>${progress.proDailyStars} / 10 ★</strong></span>`;
    els.badgeProStatus.textContent = !progress.proUnlocked
      ? 'Locked'
      : progress.proDailyStars >= 10
        ? 'Daily Cap ★'
        : 'Unlocked';
    els.badgeProStatus.classList.toggle('completed', progress.proDailyStars >= 10);
    if (newlyUnlockedTier === 'pro') {
      proCard.classList.add('just-unlocked');
      setTimeout(() => proCard.classList.remove('just-unlocked'), 1400);
    }

    // Ensure selected level is unlocked
    if (selectedLevelId === 'pro' && !progress.proUnlocked) {
      selectedLevelId = progress.advancedUnlocked ? 'advanced' : 'basic';
    }
    if (selectedLevelId === 'advanced' && !progress.advancedUnlocked) {
      selectedLevelId = 'basic';
    }
    updateSelectedLevelCard();
  }

  function updateSelectedLevelCard() {
    els.levelsGrid.querySelectorAll('.level-card').forEach((card) => {
      const isSel = card.dataset.level === selectedLevelId;
      card.classList.toggle('selected', isSel);
      card.setAttribute('aria-pressed', isSel ? 'true' : 'false');
    });
    const cfg = Core.LEVEL_CONFIGS[selectedLevelId];
    els.btnHubPlay.textContent = `Play ${cfg.title} ➜`;
  }

  // --- PAGE 4: Start & Render Gameplay ---
  function startLevel(levelId, options = {}) {
    stopGameplayTimers();
    selectedLevelId = levelId;
    selectedLoc = null;
    activeHint = null;
    clearDrag();
    closeModal();

    gameState = Core.createGameState(levelId, {
      practiceMode: Boolean(options.practiceMode),
    });

    showScreen(4);
    renderAllBoard();
    requestAnimationFrame(() => {
      if (currentPage === 4 && gameState) renderTableau();
    });
    startTimer();
  }

  function startTimer() {
    if (timerIntervalId) clearInterval(timerIntervalId);
    timerPaused = false;
    timerIntervalId = setInterval(() => {
      if (!gameState || gameState.status !== 'playing' || timerPaused) return;
      const status = Core.tickTimer(gameState, 1);
      renderTimer();
      if (status === 'times_up') {
        handleTimesUp();
      }
    }, 1000);
  }

  function renderAllBoard() {
    if (!gameState) return;
    els.hudLevelPill.textContent = gameState.practiceMode
      ? `${gameState.config.title} • PRACTICE`
      : gameState.config.title;
    els.hudLevelPill.className = `hud-level-pill tier-${gameState.levelId}`;
    els.hudSetsPill.textContent = `${gameState.clearedSets} / ${gameState.config.totalSets}`;
    renderTimer();
    renderCollectedStrip();
    renderHoldingSlots();
    renderTableau();
    renderActionButtons();
  }

  function renderTimer() {
    if (!gameState) return;
    els.hudTimer.textContent = Core.formatTimer(gameState.timeLeftSec);
    els.hudTimer.classList.toggle('urgent', gameState.timeLeftSec <= 25 && gameState.timeLeftSec > 0);
  }

  function renderCollectedStrip() {
    els.collectedStrip.innerHTML = '';
    for (const set of Core.SST_SETS) {
      const count = gameState.collected[set.id] || 0;
      const max = gameState.config.setsPerParam;
      const complete = count >= max;
      const pill = document.createElement('div');
      pill.className = `strip-pill ${complete ? 'complete' : count > 0 ? 'partial' : ''}`;
      pill.dataset.setId = set.id;
      pill.innerHTML = `
        <span class="strip-name">${set.shortLabel}</span>
        <span class="strip-count">${complete ? '✓ 2/2' : `${count}/${max}`}</span>
      `;
      els.collectedStrip.appendChild(pill);
    }
  }

  function renderHoldingSlots() {
    const count = gameState.holdingSlots.length;
    els.holdingSlotsWrap.classList.toggle('hidden', count === 0);
    els.holdingSlotsWrap.innerHTML = '';

    for (let i = 0; i < count; i++) {
      const slotCard = gameState.holdingSlots[i];
      const slotEl = document.createElement('div');
      slotEl.className = `holding-slot ${slotCard ? 'occupied' : 'empty'}`;
      slotEl.dataset.locType = 'slot';
      slotEl.dataset.locIndex = String(i);

      if (selectedLoc && selectedLoc.type === 'slot' && selectedLoc.index === i) {
        slotEl.classList.add('is-selected');
      }
      if (isHintLocation('slot', i)) {
        slotEl.classList.add('is-hinted');
      }

      if (slotCard) {
        const cardEl = buildCardElement(slotCard, { type: 'slot', index: i }, true, false);
        slotEl.appendChild(cardEl);
      } else {
        slotEl.innerHTML = `<span class="empty-slot-lbl">HOLD ${i + 1}</span>`;
      }

      slotEl.addEventListener('pointerdown', (e) => onTargetPointerDown(e, { type: 'slot', index: i }));
      els.holdingSlotsWrap.appendChild(slotEl);
    }
  }

  function computeLayoutMetrics() {
    const gridRect = els.tableauGrid.getBoundingClientRect();
    const gridW = Math.max(240, gridRect.width || 340);
    const gridH = Math.max(180, gridRect.height || 360);
    const cols = gameState ? gameState.config.columns : 5;
    const gap = Math.max(4, Math.min(12, Math.round(gridW * 0.018)));
    const colW = (gridW - gap * (cols - 1)) / cols;
    // Cap card height so even on short landscape viewports, cards never crush vertical space
    const maxCardHByWidth = colW * 1.38;
    const maxCardHByHeight = gridH * 0.46;
    const cardH = Math.max(64, Math.min(maxCardHByWidth, maxCardHByHeight, 152));
    const cardW = Math.min(colW, cardH / 1.15);
    return { gridW, gridH, gap, cardW, cardH };
  }

  function renderTableau(flippedIds = new Set(), dealtIds = new Set()) {
    const metrics = computeLayoutMetrics();
    els.tableauGrid.style.setProperty('--col-gap', `${metrics.gap}px`);
    els.tableauGrid.style.setProperty('--card-h', `${Math.round(metrics.cardH)}px`);
    els.tableauGrid.style.setProperty('--card-w', `${Math.round(metrics.cardW)}px`);
    els.tableauGrid.innerHTML = '';

    for (let colIdx = 0; colIdx < gameState.columns.length; colIdx++) {
      const col = gameState.columns[colIdx];
      const colEl = document.createElement('div');
      colEl.className = `tableau-col ${col.length === 0 ? 'is-empty' : ''}`;
      colEl.dataset.locType = 'col';
      colEl.dataset.locIndex = String(colIdx);

      if (isHintLocation('col', colIdx)) {
        colEl.classList.add('is-hinted');
      }

      if (col.length === 0) {
        const emptySpot = document.createElement('div');
        emptySpot.className = 'empty-col-outline';
        emptySpot.innerHTML = '<span>EMPTY</span>';
        colEl.appendChild(emptySpot);
        colEl.addEventListener('pointerdown', (e) => onTargetPointerDown(e, { type: 'col', index: colIdx }));
        els.tableauGrid.appendChild(colEl);
        continue;
      }

      // Dynamic vertical offsets so column NEVER overflows container height
      const topUnit = Core.getTopUnit(col);
      const topUnitIds = new Set(topUnit.map((c) => c.id));
      const availableExtra = Math.max(0, metrics.gridH - metrics.cardH - 8);

      let rawTotalOffset = 0;
      const steps = [];
      for (let i = 0; i < col.length - 1; i++) {
        const cur = col[i];
        const next = col[i + 1];
        const isLinkPair = cur.linkId && cur.linkId === next.linkId;
        const step = isLinkPair
          ? Math.max(18, Math.round(metrics.cardH * 0.3))
          : cur.faceUp
            ? Math.max(16, Math.round(metrics.cardH * 0.25))
            : Math.max(9, Math.round(metrics.cardH * 0.14));
        steps.push(step);
        rawTotalOffset += step;
      }

      const scale = rawTotalOffset > availableExtra && rawTotalOffset > 0
        ? availableExtra / rawTotalOffset
        : 1;

      let y = 0;
      for (let i = 0; i < col.length; i++) {
        const card = col[i];
        const isPlayable = topUnitIds.has(card.id);
        const isSelected = Boolean(
          isPlayable && selectedLoc && selectedLoc.type === 'col' && selectedLoc.index === colIdx
        );
        const cardEl = buildCardElement(card, { type: 'col', index: colIdx }, isPlayable, isSelected);
        cardEl.style.transform = `translate3d(0, ${Math.round(y)}px, 0)`;
        cardEl.style.zIndex = String(10 + i);

        if (flippedIds.has(card.id)) {
          cardEl.classList.add('anim-flip');
        }
        if (dealtIds.has(card.id)) {
          cardEl.classList.add('anim-deal');
        }

        if (isPlayable) {
          cardEl.addEventListener('pointerdown', (e) => onPlayablePointerDown(e, { type: 'col', index: colIdx }));
        }

        colEl.appendChild(cardEl);
        if (i < steps.length) {
          y += steps[i] * scale;
        }
      }

      // Allow tapping column container itself (helpful on empty areas)
      colEl.addEventListener('pointerdown', (e) => {
        if (e.target === colEl) {
          onTargetPointerDown(e, { type: 'col', index: colIdx });
        }
      });

      els.tableauGrid.appendChild(colEl);
    }
  }

  function buildCardElement(card, loc, isPlayable, isSelected) {
    const el = document.createElement('div');
    el.dataset.cardId = card.id;
    el.dataset.locType = loc.type;
    el.dataset.locIndex = String(loc.index);

    if (!card.faceUp) {
      el.className = 'sst-card face-down';
      el.innerHTML = `<img class="card-back-img" src="../../assets/sst-solitaire-assets/page-4/card-back.svg" alt="Hidden card" draggable="false">`;
      return el;
    }

    const setInfo = Core.SST_SET_MAP[card.setId];
    const roleTag = card.role === 'param' ? 'PARAM' : card.role === 'obj' ? 'OBJECTIVE' : 'LIMIT';
    const isLinked = Boolean(card.linkId);

    el.className = [
      'sst-card',
      'face-up',
      `role-${card.role}`,
      isPlayable ? 'is-playable' : 'is-blocked',
      isSelected ? 'is-selected' : '',
      isLinked ? 'is-linked' : '',
    ]
      .filter(Boolean)
      .join(' ');

    el.innerHTML = `
      <div class="card-head">
        <span class="card-role-pill">${roleTag}</span>
        <span class="card-set-icon" style="color:${setInfo.accent}">${getSetSvgIcon(setInfo.icon)}</span>
      </div>
      <div class="card-body">
        <div class="card-main-label">${escapeHtml(card.label)}</div>
      </div>
      <div class="card-foot">
        <span class="card-foot-dot" style="background:${setInfo.accent}"></span>
        ${isLinked ? '<span class="card-link-badge">🔗 2/3</span>' : '<span class="card-foot-tag">TPSSRRR</span>'}
      </div>
    `;
    return el;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderActionButtons() {
    els.btnUndo.disabled = !Core.canUndo(gameState);
    els.btnHint.classList.toggle('hidden', !gameState.config.allowHint);
    const remaining = gameState.dealPile.length;
    els.dealCountBadge.textContent = String(remaining);
    els.btnDeal.disabled = remaining === 0;
  }

  function isHintLocation(type, index) {
    if (!activeHint) return false;
    if (activeHint.from && activeHint.from.type === type && activeHint.from.index === index) return true;
    if (activeHint.to && activeHint.to.type === type && activeHint.to.index === index) return true;
    return false;
  }

  // --- Tap & Drag Input Engine (iOS Safari Compliant) ---
  function onTargetPointerDown(e, loc) {
    if (!gameState || gameState.status !== 'playing' || timerPaused) return;
    const unit = Core.getUnitAtLocation(gameState, loc);
    if (unit.length > 0 && selectedLoc && !locationsEqual(selectedLoc, loc)) {
      e.preventDefault();
      e.stopPropagation();
      attemptMove(selectedLoc, loc);
      return;
    }
    if (unit.length === 0 && selectedLoc) {
      e.preventDefault();
      e.stopPropagation();
      attemptMove(selectedLoc, loc);
      return;
    }
    if (unit.length > 0) {
      onPlayablePointerDown(e, loc);
    }
  }

  function onPlayablePointerDown(e, loc) {
    if (!gameState || gameState.status !== 'playing' || timerPaused) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

    const unit = Core.getUnitAtLocation(gameState, loc);
    if (unit.length === 0) return;

    // If player already selected a DIFFERENT location, treat this tap/click as target drop unless they drag!
    e.preventDefault();
    e.stopPropagation();

    AudioMgr.unlock();

    const sourceEls = collectSourceCardElements(loc, unit.length);
    if (sourceEls.length === 0) return;
    const anchorRect = sourceEls[0].getBoundingClientRect();

    dragCtx = {
      pointerId: e.pointerId,
      pointerType: e.pointerType || 'mouse',
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - anchorRect.left,
      offsetY: e.clientY - anchorRect.top,
      loc,
      unit,
      sourceEls,
      isDragging: false,
      ghostEl: null,
      dropTargets: [],
      hoveredTarget: null,
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
  }

  function onWindowTouchMove(e) {
    if (dragCtx && dragCtx.isDragging) {
      e.preventDefault();
    }
  }

  function collectSourceCardElements(loc, count) {
    if (loc.type === 'slot') {
      const slot = els.holdingSlotsWrap.querySelector(`[data-loc-type="slot"][data-loc-index="${loc.index}"]`);
      const card = slot ? slot.querySelector('.sst-card') : null;
      return card ? [card] : [];
    }
    const col = els.tableauGrid.querySelector(`[data-loc-type="col"][data-loc-index="${loc.index}"]`);
    if (!col) return [];
    const cards = Array.from(col.querySelectorAll('.sst-card'));
    return cards.slice(Math.max(0, cards.length - count));
  }

  function cacheDropTargets(excludeLoc) {
    const targets = [];
    const trim = 3; // Shrink slightly to avoid border overlap stealing drops

    els.tableauGrid.querySelectorAll('.tableau-col').forEach((colEl) => {
      const idx = Number(colEl.dataset.locIndex);
      if (excludeLoc.type === 'col' && excludeLoc.index === idx) return;
      const cards = colEl.querySelectorAll('.sst-card.is-playable');
      const hitEl = cards.length > 0 ? cards[cards.length - 1] : colEl;
      const r = hitEl.getBoundingClientRect();
      // Extend vertical hit region below top card slightly for generous touch accuracy
      const colR = colEl.getBoundingClientRect();
      targets.push({
        loc: { type: 'col', index: idx },
        el: hitEl,
        left: colR.left + trim,
        right: colR.right - trim,
        top: Math.min(r.top, colR.top) + trim,
        bottom: Math.max(r.bottom + 18, colR.bottom) - trim,
      });
    });

    els.holdingSlotsWrap.querySelectorAll('.holding-slot').forEach((slotEl) => {
      const idx = Number(slotEl.dataset.locIndex);
      if (excludeLoc.type === 'slot' && excludeLoc.index === idx) return;
      const r = slotEl.getBoundingClientRect();
      targets.push({
        loc: { type: 'slot', index: idx },
        el: slotEl,
        left: r.left + trim,
        right: r.right - trim,
        top: r.top + trim,
        bottom: r.bottom - trim,
      });
    });

    return targets;
  }

  function beginVisualDrag(ctx) {
    ctx.isDragging = true;
    selectedLoc = null;
    clearHintHighlight();
    AudioMgr.playSfx('pick');

    ctx.dropTargets = cacheDropTargets(ctx.loc);

    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    const firstRect = ctx.sourceEls[0].getBoundingClientRect();
    ghost.style.width = `${Math.round(firstRect.width)}px`;

    ctx.sourceEls.forEach((orig, idx) => {
      const clone = orig.cloneNode(true);
      clone.style.position = 'relative';
      clone.style.transform = idx > 0 ? `translate3d(0, ${-Math.round(firstRect.height * 0.72)}px, 0)` : 'none';
      clone.style.margin = '0';
      clone.classList.remove('is-selected', 'anim-flip', 'anim-deal');
      ghost.appendChild(clone);
      orig.classList.add('is-dragging-source');
    });

    els.dragLayer.appendChild(ghost);
    ctx.ghostEl = ghost;
  }

  function getPointerActionCoords(ctx, clientX, clientY) {
    // On touch, apply -14px vertical lift so fingertip doesn't obscure card or drop zone
    const liftY = ctx.pointerType === 'touch' ? -14 : 0;
    return { x: clientX, y: clientY + liftY };
  }

  function onWindowPointerMove(e) {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    const dx = e.clientX - dragCtx.startX;
    const dy = e.clientY - dragCtx.startY;
    if (!dragCtx.isDragging && Math.hypot(dx, dy) >= 7) {
      beginVisualDrag(dragCtx);
    }
    if (!dragCtx.isDragging || !dragCtx.ghostEl) return;

    const coords = getPointerActionCoords(dragCtx, e.clientX, e.clientY);
    const gx = coords.x - dragCtx.offsetX;
    const gy = coords.y - dragCtx.offsetY;
    dragCtx.ghostEl.style.transform = `translate3d(${Math.round(gx)}px, ${Math.round(gy)}px, 0) scale(1.04)`;

    // Exact same coordinates for hover highlight and drop resolution
    const hit = findHitTarget(dragCtx.dropTargets, coords.x, coords.y);
    if (dragCtx.hoveredTarget !== hit) {
      if (dragCtx.hoveredTarget) dragCtx.hoveredTarget.el.classList.remove('drop-hover');
      if (hit) hit.el.classList.add('drop-hover');
      dragCtx.hoveredTarget = hit;
    }
  }

  function findHitTarget(targets, x, y) {
    for (const t of targets) {
      if (x >= t.left && x <= t.right && y >= t.top && y <= t.bottom) {
        return t;
      }
    }
    return null;
  }

  function onWindowPointerUp(e) {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    const ctx = dragCtx;

    if (ctx.isDragging) {
      // Resolve drop target BEFORE removing drag ghost
      const coords = getPointerActionCoords(ctx, e.clientX, e.clientY);
      const hit = findHitTarget(ctx.dropTargets, coords.x, coords.y);
      clearDrag();
      if (hit) {
        attemptMove(ctx.loc, hit.loc);
      } else {
        AudioMgr.playSfx('place');
      }
      return;
    }

    // Was a Tap!
    clearDrag();
    handleTapOnLocation(ctx.loc);
  }

  function onWindowPointerCancel(e) {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    clearDrag();
  }

  function clearDrag() {
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('pointerup', onWindowPointerUp);
    window.removeEventListener('pointercancel', onWindowPointerCancel);
    window.removeEventListener('touchmove', onWindowTouchMove);
    if (dragCtx) {
      if (dragCtx.hoveredTarget) dragCtx.hoveredTarget.el.classList.remove('drop-hover');
      dragCtx.sourceEls.forEach((el) => el.classList.remove('is-dragging-source'));
      if (dragCtx.ghostEl && dragCtx.ghostEl.parentNode) {
        dragCtx.ghostEl.parentNode.removeChild(dragCtx.ghostEl);
      }
      dragCtx = null;
    }
  }

  function locationsEqual(a, b) {
    return a && b && a.type === b.type && a.index === b.index;
  }

  function handleTapOnLocation(loc) {
    if (!selectedLoc) {
      const unit = Core.getUnitAtLocation(gameState, loc);
      if (unit.length > 0) {
        selectedLoc = loc;
        AudioMgr.playSfx('pick');
        renderHoldingSlots();
        renderTableau();
      }
      return;
    }

    if (locationsEqual(selectedLoc, loc)) {
      selectedLoc = null;
      AudioMgr.playSfx('place');
      renderHoldingSlots();
      renderTableau();
      return;
    }

    const from = selectedLoc;
    selectedLoc = null;
    attemptMove(from, loc);
  }

  // --- Move Execution & Animations ---
  function getVisualAnchorRect(loc) {
    if (loc.type === 'slot') {
      const el = els.holdingSlotsWrap.querySelector(`[data-loc-type="slot"][data-loc-index="${loc.index}"]`);
      return el ? el.getBoundingClientRect() : null;
    }
    const col = els.tableauGrid.querySelector(`[data-loc-type="col"][data-loc-index="${loc.index}"]`);
    if (!col) return null;
    const cards = col.querySelectorAll('.sst-card');
    const target = cards.length > 0 ? cards[cards.length - 1] : col;
    return target.getBoundingClientRect();
  }

  function attemptMove(from, to) {
    clearHintHighlight();
    const fromRect = getVisualAnchorRect(from);
    const toRect = getVisualAnchorRect(to);

    const res = Core.applyMove(gameState, from, to);

    if (!res.ok) {
      selectedLoc = null;
      if (res.kind === 'pro_fail') {
        AudioMgr.playSfx('wrong');
        AudioMgr.playSfx('fail');
        renderHoldingSlots();
        renderTableau();
        showProFailModal(res.mismatch);
        return;
      }
      if (res.kind === 'wrong_match') {
        AudioMgr.playSfx('wrong');
        triggerWrongShake(from, to);
        renderTimer();
        renderHoldingSlots();
        renderTableau();
        if (res.timedOut) {
          handleTimesUp();
        } else {
          showMistakePopup(res.penaltySec, res.mismatch);
        }
        return;
      }
      if (res.kind === 'duplicate_role') {
        showToast('Same card type! Match Parameter + Objective (+ Limit).');
      } else if (res.kind === 'slot_multi_card') {
        showToast('Holding slots hold 1 card at a time.');
      }
      renderHoldingSlots();
      renderTableau();
      return;
    }

    selectedLoc = null;
    const flippedIds = new Set((res.flippedCards || []).map((f) => f.cardId));

    if (res.kind === 'clear') {
      AudioMgr.playSfx('clear');
      if (flippedIds.size > 0) setTimeout(() => AudioMgr.playSfx('flip'), 140);

      renderAllBoard();
      // Re-render tableau with flip animations on newly revealed cards
      renderTableau(flippedIds);
      spawnClearFlyAnimation(toRect || fromRect, res.setId, res.clearedCards);

      if (res.won) {
        setTimeout(() => handleLevelWon(), 680);
      } else {
        checkDeadlockDeferred();
      }
      return;
    }

    if (res.kind === 'link') {
      AudioMgr.playSfx('link');
    } else {
      AudioMgr.playSfx('place');
    }
    if (flippedIds.size > 0) setTimeout(() => AudioMgr.playSfx('flip'), 110);

    renderHoldingSlots();
    renderTableau(flippedIds);
    renderActionButtons();
    checkDeadlockDeferred();
  }

  function triggerWrongShake(from, to) {
    [from, to].forEach((loc) => {
      const sel = `[data-loc-type="${loc.type}"][data-loc-index="${loc.index}"]`;
      const el = els.page4.querySelector(sel);
      if (el) {
        el.classList.add('shake-wrong');
        setTimeout(() => el.classList.remove('shake-wrong'), 480);
      }
    });
  }

  function spawnClearFlyAnimation(originRect, setId, clearedCards) {
    const stripPill = els.collectedStrip.querySelector(`[data-set-id="${setId}"]`);
    if (!originRect || !stripPill) return;
    const destRect = stripPill.getBoundingClientRect();
    const setInfo = Core.SST_SET_MAP[setId];

    // Sparkle burst at origin
    for (let i = 0; i < 8; i++) {
      const spark = document.createElement('div');
      spark.className = 'fx-spark';
      const angle = (Math.PI * 2 * i) / 8;
      const dist = 28 + Math.random() * 22;
      spark.style.left = `${originRect.left + originRect.width / 2}px`;
      spark.style.top = `${originRect.top + originRect.height / 2}px`;
      spark.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      spark.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist)}px`);
      els.fxLayer.appendChild(spark);
      setTimeout(() => spark.remove(), 550);
    }

    // Flying mini badge to strip
    const flyer = document.createElement('div');
    flyer.className = 'fx-fly-card';
    flyer.style.left = `${originRect.left}px`;
    flyer.style.top = `${originRect.top}px`;
    flyer.style.width = `${Math.round(originRect.width)}px`;
    flyer.style.height = `${Math.round(originRect.height)}px`;
    flyer.innerHTML = `<span>${escapeHtml(setInfo.shortLabel)} ✓</span>`;
    els.fxLayer.appendChild(flyer);

    const dx = destRect.left + destRect.width / 2 - (originRect.left + originRect.width / 2);
    const dy = destRect.top + destRect.height / 2 - (originRect.top + originRect.height / 2);

    requestAnimationFrame(() => {
      flyer.style.transform = `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0) scale(0.32)`;
      flyer.style.opacity = '0.2';
    });

    setTimeout(() => {
      flyer.remove();
      stripPill.classList.add('pulse-hit');
      setTimeout(() => stripPill.classList.remove('pulse-hit'), 450);
    }, 480);
  }

  function showToast(msg) {
    els.boardToast.textContent = msg;
    els.boardToast.classList.add('visible');
    if (toastTimeoutId) clearTimeout(toastTimeoutId);
    toastTimeoutId = setTimeout(() => {
      els.boardToast.classList.remove('visible');
    }, 1800);
  }

  function clearHintHighlight() {
    if (hintTimeoutId) {
      clearTimeout(hintTimeoutId);
      hintTimeoutId = null;
    }
    if (activeHint) {
      activeHint = null;
      els.page4.querySelectorAll('.is-hinted').forEach((el) => el.classList.remove('is-hinted'));
      els.btnDeal.classList.remove('is-hinted');
    }
  }

  function handleDealTap() {
    if (!gameState || gameState.status !== 'playing' || timerPaused) return;
    if (!Core.canDeal(gameState)) return;
    clearHintHighlight();
    selectedLoc = null;
    const res = Core.dealFromPile(gameState);
    if (!res.ok) return;

    AudioMgr.playSfx('deal');
    const dealtIds = new Set(res.dealt.map((d) => d.card.id));
    renderHoldingSlots();
    renderTableau(new Set(), dealtIds);
    renderActionButtons();
    checkDeadlockDeferred();
  }

  function handleUndoTap() {
    if (!gameState || !Core.canUndo(gameState) || timerPaused) return;
    clearHintHighlight();
    selectedLoc = null;
    const res = Core.undoMove(gameState);
    if (res.ok) {
      AudioMgr.playSfx('flip');
      renderAllBoard();
    }
  }

  function handleHintTap() {
    if (!gameState || !gameState.config.allowHint || gameState.status !== 'playing' || timerPaused) return;
    clearHintHighlight();
    const hint = Core.findHintMove(gameState);
    if (!hint) {
      showToast('No moves available — try Undo or Retry.');
      checkDeadlockDeferred();
      return;
    }
    AudioMgr.playSfx('pick');
    activeHint = hint;
    if (hint.kind === 'deal') {
      els.btnDeal.classList.add('is-hinted');
      showToast('Try dealing fresh cards from the Deal Pile!');
    } else {
      renderHoldingSlots();
      renderTableau();
      const msg = hint.kind === 'clear'
        ? 'Hint: Match highlighted cards to clear a set!'
        : hint.kind === 'link'
          ? 'Hint: Link the highlighted matching cards!'
          : 'Hint: Park the highlighted card to uncover hidden cards!';
      showToast(msg);
    }
    hintTimeoutId = setTimeout(() => {
      clearHintHighlight();
    }, 2200);
  }

  function checkDeadlockDeferred() {
    if (!gameState || gameState.status !== 'playing') return;
    if (Core.isDeadlocked(gameState)) {
      setTimeout(() => {
        if (gameState && gameState.status === 'playing' && Core.isDeadlocked(gameState)) {
          showDeadlockModal();
        }
      }, 380);
    }
  }

  // --- PAGES 5–16 & Deadlock Modals ---
  function openModal({ tone, badge, title, subtitle, detailHtml = '', starsHtml = '', actions = [] }) {
    els.modalCard.className = `board-modal-card tone-${tone}`;
    els.modalBadge.textContent = badge;
    els.modalTitle.textContent = title;
    els.modalSubtitle.textContent = subtitle;
    els.modalDetail.innerHTML = detailHtml;
    els.modalDetail.classList.toggle('hidden', !detailHtml);
    els.modalStars.innerHTML = starsHtml;
    els.modalStars.classList.toggle('hidden', !starsHtml);

    els.modalActions.innerHTML = '';
    actions.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = act.primary ? 'primary-cta' : 'secondary-cta';
      btn.textContent = act.label;
      btn.addEventListener('click', act.onClick);
      els.modalActions.appendChild(btn);
    });

    els.modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('hidden');
  }

  function renderMismatchDetail(mismatch) {
    if (!mismatch) return '';
    return `
      <div class="mismatch-compare">
        <div class="mismatch-pill">
          <small>${escapeHtml(mismatch.draggedRole)}</small>
          <strong>${escapeHtml(mismatch.draggedLabel)}</strong>
        </div>
        <span class="mismatch-neq">≠</span>
        <div class="mismatch-pill">
          <small>${escapeHtml(mismatch.targetRole)}</small>
          <strong>${escapeHtml(mismatch.targetLabel)}</strong>
        </div>
      </div>
    `;
  }

  // Pages 5 & 9: Basic (-5s) & Advanced (-10s) Mistake Popups
  function showMistakePopup(penaltySec, mismatch) {
    timerPaused = true;
    openModal({
      tone: 'error',
      badge: gameState.levelId === 'basic' ? 'BASIC • PENALTY' : 'ADVANCED • PENALTY',
      title: `WRONG MATCH! -${penaltySec} Seconds`,
      subtitle: 'Those cards belong to different SST parameters.',
      detailHtml: renderMismatchDetail(mismatch),
      actions: [],
    });

    if (mistakeTimeoutId) clearTimeout(mistakeTimeoutId);
    mistakeTimeoutId = setTimeout(() => {
      closeModal();
      timerPaused = false;
    }, 1500);
  }

  // Page 13: Pro Level Failed
  function showProFailModal(mismatch) {
    stopGameplayTimers();
    openModal({
      tone: 'error',
      badge: 'PRO • 0 MISTAKES RULE',
      title: 'Level Failed!',
      subtitle: 'One wrong match ends a Pro run.',
      detailHtml: renderMismatchDetail(mismatch),
      actions: [
        { label: 'Home', primary: false, onClick: () => showScreen(3) },
        { label: 'Retry Pro', primary: true, onClick: () => startLevel('pro') },
      ],
    });
  }

  // Pages 6, 10, 14: Time's Up
  function handleTimesUp() {
    stopGameplayTimers();
    AudioMgr.playSfx('fail');
    const cfg = gameState.config;
    openModal({
      tone: 'warn',
      badge: `${cfg.title} • 00:00`,
      title: "Time's Up!",
      subtitle: `${gameState.clearedSets} of ${cfg.totalSets} SST sets cleared.`,
      actions: [
        { label: 'Home', primary: false, onClick: () => showScreen(3) },
        { label: 'Retry', primary: true, onClick: () => startLevel(cfg.id, { practiceMode: gameState.practiceMode }) },
      ],
    });
  }

  // Deadlock Modal
  function showDeadlockModal() {
    timerPaused = true;
    AudioMgr.playSfx('fail');
    const actions = [];
    if (Core.canUndo(gameState)) {
      actions.push({
        label: 'Undo Last Move',
        primary: false,
        onClick: () => {
          closeModal();
          timerPaused = false;
          handleUndoTap();
        },
      });
    } else {
      actions.push({ label: 'Home', primary: false, onClick: () => showScreen(3) });
    }
    actions.push({
      label: 'Retry',
      primary: true,
      onClick: () => startLevel(gameState.levelId, { practiceMode: gameState.practiceMode }),
    });

    openModal({
      tone: 'warn',
      badge: 'BOARD STUCK',
      title: 'No Moves Left!',
      subtitle: 'Deal pile is empty and no legal matches or spaces remain.',
      actions,
    });
  }

  // Pages 7, 8, 11, 12, 15, 16: Win Screens
  function handleLevelWon() {
    stopGameplayTimers();
    AudioMgr.playSfx('win');

    const lvl = gameState.levelId;
    if (gameState.practiceMode && lvl === 'pro') {
      openModal({
        tone: 'gold',
        badge: 'PRO • PRACTICE COMPLETE',
        title: 'Clean Practice Clear!',
        subtitle: `Cleared all 14 SST chains with ${Core.formatTimer(gameState.timeLeftSec)} remaining. Daily stars reset tomorrow.`,
        starsHtml: `<span class="modal-daily-pill">Daily Stars: ${progress.proDailyStars} / 10 ★</span>`,
        actions: [
          { label: 'Home', primary: false, onClick: () => showScreen(3) },
          { label: 'Keep Practising', primary: true, onClick: () => startLevel('pro', { practiceMode: true }) },
        ],
      });
      return;
    }

    const res = Core.recordWin(progress, lvl);
    progress = res.progress;
    Core.saveProgress(window.localStorage, progress);

    const timeRem = Core.formatTimer(gameState.timeLeftSec);

    if (res.resultPage === 7) {
      openModal({
        tone: 'gold',
        badge: 'BASIC CLEARED!',
        title: `Basic Star Earned (${progress.basicStars}/3)`,
        subtitle: `All 14 pairs cleared with ${timeRem} left! Earn ${3 - progress.basicStars} more to unlock Advanced.`,
        starsHtml: buildModalStarsHtml(progress.basicStars, 3),
        actions: [
          { label: 'Home', primary: false, onClick: () => showScreen(3) },
          { label: 'Play Again', primary: true, onClick: () => startLevel('basic') },
        ],
      });
    } else if (res.resultPage === 8) {
      openModal({
        tone: 'celebrate',
        badge: 'TIER 1 MASTERED • 3/3 ★',
        title: 'Advanced Mode Unlocked!',
        subtitle: 'You mastered all 7 SST pairs! Ready for 3-card Parameter → Objective → Limit chains?',
        starsHtml: buildModalStarsHtml(3, 3),
        actions: [
          { label: 'Home', primary: false, onClick: () => { showScreen(3); refreshHubUI(res.newlyUnlocked); } },
          { label: 'Play Advanced', primary: true, onClick: () => startLevel('advanced') },
        ],
      });
    } else if (res.resultPage === 11) {
      openModal({
        tone: 'gold',
        badge: 'ADVANCED CLEARED!',
        title: `Advanced Star Earned (${progress.advancedStars}/3)`,
        subtitle: `All 14 chains cleared with ${timeRem} left! Earn ${3 - progress.advancedStars} more to unlock Pro.`,
        starsHtml: buildModalStarsHtml(progress.advancedStars, 3),
        actions: [
          { label: 'Home', primary: false, onClick: () => showScreen(3) },
          { label: 'Play Again', primary: true, onClick: () => startLevel('advanced') },
        ],
      });
    } else if (res.resultPage === 12) {
      openModal({
        tone: 'celebrate',
        badge: 'TIER 2 MASTERED • 3/3 ★',
        title: 'Pro Mode Unlocked!',
        subtitle: 'Zero holding slots. Zero mistakes allowed. Master the ultimate SST challenge!',
        starsHtml: buildModalStarsHtml(3, 3),
        actions: [
          { label: 'Home', primary: false, onClick: () => { showScreen(3); refreshHubUI(res.newlyUnlocked); } },
          { label: 'Play Pro', primary: true, onClick: () => startLevel('pro') },
        ],
      });
    } else if (res.resultPage === 15) {
      openModal({
        tone: 'gold',
        badge: 'PRO PERFECT ROUND!',
        title: '+1 Pro Star Earned!',
        subtitle: `Flawless run with ${timeRem} remaining!`,
        starsHtml: `<span class="modal-daily-pill">Daily Pro Stars: ${progress.proDailyStars} / 10 ★</span>`,
        actions: [
          { label: 'Home', primary: false, onClick: () => showScreen(3) },
          { label: 'Play Again', primary: true, onClick: () => startLevel('pro') },
        ],
      });
    } else {
      // Page 16: Pro Daily Cap (10/10)
      openModal({
        tone: 'celebrate',
        badge: 'DAILY CAP REACHED • 10/10 ★',
        title: 'Daily Stars Earned!',
        subtitle: 'Earn stars again tomorrow. You can still play to practise.',
        starsHtml: `<span class="modal-daily-pill">Daily Pro Stars: 10 / 10 ★</span>`,
        actions: [
          { label: 'Home', primary: false, onClick: () => showScreen(3) },
          { label: 'Keep Practising', primary: true, onClick: () => startLevel('pro', { practiceMode: true }) },
        ],
      });
    }
  }

  function buildModalStarsHtml(earned, total) {
    let html = '<div class="modal-star-row">';
    for (let i = 0; i < total; i++) {
      html += `<span class="modal-star ${i < earned ? 'earned' : ''}">★</span>`;
    }
    html += '</div>';
    return html;
  }

  // --- Event Wiring ---
  function bindEvents() {
    // Unlock Web Audio on first user interaction
    const unlockOnce = () => {
      AudioMgr.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });

    // Disable accidental iOS double-tap zoom / pinch gesture
    document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

    els.btnMute.addEventListener('click', () => {
      AudioMgr.unlock();
      AudioMgr.toggleMute();
      updateMuteIcon();
    });

    els.btnExit.addEventListener('click', () => {
      AudioMgr.unlock();
      if (currentPage === 4 || currentPage === 2) {
        showScreen(3);
      } else {
        window.location.href = getReturnGalleryUrl();
      }
    });

    // Page 1 -> Page 2 (first time) or Page 3 (returning)
    els.btnP1Next.addEventListener('click', () => {
      AudioMgr.unlock();
      AudioMgr.playSfx('pick');
      progress = Core.loadProgress(window.localStorage);
      if (progress.hasSeenDemo) {
        showScreen(3);
      } else {
        showScreen(2);
      }
    });

    // Page 2 Demo controls
    els.demoDots.forEach((dot, idx) => {
      dot.addEventListener('click', () => setDemoSlide(idx));
    });
    els.btnDemoSkip.addEventListener('click', finishDemo);
    els.btnDemoNext.addEventListener('click', () => {
      AudioMgr.playSfx('pick');
      if (demoSlideIdx === 0) {
        setDemoSlide(1);
      } else {
        finishDemo();
      }
    });

    // Page 3 Level Select
    els.levelsGrid.querySelectorAll('.level-card').forEach((card) => {
      const choose = () => {
        const lvl = card.dataset.level;
        if (card.classList.contains('locked')) {
          AudioMgr.playSfx('wrong');
          card.classList.add('shake-wrong');
          setTimeout(() => card.classList.remove('shake-wrong'), 420);
          return;
        }
        AudioMgr.playSfx('pick');
        selectedLevelId = lvl;
        updateSelectedLevelCard();
      };
      card.addEventListener('click', choose);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          choose();
        }
      });
    });

    els.btnHubDemo.addEventListener('click', () => {
      AudioMgr.playSfx('pick');
      showScreen(2);
    });

    els.btnHubPlay.addEventListener('click', () => {
      AudioMgr.playSfx('pick');
      const isPractice = selectedLevelId === 'pro' && progress.proDailyStars >= 10;
      startLevel(selectedLevelId, { practiceMode: isPractice });
    });

    // Page 4 Action Bar
    els.btnUndo.addEventListener('click', handleUndoTap);
    els.btnHint.addEventListener('click', handleHintTap);
    els.btnDeal.addEventListener('click', handleDealTap);

    // Responsive board recalculation on resize/orientation change (zero overlap guarantee)
    window.addEventListener('resize', () => {
      if (currentPage !== 4 || !gameState) return;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = null;
        renderTableau();
      });
    });
  }

  // --- Boot ---
  updateMuteIcon();
  bindEvents();
  preloadAllAssets();
})();
