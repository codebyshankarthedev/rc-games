/**
 * Batch Guardian: Diamond Standard — 2D Crystal Meter, UV X-Ray Lens & Refinery UI Controller
 */
(function () {
  'use strict';

  const Core = window.AlcoaRushCore;
  const AudioMgr = new window.AlcoaRushAudio();

  const screens = {
    landing: document.getElementById('screen-landing'),
    briefing: document.getElementById('screen-briefing'),
    refinery: document.getElementById('screen-refinery'),
    game: document.getElementById('screen-game'),
    report: document.getElementById('screen-report')
  };

  const els = {
    globalActions: document.getElementById('global-actions'),
    btnRules: document.getElementById('btn-rules'),
    btnMute: document.getElementById('btn-mute'),
    btnBack: document.getElementById('btn-back'),
    rulesModal: document.getElementById('rules-modal'),
    btnCloseRules: document.getElementById('btn-close-rules'),

    homeBestScore: document.getElementById('home-best-score'),
    homeDiamonds: document.getElementById('home-diamonds'),
    homeStars: document.getElementById('home-stars'),
    preloaderBox: document.getElementById('preloader-box'),
    preloaderPct: document.getElementById('preloader-pct'),
    preloaderFill: document.getElementById('preloader-fill'),
    landingCtas: document.getElementById('landing-ctas'),
    btnLaunchRefinery: document.getElementById('btn-launch-refinery'),
    btnOpenBriefing: document.getElementById('btn-open-briefing'),

    btnBriefBack: document.getElementById('btn-brief-back'),
    btnBriefToRefinery: document.getElementById('btn-brief-to-refinery'),
    btnRefBriefing: document.getElementById('btn-ref-briefing'),
    btnRefHome: document.getElementById('btn-ref-home'),
    vaultSlots: document.getElementById('vault-slots'),
    debtBanner: document.getElementById('debt-banner'),
    shiftsGrid: document.getElementById('shifts-grid'),

    arenaWrap: document.getElementById('arena-wrap'),
    canvas: document.getElementById('crystal-canvas'),
    crystalStageName: document.getElementById('crystal-stage-name'),
    purityFill: document.getElementById('purity-fill'),
    bossBanner: document.getElementById('boss-banner'),
    feedbackToast: document.getElementById('feedback-toast'),

    hudShiftCode: document.getElementById('hud-shift-code'),
    hudTimer: document.getElementById('hud-timer'),
    hudCracks: document.getElementById('hud-cracks'),
    hudProgress: document.getElementById('hud-progress'),
    hudScore: document.getElementById('hud-score'),
    btnPause: document.getElementById('btn-pause'),
    pausePanel: document.getElementById('pause-panel'),
    pauseShiftLabel: document.getElementById('pause-shift-label'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartShift: document.getElementById('btn-restart-shift'),
    btnQuitRefinery: document.getElementById('btn-quit-refinery'),

    wsCard: document.getElementById('workstation-card'),
    xrayLens: document.getElementById('xray-lens'),
    wsCode: document.getElementById('ws-code'),
    wsModePill: document.getElementById('ws-mode-pill'),
    wsUnit: document.getElementById('ws-unit'),
    wsTitle: document.getElementById('ws-title'),
    xrayReadout: document.getElementById('xray-readout'),
    wsOperator: document.getElementById('ws-operator'),
    wsTimeInfo: document.getElementById('ws-timeInfo'),
    wsObservation: document.getElementById('ws-observation'),
    wsSignStatus: document.getElementById('ws-signStatus'),
    zoneEls: {
      operator: document.getElementById('zone-operator'),
      timeInfo: document.getElementById('zone-timeInfo'),
      observation: document.getElementById('zone-observation'),
      signStatus: document.getElementById('zone-signStatus')
    },

    btnLeftChoice: document.getElementById('btn-left-choice'),
    leftChoiceTag: document.getElementById('left-choice-tag'),
    leftChoiceLabel: document.getElementById('left-choice-label'),
    btnRightChoice: document.getElementById('btn-right-choice'),
    rightChoiceTag: document.getElementById('right-choice-tag'),
    rightChoiceLabel: document.getElementById('right-choice-label'),
    btnXraySweep: document.getElementById('btn-xray-sweep'),
    btnBiometric: document.getElementById('btn-biometric'),
    biometricCount: document.getElementById('biometric-count'),

    repActBadge: document.getElementById('rep-act-badge'),
    repGemIcon: document.getElementById('rep-gem-icon'),
    repGemTitle: document.getElementById('rep-gem-title'),
    repGemGrade: document.getElementById('rep-gem-grade'),
    repStars: document.getElementById('rep-stars'),
    repPurity: document.getElementById('rep-purity'),
    repScore: document.getElementById('rep-score'),
    repFixes: document.getElementById('rep-fixes'),
    repCoal: document.getElementById('rep-coal'),
    auditList: document.getElementById('audit-list'),
    btnRepNext: document.getElementById('btn-rep-next'),
    btnRepRetry: document.getElementById('btn-rep-retry'),
    btnRepRefinery: document.getElementById('btn-rep-refinery')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let session = null;
  let paused = false;
  let locked = false;
  let rafId = 0;
  let lastTs = 0;
  let toastTimeout = 0;
  let advanceTimeout = 0;

  // 2D Crystal Canvas & Juice FX State
  const ctx = els.canvas ? els.canvas.getContext('2d') : null;
  let canvasW = 640;
  let canvasH = 420;
  let crystalAngle = 0;
  let inspectorX = 0.12;
  let inspectorDir = 1;
  const beams = [];
  const sparkles = [];
  const popups = [];
  let flashColor = null;
  let flashAlpha = 0;

  AudioMgr.setMuted(!!saveData.muted);
  updateMuteUi();

  function updateMuteUi() {
    els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  }

  function refreshHomeStats() {
    const stars = Object.values(saveData.starsByShift || {}).reduce((acc, s) => acc + (s || 0), 0);
    els.homeBestScore.textContent = (saveData.bestScore || 0).toLocaleString();
    els.homeDiamonds.textContent = `${saveData.diamondsForged || 0} 💎`;
    els.homeStars.textContent = `${stars} / 18 ★`;
  }

  function showScreen(name) {
    activeScreen = name;
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle('active', k === name);
    });
    els.globalActions.classList.toggle('in-game', name === 'game');
    if (name === 'game') {
      AudioMgr.playBgm('game');
      requestAnimationFrame(resizeCanvas);
    } else {
      AudioMgr.playBgm('menu');
    }
    if (name === 'landing') refreshHomeStats();
    if (name === 'refinery') renderRefineryHub();
  }

  function runPreloader() {
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const finishOne = () => {
      done += 1;
      const pct = Math.min(100, Math.round((done / imgs.length) * 100));
      els.preloaderPct.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (done >= imgs.length) {
        els.preloaderBox.classList.add('hidden');
        els.landingCtas.classList.remove('hidden');
      }
    };
    imgs.forEach((rel) => {
      const img = new Image();
      let settled = false;
      const doneCb = () => { if (!settled) { settled = true; finishOne(); } };
      const t = setTimeout(doneCb, 1800);
      img.onload = () => { clearTimeout(t); doneCb(); };
      img.onerror = () => { clearTimeout(t); doneCb(); };
      img.src = '../../' + rel;
    });
  }

  function renderRefineryHub() {
    // Facility Gem Display Case
    els.vaultSlots.innerHTML = '';
    Core.REFINERY_SHIFTS.forEach((sh) => {
      const cardKey = saveData.gemCardsByShift && saveData.gemCardsByShift[sh.id];
      const gem = cardKey ? Core.GEM_CARDS[cardKey] : null;
      const chip = document.createElement('span');
      chip.className = 'vault-slot';
      chip.textContent = gem ? `${sh.code}: ${gem.icon} ${gem.title}` : `${sh.code}: 🔒 Empty`;
      els.vaultSlots.appendChild(chip);
    });

    els.debtBanner.classList.toggle('hidden', !(saveData.coalDebt && saveData.coalDebt.length > 0));

    els.shiftsGrid.innerHTML = '';
    const unlocked = saveData.unlockedShift || 1;
    Core.REFINERY_SHIFTS.forEach((sh) => {
      const isLocked = sh.id > unlocked;
      const stars = (saveData.starsByShift && saveData.starsByShift[sh.id]) || 0;
      const cardKey = saveData.gemCardsByShift && saveData.gemCardsByShift[sh.id];
      const gem = cardKey ? Core.GEM_CARDS[cardKey] : null;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'shift-card';
      card.disabled = isLocked;
      card.innerHTML = `
        <div class="shift-top">
          <span class="shift-code">${sh.code}</span>
          <span class="shift-act">${sh.actTitle.split(':')[0]}</span>
        </div>
        <h3>${sh.name}</h3>
        <p>${sh.desc}</p>
        <div class="shift-foot">
          <span>Target: ${sh.targetStage}</span>
          <span>${isLocked ? '🔒 Locked' : (gem ? `${gem.icon} ${'★'.repeat(stars)}` : `${sh.count} Stations`)}</span>
        </div>
      `;
      card.addEventListener('click', () => startShift(sh.id));
      els.shiftsGrid.appendChild(card);
    });
  }

  function showToast(msg, kind) {
    clearTimeout(toastTimeout);
    els.feedbackToast.textContent = msg;
    els.feedbackToast.className = `feedback-toast is-${kind || 'info'}`;
    toastTimeout = setTimeout(() => els.feedbackToast.classList.add('hidden'), 2600);
  }

  function updateHud() {
    if (!session) return;
    const stage = Core.getCrystalStage(session.purity, session.shattered);
    els.hudShiftCode.textContent = session.code;
    els.hudTimer.textContent = `${session.timeLeft.toFixed(1)}s`;
    els.hudTimer.classList.toggle('is-urgent', session.timeLeft <= 12);
    els.hudCracks.textContent = session.shattered ? '🪨 483!' : `💎 ${session.cracks}/${session.maxCracks} Cracks`;
    els.hudProgress.textContent = `Station ${Math.min(session.currentIndex + 1, session.workstations.length)} / ${session.workstations.length}`;
    els.hudScore.textContent = `${session.purity}% · ${session.score}`;

    els.crystalStageName.textContent = stage.stage === 'SHATTERED'
      ? stage.name
      : `Stage ${stage.stage} · ${stage.name} (${session.purity}%)`;
    els.purityFill.style.width = `${Math.max(4, session.purity)}%`;

    els.biometricCount.textContent = String(session.biometricBoosters);
    els.btnBiometric.disabled = session.biometricBoosters <= 0 || locked;
  }

  function renderWorkstation() {
    if (!session) return;
    const ws = Core.getCurrentWorkstation(session);
    if (!ws) return;

    locked = false;
    els.wsCard.className = `workstation-card${ws.isDebtCallback ? ' is-debt' : ''}`;
    els.wsCode.textContent = ws.docCode;
    els.wsModePill.textContent = ws.isDebtCallback
      ? 'PAI DEBT AUDIT!'
      : (ws.mode === 'audit' ? 'UV X-RAY AUDIT' : 'CLEANROOM DECISION');
    els.wsUnit.textContent = ws.unitOp;
    els.wsTitle.textContent = ws.title;

    els.wsOperator.textContent = ws.fields.operator;
    els.wsTimeInfo.textContent = ws.fields.timeInfo;
    els.wsObservation.textContent = ws.fields.observation;
    els.wsSignStatus.textContent = ws.fields.signStatus;

    Object.keys(els.zoneEls).forEach((k) => {
      els.zoneEls[k].classList.remove('xray-clean-hit', 'xray-flaw-hit');
    });

    els.xrayReadout.className = 'xray-readout';
    els.xrayReadout.innerHTML = '🔦 Drag the glowing <strong>UV Lens</strong> over fields (or tap X-Ray) to refract light';
    els.xrayLens.style.left = '';
    els.xrayLens.style.right = '12px';
    els.xrayLens.style.top = '46px';

    if (ws.bossPopup && session.bossPressure) {
      els.bossBanner.textContent = ws.bossPopup;
      els.bossBanner.classList.remove('hidden');
      AudioMgr.playSfx('boss');
    } else {
      els.bossBanner.classList.add('hidden');
    }

    if (ws.mode === 'dilemma') {
      els.leftChoiceTag.textContent = `${ws.coalChoice.shortTag} (+${ws.coalChoice.timerBonus}s)`;
      els.leftChoiceLabel.textContent = ws.coalChoice.label;
      els.rightChoiceTag.textContent = ws.diamondChoice.shortTag;
      els.rightChoiceLabel.textContent = ws.diamondChoice.label;
    } else {
      els.leftChoiceTag.textContent = 'QUARANTINE 483 RISK';
      els.leftChoiceLabel.textContent = 'Flag Violation & Hold Lot';
      els.rightChoiceTag.textContent = 'DIAMOND EXPORT PASS';
      els.rightChoiceLabel.textContent = 'Verify Clean ALCOA+ Release';
    }

    updateHud();
  }

  function revealXrayResult() {
    if (!session || locked) return;
    const ws = Core.getCurrentWorkstation(session);
    if (!ws) return;
    if (!session.xrayUsedOnCurrent) {
      session.xrayUsedOnCurrent = true;
      AudioMgr.playSfx('xray');
    }

    const zoneEl = els.zoneEls[ws.xrayZone];
    if (ws.xrayClean) {
      if (zoneEl) zoneEl.classList.add('xray-clean-hit');
      els.xrayReadout.className = 'xray-readout is-clean';
      els.xrayReadout.textContent = `💎 ${ws.xrayNote}`;
    } else {
      if (zoneEl) zoneEl.classList.add('xray-flaw-hit');
      els.xrayReadout.className = 'xray-readout is-flaw';
      els.xrayReadout.textContent = `🪨 ${ws.xrayNote}`;
    }
  }

  function triggerLightBeam(isDiamond) {
    const startX = canvasW * 0.5;
    const startY = canvasH * 0.68;
    const endX = canvasW * 0.5;
    const endY = canvasH * 0.25;
    beams.push({ startX, startY, endX, endY, progress: 0, color: isDiamond ? '#38bdf8' : '#ef4444' });

    const count = isDiamond ? 22 : 18;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 70 + Math.random() * 140;
      sparkles.push({
        x: endX,
        y: endY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.75,
        color: isDiamond ? (i % 2 === 0 ? '#7dd3fc' : '#fef08a') : '#fb7185',
        r: 2.5 + Math.random() * 3.5
      });
    }
  }

  function addPopup(text, color) {
    popups.push({ x: canvasW * 0.5, y: canvasH * 0.34, text, color, life: 1.0 });
  }

  function handleLeftButton() {
    if (!session || paused || locked) return;
    const ws = Core.getCurrentWorkstation(session);
    if (!ws) return;
    locked = true;

    if (ws.mode === 'dilemma') {
      const res = Core.resolveDilemma(session, 'coal');
      AudioMgr.playSfx(res.shattered ? 'shatter' : 'coal');
      flashColor = '239, 68, 68';
      flashAlpha = 0.52;
      triggerLightBeam(false);
      addPopup(res.shattered ? '483 SHATTER!' : '+TIME / COAL CRACK!', '#fb7185');
      showToast(res.feedback, 'bad');
    } else {
      const res = Core.resolveAuditCheck(session, 'quarantine');
      if (res.correct) {
        AudioMgr.playSfx('chime');
        AudioMgr.playSfx('beam');
        flashColor = '56, 189, 248';
        flashAlpha = 0.32;
        triggerLightBeam(true);
        addPopup(`+${res.points} FLAW CAUGHT!`, '#7dd3fc');
        showToast(res.feedback, 'good');
      } else {
        AudioMgr.playSfx(res.shattered ? 'shatter' : 'coal');
        flashColor = '239, 68, 68';
        flashAlpha = 0.48;
        triggerLightBeam(false);
        addPopup('FALSE HOLD · CRACK!', '#fb7185');
        showToast(res.feedback, 'bad');
      }
    }

    updateHud();
    clearTimeout(advanceTimeout);
    advanceTimeout = setTimeout(() => {
      const adv = Core.advanceStation(session);
      if (adv.finished) showReport(adv.gemCard);
      else renderWorkstation();
    }, 950);
  }

  function handleRightButton() {
    if (!session || paused || locked) return;
    const ws = Core.getCurrentWorkstation(session);
    if (!ws) return;
    locked = true;

    if (ws.mode === 'dilemma') {
      const res = Core.resolveDilemma(session, 'diamond');
      AudioMgr.playSfx('chime');
      AudioMgr.playSfx('beam');
      flashColor = '56, 189, 248';
      flashAlpha = 0.35;
      triggerLightBeam(true);
      els.wsTitle.textContent = `✓ ${res.fixConfirmText}`;
      addPopup(`💎 +${res.purity - (res.purity > 20 ? 0 : 0)}% PURE`, '#e0f2fe');
      showToast(res.feedback, 'good');
    } else {
      const res = Core.resolveAuditCheck(session, 'pass');
      if (res.correct) {
        AudioMgr.playSfx('chime');
        AudioMgr.playSfx('beam');
        flashColor = '16, 185, 129';
        flashAlpha = 0.32;
        triggerLightBeam(true);
        addPopup(`+${res.points} CLEAN RELEASE!`, '#a7f3d0');
        showToast(res.feedback, 'good');
      } else {
        AudioMgr.playSfx(res.shattered ? 'shatter' : 'coal');
        flashColor = '239, 68, 68';
        flashAlpha = 0.6;
        triggerLightBeam(false);
        addPopup(res.shattered ? '483 SHATTERED!' : 'MISSED 483 FLAW!', '#fb7185');
        showToast(res.feedback, 'bad');
      }
    }

    updateHud();
    clearTimeout(advanceTimeout);
    advanceTimeout = setTimeout(() => {
      const adv = Core.advanceStation(session);
      if (adv.finished) showReport(adv.gemCard);
      else renderWorkstation();
    }, 950);
  }

  function handleBiometric() {
    if (!session || paused || locked) return;
    const out = Core.useBiometricBooster(session);
    if (!out.valid) return;
    locked = true;
    AudioMgr.playSfx('chime');
    AudioMgr.playSfx('beam');
    triggerLightBeam(true);
    addPopup('🔐 BIOMETRIC LOCK!', '#fde047');
    showToast(`Biometric Auto-Seal: ${out.res.feedback}`, 'good');
    updateHud();
    clearTimeout(advanceTimeout);
    advanceTimeout = setTimeout(() => {
      const adv = Core.advanceStation(session);
      if (adv.finished) showReport(adv.gemCard);
      else renderWorkstation();
    }, 900);
  }

  function startShift(shiftId) {
    clearTimeout(toastTimeout);
    clearTimeout(advanceTimeout);
    paused = false;
    els.pausePanel.classList.add('hidden');
    session = Core.createRefinerySession({ shiftId, coalDebt: saveData.coalDebt });
    els.pauseShiftLabel.textContent = `${session.actTitle} — ${session.name}`;
    showScreen('game');
    renderWorkstation();
    startLoop();
  }

  function showReport(gemCard) {
    cancelAnimationFrame(rafId);
    rafId = 0;
    const won = session.status === 'won';
    const card = gemCard || Core.evaluateGemCard(session);
    AudioMgr.playSfx(won ? 'clear' : 'gameover');

    saveData = Core.recordShiftOutcome(saveData, session);
    Core.saveGameData(window.localStorage, saveData);

    els.repActBadge.textContent = `${session.actTitle.split(':')[0].toUpperCase()} · ${session.code}`;
    els.repGemIcon.textContent = card.icon;
    els.repGemTitle.textContent = card.title;
    els.repGemGrade.textContent = card.grade;
    els.repStars.textContent = `${'★'.repeat(card.stars)}${'☆'.repeat(3 - card.stars)}`;
    els.repPurity.textContent = session.shattered ? 'SHATTERED' : `${session.purity}%`;
    els.repScore.textContent = session.score.toLocaleString();
    els.repFixes.textContent = String(session.diamondFixesCount);
    els.repCoal.textContent = String(session.coalShortcutsCount + session.missedBreachesCount);

    const hasNext = won && session.shiftId < Core.REFINERY_SHIFTS.length;
    els.btnRepNext.classList.toggle('hidden', !hasNext);

    els.auditList.innerHTML = '';
    session.history.forEach((h) => {
      const row = document.createElement('div');
      row.className = `audit-row is-${h.kind}`;
      row.innerHTML = `<span><strong>${h.docCode}</strong> · ${h.title}</span><span>${h.summary}</span>`;
      els.auditList.appendChild(row);
    });

    showScreen('report');
  }

  function resizeCanvas() {
    if (!els.arenaWrap || !els.canvas) return;
    const rect = els.arenaWrap.getBoundingClientRect();
    canvasW = Math.max(320, Math.round(rect.width));
    canvasH = Math.max(240, Math.round(rect.height));
    els.canvas.width = canvasW;
    els.canvas.height = canvasH;
  }

  // Draw Morphing 2D Carbon Chunk -> Graphite -> Cut Prism -> Export Diamond (or Cracked Slag)
  function drawCrystal(dt) {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasW, canvasH);
    crystalAngle += dt * 0.9;

    const cx = canvasW * 0.5;
    const cy = Math.min(canvasH * 0.25, 118);
    const radius = Math.min(44, canvasH * 0.11);
    const stageInfo = session ? Core.getCrystalStage(session.purity, session.shattered) : Core.CRYSTAL_STAGES[0];
    const cracks = session ? session.cracks : 0;

    // Aura glow around crystal
    const glowR = radius * 1.95;
    const g = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, glowR);
    if (stageInfo.stage === 'SHATTERED') {
      g.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
      g.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else if (stageInfo.stage === 3) {
      g.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
      g.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else if (stageInfo.stage === 2) {
      g.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else {
      g.addColorStop(0, 'rgba(148, 163, 184, 0.22)');
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    const pulse = 1 + Math.sin(crystalAngle * 2) * 0.04;
    ctx.scale(pulse, pulse);

    if (stageInfo.stage === 0 || stageInfo.stage === 'SHATTERED') {
      // Jagged Raw Coal / Black Slag Chunk
      ctx.beginPath();
      const pts = [[-0.9, -0.3], [-0.35, -0.95], [0.55, -0.82], [0.95, -0.15], [0.75, 0.75], [-0.15, 0.95], [-0.85, 0.55]];
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px * radius, py * radius);
        else ctx.lineTo(px * radius, py * radius);
      });
      ctx.closePath();
      ctx.fillStyle = stageInfo.stage === 'SHATTERED' ? '#18181b' : '#1e293b';
      ctx.fill();
      ctx.strokeStyle = stageInfo.stage === 'SHATTERED' ? '#ef4444' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (stageInfo.stage === 1) {
      // Stage 1: Layered Metallic Compressed Graphite Hexagon
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const x = Math.cos(a) * radius;
        const y = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-radius * 0.65, -radius * 0.2);
      ctx.lineTo(radius * 0.65, -radius * 0.2);
      ctx.moveTo(-radius * 0.7, radius * 0.22);
      ctx.lineTo(radius * 0.7, radius * 0.22);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      // Stage 2 (Cut Prism) & Stage 3 (Export-Grade Diamond)
      const w = radius * 1.05;
      const h = radius * 1.05;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.92);
      ctx.lineTo(w * 0.95, -h * 0.22);
      ctx.lineTo(0, h);
      ctx.lineTo(-w * 0.95, -h * 0.22);
      ctx.closePath();
      const dGrad = ctx.createLinearGradient(-w, -h, w, h);
      if (stageInfo.stage === 3) {
        dGrad.addColorStop(0, '#f0f9ff');
        dGrad.addColorStop(0.5, '#38bdf8');
        dGrad.addColorStop(1, '#1d4ed8');
      } else {
        dGrad.addColorStop(0, '#7dd3fc');
        dGrad.addColorStop(1, '#0369a1');
      }
      ctx.fillStyle = dGrad;
      ctx.fill();
      ctx.strokeStyle = stageInfo.stage === 3 ? '#fef08a' : '#bae6fd';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Internal Diamond Facet Lines
      ctx.beginPath();
      ctx.moveTo(-w * 0.95, -h * 0.22);
      ctx.lineTo(w * 0.95, -h * 0.22);
      ctx.moveTo(0, -h * 0.92);
      ctx.lineTo(w * 0.42, -h * 0.22);
      ctx.lineTo(0, h);
      ctx.moveTo(0, -h * 0.92);
      ctx.lineTo(-w * 0.42, -h * 0.22);
      ctx.lineTo(0, h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Draw Carbon Fracture Cracks on Crystal if Cracks > 0
    if (cracks > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.45, -radius * 0.4);
      ctx.lineTo(-radius * 0.05, 0);
      ctx.lineTo(radius * 0.48, radius * 0.35);
      if (cracks >= 2) {
        ctx.moveTo(radius * 0.3, -radius * 0.45);
        ctx.lineTo(-radius * 0.2, radius * 0.42);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Act III FDA Investigator Floor Walker beneath crystal
    if (session && session.fdaWalk) {
      if (!paused) {
        inspectorX += inspectorDir * dt * 0.14;
        if (inspectorX > 0.86) { inspectorX = 0.86; inspectorDir = -1; }
        if (inspectorX < 0.14) { inspectorX = 0.14; inspectorDir = 1; }
      }
      const ix = canvasW * inspectorX;
      const iy = cy + radius + 24;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.fillRect(canvasW * 0.12, iy - 6, canvasW * 0.76, 12);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🕵️ US-FDA PAI AUDITOR', ix, iy + 4);
    }

    // Light Beams Shooting From Workstation Into Crystal
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      b.progress += dt * 3.8;
      if (b.progress >= 1) { beams.splice(i, 1); continue; }
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = 1 - b.progress;
      ctx.lineWidth = 6 * (1 - b.progress * 0.5);
      ctx.beginPath();
      ctx.moveTo(b.startX, b.startY);
      ctx.lineTo(b.endX, b.endY);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) { sparkles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, sp.life);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.y -= 42 * dt;
      p.life -= dt;
      if (p.life <= 0) { popups.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.font = '900 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    if (flashAlpha > 0 && flashColor) {
      ctx.fillStyle = `rgba(${flashColor}, ${flashAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
      flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    }
  }

  function tickLoop(ts) {
    if (activeScreen !== 'game' || !session) { rafId = 0; return; }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (!paused && session.status === 'playing' && !locked) {
      const tEv = Core.tickShiftTimer(session, dt);
      updateHud();
      if (tEv.expired) {
        locked = true;
        AudioMgr.playSfx('shatter');
        flashColor = '239, 68, 68';
        flashAlpha = 0.65;
        showToast('TIME EXPIRED! Batch deadline missed -> Black Coal 483!', 'bad');
        advanceTimeout = setTimeout(() => showReport(Core.GEM_CARDS.BLACK_COAL_483), 1050);
      }
    }

    drawCrystal(dt);
    rafId = requestAnimationFrame(tickLoop);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(tickLoop);
  }

  // Draggable UV X-Ray Light Test
  let draggingLens = null;
  els.xrayLens.addEventListener('pointerdown', (e) => {
    if (!session || paused || locked) return;
    draggingLens = { id: e.pointerId };
    els.xrayLens.classList.add('is-active');
    try { els.xrayLens.setPointerCapture(e.pointerId); } catch (err) {}
    revealXrayResult();
  });

  els.xrayLens.addEventListener('pointermove', (e) => {
    if (!draggingLens || e.pointerId !== draggingLens.id) return;
    const cardRect = els.wsCard.getBoundingClientRect();
    const x = Math.max(4, Math.min(cardRect.width - 60, e.clientX - cardRect.left - 28));
    const y = Math.max(24, Math.min(cardRect.height - 60, e.clientY - cardRect.top - 28));
    els.xrayLens.style.right = 'auto';
    els.xrayLens.style.left = `${x}px`;
    els.xrayLens.style.top = `${y}px`;
  });

  function stopLens(e) {
    if (!draggingLens || e.pointerId !== draggingLens.id) return;
    draggingLens = null;
    els.xrayLens.classList.remove('is-active');
  }
  els.xrayLens.addEventListener('pointerup', stopLens);
  els.xrayLens.addEventListener('pointercancel', stopLens);

  // Wiring Buttons & Keyboard
  els.btnLeftChoice.addEventListener('click', handleLeftButton);
  els.btnRightChoice.addEventListener('click', handleRightButton);
  els.btnXraySweep.addEventListener('click', revealXrayResult);
  els.btnBiometric.addEventListener('click', handleBiometric);

  els.btnLaunchRefinery.addEventListener('click', () => showScreen('refinery'));
  els.btnOpenBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnBriefBack.addEventListener('click', () => showScreen('landing'));
  els.btnBriefToRefinery.addEventListener('click', () => showScreen('refinery'));
  els.btnRefBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnRefHome.addEventListener('click', () => showScreen('landing'));

  els.btnPause.addEventListener('click', () => {
    paused = !paused;
    els.pausePanel.classList.toggle('hidden', !paused);
  });
  els.btnResume.addEventListener('click', () => { paused = false; els.pausePanel.classList.add('hidden'); });
  els.btnRestartShift.addEventListener('click', () => { if (session) startShift(session.shiftId); });
  els.btnQuitRefinery.addEventListener('click', () => { cancelAnimationFrame(rafId); showScreen('refinery'); });

  els.btnRepNext.addEventListener('click', () => { if (session && session.shiftId < Core.REFINERY_SHIFTS.length) startShift(session.shiftId + 1); });
  els.btnRepRetry.addEventListener('click', () => { if (session) startShift(session.shiftId); });
  els.btnRepRefinery.addEventListener('click', () => showScreen('refinery'));

  els.btnRules.addEventListener('click', () => els.rulesModal.classList.remove('hidden'));
  els.btnCloseRules.addEventListener('click', () => els.rulesModal.classList.add('hidden'));
  els.btnMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteUi();
  });
  els.btnBack.addEventListener('click', () => {
    if (activeScreen === 'game' || activeScreen === 'report') { cancelAnimationFrame(rafId); showScreen('refinery'); }
    else if (activeScreen === 'refinery' || activeScreen === 'briefing') showScreen('landing');
    else window.location.href = '../../index.html';
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') { els.btnMute.click(); return; }
    if (k === 'escape') {
      if (!els.rulesModal.classList.contains('hidden')) els.rulesModal.classList.add('hidden');
      else els.btnBack.click();
      return;
    }
    if (activeScreen !== 'game' || !session) return;
    if (k === 'p') { els.btnPause.click(); return; }
    if (paused) return;
    if (e.key === 'ArrowLeft' || k === 'a' || k === '1') handleLeftButton();
    else if (e.key === 'ArrowRight' || k === 'd' || k === '2') handleRightButton();
    else if (k === 'x') revealXrayResult();
    else if (k === 'b') handleBiometric();
  });

  window.addEventListener('resize', resizeCanvas);
  refreshHomeStats();
  runPreloader();
})();
