/**
 * ALCOA+ Audit Rush — 2D Conveyor Renderer, Touch Swipe & Game Controller
 */
(function () {
  'use strict';

  const Core = window.AlcoaRushCore;
  const AudioMgr = new window.AlcoaRushAudio();

  const screens = {
    landing: document.getElementById('screen-landing'),
    briefing: document.getElementById('screen-briefing'),
    shifts: document.getElementById('screen-shifts'),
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
    homeTotalStars: document.getElementById('home-total-stars'),
    homeCatches: document.getElementById('home-catches'),
    preloaderBox: document.getElementById('preloader-box'),
    preloaderPct: document.getElementById('preloader-pct'),
    preloaderFill: document.getElementById('preloader-fill'),
    landingCtas: document.getElementById('landing-ctas'),
    btnLaunchShifts: document.getElementById('btn-launch-shifts'),
    btnOpenBriefing: document.getElementById('btn-open-briefing'),

    btnBriefBack: document.getElementById('btn-brief-back'),
    btnBriefToShifts: document.getElementById('btn-brief-to-shifts'),
    btnShiftsBriefing: document.getElementById('btn-shifts-briefing'),
    btnShiftsHome: document.getElementById('btn-shifts-home'),
    shiftsGrid: document.getElementById('shifts-grid'),

    arenaWrap: document.getElementById('arena-wrap'),
    canvas: document.getElementById('lab-canvas'),
    feedbackToast: document.getElementById('feedback-toast'),
    hudShiftCode: document.getElementById('hud-shift-code'),
    hudShields: document.getElementById('hud-shields'),
    hudProgress: document.getElementById('hud-progress'),
    hudSurge: document.getElementById('hud-surge'),
    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    btnPause: document.getElementById('btn-pause'),
    pausePanel: document.getElementById('pause-panel'),
    pauseShiftLabel: document.getElementById('pause-shift-label'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartShift: document.getElementById('btn-restart-shift'),
    btnQuitShifts: document.getElementById('btn-quit-shifts'),

    recordCard: document.getElementById('record-card'),
    tintApprove: document.getElementById('tint-approve'),
    tintReject: document.getElementById('tint-reject'),
    stampOverlay: document.getElementById('stamp-overlay'),
    recCode: document.getElementById('rec-code'),
    recUnit: document.getElementById('rec-unit'),
    recTitle: document.getElementById('rec-title'),
    recClueBox: document.getElementById('rec-clue-box'),
    valOperator: document.getElementById('val-operator'),
    valTimeInfo: document.getElementById('val-timeInfo'),
    valObservation: document.getElementById('val-observation'),
    valSignStatus: document.getElementById('val-signStatus'),
    fieldEls: {
      operator: document.getElementById('field-operator'),
      timeInfo: document.getElementById('field-timeInfo'),
      observation: document.getElementById('field-observation'),
      signStatus: document.getElementById('field-signStatus')
    },
    beltBarFill: document.getElementById('belt-bar-fill'),

    decisionDeck: document.getElementById('decision-deck'),
    btnQuarantine: document.getElementById('btn-quarantine'),
    btnApprove: document.getElementById('btn-approve'),
    btnFreeze: document.getElementById('btn-freeze'),
    btnScan: document.getElementById('btn-scan'),
    countFreeze: document.getElementById('count-freeze'),
    countScan: document.getElementById('count-scan'),
    powerFill: document.getElementById('power-fill'),

    capaDeck: document.getElementById('capa-deck'),
    capaTimerFill: document.getElementById('capa-timer-fill'),
    capaOptions: document.getElementById('capa-options'),

    repBadge: document.getElementById('rep-badge'),
    repTitle: document.getElementById('rep-title'),
    repStars: document.getElementById('rep-stars'),
    repScore: document.getElementById('rep-score'),
    repCaught: document.getElementById('rep-caught'),
    repCapa: document.getElementById('rep-capa'),
    repMistakes: document.getElementById('rep-mistakes'),
    auditList: document.getElementById('audit-list'),
    btnRepNext: document.getElementById('btn-rep-next'),
    btnRepRetry: document.getElementById('btn-rep-retry'),
    btnRepShifts: document.getElementById('btn-rep-shifts')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let session = null;
  let paused = false;
  let cardLocked = false;
  let rafId = 0;
  let lastTs = 0;
  let toastTimeout = 0;
  let nextRecordTimeout = 0;

  // 2D Canvas visuals
  const ctx = els.canvas ? els.canvas.getContext('2d') : null;
  let canvasW = 640;
  let canvasH = 420;
  let beltOffset = 0;
  let scanLineY = 0;
  const particles = [];
  const floatTexts = [];
  let flashRedAlpha = 0;

  AudioMgr.setMuted(!!saveData.muted);
  updateMuteUi();

  function updateMuteUi() {
    els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  }

  function refreshHomeStats() {
    const totalStars = Object.values(saveData.starsByShift || {}).reduce((acc, s) => acc + (s || 0), 0);
    els.homeBestScore.textContent = (saveData.bestScore || 0).toLocaleString();
    els.homeTotalStars.textContent = `${totalStars} / 18 ★`;
    els.homeCatches.textContent = String(saveData.totalAuditCatches || 0);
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
    if (name === 'shifts') renderShiftsHub();
  }

  function resolveUrl(rel) {
    return '../../' + rel;
  }

  function runPreloader() {
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const total = imgs.length;

    const finishOne = () => {
      done += 1;
      const pct = Math.min(100, Math.round((done / total) * 100));
      els.preloaderPct.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (done >= total) {
        els.preloaderBox.classList.add('hidden');
        els.landingCtas.classList.remove('hidden');
      }
    };

    imgs.forEach((rel) => {
      const img = new Image();
      let settled = false;
      const doneCb = () => {
        if (settled) return;
        settled = true;
        finishOne();
      };
      const t = setTimeout(doneCb, 1800);
      img.onload = () => { clearTimeout(t); doneCb(); };
      img.onerror = () => { clearTimeout(t); doneCb(); };
      img.src = resolveUrl(rel);
    });
  }

  function renderShiftsHub() {
    els.shiftsGrid.innerHTML = '';
    const unlocked = saveData.unlockedShift || 1;

    Core.SHIFTS.forEach((sh) => {
      const isLocked = sh.id > unlocked;
      const stars = (saveData.starsByShift && saveData.starsByShift[sh.id]) || 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'shift-card';
      card.disabled = isLocked;
      card.innerHTML = `
        <div class="shift-top">
          <span class="shift-code">${sh.code}</span>
          <span class="shift-stars">${isLocked ? '🔒 Locked' : `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`}</span>
        </div>
        <h3>Shift ${sh.id}: ${sh.name}</h3>
        <p>${sh.desc}</p>
        <span class="shift-meta">${sh.recordCount} Records · ${sh.beltSeconds.toFixed(1)}s Belt Speed</span>
      `;
      card.addEventListener('click', () => startShift(sh.id, false));
      els.shiftsGrid.appendChild(card);
    });

    const endlessUnlocked = Core.isEndlessUnlocked(saveData);
    const endCard = document.createElement('button');
    endCard.type = 'button';
    endCard.className = 'shift-card is-endless';
    endCard.disabled = !endlessUnlocked;
    endCard.innerHTML = `
      <div class="shift-top">
        <span class="shift-code">ENDLESS</span>
        <span class="shift-stars">${endlessUnlocked ? `Best: ${(saveData.endlessBestScore || 0).toLocaleString()}` : '🔒 Clear Shift 3'}</span>
      </div>
      <h3>∞ Endless EU/US Audit Blitz</h3>
      <p>Continuous accelerating audit stream until 3 FDA 483 breaches occur.</p>
      <span class="shift-meta">Escalating Velocity · All Unit Operations</span>
    `;
    endCard.addEventListener('click', () => startShift(0, true));
    els.shiftsGrid.appendChild(endCard);
  }

  function showToast(msg, kind) {
    clearTimeout(toastTimeout);
    els.feedbackToast.textContent = msg;
    els.feedbackToast.className = `feedback-toast is-${kind || 'info'}`;
    toastTimeout = setTimeout(() => {
      els.feedbackToast.classList.add('hidden');
    }, 2400);
  }

  function renderVisualClue(rec) {
    const cue = rec.visualCue || 'normal';
    const colors = {
      normal: '#34d399',
      peak_deleted: '#f43f5e',
      overwrite: '#fb923c',
      smudge: '#a78bfa',
      login_mismatch: '#fb7185',
      late_entry: '#fbbf24',
      blank_sign: '#f43f5e',
      archive_404: '#ef4444',
      timestamp_skew: '#fbbf24',
      thermal_fade: '#94a3b8'
    };
    const labelMap = {
      normal: 'AUDIT TRACE: INTEGRITY PASS ✓',
      peak_deleted: 'CHROMATOGRAM: INJ #2 MISSING!',
      overwrite: 'INK EDIT: NO INITIALS / REASON',
      smudge: 'SCAN CLARITY: BLURRED / UNREADABLE',
      login_mismatch: 'USER ID CLASH DETECTED',
      late_entry: 'TIME DELTA: RECORDED LATER!',
      blank_sign: 'SIGN-OFF: EMPTY SIGNATURE / DATE',
      archive_404: 'RAW FILE: ERROR 404 UNRETRIEVABLE',
      timestamp_skew: 'SEQUENCE SKEW: OUT OF ORDER!',
      thermal_fade: 'MEDIA CHECK: FADING / UNVERIFIED'
    };
    const svgIcon = cue === 'peak_deleted'
      ? `<svg width="92" height="26" viewBox="0 0 92 26"><path d="M2 22 L18 22 L24 6 L30 22 L42 22" stroke="#34d399" stroke-width="2" fill="none"/><path d="M44 22 L52 4 L60 22" stroke="#f43f5e" stroke-width="2" stroke-dasharray="3 2" fill="none"/><path d="M62 22 L72 10 L82 22 L90 22" stroke="#38bdf8" stroke-width="2" fill="none"/></svg>`
      : `<svg width="92" height="26" viewBox="0 0 92 26"><path d="M2 20 L18 20 L25 7 L32 20 L48 20 L56 4 L64 20 L74 13 L82 20 L90 20" stroke="${colors[cue] || '#38bdf8'}" stroke-width="2" fill="none"/></svg>`;
    els.recClueBox.innerHTML = `
      ${svgIcon}
      <span style="color:${colors[cue] || '#7dd3fc'}; font-size:0.72rem; font-weight:900; letter-spacing:0.04em;">${labelMap[cue] || 'INSPECT LOG'}</span>
    `;
  }

  function updateHud() {
    if (!session) return;
    els.hudShiftCode.textContent = session.shiftCode;
    els.hudShields.textContent = `${'🛡️'.repeat(session.shields)}${'💔'.repeat(Math.max(0, session.maxShields - session.shields))}`;
    els.hudProgress.textContent = session.endless
      ? `Record #${session.currentIndex + 1}`
      : `${Math.min(session.currentIndex + 1, session.records.length)} / ${session.records.length}`;
    els.hudScore.textContent = session.score.toLocaleString();
    els.hudCombo.textContent = `×${Math.max(1, session.streak)}`;
    els.hudSurge.classList.toggle('hidden', session.streak < 5);

    els.countFreeze.textContent = String(session.freezesLeft);
    els.countScan.textContent = String(session.scansLeft);
    els.btnFreeze.disabled = session.freezesLeft <= 0 || session.freezeTimeLeft > 0 || session.phase !== 'inspecting';
    els.btnScan.disabled = session.scansLeft <= 0 || session.scanHighlighted || session.phase !== 'inspecting';
    els.powerFill.style.width = `${Math.min(100, session.powerCharge)}%`;
  }

  function renderCurrentRecord() {
    if (!session) return;
    const rec = Core.getCurrentRecord(session);
    if (!rec) return;

    cardLocked = false;
    els.recordCard.style.transform = '';
    els.recordCard.style.opacity = '1';
    els.recordCard.className = `record-card cue-${rec.visualCue}`;
    els.tintApprove.style.opacity = '0';
    els.tintReject.style.opacity = '0';
    els.stampOverlay.classList.add('hidden');

    els.recCode.textContent = rec.docCode;
    els.recUnit.textContent = rec.unitOp;
    els.recTitle.textContent = rec.title;
    renderVisualClue(rec);

    els.valOperator.textContent = rec.fields.operator;
    els.valTimeInfo.textContent = rec.fields.timeInfo;
    els.valObservation.textContent = rec.fields.observation;
    els.valSignStatus.textContent = rec.fields.signStatus;

    Object.keys(els.fieldEls).forEach((k) => {
      els.fieldEls[k].classList.remove('is-scanned');
    });

    els.beltBarFill.style.width = '0%';
    els.decisionDeck.classList.remove('hidden');
    els.capaDeck.classList.add('hidden');
    updateHud();
  }

  function spawnParticles(color, count) {
    const cx = canvasW * 0.5;
    const cy = canvasH * 0.5;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 80 + Math.random() * 190;
      particles.push({
        x: cx + (Math.random() - 0.5) * 80,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.75 + Math.random() * 0.25,
        maxLife: 1,
        color,
        r: 3 + Math.random() * 4
      });
    }
  }

  function spawnFloatText(text, color) {
    floatTexts.push({
      x: canvasW * 0.5,
      y: canvasH * 0.42,
      text,
      color,
      life: 1.0
    });
  }

  function showStamp(text, isOk) {
    els.stampOverlay.textContent = text;
    els.stampOverlay.className = `stamp-overlay ${isOk ? 'stamp-ok' : 'stamp-bad'}`;
  }

  function proceedNext(delayMs) {
    clearTimeout(nextRecordTimeout);
    nextRecordTimeout = setTimeout(() => {
      if (!session) return;
      const adv = Core.finishOrContinue(session);
      if (adv.finished) {
        showReport();
      } else {
        renderCurrentRecord();
      }
    }, delayMs);
  }

  function handleDecision(action) {
    if (!session || paused || cardLocked || session.phase !== 'inspecting') return;
    const res = Core.inspectDecision(session, action);
    if (!res.valid) return;

    if (res.outcome === 'approved_clean') {
      cardLocked = true;
      AudioMgr.playSfx('approve');
      showStamp('✓ EXPORT OK', true);
      spawnParticles('#34d399', 20);
      spawnFloatText(`+${res.points}${res.reward ? ' (+BONUS!)' : ''}`, '#34d399');
      els.recordCard.style.transition = 'transform 0.28s ease, opacity 0.28s ease';
      els.recordCard.style.transform = 'translateX(130%) rotate(12deg)';
      els.recordCard.style.opacity = '0';
      showToast(res.reward === 'shield' ? 'Shield Restored! +1 🛡️' : res.reward === 'freeze' ? 'Freeze Earned! +1 ❄️' : 'Compliant Record Cleared!', 'good');
      updateHud();
      proceedNext(320);
      return;
    }

    if (res.outcome === 'violation_caught') {
      AudioMgr.playSfx('reject');
      showStamp('🚨 483 HOLD!', false);
      spawnParticles('#fbbf24', 18);
      spawnFloatText(`CAUGHT +${res.points}`, '#fde047');
      showToast('Breach Quarantined! Tag the ALCOA+ principle below:', 'info');

      els.decisionDeck.classList.add('hidden');
      els.capaDeck.classList.remove('hidden');
      els.capaOptions.innerHTML = '';
      res.capaOptions.forEach((pKey, idx) => {
        const p = Core.PRINCIPLES[pKey];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'capa-chip';
        btn.style.borderColor = p.color;
        btn.innerHTML = `[${idx + 1}] ${p.short}`;
        btn.addEventListener('click', () => handleCapaPick(pKey));
        els.capaOptions.appendChild(btn);
      });
      updateHud();
      return;
    }

    // Mistake: FDA 483 or False Alarm
    cardLocked = true;
    AudioMgr.playSfx('alarm483');
    flashRedAlpha = 0.65;
    showStamp(res.outcome === 'fda_483' ? '⚠️ FDA 483!' : 'FALSE HOLD!', false);
    spawnParticles('#f43f5e', 24);
    spawnFloatText('-1 SHIELD!', '#fb7185');
    showToast(`${res.note} ${res.reason}`, 'bad');
    updateHud();
    proceedNext(1300);
  }

  function handleCapaPick(pKey) {
    if (!session || paused || session.phase !== 'capa') return;
    const res = Core.submitCapaTag(session, pKey);
    if (!res.valid) return;
    cardLocked = true;

    if (res.nailed) {
      AudioMgr.playSfx('capaTag');
      spawnParticles('#fbbf24', 24);
      spawnFloatText(`🎯 CAPA +${res.bonus}!`, '#fde047');
      showToast(`Root Cause Nailed: ${res.expected.short}! ${res.reward ? `(+1 ${res.reward})` : ''}`, 'good');
    } else {
      AudioMgr.playSfx('approve');
      showToast(`Captured! Note: ${res.expected.short} — ${res.reason}`, 'info');
    }

    els.recordCard.style.transition = 'transform 0.28s ease, opacity 0.28s ease';
    els.recordCard.style.transform = 'translateX(-130%) rotate(-12deg)';
    els.recordCard.style.opacity = '0';
    updateHud();
    proceedNext(650);
  }

  function useFreeze() {
    if (!session || paused || cardLocked) return;
    if (Core.activateFreeze(session)) {
      AudioMgr.playSfx('freeze');
      els.recordCard.classList.add('is-frozen');
      showToast(`❄️ Conveyor Frozen for ${Core.FREEZE_DURATION}s!`, 'info');
      updateHud();
    }
  }

  function useScan() {
    if (!session || paused || cardLocked) return;
    const rec = Core.getCurrentRecord(session);
    if (rec && Core.activateScan(session)) {
      AudioMgr.playSfx('scan');
      const target = els.fieldEls[rec.highlightField];
      if (target) target.classList.add('is-scanned');
      showToast('🔍 Suspicious audit field highlighted!', 'info');
      updateHud();
    }
  }

  function startShift(shiftId, endless) {
    clearTimeout(toastTimeout);
    clearTimeout(nextRecordTimeout);
    paused = false;
    els.pausePanel.classList.add('hidden');
    session = Core.createShiftSession({ shiftId, endless });
    els.pauseShiftLabel.textContent = `${session.shiftCode} — ${session.shiftName}`;
    showScreen('game');
    renderCurrentRecord();
    startLoop();
  }

  function showReport() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    const won = session.status === 'won';
    AudioMgr.playSfx(won ? 'clear' : 'gameover');

    saveData = Core.recordShiftResult(saveData, session);
    Core.saveGameData(window.localStorage, saveData);

    const stars = Core.calculateStars(session);
    els.repBadge.textContent = session.endless ? 'ENDLESS BLITZ REPORT' : `SHIFT ${session.shiftId} AUDIT`;
    els.repTitle.textContent = won
      ? (stars === 3 ? 'Zero-483 EU/US Export Certified!' : 'Shift Cleared — Export Approved')
      : 'FDA Form 483 Audit Halt!';
    els.repStars.textContent = won ? `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : '☆☆☆';
    els.repScore.textContent = session.score.toLocaleString();
    els.repCaught.textContent = String(session.violationsCaughtCount);
    els.repCapa.textContent = String(session.capaNailedCount);
    els.repMistakes.textContent = String(session.mistakesCount);

    const hasNext = won && !session.endless && session.shiftId < Core.SHIFTS.length;
    els.btnRepNext.classList.toggle('hidden', !hasNext);

    els.auditList.innerHTML = '';
    session.history.forEach((h) => {
      const row = document.createElement('div');
      row.className = `audit-row is-${h.status}`;
      row.innerHTML = `
        <span><strong>${h.docCode}</strong> · ${h.title}</span>
        <span>${h.note}</span>
      `;
      els.auditList.appendChild(row);
    });

    showScreen('report');
  }

  function resizeCanvas() {
    if (!els.arenaWrap || !els.canvas) return;
    const rect = els.arenaWrap.getBoundingClientRect();
    canvasW = Math.max(320, Math.round(rect.width));
    canvasH = Math.max(220, Math.round(rect.height));
    els.canvas.width = canvasW;
    els.canvas.height = canvasH;
  }

  function drawArena(dt) {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasW, canvasH);

    // Metallic Lab Conveyor Band across middle-bottom
    const trackY = canvasH * 0.62;
    const trackH = canvasH * 0.24;
    const isFrozen = session && session.freezeTimeLeft > 0;
    const progress = session ? Math.min(1, session.beltElapsed / session.beltDuration) : 0;

    if (!paused && session && session.status === 'playing' && !isFrozen) {
      const speedScale = session.phase === 'capa' ? 18 : 95;
      beltOffset = (beltOffset + speedScale * dt) % 48;
    }
    scanLineY = (scanLineY + 110 * dt) % canvasH;

    // Conveyor Base
    ctx.fillStyle = isFrozen ? 'rgba(14, 116, 144, 0.45)' : 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, trackY, canvasW, trackH);
    ctx.strokeStyle = isFrozen ? '#67e8f9' : (progress > 0.75 ? '#f43f5e' : '#0ea5e9');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, trackY);
    ctx.lineTo(canvasW, trackY);
    ctx.moveTo(0, trackY + trackH);
    ctx.lineTo(canvasW, trackY + trackH);
    ctx.stroke();

    // Animated Chevrons moving right toward US/EU Export Gate
    ctx.strokeStyle = isFrozen ? 'rgba(165, 243, 252, 0.35)' : (progress > 0.75 ? 'rgba(251, 113, 133, 0.45)' : 'rgba(56, 189, 248, 0.32)');
    ctx.lineWidth = 3;
    for (let x = beltOffset - 48; x < canvasW + 48; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, trackY + 10);
      ctx.lineTo(x + 14, trackY + trackH / 2);
      ctx.lineTo(x, trackY + trackH - 10);
      ctx.stroke();
    }

    // Left Chute & Right Export Gate
    ctx.fillStyle = 'rgba(12, 74, 110, 0.6)';
    ctx.fillRect(0, trackY - 6, 22, trackH + 12);
    ctx.fillStyle = progress > 0.75 ? 'rgba(225, 29, 72, 0.72)' : 'rgba(5, 150, 105, 0.58)';
    ctx.fillRect(canvasW - 26, trackY - 8, 26, trackH + 16);

    ctx.save();
    ctx.translate(canvasW - 13, trackY + trackH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('US/EU EXPORT', 0, 4);
    ctx.restore();

    // Laser inspection scanline
    const grad = ctx.createLinearGradient(0, scanLineY - 12, 0, scanLineY + 12);
    grad.addColorStop(0, 'rgba(0, 210, 211, 0)');
    grad.addColorStop(0.5, isFrozen ? 'rgba(165, 243, 252, 0.35)' : 'rgba(0, 210, 211, 0.25)');
    grad.addColorStop(1, 'rgba(0, 210, 211, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, scanLineY - 12, canvasW, 24);

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Popups
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.y -= 48 * dt;
      f.life -= dt;
      if (f.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // FDA 483 Warning Red Flash
    if (flashRedAlpha > 0) {
      ctx.fillStyle = `rgba(225, 29, 72, ${flashRedAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
      flashRedAlpha = Math.max(0, flashRedAlpha - dt * 1.6);
    }
  }

  function tickLoop(ts) {
    if (activeScreen !== 'game' || !session) {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (!paused && session.status === 'playing' && !cardLocked) {
      const ev = Core.tickBelt(session, dt);
      if (ev.event === 'moving') {
        els.beltBarFill.style.width = `${Math.round(ev.progress * 100)}%`;
        els.recordCard.classList.toggle('is-danger', ev.progress > 0.75);
      } else if (ev.event === 'frozen') {
        els.recordCard.classList.toggle('is-frozen', ev.freezeTimeLeft > 0);
      } else if (ev.event === 'capa_wait') {
        els.capaTimerFill.style.width = `${Math.round((session.capaTimeLeft / Core.CAPA_WINDOW) * 100)}%`;
      } else if (ev.event === 'capa_timeout') {
        cardLocked = true;
        showToast(`Saved! Principle was ${ev.expected.short}`, 'info');
        proceedNext(700);
      } else if (ev.event === 'belt_breach') {
        cardLocked = true;
        AudioMgr.playSfx('alarm483');
        flashRedAlpha = 0.7;
        showStamp('EXPORT 483!', false);
        spawnFloatText('-1 SHIELD!', '#fb7185');
        showToast(`${ev.note} ${ev.reason}`, 'bad');
        updateHud();
        proceedNext(1300);
      } else if (ev.event === 'belt_clean_pass') {
        cardLocked = true;
        AudioMgr.playSfx('approve');
        showStamp('AUTO PASS ✓', true);
        spawnFloatText(`+${ev.points}`, '#34d399');
        updateHud();
        proceedNext(400);
      }
      if (session.freezeTimeLeft <= 0) {
        els.recordCard.classList.remove('is-frozen');
      }
      els.btnFreeze.disabled = session.freezesLeft <= 0 || session.freezeTimeLeft > 0 || session.phase !== 'inspecting';
    }

    drawArena(dt);
    rafId = requestAnimationFrame(tickLoop);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(tickLoop);
  }

  // ==================== DIRECT TOUCH / POINTER SWIPE ON CARD ====================
  let swipe = null;

  els.recordCard.addEventListener('pointerdown', (e) => {
    if (!session || paused || cardLocked || session.phase !== 'inspecting') return;
    if (e.button !== undefined && e.button !== 0) return;
    swipe = { id: e.pointerId, startX: e.clientX, dx: 0 };
    els.recordCard.classList.add('is-dragging');
    try { els.recordCard.setPointerCapture(e.pointerId); } catch (err) {}
  });

  els.recordCard.addEventListener('pointermove', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    swipe.dx = e.clientX - swipe.startX;
    const rot = Math.max(-14, Math.min(14, swipe.dx * 0.08));
    els.recordCard.style.transform = `translateX(${swipe.dx}px) rotate(${rot}deg)`;
    const ratio = Math.min(1, Math.abs(swipe.dx) / 70);
    els.tintApprove.style.opacity = swipe.dx > 12 ? String(ratio) : '0';
    els.tintReject.style.opacity = swipe.dx < -12 ? String(ratio) : '0';
  });

  function endSwipe(e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = swipe.dx;
    swipe = null;
    els.recordCard.classList.remove('is-dragging');
    els.tintApprove.style.opacity = '0';
    els.tintReject.style.opacity = '0';
    if (dx > 64) {
      handleDecision('approve');
    } else if (dx < -64) {
      handleDecision('quarantine');
    } else {
      els.recordCard.style.transition = 'transform 0.16s ease';
      els.recordCard.style.transform = '';
      setTimeout(() => { els.recordCard.style.transition = ''; }, 170);
    }
  }

  els.recordCard.addEventListener('pointerup', endSwipe);
  els.recordCard.addEventListener('pointercancel', endSwipe);

  // ==================== BUTTON & KEYBOARD WIRING ====================
  els.btnApprove.addEventListener('click', () => handleDecision('approve'));
  els.btnQuarantine.addEventListener('click', () => handleDecision('quarantine'));
  els.btnFreeze.addEventListener('click', useFreeze);
  els.btnScan.addEventListener('click', useScan);

  els.btnLaunchShifts.addEventListener('click', () => showScreen('shifts'));
  els.btnOpenBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnBriefBack.addEventListener('click', () => showScreen('landing'));
  els.btnBriefToShifts.addEventListener('click', () => showScreen('shifts'));
  els.btnShiftsBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnShiftsHome.addEventListener('click', () => showScreen('landing'));

  els.btnPause.addEventListener('click', () => {
    paused = !paused;
    els.pausePanel.classList.toggle('hidden', !paused);
  });
  els.btnResume.addEventListener('click', () => {
    paused = false;
    els.pausePanel.classList.add('hidden');
  });
  els.btnRestartShift.addEventListener('click', () => {
    if (session) startShift(session.shiftId, session.endless);
  });
  els.btnQuitShifts.addEventListener('click', () => {
    cancelAnimationFrame(rafId);
    showScreen('shifts');
  });

  els.btnRepNext.addEventListener('click', () => {
    if (session && session.shiftId < Core.SHIFTS.length) {
      startShift(session.shiftId + 1, false);
    }
  });
  els.btnRepRetry.addEventListener('click', () => {
    if (session) startShift(session.shiftId, session.endless);
  });
  els.btnRepShifts.addEventListener('click', () => showScreen('shifts'));

  els.btnRules.addEventListener('click', () => els.rulesModal.classList.remove('hidden'));
  els.btnCloseRules.addEventListener('click', () => els.rulesModal.classList.add('hidden'));
  els.btnMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteUi();
  });
  els.btnBack.addEventListener('click', () => {
    if (activeScreen === 'game' || activeScreen === 'report') {
      cancelAnimationFrame(rafId);
      showScreen('shifts');
    } else if (activeScreen === 'shifts' || activeScreen === 'briefing') {
      showScreen('landing');
    } else {
      window.location.href = '../../index.html';
    }
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') { els.btnMute.click(); return; }
    if (k === 'escape') {
      if (!els.rulesModal.classList.contains('hidden')) {
        els.rulesModal.classList.add('hidden');
      } else {
        els.btnBack.click();
      }
      return;
    }
    if (activeScreen !== 'game' || !session) return;
    if (k === 'p') { els.btnPause.click(); return; }
    if (paused) return;
    if (session.phase === 'inspecting') {
      if (e.key === 'ArrowRight' || k === 'd') handleDecision('approve');
      else if (e.key === 'ArrowLeft' || k === 'a') handleDecision('quarantine');
      else if (k === 'f') useFreeze();
      else if (k === 'q') useScan();
    } else if (session.phase === 'capa') {
      const idx = ({ '1': 0, '2': 1, '3': 2 })[k];
      if (idx !== undefined) {
        const chips = els.capaOptions.querySelectorAll('.capa-chip');
        if (chips[idx]) chips[idx].click();
      }
    }
  });

  window.addEventListener('resize', resizeCanvas);

  refreshHomeStats();
  runPreloader();
})();
