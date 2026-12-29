/**
 * BioVerdict — Precision Pharma QC Bio-Audit Arcade
 * Features: RCMedia zero-lag preloading, Lab Rank progression, Fluorescence Microscopy
 * Canvas scanner (zero cartoon eyes), contextual SVG micro-diagrams, 14s bio-scan timer,
 * optional 2x High-Confidence wager, spaced repetition re-queueing & Match It! Blast It!
 */
(function () {
  'use strict';

  const Core = window.BioVerdictCore;
  const AudioMgr = new window.BioVerdictAudio();

  const NODE_ICONS = {
    cleanroom: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
    'micro-core': '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="10" cy="10" r="2.2"/><circle cx="15" cy="14" r="1.5"/><circle cx="14.5" cy="8.5" r="1"/></svg>',
    'match-blast': '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    'audit-trap': '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="2.5"/></svg>'
  };

  const SHIELD_SVG = '<svg viewBox="0 0 20 24" width="14" height="17" fill="currentColor"><path d="M10 1L2 4.5V11c0 5.4 3.4 9.8 8 11.8 4.6-2 8-6.4 8-11.8V4.5L10 1z"/></svg>';

  function getCardVisualSvg(tag) {
    const t = String(tag || '').toUpperCase();
    if (t.includes('GRAM')) {
      return '<svg viewBox="0 0 120 48"><rect x="4" y="8" width="112" height="32" rx="6" fill="rgba(15,23,42,0.75)" stroke="rgba(167,139,250,0.65)" stroke-width="1.5"/><circle cx="28" cy="24" r="7" fill="#a855f7"/><circle cx="44" cy="20" r="6" fill="#9333ea"/><circle cx="44" cy="30" r="5" fill="#c084fc"/><rect x="68" y="20" width="22" height="8" rx="4" fill="#fb7185" transform="rotate(-14 79 24)"/><rect x="82" y="24" width="20" height="7" rx="3.5" fill="#f43f5e" transform="rotate(18 92 27)"/></svg>';
    }
    if (t.includes('STERIL') || t.includes('DISINFECT')) {
      return '<svg viewBox="0 0 120 48"><circle cx="60" cy="24" r="19" fill="rgba(15,23,42,0.8)" stroke="#22d3ee" stroke-width="2"/><path d="M46 28 A15 15 0 1 1 74 28" fill="none" stroke="rgba(45,212,191,0.4)" stroke-width="3"/><line x1="60" y1="24" x2="72" y2="14" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/><circle cx="60" cy="24" r="3" fill="#22d3ee"/><text x="60" y="39" text-anchor="middle" fill="#67e8f9" font-size="7" font-family="monospace" font-weight="700">121°C / STEAM</text></svg>';
    }
    if (t.includes('COUNT') || t.includes('ENUM') || t.includes('REPORT') || t.includes('CALC')) {
      return '<svg viewBox="0 0 120 48"><circle cx="60" cy="24" r="20" fill="rgba(6,78,59,0.55)" stroke="#34d399" stroke-width="1.8"/><circle cx="51" cy="18" r="2.6" fill="#fde047"/><circle cx="63" cy="14" r="2" fill="#a7f3d0"/><circle cx="69" cy="24" r="3" fill="#4ade80"/><circle cx="56" cy="29" r="2.3" fill="#fef08a"/><circle cx="48" cy="26" r="1.7" fill="#6ee7b7"/><circle cx="64" cy="33" r="1.8" fill="#4ade80"/><text x="98" y="27" fill="#5eead4" font-size="7" font-family="monospace" font-weight="700">CFU</text></svg>';
    }
    if (t.includes('EQUIP') || t.includes('INCUBAT')) {
      return '<svg viewBox="0 0 120 48"><rect x="14" y="8" width="92" height="32" rx="6" fill="rgba(15,23,42,0.8)" stroke="rgba(45,212,191,0.5)" stroke-width="1.5"/><polyline points="22,28 36,28 44,17 52,31 62,22 72,22 80,15 88,24 98,24" fill="none" stroke="#22d3ee" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (t.includes('GDP') || t.includes('DATA')) {
      return '<svg viewBox="0 0 120 48"><rect x="34" y="5" width="52" height="38" rx="4" fill="rgba(15,23,42,0.85)" stroke="#38bdf8" stroke-width="1.6"/><line x1="42" y1="14" x2="78" y2="14" stroke="#64748b" stroke-width="2"/><line x1="42" y1="22" x2="70" y2="22" stroke="#64748b" stroke-width="2"/><line x1="42" y1="30" x2="62" y2="30" stroke="#64748b" stroke-width="2"/><circle cx="76" cy="32" r="7" fill="#059669"/><polyline points="73 32 75 34 79 30" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>';
    }
    return '<svg viewBox="0 0 120 48"><path d="M60 4L40 12v11c0 11 8.5 18.5 20 22 11.5-3.5 20-11 20-22V12L60 4z" fill="rgba(6,78,59,0.5)" stroke="#2dd4bf" stroke-width="1.8"/><polyline points="51 24 57 30 69 18" fill="none" stroke="#6ee7b7" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  const els = {
    btnBack: document.getElementById('btn-back'),
    btnMute: document.getElementById('btn-mute'),
    iconAudioOn: document.getElementById('icon-audio-on'),
    iconAudioOff: document.getElementById('icon-audio-off'),
    bgCanvas: document.getElementById('bg-fx-canvas'),
    fxCanvas: document.getElementById('fx-overlay-canvas'),
    screens: {
      title: document.getElementById('screen-title'),
      map: document.getElementById('screen-map'),
      tf: document.getElementById('screen-tf'),
      match: document.getElementById('screen-match'),
      result: document.getElementById('screen-result')
    },
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPct: document.getElementById('preloader-pct'),
    preloaderFill: document.getElementById('preloader-fill'),
    btnPlay: document.getElementById('btn-play'),

    // Map / Rank
    mapRankTier: document.getElementById('map-rank-tier'),
    mapRankTitle: document.getElementById('map-rank-title'),
    mapRankFill: document.getElementById('map-rank-fill'),
    mapRankSub: document.getElementById('map-rank-sub'),
    mapStreak: document.getElementById('map-streak'),
    mapXp: document.getElementById('map-xp'),
    mapCombo: document.getElementById('map-combo'),
    pathNodes: document.getElementById('path-nodes'),

    // TF Mode
    tfNodeLabel: document.getElementById('tf-node-label'),
    tfCountLabel: document.getElementById('tf-count-label'),
    tfProgressFill: document.getElementById('tf-progress-fill'),
    tfComboBadge: document.getElementById('tf-combo-badge'),
    tfHearts: document.getElementById('tf-hearts'),
    petriCanvas: document.getElementById('petri-canvas'),
    petriStatusPill: document.getElementById('petri-status-pill'),
    scanTimerChip: document.getElementById('scan-timer-chip'),
    glowFalse: document.getElementById('glow-false'),
    glowTrue: document.getElementById('glow-true'),
    sampleCard: document.getElementById('sample-card'),
    cardTimerFill: document.getElementById('card-timer-fill'),
    stampTrue: document.getElementById('stamp-true'),
    stampFalse: document.getElementById('stamp-false'),
    cardTag: document.getElementById('card-tag'),
    cardCaseId: document.getElementById('card-case-id'),
    cardRetryPill: document.getElementById('card-retry-pill'),
    cardVisual: document.getElementById('card-visual'),
    cardStatement: document.getElementById('card-statement'),
    btnWager: document.getElementById('btn-wager'),
    btnFalse: document.getElementById('btn-answer-false'),
    btnTrue: document.getElementById('btn-answer-true'),
    feedbackSheet: document.getElementById('feedback-sheet'),
    feedbackBadge: document.getElementById('feedback-badge'),
    feedbackBonus: document.getElementById('feedback-bonus'),
    feedbackText: document.getElementById('feedback-text'),
    feedbackRequeue: document.getElementById('feedback-requeue'),
    btnFeedbackNext: document.getElementById('btn-feedback-next'),

    // Match Mode
    matchWaveLabel: document.getElementById('match-wave-label'),
    matchTimerLabel: document.getElementById('match-timer-label'),
    matchProgressFill: document.getElementById('match-progress-fill'),
    matchComboBadge: document.getElementById('match-combo-badge'),
    matchHearts: document.getElementById('match-hearts'),
    matchBannerSub: document.getElementById('match-banner-sub'),
    matchArena: document.getElementById('match-arena'),
    matchFxCanvas: document.getElementById('match-fx-canvas'),
    matchColLeft: document.getElementById('match-col-left'),
    matchColRight: document.getElementById('match-col-right'),

    // Result
    resultKicker: document.getElementById('result-kicker'),
    resultStars: document.getElementById('result-stars'),
    resultTitle: document.getElementById('result-title'),
    resXp: document.getElementById('res-xp'),
    resAcc: document.getElementById('res-acc'),
    resStreak: document.getElementById('res-streak'),
    resRankLabel: document.getElementById('res-rank-label'),
    resDoubleHits: document.getElementById('res-double-hits'),
    missedSummary: document.getElementById('missed-summary'),
    missedList: document.getElementById('missed-list'),
    btnResultMap: document.getElementById('btn-result-map'),
    btnResultNext: document.getElementById('btn-result-next')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'title';
  let session = null;
  let answerLocked = false;
  let dragState = null;
  let lastTs = 0;
  let matchLock = false;
  let matchTimeLeft = 45.0;
  let cardTimeLeft = Core.CARD_TIMER_SEC;
  let cardElapsed = 0;
  let scanAngle = 0;
  let scanSweep = 0;
  let scanSweepColor = '#22d3ee';
  let matchBeams = [];
  let fxParticles = [];
  let floatingTexts = [];
  let bgSpecks = [];
  let petriSpecimens = [];

  function syncMuteIcon() {
    els.iconAudioOn.classList.toggle('hidden', AudioMgr.muted);
    els.iconAudioOff.classList.toggle('hidden', !AudioMgr.muted);
  }
  AudioMgr.setMuted(!!saveData.muted);
  syncMuteIcon();

  function toAssetUrl(p) {
    return p && p.startsWith('assets/') ? '../../' + p : p;
  }

  function initVisualEntities() {
    bgSpecks = Array.from({ length: 22 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3.5,
      vx: (Math.random() - 0.5) * 0.01,
      vy: -0.006 - Math.random() * 0.012,
      alpha: 0.14 + Math.random() * 0.25,
      color: ['#22d3ee', '#10b981', '#5eead4', '#fbbf24'][Math.floor(Math.random() * 4)]
    }));
    resetPetriSpecimens(10);
  }

  function resetPetriSpecimens(count) {
    petriSpecimens = [];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 0.08 + Math.random() * 0.62;
      const kind = i % 3 === 0 ? 'bacillus' : (i % 3 === 1 ? 'cocci' : 'colony');
      petriSpecimens.push({
        x: Math.cos(ang) * dist,
        y: Math.sin(ang) * dist,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.7,
        size: 0.055 + Math.random() * 0.045,
        kind,
        color: ['#34d399', '#22d3ee', '#a78bfa', '#fbbf24', '#fb7185'][i % 5]
      });
    }
  }

  function spawnOverlayBurst(normX, normY, color, count, label) {
    const w = els.fxCanvas.width || 360;
    const h = els.fxCanvas.height || 640;
    const cx = normX * w;
    const cy = normY * h;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 200;
      fxParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 2 + Math.random() * 4,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.3
      });
    }
    if (label) {
      floatingTexts.push({ x: cx, y: cy - 8, vy: -76, text: label, color, life: 0, maxLife: 0.95 });
    }
  }

  function drawBgSpecks(dt) {
    const c = els.bgCanvas;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(300, Math.round(rect.height));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    bgSpecks.forEach((m) => {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.04) { m.y = 1.04; m.x = Math.random(); }
      if (m.x < -0.04) m.x = 1.04;
      if (m.x > 1.04) m.x = -0.04;
      ctx.save();
      ctx.globalAlpha = m.alpha;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawMicroscopyScanner(dt) {
    const c = els.petriCanvas;
    if (!c || activeScreen !== 'tf') return;
    const size = 138;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== size * dpr) { c.width = size * dpr; c.height = size * dpr; }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const R = 56;
    scanAngle += dt * 0.65;

    ctx.save();
    // Outer optical rim glow
    const glow = ctx.createRadialGradient(cx, cy, R - 8, cx, cy, R + 12);
    glow.addColorStop(0, scanSweep > 0.05 ? scanSweepColor : 'rgba(34,211,238,0.28)');
    glow.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 12, 0, Math.PI * 2);
    ctx.fill();

    // Dark-field fluorescence stage
    const field = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
    field.addColorStop(0, '#093445');
    field.addColorStop(0.7, '#031c29');
    field.addColorStop(1, '#010d14');
    ctx.fillStyle = field;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 2, 0, Math.PI * 2);
    ctx.clip();

    // Micrometer crosshair grid
    ctx.strokeStyle = 'rgba(45,212,191,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
    ctx.stroke();
    [0.35, 0.70].forEach((f) => {
      ctx.beginPath();
      ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Rotating radar sweep sector
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(scanAngle);
    const sweepGrad = ctx.createLinearGradient(0, 0, R, 0);
    sweepGrad.addColorStop(0, 'rgba(34,211,238,0.26)');
    sweepGrad.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, -0.45, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Realistic glowing fluorescence specimens (bacilli, cocci pairs, agar colonies)
    petriSpecimens.forEach((sp) => {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.rot += sp.vrot * dt;
      const dist = Math.hypot(sp.x, sp.y);
      if (dist > 0.79) {
        const nx = sp.x / dist, ny = sp.y / dist;
        const dot = sp.vx * nx + sp.vy * ny;
        sp.vx -= 2 * dot * nx;
        sp.vy -= 2 * dot * ny;
      }
      const px = cx + sp.x * R;
      const py = cy + sp.y * R;
      const s = sp.size * R;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(sp.rot);
      ctx.fillStyle = sp.color;
      ctx.shadowColor = sp.color;
      ctx.shadowBlur = 8;
      if (sp.kind === 'bacillus') {
        ctx.beginPath();
        ctx.roundRect(-s * 1.35, -s * 0.45, s * 2.7, s * 0.9, s * 0.45);
        ctx.fill();
      } else if (sp.kind === 'cocci') {
        ctx.beginPath();
        ctx.arc(-s * 0.45, 0, s * 0.46, 0, Math.PI * 2);
        ctx.arc(s * 0.45, s * 0.12, s * 0.44, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(-s * 0.25, -s * 0.25, s * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Expanding reaction ring pulse on answer
    if (scanSweep > 0) {
      scanSweep = Math.max(0, scanSweep - dt * 1.85);
      ctx.strokeStyle = scanSweepColor;
      ctx.globalAlpha = scanSweep;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R * (1 - scanSweep * 0.72), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Precision objective ring + degree ticks
    ctx.strokeStyle = 'rgba(94,234,212,0.75)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    for (let d = 0; d < 12; d++) {
      const a = (d * Math.PI) / 6;
      const inner = d % 3 === 0 ? R - 5 : R - 2.5;
      ctx.strokeStyle = 'rgba(148,163,184,0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * (R + 2.5), cy + Math.sin(a) * (R + 2.5));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMatchBeams(dt) {
    const c = els.matchFxCanvas;
    if (!c || activeScreen !== 'match') return;
    const rect = els.matchArena.getBoundingClientRect();
    const w = Math.max(100, Math.round(rect.width));
    const h = Math.max(100, Math.round(rect.height));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    for (let i = matchBeams.length - 1; i >= 0; i--) {
      const b = matchBeams[i];
      b.life += dt;
      if (b.life >= b.maxLife) { matchBeams.splice(i, 1); continue; }
      const alpha = 1 - b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 5 * alpha + 1.5;
      ctx.lineCap = 'round';
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.quadraticCurveTo((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2 - 20, b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawOverlayFx(dt) {
    const c = els.fxCanvas;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(300, Math.round(rect.height));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { fxParticles.splice(i, 1); continue; }
      p.vy += 300 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.save();
      ctx.globalAlpha = 1 - p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i];
      f.life += dt;
      if (f.life >= f.maxLife) { floatingTexts.splice(i, 1); continue; }
      f.y += f.vy * dt;
      ctx.save();
      ctx.globalAlpha = 1 - f.life / f.maxLife;
      ctx.font = '800 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#020c14';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function updateTimers(dt) {
    if (activeScreen === 'tf' && session && session.status === 'playing' && !answerLocked) {
      cardElapsed += dt;
      cardTimeLeft = Math.max(0, cardTimeLeft - dt);
      const frac = Math.max(0, Math.min(1, cardTimeLeft / Core.CARD_TIMER_SEC));
      const urgent = cardTimeLeft <= 4.0;
      els.cardTimerFill.style.transform = `scaleX(${frac.toFixed(3)})`;
      els.cardTimerFill.classList.toggle('is-urgent', urgent);
      els.scanTimerChip.textContent = `${cardTimeLeft.toFixed(1)}s`;
      els.scanTimerChip.classList.toggle('is-urgent', urgent);
      if (cardTimeLeft <= 0) {
        submitTfAnswer(false, true);
      }
    } else if (activeScreen === 'match' && session && session.status === 'playing' && !matchLock) {
      matchTimeLeft = Math.max(0, matchTimeLeft - dt);
      els.matchTimerLabel.textContent = `${matchTimeLeft.toFixed(1)}s`;
      els.matchTimerLabel.style.color = matchTimeLeft <= 10 ? '#fda4af' : '#e2e8f0';
      if (matchTimeLeft <= 0) {
        session.status = 'failed';
        finishRound();
      }
    }
  }

  function loop(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    drawBgSpecks(dt);
    drawMicroscopyScanner(dt);
    drawMatchBeams(dt);
    drawOverlayFx(dt);
    updateTimers(dt);
    requestAnimationFrame(loop);
  }

  function showScreen(name) {
    activeScreen = name;
    document.body.setAttribute('data-screen', name);
    Object.keys(els.screens).forEach((k) => {
      if (els.screens[k]) els.screens[k].classList.toggle('active', k === name);
    });
    if (name === 'tf' || name === 'match') {
      AudioMgr.playBgm('play', 380);
    } else {
      AudioMgr.playBgm('menu', 380);
    }
  }

  function renderShields(container, count, maxCount) {
    if (!container) return;
    let html = '';
    for (let i = 0; i < maxCount; i++) {
      html += `<span class="shield-cell${i < count ? '' : ' is-lost'}">${SHIELD_SVG}</span>`;
    }
    container.innerHTML = html;
  }

  function renderMap() {
    const rank = Core.getLabRank(saveData.xp);
    els.mapRankTier.textContent = rank.current.badge;
    els.mapRankTitle.textContent = rank.current.title;
    els.mapRankFill.style.width = `${rank.pct}%`;
    els.mapRankSub.textContent = rank.next
      ? `${rank.xp} / ${rank.next.minXp} XP to ${rank.next.title}`
      : `${rank.xp} XP — Maximum Clearance Achieved`;
    els.mapStreak.textContent = String(saveData.streak || 0);
    els.mapXp.textContent = String(saveData.xp || 0);
    els.mapCombo.textContent = String(saveData.bestCombo || 0);
    els.pathNodes.innerHTML = '';

    Core.TOPIC_NODES.forEach((node) => {
      const stars = Number(saveData.nodeStars[node.id]) || 0;
      const starHtml = [1, 2, 3].map((n) => `<span class="${n <= stars ? '' : 'star-dim'}">★</span>`).join('');
      const countLbl = node.mode === 'match' ? `${node.pairs.length} PAIRS` : `${node.questions.length} CASES`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'node-card';
      btn.style.setProperty('--node-accent', node.accent);
      btn.innerHTML = `
        <div class="node-icon-wrap">${NODE_ICONS[node.id] || NODE_ICONS.cleanroom}</div>
        <div class="node-info">
          <div class="node-top">
            <span class="node-title">${node.title}</span>
            <span class="node-tag">${node.badge}</span>
          </div>
          <div class="node-sub">${node.subtitle}</div>
          <div class="node-meta-row">
            <span class="node-stars">${starHtml}</span>
            <span class="node-qcount">${countLbl}</span>
          </div>
        </div>
        <div class="node-go">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
      `;
      btn.addEventListener('click', () => {
        AudioMgr.unlock();
        AudioMgr.playSfx('tap');
        startNode(node.id);
      });
      els.pathNodes.appendChild(btn);
    });
  }

  function startNode(nodeId) {
    session = Core.createRoundSession(nodeId);
    answerLocked = false;
    matchLock = false;
    matchBeams = [];

    if (session.mode === 'match') {
      matchTimeLeft = 45.0;
      els.matchWaveLabel.textContent = `WAVE 1 / ${session.totalWaves}`;
      els.matchTimerLabel.textContent = '45.0s';
      els.matchProgressFill.style.width = '0%';
      els.matchComboBadge.classList.add('hidden');
      renderShields(els.matchHearts, session.hearts, session.maxHearts);
      renderMatchWave();
      showScreen('match');
    } else {
      resetPetriSpecimens(10);
      els.petriStatusPill.textContent = 'OPTICS LOCKED';
      els.petriStatusPill.classList.remove('is-good', 'is-bad');
      els.feedbackSheet.classList.add('hidden');
      els.tfNodeLabel.textContent = session.title.toUpperCase();
      els.tfComboBadge.classList.add('hidden');
      renderShields(els.tfHearts, session.hearts, session.maxHearts);
      renderTfCard();
      showScreen('tf');
    }
  }

  function syncWagerUi() {
    const active = !!(session && session.doubleCallActive);
    els.btnWager.classList.toggle('is-active', active);
    els.btnWager.setAttribute('aria-pressed', active ? 'true' : 'false');
    els.sampleCard.classList.toggle('is-wager', active);
  }

  function resetCardTransform() {
    els.sampleCard.style.transition = 'transform 0.24s cubic-bezier(0.22,1,0.36,1), opacity 0.2s ease';
    els.sampleCard.style.transform = '';
    els.sampleCard.style.opacity = '1';
    els.stampTrue.style.opacity = '0';
    els.stampFalse.style.opacity = '0';
    els.glowTrue.style.opacity = '0';
    els.glowFalse.style.opacity = '0';
  }

  function renderTfCard() {
    if (!session || !session.currentCard) return;
    const card = session.currentCard;
    cardTimeLeft = Core.CARD_TIMER_SEC;
    cardElapsed = 0;
    session.doubleCallActive = false;
    syncWagerUi();

    const pct = Math.round((session.masteredCount / Math.max(1, session.totalUnique)) * 100);
    els.tfProgressFill.style.width = `${Math.min(100, pct)}%`;
    els.tfCountLabel.textContent = `${Math.min(session.totalUnique, session.masteredCount + 1)} / ${session.totalUnique}`;
    els.cardTimerFill.style.transform = 'scaleX(1)';
    els.cardTimerFill.classList.remove('is-urgent');
    els.scanTimerChip.textContent = `${Core.CARD_TIMER_SEC.toFixed(1)}s`;
    els.scanTimerChip.classList.remove('is-urgent');
    renderShields(els.tfHearts, session.hearts, session.maxHearts);

    els.cardTag.textContent = card.tag;
    els.cardCaseId.textContent = `CASE-${card.id.toUpperCase()}`;
    els.cardRetryPill.classList.toggle('hidden', !card.isRetry);
    els.cardVisual.innerHTML = getCardVisualSvg(card.tag);
    els.cardStatement.textContent = card.statement;
    els.btnFalse.disabled = false;
    els.btnTrue.disabled = false;
    els.btnWager.disabled = false;
    els.feedbackSheet.classList.add('hidden');

    resetCardTransform();
    els.sampleCard.classList.remove('is-entering', 'is-shake');
    void els.sampleCard.offsetWidth;
    els.sampleCard.classList.add('is-entering');
  }

  function submitTfAnswer(choiceBool, timedOut) {
    if (answerLocked || !session || session.mode !== 'tf' || session.status !== 'playing') return;
    answerLocked = true;
    els.btnFalse.disabled = true;
    els.btnTrue.disabled = true;
    els.btnWager.disabled = true;

    const dir = timedOut ? 0 : (choiceBool ? 1 : -1);
    els.sampleCard.style.transition = 'transform 0.32s cubic-bezier(0.4,0,0.2,1), opacity 0.28s ease';
    if (timedOut) {
      els.sampleCard.style.transform = 'scale(0.92)';
      els.sampleCard.style.opacity = '0.25';
    } else {
      els.sampleCard.style.transform = `translateX(${dir * 130}%) rotate(${dir * 20}deg)`;
      els.sampleCard.style.opacity = '0';
      els.stampTrue.style.opacity = choiceBool ? '1' : '0';
      els.stampFalse.style.opacity = choiceBool ? '0' : '1';
    }
    els.glowTrue.style.opacity = '0';
    els.glowFalse.style.opacity = '0';

    const res = Core.answerTrueFalse(session, choiceBool, { timedOut, elapsedSec: cardElapsed });
    if (!res.valid) { answerLocked = false; return; }
    syncWagerUi();

    if (res.correct) {
      scanSweep = 1;
      scanSweepColor = res.doubleCall ? '#fbbf24' : '#34d399';
      if (petriSpecimens.length > 3) petriSpecimens.pop();
      els.petriStatusPill.textContent = res.doubleCall ? '2× VERIFIED' : (res.speedBonus ? 'FAST VERIFY' : 'VERIFIED');
      els.petriStatusPill.classList.add('is-good');
      els.petriStatusPill.classList.remove('is-bad');

      if (res.combo >= 3 || res.doubleCall) {
        AudioMgr.playSfx('combo');
      } else {
        AudioMgr.playSfx('correct');
      }
      els.tfComboBadge.textContent = `×${res.combo}`;
      els.tfComboBadge.classList.toggle('hidden', res.combo < 2);

      const label = res.doubleCall ? `2× +${res.gainedXp} XP` : `+${res.gainedXp} XP`;
      spawnOverlayBurst(0.5, 0.28, res.doubleCall ? '#fbbf24' : '#34d399', res.doubleCall ? 26 : 16, label);

      els.feedbackSheet.classList.remove('is-wrong');
      els.feedbackBadge.textContent = `VERDICT CONFIRMED — ${res.expected ? 'PASS (TRUE)' : 'FLAG (FALSE)'}`;
      const tags = [];
      if (res.doubleCall) tags.push('2× CALL');
      if (res.speedBonus) tags.push('SPEED +10');
      els.feedbackBonus.textContent = tags.join(' · ');
      els.feedbackBonus.classList.toggle('hidden', tags.length === 0);
    } else {
      scanSweep = 1;
      scanSweepColor = '#f43f5e';
      if (petriSpecimens.length < 14) {
        petriSpecimens.push({
          x: (Math.random() - 0.5) * 0.4,
          y: (Math.random() - 0.5) * 0.4,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          rot: 0,
          vrot: 1.5,
          size: 0.085,
          kind: 'colony',
          color: '#f43f5e'
        });
      }
      els.petriStatusPill.textContent = timedOut ? 'SCAN TIMEOUT' : 'ANOMALY MISSED';
      els.petriStatusPill.classList.add('is-bad');
      els.petriStatusPill.classList.remove('is-good');
      els.tfComboBadge.classList.add('hidden');
      AudioMgr.playSfx('wrong');
      spawnOverlayBurst(0.5, 0.42, '#f43f5e', 14, timedOut ? 'TIMEOUT' : 'INTEGRITY −1');

      els.feedbackSheet.classList.add('is-wrong');
      els.feedbackBadge.textContent = `${timedOut ? 'TIMEOUT' : 'VERDICT OVERTURNED'} — ${res.expected ? 'TRUE' : 'FALSE'}`;
      els.feedbackBonus.textContent = res.doubleCall ? '2× CALL LOST' : '';
      els.feedbackBonus.classList.toggle('hidden', !res.doubleCall);
    }

    renderShields(els.tfHearts, session.hearts, session.maxHearts);
    els.feedbackText.textContent = res.impact;
    els.feedbackRequeue.classList.toggle('hidden', !res.requeued);
    els.btnFeedbackNext.textContent = session.status === 'playing' ? 'NEXT SAMPLE →' : 'VIEW REPORT →';
    els.feedbackSheet.classList.remove('hidden');
  }

  function advanceAfterFeedback() {
    AudioMgr.playSfx('tap');
    els.feedbackSheet.classList.add('hidden');
    if (!session) return;
    if (session.status === 'won' || session.status === 'failed') {
      finishRound();
      return;
    }
    answerLocked = false;
    renderTfCard();
  }

  // Swipe pointer handlers
  function onCardDown(e) {
    if (answerLocked || activeScreen !== 'tf') return;
    if (e.target && e.target.closest && e.target.closest('#btn-wager')) return;
    if (e.button && e.button !== 0) return;
    dragState = { x0: e.clientX, y0: e.clientY, dx: 0, id: e.pointerId };
    els.sampleCard.classList.add('is-dragging');
    els.sampleCard.style.transition = 'none';
    if (els.sampleCard.setPointerCapture) els.sampleCard.setPointerCapture(e.pointerId);
  }
  function onCardMove(e) {
    if (!dragState || e.pointerId !== dragState.id) return;
    const dx = e.clientX - dragState.x0;
    const dy = (e.clientY - dragState.y0) * 0.22;
    dragState.dx = dx;
    const ratio = Math.min(1, Math.abs(dx) / 92);
    els.sampleCard.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.07}deg)`;
    els.stampTrue.style.opacity = dx > 12 ? ratio.toFixed(2) : '0';
    els.stampFalse.style.opacity = dx < -12 ? ratio.toFixed(2) : '0';
    els.glowTrue.style.opacity = dx > 16 ? (ratio * 0.85).toFixed(2) : '0';
    els.glowFalse.style.opacity = dx < -16 ? (ratio * 0.85).toFixed(2) : '0';
  }
  function onCardUp(e) {
    if (!dragState || e.pointerId !== dragState.id) return;
    const dx = dragState.dx;
    dragState = null;
    els.sampleCard.classList.remove('is-dragging');
    if (Math.abs(dx) >= 70) {
      AudioMgr.playSfx('swipe');
      submitTfAnswer(dx > 0, false);
    } else {
      resetCardTransform();
    }
  }

  // Match It! Blast It!
  function renderMatchWave() {
    if (!session || session.mode !== 'match' || !session.wave) return;
    els.matchWaveLabel.textContent = `WAVE ${session.waveIdx + 1} / ${session.totalWaves}`;
    const pct = Math.round((session.matchedTotal / Math.max(1, session.totalPairs)) * 100);
    els.matchProgressFill.style.width = `${pct}%`;
    renderShields(els.matchHearts, session.hearts, session.maxHearts);
    els.matchColLeft.innerHTML = '';
    els.matchColRight.innerHTML = '';
    els.matchBannerSub.textContent = 'Link each term to its lab specification.';

    session.wave.left.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-tile';
      btn.dataset.id = item.id;
      btn.dataset.side = 'left';
      btn.textContent = item.text;
      if (session.wave.matchedIds.includes(item.id)) btn.classList.add('is-matched');
      btn.addEventListener('click', () => handleMatchTap('left', item.id, btn));
      els.matchColLeft.appendChild(btn);
    });

    session.wave.right.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-tile';
      btn.dataset.id = item.id;
      btn.dataset.side = 'right';
      btn.textContent = item.text;
      if (session.wave.matchedIds.includes(item.id)) btn.classList.add('is-matched');
      btn.addEventListener('click', () => handleMatchTap('right', item.id, btn));
      els.matchColRight.appendChild(btn);
    });
  }

  function handleMatchTap(side, id, btnEl) {
    if (matchLock || !session || session.mode !== 'match' || session.status !== 'playing') return;
    if (btnEl.classList.contains('is-matched')) return;
    AudioMgr.unlock();
    AudioMgr.playSfx('tap');

    const col = side === 'left' ? els.matchColLeft : els.matchColRight;
    col.querySelectorAll('.match-tile').forEach((t) => t.classList.remove('is-selected'));
    btnEl.classList.add('is-selected');

    if (side === 'left') session.selectedLeftId = id;
    else session.selectedRightId = id;

    if (!session.selectedLeftId || !session.selectedRightId) return;

    const lId = session.selectedLeftId;
    const rId = session.selectedRightId;
    const lEl = els.matchColLeft.querySelector(`[data-id="${lId}"]`);
    const rEl = els.matchColRight.querySelector(`[data-id="${rId}"]`);
    const res = Core.attemptMatch(session, lId, rId);
    if (!res.valid) return;

    const arenaRect = els.matchArena.getBoundingClientRect();
    const lRect = lEl ? lEl.getBoundingClientRect() : arenaRect;
    const rRect = rEl ? rEl.getBoundingClientRect() : arenaRect;
    const x1 = lRect.right - arenaRect.left;
    const y1 = lRect.top + lRect.height / 2 - arenaRect.top;
    const x2 = rRect.left - arenaRect.left;
    const y2 = rRect.top + rRect.height / 2 - arenaRect.top;

    if (res.matched) {
      AudioMgr.playSfx('blast');
      if (res.combo >= 2) matchTimeLeft = Math.min(60, matchTimeLeft + 3.0);
      matchBeams.push({ x1, y1, x2, y2, color: '#34d399', life: 0, maxLife: 0.55 });
      if (lEl) { lEl.classList.remove('is-selected'); lEl.classList.add('is-matched'); }
      if (rEl) { rEl.classList.remove('is-selected'); rEl.classList.add('is-matched'); }
      const pct = Math.round((session.matchedTotal / Math.max(1, session.totalPairs)) * 100);
      els.matchProgressFill.style.width = `${pct}%`;
      els.matchComboBadge.textContent = `×${res.combo}`;
      els.matchComboBadge.classList.toggle('hidden', res.combo < 2);
      const midNormX = ((lRect.right + rRect.left) / 2 - els.fxCanvas.getBoundingClientRect().left) / Math.max(1, els.fxCanvas.clientWidth);
      const midNormY = ((lRect.top + rRect.top) / 2 + 24 - els.fxCanvas.getBoundingClientRect().top) / Math.max(1, els.fxCanvas.clientHeight);
      spawnOverlayBurst(midNormX, midNormY, '#fbbf24', 18, res.combo >= 2 ? `+${res.gainedXp} XP  +3s` : `+${res.gainedXp} XP`);
      els.matchBannerSub.textContent = res.combo >= 2 ? `Chain ×${res.combo} — +3s bonus time!` : 'Verified pair linked.';

      if (res.waveCleared) {
        matchLock = true;
        setTimeout(() => {
          matchLock = false;
          if (!session) return;
          if (session.status === 'won') finishRound();
          else renderMatchWave();
        }, 560);
      }
    } else {
      matchLock = true;
      AudioMgr.playSfx('wrong');
      matchBeams.push({ x1, y1, x2, y2, color: '#f43f5e', life: 0, maxLife: 0.45 });
      if (lEl) lEl.classList.add('is-wrong');
      if (rEl) rEl.classList.add('is-wrong');
      els.matchComboBadge.classList.add('hidden');
      renderShields(els.matchHearts, session.hearts, session.maxHearts);
      els.matchBannerSub.textContent = res.pair ? `Mismatch: "${res.pair.term}" does not map there.` : 'Mismatch — try again.';
      setTimeout(() => {
        if (lEl) lEl.classList.remove('is-selected', 'is-wrong');
        if (rEl) rEl.classList.remove('is-selected', 'is-wrong');
        matchLock = false;
        if (session && session.status === 'failed') finishRound();
      }, 480);
    }
  }

  function finishRound() {
    if (!session) return;
    const { save, outcome } = Core.recordRoundCompletion(saveData, session);
    saveData = save;
    Core.saveGameData(window.localStorage, saveData);
    const rank = Core.getLabRank(saveData.xp);

    const won = session.status === 'won';
    if (won) {
      AudioMgr.playSfx('win');
      spawnOverlayBurst(0.5, 0.3, '#fbbf24', 32, 'CASE CLOSED');
    } else {
      AudioMgr.playSfx('fail');
    }

    els.resultKicker.textContent = won ? 'VERDICT RECORDED' : 'INTEGRITY DEPLETED';
    els.resultTitle.textContent = won ? (outcome.stars === 3 ? 'Audit Ready' : 'Case Closed') : 'Review Required';
    els.resultStars.innerHTML = [1, 2, 3].map((n) => `<span class="${n <= outcome.stars ? '' : 'star-dim'}">★</span>`).join('');
    els.resXp.textContent = `+${session.xpEarned}`;
    els.resAcc.textContent = `${outcome.accuracyPct}%`;
    els.resStreak.textContent = `${saveData.streak}`;
    els.resRankLabel.textContent = `${rank.current.badge} · ${rank.current.title}`;
    els.resDoubleHits.textContent = `${session.doubleHits || 0}× HIGH-CONF`;

    if (session.missedItems && session.missedItems.length) {
      els.missedSummary.classList.remove('hidden');
      els.missedList.innerHTML = session.missedItems.slice(0, 4).map((m) => `<li>${m.impact}</li>`).join('');
    } else {
      els.missedSummary.classList.add('hidden');
    }

    const idx = Core.TOPIC_NODES.findIndex((n) => n.id === session.nodeId);
    const nextNode = won && idx >= 0 && idx + 1 < Core.TOPIC_NODES.length ? Core.TOPIC_NODES[idx + 1] : null;
    els.btnResultNext.textContent = nextNode ? `NEXT: ${nextNode.title.toUpperCase()} →` : 'RE-RUN PROTOCOL';
    els.btnResultNext.onclick = () => {
      AudioMgr.playSfx('tap');
      startNode(nextNode ? nextNode.id : session.nodeId);
    };

    showScreen('result');
  }

  function runPreloader() {
    const finish = () => {
      els.preloaderCard.classList.add('hidden');
      els.btnPlay.classList.remove('hidden');
      AudioMgr.playBgm('menu', 420);
    };
    if (window.RCMedia && typeof window.RCMedia.preloadAll === 'function') {
      window.RCMedia.preloadAll({
        manifest: {
          images: Core.ASSET_MANIFEST.images.map(toAssetUrl),
          animations: [],
          videos: [],
          audio: Core.ASSET_MANIFEST.audio.map(toAssetUrl)
        },
        audioMgr: AudioMgr,
        concurrency: 4,
        onProgress: ({ pct }) => {
          els.preloaderPct.textContent = `${pct}%`;
          els.preloaderFill.style.width = `${pct}%`;
        }
      }).then(finish);
      return;
    }
    finish();
  }

  // Events
  els.btnPlay.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('tap');
    renderMap();
    showScreen('map');
  });

  els.btnBack.addEventListener('click', () => {
    AudioMgr.playSfx('tap');
    if (activeScreen === 'tf' || activeScreen === 'match' || activeScreen === 'result') {
      renderMap();
      showScreen('map');
    } else if (activeScreen === 'map') {
      showScreen('title');
    } else {
      const fromParam = new URLSearchParams(window.location.search).get('from') || 'games';
      window.location.href = '../../index.html?view=' + encodeURIComponent(fromParam);
    }
  });

  els.btnMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    syncMuteIcon();
  });

  els.btnWager.addEventListener('click', (e) => {
    e.stopPropagation();
    if (answerLocked || !session || session.mode !== 'tf' || session.status !== 'playing') return;
    AudioMgr.unlock();
    AudioMgr.playSfx('tap');
    session.doubleCallActive = !session.doubleCallActive;
    syncWagerUi();
  });

  els.btnFalse.addEventListener('click', () => { AudioMgr.unlock(); AudioMgr.playSfx('swipe'); submitTfAnswer(false, false); });
  els.btnTrue.addEventListener('click', () => { AudioMgr.unlock(); AudioMgr.playSfx('swipe'); submitTfAnswer(true, false); });
  els.btnFeedbackNext.addEventListener('click', advanceAfterFeedback);
  els.btnResultMap.addEventListener('click', () => { AudioMgr.playSfx('tap'); renderMap(); showScreen('map'); });

  els.sampleCard.addEventListener('pointerdown', onCardDown);
  window.addEventListener('pointermove', onCardMove);
  window.addEventListener('pointerup', onCardUp);
  window.addEventListener('pointercancel', onCardUp);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') els.btnMute.click();
    if (activeScreen === 'tf') {
      if (!answerLocked) {
        if (k === 'arrowleft' || k === 'a') els.btnFalse.click();
        else if (k === 'arrowright' || k === 'd') els.btnTrue.click();
        else if (k === '2') els.btnWager.click();
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        advanceAfterFeedback();
      }
    }
  });

  initVisualEntities();
  requestAnimationFrame(loop);
  runPreloader();
})();
