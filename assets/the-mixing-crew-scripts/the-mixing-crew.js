/**
 * The Mixing Crew — Game Controller (v2)
 * Zero-crop 9:16 layout, 150 confusable flavors, random/activity-ready teams,
 * Tap-to-Pour (no 10ml/5ml fill animation) + dramatic Main Beaker fill-up animation,
 * single centered Demo Next button & first-time Skip removal.
 */
(function () {
  'use strict';

  const Core = window.MixingCrewCore;
  const AudioMgr = window.MixingCrewAudio;
  const RCMedia = window.RCMedia;

  const ASSET_BASE = '../../';
  const assetUrl = (rel) => {
    if (!rel) return '';
    if (rel.startsWith('http') || rel.startsWith('blob:') || rel.startsWith('../') || rel.startsWith('/')) return rel;
    return ASSET_BASE + rel;
  };

  // ==================== APP STATE ====================
  let appState = Core.loadState(typeof localStorage !== 'undefined' ? localStorage : null);
  let activeScreen = 'title';
  let demoIndex = 0;
  let isFirstTimeDemo = false;
  let activeTeamId = null;
  let session = null;
  let selectedChecklistIds = new Set();
  let lastRankTeamId = null;
  let lastSecondTick = -1;

  // Loops & callbacks
  let gameRafId = null;
  let lastFrameMs = 0;
  let statusIntervalId = null;
  let penaltyCallback = null;
  let outcomeCallback = null;
  let dragState = null;

  const audio = new AudioMgr();
  const $ = (id) => document.getElementById(id);

  // ==================== VIEWPORT & NATIVE FULLSCREEN (AGENTS.md §2) ====================
  function syncViewportHeight() {
    const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight || document.documentElement.clientHeight;
    document.documentElement.style.setProperty('--app-h', `${Math.round(h)}px`);
  }

  function getFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function supportsFullscreen() {
    const docEl = document.documentElement;
    if (!docEl) return false;
    if (document.fullscreenEnabled === false && document.webkitFullscreenEnabled === false) return false;
    return !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen);
  }

  function syncFullscreenBtn() {
    const btn = $('btn-fullscreen');
    if (!btn) return;
    if (!supportsFullscreen()) {
      btn.classList.add('hidden');
      return;
    }
    btn.classList.remove('hidden');
    const isFs = !!getFullscreenEl();
    btn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    btn.setAttribute('title', isFs ? 'Exit Fullscreen' : 'Enter Fullscreen');
    const enterIcon = btn.querySelector('.fs-enter');
    const exitIcon = btn.querySelector('.fs-exit');
    if (enterIcon) enterIcon.classList.toggle('hidden', isFs);
    if (exitIcon) exitIcon.classList.toggle('hidden', !isFs);
    syncViewportHeight();
  }

  function toggleFullscreen() {
    if (!supportsFullscreen()) return;
    try {
      if (getFullscreenEl()) {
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
              } catch (_e2) {}
            });
          }
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
        }
      }
    } catch (_e) {}
  }

  function persist() {
    Core.saveState(typeof localStorage !== 'undefined' ? localStorage : null, appState);
  }

  function showScreen(name) {
    activeScreen = name;
    document.body.setAttribute('data-screen', name);
    document.querySelectorAll('.screen').forEach((el) => {
      el.classList.toggle('active', el.id === `screen-${name}`);
    });
    if (statusIntervalId) {
      clearInterval(statusIntervalId);
      statusIntervalId = null;
    }
    if (name === 'home') {
      stopGameLoop();
      audio.playBgm('menu', 300);
      renderHome();
    } else if (name === 'status') {
      stopGameLoop();
      audio.playBgm('menu', 300);
      requestAnimationFrame(() => fitCrewCardsEqual($('status-crew-row')));
    } else if (name !== 'game' && name !== 'checklist') {
      stopGameLoop();
      audio.playBgm('menu', 300);
    }
  }

  /**
   * Keeps crew cards uniform in size with comfortable padding:
   * if any player's full name overflows at legible font size, automatically switches
   * overflowing/lengthy names to First Name only before uniformly fitting any outliers.
   */
  function fitCrewCardsEqual(container) {
    if (!container) return;
    const cols = container.querySelectorAll('.crew-member').length || 3;
    const cards = Array.from(container.querySelectorAll('.crew-name-card'));
    const names = Array.from(container.querySelectorAll('.emp-name'));
    const ids = Array.from(container.querySelectorAll('.emp-id'));
    if (!cards.length || !names.length) return;

    let namePx = cols >= 4 ? 14.5 : 17.0;
    const minPx = cols >= 4 ? 10.5 : 12.5;

    // 1. Restore full names at base target size and apply short first-name fallback if full name overflows padding
    names.forEach((n, i) => {
      const full = n.getAttribute('data-full-name') || n.textContent;
      const first = n.getAttribute('data-first-name') || full;
      n.textContent = full;
      n.style.whiteSpace = 'nowrap';
      n.style.fontSize = `${namePx}px`;
      const avail = Math.max(40, (cards[i] ? cards[i].clientWidth : n.parentElement.clientWidth) - 20);
      if (n.scrollWidth > avail && first && first.length < full.length) {
        n.textContent = first;
      }
    });

    const fitsAllSingleLine = () => names.every((n, i) => {
      const avail = Math.max(40, (cards[i] ? cards[i].clientWidth : n.parentElement.clientWidth) - 20);
      return n.scrollWidth <= avail;
    });

    // 2. If any first name in a 4-column row is still wide, scale font uniformly across ALL cards
    while (namePx > minPx && !fitsAllSingleLine()) {
      namePx -= 0.5;
      names.forEach((n) => { n.style.fontSize = `${namePx}px`; });
    }

    if (!fitsAllSingleLine()) {
      names.forEach((n) => {
        n.style.whiteSpace = 'normal';
        n.style.lineHeight = '1.06';
      });
    }

    const idPx = Math.max(10.5, Math.min(cols >= 4 ? 12.5 : 14.0, Math.round((namePx * 0.80) * 2) / 2));
    ids.forEach((idEl) => { idEl.style.fontSize = `${idPx}px`; });
  }

  function fitStpListText() {
    const list = $('stp-modal-list');
    if (!list) return;
    const items = Array.from(list.querySelectorAll('li'));
    if (!items.length) return;
    let sz = 14.5;
    items.forEach((li) => { li.style.fontSize = `${sz}px`; });
    const overflows = () => items.some((li) => {
      const nameSpan = li.querySelector('.stp-name');
      return li.scrollWidth > li.clientWidth + 1 || (nameSpan && nameSpan.scrollWidth > nameSpan.clientWidth + 1);
    });
    while (sz > 11 && overflows()) {
      sz -= 0.5;
      items.forEach((li) => { li.style.fontSize = `${sz}px`; });
    }
  }

  function fitJarLabels(shelf) {
    if (!shelf) return;
    const labels = Array.from(shelf.querySelectorAll('.shelf-jar-label'));
    labels.forEach((lab) => {
      let sz = 13.0;
      lab.style.fontSize = `${sz}px`;
      while (sz > 9.5 && (lab.scrollHeight > lab.clientHeight + 1 || lab.scrollWidth > lab.clientWidth + 1)) {
        sz -= 0.5;
        lab.style.fontSize = `${sz}px`;
      }
    });
  }

  function unlockAudio() {
    audio.unlock();
  }

  // ==================== CONFETTI FX ====================
  function fireConfetti(count) {
    const canvas = $('fx-canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width));
    canvas.height = Math.max(1, Math.round(rect.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = ['#fbbf24', '#22c55e', '#f43f5e', '#38bdf8', '#fde68a', '#fb923c'];
    const parts = Array.from({ length: count || 60 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 9,
      vy: -5 - Math.random() * 8,
      sz: 5 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      life: 1
    }));

    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.rot += p.vr;
        p.life -= 0.015;
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.sz / 2, -p.sz / 2, p.sz, p.sz * 0.65);
          ctx.restore();
        }
      }
      if (alive) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  // ==================== PENALTY POPUPS (5-1, 5-2, 5-6) & OUTCOMES (5-3, 5-4, 5-5, 5-7, 5-8) ====================
  function showPenaltyPopup(panelImg, onClose) {
    $('penalty-panel-img').src = assetUrl(panelImg);
    penaltyCallback = typeof onClose === 'function' ? onClose : null;
    $('modal-penalty').classList.remove('hidden');
  }

  function hidePenaltyPopup() {
    $('modal-penalty').classList.add('hidden');
    const cb = penaltyCallback;
    penaltyCallback = null;
    if (cb) cb();
  }

  function showOutcomePage(bgImg, buttonType, onAction, opts) {
    $('outcome-bg-img').src = assetUrl(bgImg);
    $('btn-outcome-retry').classList.toggle('hidden', buttonType !== 'retry');
    $('btn-outcome-next').classList.toggle('hidden', buttonType !== 'next');
    const crewSlot = $('outcome-crew-slot');
    const crewRow = $('outcome-crew-row');
    if (crewSlot && crewRow) {
      if (opts && opts.crewMode && activeTeamId) {
        const team = Core.getTeamById(appState, activeTeamId);
        renderCrewMembers(crewRow, team, appState.activeEmployeeId, opts.crewMode);
        crewSlot.classList.remove('hidden');
      } else {
        crewRow.innerHTML = '';
        crewSlot.classList.add('hidden');
      }
    }
    outcomeCallback = typeof onAction === 'function' ? onAction : null;
    showScreen('outcome');
  }

  function showPenaltyToast(text) {
    const el = $('penalty-toast');
    el.textContent = text || '-10 sec';
    el.classList.remove('hidden');
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    setTimeout(() => el.classList.add('hidden'), 920);
  }

  // ==================== PAGE 1: TITLE & PRELOADER ====================
  // Backend-ready device restriction:
  // Passing ?emp=EMP004 or setting window.TMC_LOCKED_EMPLOYEE = 'EMP004' locks Page 1
  // to show ONLY that employee's Name & ID (no dropdown exposing other employees!).
  function getDeviceLockedEmployeeId() {
    if (typeof window === 'undefined') return null;
    if (window.TMC_LOCKED_EMPLOYEE && typeof window.TMC_LOCKED_EMPLOYEE === 'string') {
      return window.TMC_LOCKED_EMPLOYEE.trim();
    }
    try {
      const p = new URLSearchParams(window.location.search).get('emp');
      return p ? p.trim() : null;
    } catch (_e) {
      return null;
    }
  }

  function populateEmployeeDropdown() {
    const sel = $('employee-select');
    const card = $('title-employee-card');
    const lockedBadgeId = 'employee-locked-badge';
    let badge = $(lockedBadgeId);
    const lockedId = getDeviceLockedEmployeeId();

    if (lockedId) {
      const emp = Core.getEmployee(lockedId, appState.employees);
      appState.activeEmployeeId = emp.id;
      persist();
      sel.classList.add('hidden');
      const lbl = card.querySelector('.employee-label');
      if (lbl) lbl.textContent = 'Assigned Employee';
      if (!badge) {
        badge = document.createElement('div');
        badge.id = lockedBadgeId;
        badge.className = 'employee-locked-badge';
        card.appendChild(badge);
      }
      badge.textContent = `${emp.name} (${emp.id})`;
      badge.classList.remove('hidden');
      return;
    }

    if (badge) badge.classList.add('hidden');
    sel.classList.remove('hidden');
    sel.innerHTML = '';
    appState.employees.forEach((emp) => {
      const opt = document.createElement('option');
      opt.value = emp.id;
      opt.textContent = `${emp.name} (${emp.id})`;
      if (emp.id === appState.activeEmployeeId) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function runPreloader() {
    const fill = $('preloader-fill');
    const pctEl = $('preloader-pct');
    const card = $('preloader-card');
    const nextBtn = $('btn-title-next');

    if (!RCMedia || typeof RCMedia.preloadAll !== 'function') {
      card.classList.add('hidden');
      nextBtn.classList.remove('hidden');
      return;
    }

    RCMedia.preloadAll({
      manifest: Core.ASSET_MANIFEST,
      audioMgr: audio,
      onProgress: (p) => {
        const pct = Math.min(100, Math.round((p.ratio || 0) * 100));
        fill.style.width = `${pct}%`;
        pctEl.textContent = `${pct}%`;
      },
      onComplete: () => {
        fill.style.width = '100%';
        pctEl.textContent = '100%';
        setTimeout(() => {
          card.classList.add('hidden');
          nextBtn.classList.remove('hidden');
        }, 160);
      }
    });
  }

  // ==================== PAGE 2: DEMO (Single Center Next + No Skip First Time!) ====================
  function renderDemoDots() {
    const dots = $('demo-dots');
    dots.innerHTML = '';
    Core.DEMO_SLIDES.forEach((_s, idx) => {
      const d = document.createElement('span');
      d.className = 'demo-dot' + (idx === demoIndex ? ' active' : '');
      dots.appendChild(d);
    });
  }

  function showDemoSlide(idx) {
    demoIndex = Math.max(0, Math.min(Core.DEMO_SLIDES.length - 1, idx));
    $('demo-img').src = assetUrl(Core.DEMO_SLIDES[demoIndex]);
    // On slides with baked center Next (0 and 1), hide overlay image & turn center Next into working hotspot!
    const hasBakedNext = Core.DEMO_BAKED_NEXT_SLIDES.has(demoIndex);
    $('btn-demo-next').classList.toggle('is-hotspot', hasBakedNext);
    // Remove Skip completely on first-time viewing!
    $('btn-demo-skip').classList.toggle('hidden', isFirstTimeDemo);
    // Show small Back arrow on slides 2..10 so players can go back & re-read
    const prevBtn = $('btn-demo-prev');
    if (prevBtn) prevBtn.classList.toggle('hidden', demoIndex === 0);
    renderDemoDots();
  }

  function openDemo(firstTime) {
    isFirstTimeDemo = !!firstTime;
    showDemoSlide(0);
    showScreen('demo');
  }

  function finishDemo() {
    appState.demoSeenByEmployee[appState.activeEmployeeId] = true;
    isFirstTimeDemo = false;
    persist();
    showScreen('home');
  }

  // ==================== PAGE 3: HOME ====================
  function renderCrewMembers(container, team, activeEmpId, mode) {
    container.innerHTML = '';
    if (!team) return;
    container.style.setProperty('--crew-cols', String(team.members.length || 3));
    const renderMode = mode || 'home';
    const currentTurnId = team.completed ? null : team.members[team.currentTurnIndex];

    const connector = document.createElement('img');
    connector.src = assetUrl('assets/the-mixing-crew-assets/tmc-connector-bar.webp');
    connector.alt = '';
    connector.className = 'crew-connector-img';
    container.appendChild(connector);

    team.members.forEach((empId) => {
      const emp = Core.getEmployee(empId, appState.employees);
      const isYou = empId === activeEmpId;
      const isDone = team.memberStatuses[empId] === 'completed';
      const isMixing = !team.completed && empId === currentTurnId;

      let isGreen = false;
      let pillImg = '';
      let showRays = false;
      let pillAlt = '';

      if (renderMode === 'home') {
        isGreen = isYou;
        if (isYou) {
          pillImg = 'assets/the-mixing-crew-assets/tmc-you-panel.webp';
          pillAlt = 'You';
        }
      } else if (renderMode === 'status') {
        isGreen = isMixing || isYou;
        showRays = isMixing || isYou;
        if (isMixing && !isYou) {
          pillImg = 'assets/the-mixing-crew-assets/tmc-mixing-panel.webp';
          pillAlt = 'Mixing';
        } else if (isYou) {
          pillImg = 'assets/the-mixing-crew-assets/tmc-you-panel.webp';
          pillAlt = 'You';
        } else if (!isDone) {
          pillImg = 'assets/the-mixing-crew-assets/tmc-waiting-panel.webp';
          pillAlt = 'Waiting';
        }
      } else {
        isGreen = isDone || isYou;
        showRays = isYou;
      }

      const col = document.createElement('div');
      col.className = 'crew-member';

      col.innerHTML = `
        <div class="crew-avatar-wrap ${isGreen ? 'is-green' : ''} ${isMixing && !isGreen ? 'is-mixing-ring' : ''}">
          ${showRays ? '<div class="crew-rays" aria-hidden="true"><span></span><span></span><span></span></div>' : ''}
          <img src="${assetUrl('assets/the-mixing-crew-assets/tmc-player-base-panel.webp')}" alt="" class="crew-base-img">
          <div class="crew-avatar-inner">
            <img src="${assetUrl('assets/the-mixing-crew-assets/tmc-player-icon.webp')}" alt="${emp.name}" class="crew-avatar-icon">
          </div>
          ${isDone ? `<img src="${assetUrl('assets/the-mixing-crew-assets/tmc-tick.webp')}" alt="Done" class="crew-tick-img">` : ''}
        </div>
        <div class="crew-pill-slot">
          ${pillImg ? `<img src="${assetUrl(pillImg)}" alt="${pillAlt}" class="crew-status-pill-img">` : ''}
        </div>
        <div class="crew-name-card">
          <img src="${assetUrl('assets/the-mixing-crew-assets/tmc-name-panel.webp')}" alt="" class="crew-name-bg">
          <div class="emp-name" data-full-name="${emp.name}" data-first-name="${emp.name.trim().split(/\s+/)[0]}">${emp.name}</div>
          <div class="emp-id">${emp.id}</div>
        </div>
      `;
      container.appendChild(col);
    });
    requestAnimationFrame(() => fitCrewCardsEqual(container));
  }

  function renderHome() {
    const empId = appState.activeEmployeeId;
    const empEl = $('home-active-emp');
    if (empEl) {
      const emp = Core.getEmployee(empId, appState.employees);
      empEl.textContent = `${emp.name.split(' ')[0]}`;
    }

    const mixes = Core.getEmployeeMixes(appState, empId);
    const activeMix = mixes.find((m) => m.uiStatus === 'available') || mixes[mixes.length - 1] || null;
    const activeTeam = activeMix ? Core.getTeamById(appState, activeMix.teamId) : null;
    activeTeamId = activeTeam ? activeTeam.teamId : null;

    renderCrewMembers($('home-crew-row'), activeTeam, empId, 'home');

    const listEl = $('home-recipes-list');
    listEl.innerHTML = '';

    mixes.forEach((mix) => {
      const row = document.createElement('div');
      row.className = `recipe-row is-${mix.uiStatus}`;

      let rightHtml = '';
      if (mix.uiStatus === 'completed') {
        rightHtml = `<img src="${assetUrl('assets/the-mixing-crew-assets/tmc-tick.webp')}" alt="Completed" class="recipe-right-tick">`;
      } else if (mix.uiStatus === 'available') {
        rightHtml = `<button type="button" class="img-btn recipe-status-btn" data-status-team="${mix.teamId}" aria-label="Status">
          <img src="${assetUrl('assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-status-button.webp')}" alt="Status">
        </button>`;
      } else {
        rightHtml = `<img src="${assetUrl('assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-locked-panel.webp')}" alt="Locked" class="recipe-lock-img">`;
      }

      row.innerHTML = `
        <img src="${assetUrl('assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-mix-panel.webp')}" alt="" class="mix-panel-bg">
        <div class="recipe-left">
          <div class="recipe-title">${mix.label}</div>
          <div class="recipe-meta">${mix.teamSize} players • ${mix.beakerCapacity} ml</div>
        </div>
        ${rightHtml}
      `;
      listEl.appendChild(row);
    });

    listEl.querySelectorAll('[data-status-team]').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAudio();
        audio.playSfx('tap');
        openStatusScreen(btn.getAttribute('data-status-team'));
      });
    });

    const playBtn = $('btn-home-play');
    const hintEl = $('home-turn-hint');
    const homeWaBtn = $('btn-home-whatsapp');
    const homeWaLabel = $('home-wa-label');
    if (homeWaBtn) homeWaBtn.classList.add('hidden');

    if (!activeMix) {
      playBtn.disabled = true;
      hintEl.textContent = 'No mixes assigned.';
    } else if (mixes.every((m) => m.teamCompleted)) {
      playBtn.disabled = true;
      hintEl.textContent = 'All mixes complete!';
    } else if (activeMix.isYourTurn) {
      playBtn.disabled = false;
      hintEl.textContent = `Your turn on ${activeMix.label} (${activeMix.beakerCapacity} ml beaker)!`;
    } else if (activeMix.youCompleted) {
      playBtn.disabled = true;
      const nextEmp = Core.getEmployee(activeMix.currentTurnEmpId, appState.employees);
      hintEl.textContent = `Done! Waiting for ${nextEmp.name}.`;
      if (homeWaBtn) {
        homeWaLabel.textContent = `Notify ${nextEmp.name.split(' ')[0]} on WhatsApp`;
        homeWaBtn.classList.remove('hidden');
        homeWaBtn.onclick = () => shareTurnStatusOnWhatsApp(activeTeam.teamId, activeMix.label);
      }
    } else {
      playBtn.disabled = true;
      const curEmp = Core.getEmployee(activeMix.currentTurnEmpId, appState.employees);
      hintEl.textContent = `Waiting for ${curEmp.name}'s turn. Tap Status.`;
    }
  }

  // ==================== WHATSAPP STATUS SCREENSHOT SHARE ====================
  function getGameLaunchLink() {
    if (typeof window === 'undefined' || !window.location) return '';
    try {
      const u = new URL(window.location.href);
      u.search = '';
      u.hash = '';
      return u.href;
    } catch (_e) {
      return window.location.href;
    }
  }

  function buildShareMessage(mixLabel, completedEmp, nextEmp) {
    const link = getGameLaunchLink();
    return `Hi ${nextEmp.name}, I have finished my turn in The Mixing Crew (${mixLabel}) and I am waiting for you to play. It's your turn now!\n\nPlay here: ${link}`;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderStatusShareBlob(team, mixLabel, completedEmp, nextEmp) {
    return new Promise((resolve) => {
      try {
        const W = 1080;
        const H = 1350;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(null); return; }

        // Tropical deep teal gradient background
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0c3547');
        bg.addColorStop(0.55, '#0b2633');
        bg.addColorStop(1, '#3d1e0a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Top Title Badge
        drawRoundedRect(ctx, 130, 74, W - 260, 128, 64);
        ctx.fillStyle = '#fff5d6';
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#c26912';
        ctx.stroke();

        ctx.fillStyle = '#3b1706';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 62px "Fredoka", "Trebuchet MS", sans-serif';
        ctx.fillText('The Mixing Crew', W / 2, 139);

        // Subtitle Mix pill
        drawRoundedRect(ctx, 340, 232, W - 680, 72, 36);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
        ctx.fillStyle = '#3b1706';
        ctx.font = 'bold 38px "Fredoka", "Trebuchet MS", sans-serif';
        ctx.fillText(`${mixLabel} • Turn Update`, W / 2, 269);

        // Crew member status cards
        const members = team.members || [];
        const cardW = members.length === 4 ? 222 : 290;
        const gap = members.length === 4 ? 24 : 36;
        const totalW = members.length * cardW + (members.length - 1) * gap;
        const startX = (W - totalW) / 2;
        const currentTurnId = team.completed ? null : members[team.currentTurnIndex];

        members.forEach((empId, idx) => {
          const emp = Core.getEmployee(empId, appState.employees);
          const done = team.memberStatuses[empId] === 'completed';
          const mixing = !team.completed && empId === currentTurnId;
          const cx = startX + idx * (cardW + gap) + cardW / 2;

          // Avatar circle
          ctx.beginPath();
          ctx.arc(cx, 445, 76, 0, Math.PI * 2);
          ctx.fillStyle = done ? '#22c55e' : (mixing ? '#fbbf24' : '#b45309');
          ctx.fill();
          ctx.lineWidth = 8;
          ctx.strokeStyle = '#fef08a';
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 64px "Fredoka", "Trebuchet MS", sans-serif';
          ctx.fillText(done ? '✓' : (mixing ? '▶' : '•'), cx, 450);

          // Cream name card
          drawRoundedRect(ctx, startX + idx * (cardW + gap), 548, cardW, 180, 22);
          ctx.fillStyle = '#fff5d6';
          ctx.fill();
          ctx.lineWidth = 6;
          ctx.strokeStyle = done ? '#16a34a' : (mixing ? '#f59e0b' : '#92400e');
          ctx.stroke();

          ctx.fillStyle = '#3b1706';
          ctx.font = `bold ${members.length === 4 ? 26 : 30}px "Fredoka", "Trebuchet MS", sans-serif`;
          ctx.fillText(emp.name, cx, 606);

          ctx.fillStyle = '#7c2d12';
          ctx.font = 'bold 24px "Fredoka", "Trebuchet MS", sans-serif';
          ctx.fillText(emp.id, cx, 648);

          ctx.fillStyle = done ? '#15803d' : (mixing ? '#b45309' : '#64748b');
          ctx.font = 'bold 24px "Fredoka", "Trebuchet MS", sans-serif';
          ctx.fillText(done ? 'Done ✓' : (mixing ? 'Your Turn!' : 'Waiting'), cx, 694);
        });

        // Message Parchment Card
        drawRoundedRect(ctx, 84, 800, W - 168, 300, 32);
        ctx.fillStyle = '#fff5d6';
        ctx.fill();
        ctx.lineWidth = 9;
        ctx.strokeStyle = '#d97706';
        ctx.stroke();

        ctx.fillStyle = '#15803d';
        ctx.font = 'bold 46px "Fredoka", "Trebuchet MS", sans-serif';
        ctx.fillText(`${completedEmp.name} finished!`, W / 2, 876);

        ctx.fillStyle = '#3b1706';
        ctx.font = '600 34px "Fredoka", "Trebuchet MS", sans-serif';
        ctx.fillText(`Hi ${nextEmp.name}, I have finished my turn`, W / 2, 954);
        ctx.fillText(`and I am waiting for you to play.`, W / 2, 1004);
        ctx.fillStyle = '#b45309';
        ctx.font = 'bold 36px "Fredoka", "Trebuchet MS", sans-serif';
        ctx.fillText("It's your turn now!", W / 2, 1058);

        // Footer link strip
        drawRoundedRect(ctx, 110, 1168, W - 220, 100, 50);
        ctx.fillStyle = '#16a34a';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#fef08a';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 32px "Fredoka", "Trebuchet MS", sans-serif';
        ctx.fillText('Tap the link in chat to play now!', W / 2, 1219);

        canvas.toBlob((blob) => resolve(blob || null), 'image/png');
      } catch (_e) {
        resolve(null);
      }
    });
  }

  async function shareTurnStatusOnWhatsApp(teamId, mixLabel) {
    unlockAudio();
    audio.playSfx('tap');
    const team = Core.getTeamById(appState, teamId);
    if (!team || team.completed) return;

    const completedEmp = Core.getEmployee(appState.activeEmployeeId, appState.employees);
    const nextEmpId = team.members[team.currentTurnIndex];
    const nextEmp = Core.getEmployee(nextEmpId, appState.employees);
    const message = buildShareMessage(mixLabel || 'Mix', completedEmp, nextEmp);
    const blob = await renderStatusShareBlob(team, mixLabel || 'Mix', completedEmp, nextEmp);

    // 1. Mobile native share sheet (sends actual screenshot image + message + link straight to WhatsApp!)
    if (blob && typeof File !== 'undefined' && typeof navigator !== 'undefined' && navigator.share) {
      try {
        const file = new File([blob], 'the-mixing-crew-status.png', { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'The Mixing Crew — Your Turn!',
            text: message,
            files: [file]
          });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    // 2. Desktop / fallback: download screenshot PNG + open WhatsApp with message & launch link
    if (blob) {
      try {
        const a = document.createElement('a');
        const url = URL.createObjectURL(blob);
        a.href = url;
        a.download = 'the-mixing-crew-status.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      } catch (_e) {}
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  // ==================== PAGE 6: STATUS ====================
  function openStatusScreen(teamId) {
    const team = Core.getTeamById(appState, teamId);
    if (!team) return;
    const empId = appState.activeEmployeeId;
    const currentTurnId = team.completed ? null : team.members[team.currentTurnIndex];
    const isYourTurn = !team.completed && currentTurnId === empId;
    const youDone = team.memberStatuses[empId] === 'completed';

    const bgImg = $('status-bg-img');
    const mainMsg = $('status-main-msg');
    const subMsg = $('status-sub-msg');
    const playBtn = $('btn-status-play');
    const switchBtn = $('btn-status-switch-mate');
    const bottomBox = $('status-bottom-box');
    const statusWaBtn = $('btn-status-whatsapp');
    const statusWaLabel = $('status-wa-label');

    renderCrewMembers($('status-crew-row'), team, empId, 'status');
    switchBtn.classList.add('hidden');
    playBtn.classList.add('hidden');
    if (statusWaBtn) statusWaBtn.classList.add('hidden');

    if (isYourTurn) {
      // 6-1 already has baked "Your team mates are waiting for you to complete." inside bottom box!
      bgImg.src = assetUrl('assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-page-6-1-your-turn-page-bg.webp');
      bottomBox.classList.add('hidden');
      playBtn.classList.remove('hidden');
    } else if (youDone && !team.completed) {
      bgImg.src = assetUrl('assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-page-6-3-your-turn-is-complete-bg.webp');
      bottomBox.classList.remove('hidden');
      const nextEmp = Core.getEmployee(currentTurnId, appState.employees);
      const myMix = Core.getEmployeeMixes(appState, empId).find((m) => m.teamId === teamId);
      const mixLabel = myMix ? myMix.label : 'Mix';
      mainMsg.textContent = `${nextEmp.name} is mixing next`;
      subMsg.textContent = 'Waiting for remaining crew members.';
      switchBtn.textContent = `Switch to ${nextEmp.name}`;
      switchBtn.classList.remove('hidden');
      switchBtn.onclick = () => switchEmployee(nextEmp.id);
      if (statusWaBtn) {
        statusWaLabel.textContent = `Notify ${nextEmp.name.split(' ')[0]}`;
        statusWaBtn.classList.remove('hidden');
        statusWaBtn.onclick = () => shareTurnStatusOnWhatsApp(teamId, mixLabel);
      }
    } else if (team.completed) {
      bgImg.src = assetUrl('assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-page-6-3-your-turn-is-complete-bg.webp');
      bottomBox.classList.remove('hidden');
      mainMsg.textContent = 'Mix Completed!';
      subMsg.textContent = 'All crew members finished their portions.';
    } else {
      bgImg.src = assetUrl('assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-page-6-2-waiting-for-your-turn-page-bg.webp');
      bottomBox.classList.remove('hidden');
      const curEmp = Core.getEmployee(currentTurnId, appState.employees);
      const prevIdx = Math.max(0, team.currentTurnIndex - 1);
      const prevEmp = Core.getEmployee(team.members[prevIdx], appState.employees);
      mainMsg.textContent = `Waiting for ${curEmp.name}`;

      const updateElapsed = () => {
        if (!team.lastPassAt) {
          subMsg.textContent = `It's been 0 secs since ${curEmp.name} started mixing.`;
        } else {
          subMsg.textContent = `It's been ${Core.formatElapsedHuman(Date.now() - team.lastPassAt)} since ${prevEmp.name} passed the mix.`;
        }
      };
      updateElapsed();
      showScreen('status');
      statusIntervalId = setInterval(updateElapsed, 1000);

      switchBtn.textContent = `Switch to ${curEmp.name}`;
      switchBtn.classList.remove('hidden');
      switchBtn.onclick = () => switchEmployee(curEmp.id);
      return;
    }

    showScreen('status');
  }

  // ==================== PAGE 4-1: GAMEPLAY ====================
  function startMixSession(teamId) {
    const team = Core.getTeamById(appState, teamId);
    if (!team) return;
    activeTeamId = team.teamId;
    session = Core.createGameplaySession(team, appState.activeEmployeeId);
    selectedChecklistIds.clear();
    lastSecondTick = -1;
    hidePourDock();

    const is100 = session.teamSize === 4;
    const beakerSrc = is100
      ? 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-100-ml-beaker.webp'
      : 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-90-ml-beaker.webp';
    $('main-beaker-img').src = assetUrl(beakerSrc);
    $('btn-main-beaker').classList.toggle('is-100ml', is100);
    $('hud-round').textContent = `Round ${team.round} / 3`;

    renderTurnDots(team);
    renderJuiceShelf(false);
    renderMainBeaker(false);
    renderUsedSlots();
    renderPendingDiscard();
    openStpFullscreenModal();
    updateGameplayHud();

    showScreen('game');
    audio.playBgm('play', 320);
    audio.playSfx('shutter');
    startGameLoop();
  }

  function renderTurnDots(team) {
    const el = $('hud-turn-dots');
    if (!el || !team) return;
    el.innerHTML = '';
    team.members.forEach((empId, idx) => {
      const dot = document.createElement('span');
      const done = team.memberStatuses[empId] === 'completed';
      const active = !team.completed && idx === team.currentTurnIndex;
      dot.className = 'turn-dot' + (done ? ' done' : '') + (active ? ' active' : '');
      el.appendChild(dot);
    });
  }

  function openStpFullscreenModal() {
    if (!session) return;
    const list = $('stp-modal-list');
    list.innerHTML = '';
    session.stps.forEach((s) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="stp-name"><span class="stp-dot" aria-hidden="true"></span><span>${s.juiceName}${s.done ? ' ✓' : ''}</span></span><span class="stp-ml">- ${s.targetMl} ml</span>`;
      list.appendChild(li);
    });
    // Hide View button & countdown completely while shutter is open!
    $('btn-stp-view').classList.add('hidden', 'is-hidden-open');
    $('stp-lock-tag').classList.add('hidden');
    // Roll the wooden slatted shutter smoothly UP to reveal the juice mix list right inside the STP frame!
    $('stp-bar').classList.add('is-open');
    $('juice-shelf').classList.add('is-blurred');
    $('shelf-blur-scrim').classList.remove('hidden');
    requestAnimationFrame(fitStpListText);
    updateStpModalTimer();
  }

  function closeStpFullscreenModalUi() {
    // Roll the wooden slatted shutter smoothly back DOWN over the list!
    $('stp-bar').classList.remove('is-open');
    $('juice-shelf').classList.remove('is-blurred');
    $('shelf-blur-scrim').classList.add('hidden');
    audio.playSfx('shuffle');
    renderJuiceShelf(true);
    updateGameplayHud();
  }

  function updateStpModalTimer() {
    if (!session || !session.stpOpen) return;
    const pct = Math.max(0, Math.min(100, (session.stpCountdown / Core.STP_VIEW_DURATION_SEC) * 100));
    $('stp-countdown-fill').style.width = `${pct}%`;
    $('stp-countdown-num').textContent = `${Math.ceil(session.stpCountdown)}s`;
  }

  function renderJuiceShelf(animate) {
    if (!session) return;
    const shelf = $('juice-shelf');
    shelf.innerHTML = '';
    if (animate) {
      shelf.classList.remove('shuffling');
      void shelf.offsetWidth;
      shelf.classList.add('shuffling');
    }

    session.beakerOrder.forEach((juiceId) => {
      const j = Core.getJuiceById(juiceId);
      if (!j) return;
      const stp = session.stps.find((s) => s.juiceId === juiceId);
      const isSelected = session.selectedJuiceId === juiceId;
      const isDone = !!(stp && stp.done);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'jar-btn' + (isSelected ? ' is-selected' : '') + (isDone ? ' is-done' : '');
      btn.setAttribute('data-juice-id', j.id);
      btn.setAttribute('aria-label', j.name);
      btn.innerHTML = `
        <div class="shelf-jar-wrap" style="--jar-top:${j.topColor};--jar-mid:${j.color};" aria-hidden="true">
          <img src="${assetUrl('assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-shelf-jar.webp')}" alt="" class="shelf-jar-img" draggable="false">
          <div class="shelf-jar-tint"></div>
          <div class="shelf-jar-label"><span>${j.name}</span></div>
        </div>
      `;
      let lastJarPtr = 0;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        lastJarPtr = performance.now();
        onJuiceTap(j.id);
      });
      btn.addEventListener('click', () => {
        if (performance.now() - lastJarPtr < 450) return;
        onJuiceTap(j.id);
      });
      shelf.appendChild(btn);
    });
    requestAnimationFrame(() => fitJarLabels(shelf));
  }

  function updateJuiceShelfStates() {
    if (!session) return;
    const shelf = $('juice-shelf');
    if (!shelf) return;
    shelf.querySelectorAll('.jar-btn').forEach((btn) => {
      const juiceId = btn.getAttribute('data-juice-id');
      const stp = session.stps.find((s) => s.juiceId === juiceId);
      btn.classList.toggle('is-selected', session.selectedJuiceId === juiceId);
      btn.classList.toggle('is-done', !!(stp && stp.done));
    });
  }

  /**
   * Renders the Main Beaker with REAL animated liquid layers rising from 0% -> target%
   * inside the fixed full-height `.main-liquid-layers` container!
   */
  function renderMainBeaker(animateNewest) {
    if (!session) return;
    const layers = $('main-liquid-layers');
    layers.innerHTML = '';
    const cap = session.beakerCapacity;
    const lastIdx = session.mainBeakerLayers.length - 1;

    // Exact asset golden-orange tropical juice color for main beaker fill-up!
    const ASSET_JUICE_GRAD = 'linear-gradient(180deg, #ffe047 0%, #ffab00 58%, #ee7800 100%)';
    session.mainBeakerLayers.forEach((layer, idx) => {
      const div = document.createElement('div');
      div.className = 'liquid-layer';
      div.style.background = ASSET_JUICE_GRAD;
      const targetPct = Math.max(5, (layer.ml / cap) * 100);
      if (animateNewest && idx === lastIdx) {
        div.style.height = '0%';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            div.style.height = `${targetPct}%`;
          });
        });
      } else {
        div.style.height = `${targetPct}%`;
      }
      layers.appendChild(div);
    });

    const pct = `${session.mainBeakerMl} / ${session.playerTargetMl} ml`;
    const readoutEl = $('beaker-readout');
    readoutEl.textContent = pct;
    readoutEl.classList.toggle('hidden', session.mainBeakerMl === 0);
    $('btn-main-beaker').classList.toggle('is-ready-pour', !!(session.activeCup && session.activeCup.isFilled));
  }

  function triggerBeakerPourAnimation(color, cupSize) {
    const anim = $('beaker-pour-anim');
    const cupImg = $('pour-anim-cup');
    const stream = $('pour-anim-stream');
    cupImg.src = assetUrl(
      cupSize === 10
        ? 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-10-ml-glassware-new.webp'
        : 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-5-ml-glassware-new.webp'
    );
    // Exact asset golden-orange tropical stream color (matches tmc-demo-2-5 & main beaker!)
    stream.style.background = 'linear-gradient(180deg, #ffe047 0%, #ffab00 58%, #ee7800 100%)';
    anim.classList.remove('hidden');
    // Restart CSS keyframes cleanly
    cupImg.style.animation = 'none';
    stream.style.animation = 'none';
    void anim.offsetWidth;
    cupImg.style.animation = '';
    stream.style.animation = '';
    setTimeout(() => anim.classList.add('hidden'), 680);
  }

  function renderUsedSlots() {
    if (!session) return;
    const stack10 = $('used-stack-10');
    const stack5 = $('used-stack-5');
    stack10.innerHTML = '';
    stack5.innerHTML = '';

    for (let i = 0; i < session.used10mlCount; i++) {
      const img = document.createElement('img');
      img.src = assetUrl('assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-10-ml-glassware-used.webp');
      img.alt = 'Used 10 ml glass';
      img.draggable = false;
      img.style.bottom = `${i * 7}px`;
      stack10.appendChild(img);
    }
    for (let i = 0; i < session.used5mlCount; i++) {
      const img = document.createElement('img');
      img.src = assetUrl('assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-5-ml-glassware-used.webp');
      img.alt = 'Used 5 ml glass';
      img.draggable = false;
      img.style.bottom = `${i * 7}px`;
      stack5.appendChild(img);
    }
  }

  function renderPendingDiscard() {
    if (!session) return;
    const wrap = $('pending-discard-wrap');
    const pendingBtn = $('btn-pending-used');
    if (pendingBtn && !dragState) pendingBtn.classList.remove('is-dragging');
    if (session.pendingDiscardCup) {
      const is10 = session.pendingDiscardCup.size === 10;
      $('pending-used-img').src = assetUrl(
        is10
          ? 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-10-ml-glassware-used.webp'
          : 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-5-ml-glassware-used.webp'
      );
      wrap.classList.remove('hidden');
    } else {
      wrap.classList.add('hidden');
    }
  }

  function updateGameplayHud() {
    if (!session) return;
    const formatted = Core.formatTimeMMSS(session.timeRemaining);
    $('hud-timer-text').textContent = formatted;
    $('hud-timer').classList.toggle('is-urgent', session.timeRemaining <= 20);
    if (activeScreen === 'checklist') $('chk-timer').textContent = formatted;

    const viewsLeft = Core.MAX_STP_VIEWS - session.stpViewsUsed;
    const viewsLeftEl = $('stp-views-left');
    if (viewsLeftEl) viewsLeftEl.textContent = `${viewsLeft} left`;

    const check = Core.canOpenManualStp(session);
    const viewBtn = $('btn-stp-view');
    const lockTag = $('stp-lock-tag');
    if (session.stpOpen) {
      viewBtn.classList.add('hidden', 'is-hidden-open');
      lockTag.classList.add('hidden');
    } else if (check.allowed) {
      viewBtn.disabled = false;
      viewBtn.classList.remove('hidden', 'is-hidden-open');
      lockTag.textContent = '';
      lockTag.classList.add('hidden');
    } else if (check.reason === 'locked') {
      viewBtn.disabled = true;
      viewBtn.classList.add('hidden', 'is-hidden-open');
      lockTag.textContent = `⏱ ${check.unlocksIn}s`;
      lockTag.classList.remove('hidden');
    } else {
      viewBtn.disabled = true;
      viewBtn.classList.add('hidden', 'is-hidden-open');
      lockTag.textContent = '';
      lockTag.classList.add('hidden');
    }

    const armedSize = session.activeCup && !session.activeCup.isContaminated ? session.activeCup.size : null;
    const armedUsedSize = session.activeCup && session.activeCup.isContaminated ? session.activeCup.size : null;
    const needNewGlass = !!(session.selectedJuiceId && !session.activeCup && !session.pendingDiscardCup);
    $('btn-new-10').classList.toggle('is-pulse', needNewGlass);
    $('btn-new-5').classList.toggle('is-pulse', needNewGlass);
    $('btn-new-10').classList.toggle('is-armed-green', armedSize === 10);
    $('btn-new-5').classList.toggle('is-armed-green', armedSize === 5);
    $('used-slot-10').classList.toggle('is-armed-green', armedUsedSize === 10);
    $('used-slot-5').classList.toggle('is-armed-green', armedUsedSize === 5);
  }

  function startGameLoop() {
    stopGameLoop();
    lastFrameMs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastFrameMs) / 1000));
      lastFrameMs = now;
      if (session) {
        const res = Core.tickGameplay(session, dt);
        if (session.stpOpen) updateStpModalTimer();
        if (res.stpClosed) closeStpFullscreenModalUi();

        const secInt = Math.ceil(session.timeRemaining);
        if (secInt !== lastSecondTick) {
          lastSecondTick = secInt;
          if (secInt <= 15 && secInt > 0 && (session.phase === 'playing' || session.phase === 'checklist')) {
            audio.playSfx('tick');
          }
          updateGameplayHud();
        }
        if (res.timeUp) {
          stopGameLoop();
          audio.playSfx('wrong');
          showOutcomePage(
            'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-3-time-up-bg.webp',
            'retry',
            () => startMixSession(activeTeamId)
          );
          return;
        }
      }
      gameRafId = requestAnimationFrame(tick);
    };
    gameRafId = requestAnimationFrame(tick);
  }

  function stopGameLoop() {
    if (gameRafId) {
      cancelAnimationFrame(gameRafId);
      gameRafId = null;
    }
  }

  // ==================== INTERACTIONS: JUICES, TAP-TO-POUR & DISCARD ====================
  function triggerPenaltyFeedback(panelImg, timeUp) {
    audio.playSfx('wrong');
    showPenaltyToast('-10 sec');
    updateGameplayHud();
    if (timeUp) {
      stopGameLoop();
      showOutcomePage(
        'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-3-time-up-bg.webp',
        'retry',
        () => startMixSession(activeTeamId)
      );
    } else {
      showPenaltyPopup(panelImg);
    }
  }

  function onJuiceTap(juiceId) {
    if (!session || session.phase !== 'playing') return;
    const res = Core.selectJuiceBeaker(session, juiceId);
    if (!res.ok) {
      if (res.error === 'wrong_juice') {
        triggerPenaltyFeedback(
          'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-1-incorrect-juice-panel.webp',
          res.timeUp
        );
      } else if (res.error === 'bad_practice') {
        triggerPenaltyFeedback(
          'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-6-used-glassware-not-placed-panel.webp',
          res.timeUp
        );
      }
      return;
    }
    updateJuiceShelfStates();
    updateGameplayHud();
    unlockAudio();
    audio.playSfx('clink');
  }

  function onPickMeasuringGlass(size, reuseUsed) {
    if (!session || session.phase !== 'playing') return;

    // 2nd tap on the glowing green 10ml/5ml beaker fills/animates straight into the main jar!
    if (session.activeCup && session.activeCup.size === size && !!session.activeCup.isContaminated === !!reuseUsed) {
      pourArmedCupIntoMainBeaker();
      return;
    }

    const res = Core.selectMeasuringGlass(session, size, { reuseUsed });
    if (!res.ok) {
      if (res.error === 'bad_practice') {
        triggerPenaltyFeedback(
          'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-6-used-glassware-not-placed-panel.webp',
          res.timeUp
        );
      } else if (res.error === 'no_juice') {
        unlockAudio();
        audio.playSfx('tap');
      }
      return;
    }
    hidePourDock();
    updateGameplayHud();
    unlockAudio();
    audio.playSfx('clink');
  }

  function pourArmedCupIntoMainBeaker() {
    if (!session || session.phase !== 'playing' || !session.activeCup) return;
    const cup = session.activeCup;
    const measureRes = Core.tapPourIntoCup(session, cup.size);
    if (!measureRes.ok) {
      session.activeCup = null;
      triggerPenaltyFeedback(
        'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-2-incorrect-measure-level-panel.webp',
        measureRes.timeUp
      );
      return;
    }

    const cupColor = cup.color;
    const cupSize = cup.size;
    const pourRes = Core.pourCupIntoMainBeaker(session);
    if (!pourRes.ok) return;

    hidePourDock();
    triggerBeakerPourAnimation(cupColor, cupSize);
    renderMainBeaker(true);
    updateJuiceShelfStates();
    renderPendingDiscard();
    updateGameplayHud();
    unlockAudio();
    audio.playSfx('pour');
    setTimeout(() => audio.stopPour(), 480);
  }

  function hidePourDock() {
    const dock = $('pour-dock');
    if (dock) dock.classList.add('hidden');
  }

  function onTapToPour() {
    unlockAudio();
    if (!session || !session.activeCup) return;
    pourArmedCupIntoMainBeaker();
  }

  function onMainBeakerTap() {
    unlockAudio();
    if (!session || session.phase !== 'playing') return;
    if (!session.activeCup) {
      audio.playSfx('tap');
      return;
    }
    pourArmedCupIntoMainBeaker();
  }

  function handlePlaceUsedGlass(slotSize) {
    if (!session || !session.pendingDiscardCup) return;
    const res = Core.placeUsedGlass(session, slotSize);
    if (!res.ok) {
      triggerPenaltyFeedback(
        'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-6-used-glassware-not-placed-panel.webp',
        res.timeUp
      );
      return;
    }
    audio.playSfx('clink');
    renderUsedSlots();
    renderPendingDiscard();
    updateGameplayHud();
  }

  function initPendingGlassDrag() {
    const btn = $('btn-pending-used');
    const ghost = $('drag-ghost');
    const slot10 = $('used-slot-10');
    const slot5 = $('used-slot-5');

    document.addEventListener('dragstart', (e) => e.preventDefault());

    btn.addEventListener('pointerdown', (e) => {
      if (!session || !session.pendingDiscardCup) return;
      unlockAudio();
      e.preventDefault();
      e.stopPropagation();
      btn.setPointerCapture(e.pointerId);
      btn.classList.add('is-dragging');
      const is10 = session.pendingDiscardCup.size === 10;
      ghost.src = assetUrl(
        is10
          ? 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-10-ml-glassware-used.webp'
          : 'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-5-ml-glassware-used.webp'
      );
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      ghost.classList.remove('hidden');
      dragState = { pointerId: e.pointerId };
    });

    btn.addEventListener('pointermove', (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      slot10.classList.toggle('drag-over', isPointInside(e.clientX, e.clientY, slot10.getBoundingClientRect(), 18));
      slot5.classList.toggle('drag-over', isPointInside(e.clientX, e.clientY, slot5.getBoundingClientRect(), 18));
    });

    const endDrag = (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      dragState = null;
      btn.classList.remove('is-dragging');
      ghost.classList.add('hidden');
      slot10.classList.remove('drag-over');
      slot5.classList.remove('drag-over');

      if (isPointInside(e.clientX, e.clientY, slot10.getBoundingClientRect(), 22)) {
        handlePlaceUsedGlass(10);
      } else if (isPointInside(e.clientX, e.clientY, slot5.getBoundingClientRect(), 22)) {
        handlePlaceUsedGlass(5);
      }
    };
    btn.addEventListener('pointerup', endDrag);
    btn.addEventListener('pointercancel', endDrag);

    let lastSlot10Ptr = 0;
    let lastSlot5Ptr = 0;
    const onSlot10Action = () => {
      if (session && session.pendingDiscardCup) handlePlaceUsedGlass(10);
      else if (session && session.used10mlCount > 0) onPickMeasuringGlass(10, true);
      unlockAudio();
    };
    const onSlot5Action = () => {
      if (session && session.pendingDiscardCup) handlePlaceUsedGlass(5);
      else if (session && session.used5mlCount > 0) onPickMeasuringGlass(5, true);
      unlockAudio();
    };
    slot10.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      lastSlot10Ptr = performance.now();
      onSlot10Action();
    });
    slot10.addEventListener('click', () => {
      if (performance.now() - lastSlot10Ptr < 450) return;
      onSlot10Action();
    });
    slot5.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      lastSlot5Ptr = performance.now();
      onSlot5Action();
    });
    slot5.addEventListener('click', () => {
      if (performance.now() - lastSlot5Ptr < 450) return;
      onSlot5Action();
    });
  }

  function isPointInside(x, y, rect, pad) {
    return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
  }

  // ==================== SUBMIT & PAGE 4-2 CHECKLIST ====================
  function onSubmitMix() {
    unlockAudio();
    if (!session || session.phase !== 'playing') return;
    const res = Core.submitMix(session);
    if (!res.ok) {
      if (res.error === 'bad_practice') {
        triggerPenaltyFeedback(
          'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-6-used-glassware-not-placed-panel.webp',
          res.timeUp
        );
      } else if (res.error === 'contamination') {
        stopGameLoop();
        audio.playSfx('alert');
        showOutcomePage(
          'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-5-cont-glassware-used-bg.webp',
          'retry',
          () => startMixSession(activeTeamId)
        );
      } else {
        audio.playSfx('wrong');
      }
      return;
    }

    audio.playSfx('success');
    openChecklistScreen();
  }

  function openChecklistScreen() {
    const team = Core.getTeamById(appState, activeTeamId);
    const items = Core.getTeamChecklistOptions(team);
    selectedChecklistIds.clear();

    const wrap = $('checklist-items');
    wrap.innerHTML = '';
    items.forEach((item) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'chk-row';
      row.setAttribute('data-stp-id', item.stpId);
      row.innerHTML = `<span class="chk-box"></span><span>${item.displayLabel}</span>`;
      row.addEventListener('click', () => {
        unlockAudio();
        audio.playSfx('tap');
        if (selectedChecklistIds.has(item.stpId)) {
          selectedChecklistIds.delete(item.stpId);
          row.classList.remove('is-checked');
          row.querySelector('.chk-box').textContent = '';
        } else if (selectedChecklistIds.size < 3) {
          selectedChecklistIds.add(item.stpId);
          row.classList.add('is-checked');
          row.querySelector('.chk-box').textContent = '✓';
        }
        $('chk-counter').textContent = `Selected: ${selectedChecklistIds.size} / 3`;
      });
      wrap.appendChild(row);
    });

    $('chk-counter').textContent = 'Selected: 0 / 3';
    $('chk-timer').textContent = Core.formatTimeMMSS(session.timeRemaining);
    showScreen('checklist');
  }

  function onPassChecklist() {
    unlockAudio();
    if (!session || session.phase !== 'checklist') return;
    const team = Core.getTeamById(appState, activeTeamId);
    const allOpts = Core.getTeamChecklistOptions(team);
    const res = Core.submitChecklist(session, Array.from(selectedChecklistIds), allOpts);
    stopGameLoop();

    if (!res.ok) {
      audio.playSfx('wrong');
      showOutcomePage(
        'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-4-wrong-checklist-bg.webp',
        'retry',
        () => startMixSession(activeTeamId)
      );
      return;
    }

    const turnRes = Core.recordTurnCompletion(appState, activeTeamId, appState.activeEmployeeId, res.completionSec, Date.now());
    persist();
    lastRankTeamId = activeTeamId;

    audio.playSfx('victory');
    fireConfetti(70);

    if (turnRes.teamCompleted) {
      showOutcomePage(
        'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-8-each-juice-complete-bg.webp',
        'next',
        () => {
          if (turnRes.starNewlyEarned) showScreen('star');
          else if (turnRes.starAlreadyEarned) showScreen('star-already');
          else openCrewRanking(activeTeamId);
        }
      );
    } else {
      showOutcomePage(
        'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-7-one-player-portion-complete-bg.webp',
        'next',
        () => openStatusScreen(activeTeamId)
      );
    }
  }

  // ==================== PAGE 7: CREW RANKING ====================
  function openCrewRanking(teamId) {
    const targetId = teamId || lastRankTeamId || activeTeamId;
    const ranking = Core.computeCrewRanking(appState, targetId);
    const plainNum = $('rank-plain-num');
    $('rank-badge-1st').classList.toggle('hidden', ranking.badge !== '1st');
    $('rank-badge-2nd').classList.toggle('hidden', ranking.badge !== '2nd');
    $('rank-badge-3rd').classList.toggle('hidden', ranking.badge !== '3rd');
    $('rank-badge-plain').classList.toggle('hidden', ranking.badge !== 'plain');

    if (ranking.badge === 'plain') {
      plainNum.textContent = `#${ranking.rank}`;
      plainNum.classList.remove('hidden');
    } else {
      plainNum.classList.add('hidden');
    }

    $('rank-avg-time').textContent = Core.formatTimeMMSS(ranking.avgSec);
    $('rank-improve-msg').textContent = ranking.rank === 1
      ? 'Top Crew! You hold the fastest average time!'
      : `Reduce average time by ${ranking.reduceBySec} sec${ranking.reduceBySec === 1 ? '' : 's'} to move to a higher ranking.`;

    showScreen('ranking');
  }

  // ==================== EMPLOYEE SWITCHER ====================
  function switchEmployee(empId) {
    appState.activeEmployeeId = empId;
    persist();
    populateEmployeeDropdown();
    $('modal-switch-emp').classList.add('hidden');
    showScreen('home');
  }

  function openSwitchModal() {
    const list = $('switch-list');
    list.innerHTML = '';
    const activeMixes = Core.getEmployeeMixes(appState, appState.activeEmployeeId);
    const currentTeam = activeMixes.find((m) => m.uiStatus === 'available');
    const teamMemberSet = new Set(currentTeam ? currentTeam.members : []);

    appState.employees.forEach((emp) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'switch-emp-btn' + (emp.id === appState.activeEmployeeId ? ' is-active' : '');
      const tag = emp.id === appState.activeEmployeeId
        ? 'Current'
        : (teamMemberSet.has(emp.id) ? 'Teammate' : emp.id);
      btn.innerHTML = `<span>${emp.name} (${emp.id})</span><span>${tag}</span>`;
      btn.addEventListener('click', () => {
        unlockAudio();
        audio.playSfx('tap');
        switchEmployee(emp.id);
      });
      list.appendChild(btn);
    });
    $('modal-switch-emp').classList.remove('hidden');
  }

  // ==================== WIRE EVENTS ====================
  function bindEvents() {
    $('btn-close').addEventListener('click', () => {
      unlockAudio();
      window.location.href = '../../index.html';
    });
    $('btn-fullscreen').addEventListener('click', toggleFullscreen);
    $('btn-mute').addEventListener('click', () => {
      unlockAudio();
      const muted = audio.setMuted(!audio.muted);
      $('btn-mute').textContent = muted ? '🔇' : '🔊';
    });

    // Page 1
    $('employee-select').addEventListener('change', (e) => {
      appState.activeEmployeeId = e.target.value;
      persist();
    });
    $('btn-title-next').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      if (!appState.demoSeenByEmployee[appState.activeEmployeeId]) openDemo(true);
      else showScreen('home');
    });

    // Page 2 Demo
    const demoPrevBtn = $('btn-demo-prev');
    if (demoPrevBtn) {
      demoPrevBtn.addEventListener('click', () => {
        unlockAudio();
        audio.playSfx('tap');
        if (demoIndex > 0) showDemoSlide(demoIndex - 1);
      });
    }
    $('btn-demo-skip').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      finishDemo();
    });
    $('btn-demo-next').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      if (demoIndex < Core.DEMO_SLIDES.length - 1) showDemoSlide(demoIndex + 1);
      else finishDemo();
    });

    // Page 3 Home (optional toolbar controls guarded safely)
    const switchBtn = $('btn-home-switch');
    if (switchBtn) switchBtn.addEventListener('click', () => { unlockAudio(); audio.playSfx('tap'); openSwitchModal(); });
    const switchCloseBtn = $('btn-switch-close');
    if (switchCloseBtn) switchCloseBtn.addEventListener('click', () => $('modal-switch-emp').classList.add('hidden'));
    const homeDemoBtn = $('btn-home-demo');
    if (homeDemoBtn) homeDemoBtn.addEventListener('click', () => { unlockAudio(); audio.playSfx('tap'); openDemo(false); });
    const homeRankBtn = $('btn-home-rank');
    if (homeRankBtn) homeRankBtn.addEventListener('click', () => { unlockAudio(); audio.playSfx('tap'); openCrewRanking(activeTeamId); });
    const homeResetBtn = $('btn-home-reset');
    if (homeResetBtn) homeResetBtn.addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      const nextSeed = Date.now();
      appState = Core.createInitialState(undefined, { seed: nextSeed, mode: 'random' });
      persist();
      populateEmployeeDropdown();
      renderHome();
    });
    $('btn-home-play').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      if (activeTeamId) startMixSession(activeTeamId);
    });

    // Page 4-1 Gameplay
    $('btn-stp-view').addEventListener('click', () => {
      unlockAudio();
      if (!session) return;
      const res = Core.openManualStp(session);
      if (res.ok) {
        audio.playSfx('shutter');
        openStpFullscreenModal();
      } else {
        audio.playSfx('tap');
      }
      updateGameplayHud();
    });

    let lastNew10Ptr = 0;
    let lastNew5Ptr = 0;
    $('btn-new-10').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      lastNew10Ptr = performance.now();
      onPickMeasuringGlass(10, false);
    });
    $('btn-new-10').addEventListener('click', () => {
      if (performance.now() - lastNew10Ptr < 450) return;
      onPickMeasuringGlass(10, false);
    });
    $('btn-new-5').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      lastNew5Ptr = performance.now();
      onPickMeasuringGlass(5, false);
    });
    $('btn-new-5').addEventListener('click', () => {
      if (performance.now() - lastNew5Ptr < 450) return;
      onPickMeasuringGlass(5, false);
    });
    $('btn-pour-cancel').addEventListener('click', () => {
      if (session) session.activeCup = null;
      hidePourDock();
      updateGameplayHud();
    });
    let lastMainBeakerPtr = 0;
    $('btn-pour-tap').addEventListener('click', onTapToPour);
    $('btn-pour-use').addEventListener('click', onMainBeakerTap);
    $('btn-main-beaker').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      lastMainBeakerPtr = performance.now();
      onMainBeakerTap();
    });
    $('btn-main-beaker').addEventListener('click', () => {
      if (performance.now() - lastMainBeakerPtr < 450) return;
      onMainBeakerTap();
    });
    $('btn-submit-mix').addEventListener('click', onSubmitMix);
    initPendingGlassDrag();

    // Page 4-2 Checklist
    $('btn-checklist-pass').addEventListener('click', onPassChecklist);

    // Page 5 Penalty & Outcomes
    $('btn-penalty-ok').addEventListener('click', () => { unlockAudio(); audio.playSfx('tap'); hidePenaltyPopup(); });
    $('btn-outcome-retry').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      const cb = outcomeCallback;
      outcomeCallback = null;
      if (cb) cb();
    });
    $('btn-outcome-next').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      const cb = outcomeCallback;
      outcomeCallback = null;
      if (cb) cb();
    });

    // Page 6 Status
    $('btn-status-play').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      if (activeTeamId) startMixSession(activeTeamId);
    });
    $('btn-status-back').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      showScreen('home');
    });

    // Page 7 Star & Ranking
    $('btn-star-continue').addEventListener('click', () => {
      unlockAudio();
      audio.playSfx('tap');
      openCrewRanking(lastRankTeamId);
    });
    $('btn-ranking-home').addEventListener('click', () => { unlockAudio(); audio.playSfx('tap'); showScreen('home'); });
    $('btn-already-home').addEventListener('click', () => { unlockAudio(); audio.playSfx('tap'); showScreen('home'); });

    const handleResize = () => {
      syncViewportHeight();
      fitCrewCardsEqual($('home-crew-row'));
      fitCrewCardsEqual($('status-crew-row'));
      fitJarLabels($('juice-shelf'));
      fitStpListText();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', () => {
      syncFullscreenBtn();
      setTimeout(handleResize, 60);
    });
    document.addEventListener('webkitfullscreenchange', () => {
      syncFullscreenBtn();
      setTimeout(handleResize, 60);
    });
  }

  // ==================== BOOT ====================
  syncViewportHeight();
  syncFullscreenBtn();
  populateEmployeeDropdown();
  bindEvents();
  runPreloader();
})();
