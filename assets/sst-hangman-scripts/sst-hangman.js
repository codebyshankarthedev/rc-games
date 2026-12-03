/**
 * SST Hangman — UI Controller & Keyboard/Touch Interactions
 */
(function () {
  'use strict';

  const Core = window.SSTHangmanCore;
  const AudioMgr = new window.SSTHangmanAudio();
  const preloadedImages = [];

  const KB_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];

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
    sstRefGrid: document.getElementById('sst-ref-grid'),
    mapTotalStars: document.getElementById('map-total-stars'),
    mapBestScore: document.getElementById('map-best-score'),
    tierGrid: document.getElementById('tier-grid'),
    hudRound: document.getElementById('hud-round'),
    hudScore: document.getElementById('hud-score'),
    hudStreak: document.getElementById('hud-streak'),
    hudTimerWrap: document.getElementById('hud-timer-wrap'),
    hudTimer: document.getElementById('hud-timer'),
    btnHint: document.getElementById('btn-hint'),
    hintCount: document.getElementById('hint-count'),
    livesStrip: document.getElementById('lives-strip'),
    clueBadge: document.getElementById('clue-badge'),
    clueMain: document.getElementById('clue-main'),
    clueSub: document.getElementById('clue-sub'),
    wordBoard: document.getElementById('word-board'),
    keyboardPanel: document.getElementById('keyboard-panel'),
    verifyPanel: document.getElementById('verify-panel'),
    verifyTitle: document.getElementById('verify-title'),
    verifyOptions: document.getElementById('verify-options'),
    roundBanner: document.getElementById('round-banner'),
    bannerStatus: document.getElementById('banner-status'),
    bannerTriad: document.getElementById('banner-triad'),
    btnNextRound: document.getElementById('btn-next-round'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalActions: document.getElementById('modal-actions'),
    btnModalClose: document.getElementById('btn-modal-close')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let session = null;
  let timerInterval = null;
  let keyButtons = {};

  AudioMgr.setMuted(!!saveData.muted);
  updateMuteIcon();

  function updateMuteIcon() {
    els.btnGlobalMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  }

  function resolveAssetUrl(rel) {
    return '../../' + rel;
  }

  function showScreen(name) {
    activeScreen = name;
    Object.keys(screens).forEach((k) => screens[k].classList.toggle('active', k === name));
    if (name === 'game') {
      AudioMgr.playBgm('game');
    } else {
      AudioMgr.playBgm('menu');
      stopTimer();
    }
    if (name === 'map') renderTierMap();
    els.btnGlobalBack.textContent = name === 'landing' ? '‹ Gallery' : '‹ Back';
  }

  function runPreloader() {
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const total = imgs.length;

    function tick(label) {
      done += 1;
      const pct = Math.min(100, Math.round((done / total) * 100));
      els.preloaderPercent.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (label) els.preloaderStatus.textContent = label;
      if (done >= total) {
        els.preloaderStatus.textContent = 'Ready to solve all 7 TPSSRRR sets!';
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
      const t = setTimeout(() => finish(false), 2500);
      img.onload = () => {
        clearTimeout(t);
        if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(() => finish(true));
        else finish(true);
      };
      img.onerror = () => {
        clearTimeout(t);
        finish(false);
      };
      img.src = resolveAssetUrl(rel);
    });
  }

  function renderReferenceTable() {
    els.sstRefGrid.innerHTML = '';
    Core.SST_SETS.forEach((s) => {
      const item = document.createElement('div');
      item.className = 'sst-ref-item';
      item.innerHTML = `<strong>${s.order}. ${s.param} ↔ ${s.obj}</strong><span>Limit: ${s.limit}</span>`;
      els.sstRefGrid.appendChild(item);
    });
  }

  function renderTierMap() {
    const totalStars = Core.getTotalStars(saveData);
    const best = Math.max(0, ...Object.values(saveData.highScores || {}).map(Number));
    els.mapTotalStars.textContent = `★ ${totalStars} / 9 Stars`;
    els.mapBestScore.textContent = `Best: ${best.toLocaleString()}`;

    els.tierGrid.innerHTML = '';
    ['basic', 'advanced', 'pro'].forEach((tierId) => {
      const cfg = Core.TIERS[tierId];
      const unlocked = (saveData.unlockedTiers || ['basic']).includes(tierId);
      const stars = saveData.tierStars[tierId] || 0;
      const hi = saveData.highScores[tierId] || 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'tier-card' + (unlocked ? '' : ' locked');
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      card.innerHTML = `
        <div class="tier-top">
          <span>${cfg.id.toUpperCase()}</span>
          <span class="tier-stars">${unlocked ? starStr : `🔒 ${cfg.unlockStars}★`}</span>
        </div>
        <div class="tier-title">${cfg.title}</div>
        <div class="tier-sub">${cfg.subtitle}</div>
        <div class="tier-sub">Best Score: ${hi.toLocaleString()}</div>
      `;
      card.addEventListener('click', () => {
        if (!unlocked) return;
        startTier(tierId);
      });
      els.tierGrid.appendChild(card);
    });
  }

  function buildKeyboard() {
    els.keyboardPanel.innerHTML = '';
    keyButtons = {};
    KB_ROWS.forEach((row) => {
      const rowDiv = document.createElement('div');
      rowDiv.className = 'kb-row';
      row.forEach((letter) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kb-key';
        btn.textContent = letter;
        btn.setAttribute('aria-label', `Guess letter ${letter}`);
        btn.addEventListener('click', () => onGuessLetter(letter));
        keyButtons[letter] = btn;
        rowDiv.appendChild(btn);
      });
      els.keyboardPanel.appendChild(rowDiv);
    });
  }

  function startTier(tierId) {
    closeModal();
    session = Core.createSession(tierId);
    showScreen('game');
    startTimer();
    renderRound();
  }

  function startTimer() {
    stopTimer();
    if (!session || !session.config.timeLimitSec) {
      els.hudTimerWrap.classList.add('hidden');
      return;
    }
    els.hudTimerWrap.classList.remove('hidden');
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      if (!session || activeScreen !== 'game') return;
      const res = Core.tickTimer(session, 1);
      updateTimerDisplay();
      if (res.expired) {
        stopTimer();
        finishSession();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerDisplay() {
    if (!session) return;
    const sec = Math.ceil(session.timeLeftSec);
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    els.hudTimer.textContent = `${m}:${s}`;
  }

  function renderGallows(mistakes, maxMistakes) {
    // Map mistakes cleanly onto 6 SVG parts regardless of tier maxMistakes (4, 5, or 6)
    const partsCount = mistakes === 0 ? 0 : Math.min(6, Math.round((mistakes / maxMistakes) * 6));
    for (let i = 1; i <= 6; i++) {
      const el = document.getElementById(`part-${i}`);
      if (el) el.classList.toggle('visible', i <= partsCount);
    }

    els.livesStrip.innerHTML = '';
    for (let i = 0; i < maxMistakes; i++) {
      const pip = document.createElement('span');
      pip.className = 'life-pip' + (i < mistakes ? ' lost' : '');
      els.livesStrip.appendChild(pip);
    }
  }

  function renderWordBoard(round) {
    els.wordBoard.innerHTML = '';
    const guessed = new Set(round.guessedLetters);
    const revealAll = round.phase === 'round_lost' || round.phase === 'round_won' || round.phase === 'verify_limit';
    const words = round.answer.split(' ');

    words.forEach((word) => {
      const grp = document.createElement('div');
      grp.className = 'word-group';
      for (const ch of word) {
        const slot = document.createElement('div');
        const hit = guessed.has(ch);
        slot.className = 'letter-slot';
        if (hit) {
          slot.classList.add('revealed');
          slot.textContent = ch;
        } else if (revealAll) {
          slot.classList.add('missed');
          slot.textContent = ch;
        }
        grp.appendChild(slot);
      }
      els.wordBoard.appendChild(grp);
    });
  }

  function renderRound() {
    if (!session) return;
    const round = Core.getCurrentRound(session);
    if (!round) return;

    els.hudRound.textContent = `${session.roundIndex + 1} / ${session.rounds.length}`;
    els.hudScore.textContent = session.score.toLocaleString();
    els.hudStreak.textContent = String(session.streak);
    els.hintCount.textContent = String(round.hintsLeft);
    els.btnHint.disabled = round.phase !== 'guessing' || round.hintsLeft <= 0;

    els.clueBadge.textContent = round.targetType === 'obj' ? 'GUESS OBJECTIVE' : 'GUESS PARAMETER';
    els.clueMain.textContent = round.clueLabel;
    els.clueSub.textContent = round.limitHint;

    renderGallows(round.mistakes, round.maxMistakes);
    renderWordBoard(round);

    // Keyboard state
    const guessedSet = new Set(round.guessedLetters);
    Object.keys(keyButtons).forEach((letter) => {
      const btn = keyButtons[letter];
      btn.className = 'kb-key';
      if (guessedSet.has(letter)) {
        btn.disabled = true;
        btn.classList.add(round.answer.includes(letter) ? 'correct' : 'wrong');
      } else {
        btn.disabled = round.phase !== 'guessing';
      }
    });

    // Toggle panels cleanly without overlapping
    els.keyboardPanel.classList.toggle('hidden', round.phase !== 'guessing');
    els.verifyPanel.classList.toggle('hidden', round.phase !== 'verify_limit');
    els.roundBanner.classList.toggle('hidden', round.phase !== 'round_won' && round.phase !== 'round_lost');

    if (round.phase === 'verify_limit') {
      els.verifyTitle.textContent = `Solved "${round.targetType === 'obj' ? round.set.obj : round.set.param}"! Pick its Acceptance Limit:`;
      els.verifyOptions.innerHTML = '';
      round.limitOptions.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'limit-btn';
        b.textContent = `${idx + 1}. ${opt}`;
        b.addEventListener('click', () => onChooseLimit(opt));
        els.verifyOptions.appendChild(b);
      });
    }

    if (round.phase === 'round_won' || round.phase === 'round_lost') {
      const isLast = session.roundIndex + 1 >= session.rounds.length;
      if (round.phase === 'round_won') {
        els.bannerStatus.textContent = round.limitCorrect
          ? 'Exact TPSSRRR Match! (+300 Bonus)'
          : `Word Solved! Correct Limit: ${round.set.limit}`;
        els.bannerStatus.style.color = round.limitCorrect ? '#10b981' : '#fbbf24';
      } else {
        els.bannerStatus.textContent = 'Out of Lives on This Set';
        els.bannerStatus.style.color = '#fb7185';
      }
      els.bannerTriad.textContent = `${round.set.param} ↔ ${round.set.obj} ↔ ${round.set.limit}`;
      els.btnNextRound.textContent = isLast ? 'Finish & View Score ➜' : 'Next SST Set ➜';
    }
  }

  function onGuessLetter(letter) {
    if (!session || activeScreen !== 'game') return;
    const res = Core.guessLetter(session, letter);
    if (!res.valid) return;

    if (res.wordSolved) {
      AudioMgr.playSfx('wordWin');
    } else if (res.roundLost) {
      AudioMgr.playSfx('lose');
    } else if (res.correct) {
      AudioMgr.playSfx('keyCorrect');
    } else {
      AudioMgr.playSfx('keyWrong');
    }
    renderRound();
  }

  function onUseHint() {
    if (!session || activeScreen !== 'game') return;
    const res = Core.useHint(session);
    if (!res.used) return;
    AudioMgr.playSfx(res.wordSolved ? 'wordWin' : 'hint');
    renderRound();
  }

  function onChooseLimit(opt) {
    if (!session || activeScreen !== 'game') return;
    const res = Core.submitLimitChoice(session, opt);
    if (!res.valid) return;
    AudioMgr.playSfx(res.correct ? 'limitOk' : 'limitBad');
    renderRound();
  }

  function onNextRound() {
    if (!session) return;
    const res = Core.advanceRound(session);
    if (res.sessionDone) {
      stopTimer();
      finishSession();
    } else {
      renderRound();
    }
  }

  function finishSession() {
    const stars = Core.calculateStars(session);
    saveData = Core.recordSessionResult(saveData, session.tierId, session.score, stars);
    Core.saveGameData(window.localStorage, saveData);
    AudioMgr.playSfx(stars >= 1 ? 'win' : 'lose');

    const starIcons = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    openModal(
      stars >= 1 ? `${session.config.title} Tier Cleared!` : 'Session Complete',
      `<div class="modal-stars">${starIcons}</div>
       <p>Score: <strong>${session.score.toLocaleString()}</strong></p>
       <p>Words Solved: <strong>${session.solvedWords} / 7</strong> • Limits Verified: <strong>${session.verifiedLimits} / 7</strong></p>`,
      [
        { label: '🎯 Tiers', cls: 'btn-secondary', fn: () => { closeModal(); showScreen('map'); } },
        { label: '↻ Play Again', cls: 'btn-primary', fn: () => startTier(session.tierId) }
      ]
    );
  }

  function openModal(title, html, actions) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = html;
    els.modalActions.innerHTML = '';
    actions.forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = a.cls || 'btn-secondary';
      b.textContent = a.label;
      b.addEventListener('click', a.fn);
      els.modalActions.appendChild(b);
    });
    els.modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('hidden');
  }

  function showRulesModal() {
    const rows = Core.SST_SETS.map((s) => `<div><strong>${s.param}</strong> ↔ ${s.obj} ↔ <strong>${s.limit}</strong></div>`).join('');
    openModal(
      '7 SST (TPSSRRR) Sets & Rules',
      `<p>Guess the Parameter or Objective letter-by-letter, then verify its Acceptance Limit.</p>${rows}`,
      [{ label: 'Got It', cls: 'btn-primary', fn: closeModal }]
    );
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toUpperCase();
    if (k === 'M') {
      AudioMgr.setMuted(!AudioMgr.muted);
      saveData.muted = AudioMgr.muted;
      Core.saveGameData(window.localStorage, saveData);
      updateMuteIcon();
      return;
    }
    if (k === 'ESCAPE') {
      if (!els.modalBackdrop.classList.contains('hidden')) closeModal();
      else if (activeScreen === 'game') showScreen('map');
      else if (activeScreen === 'map' || activeScreen === 'briefing') showScreen('landing');
      return;
    }
    if (e.key === '?' || k === 'I') {
      if (activeScreen === 'game' || activeScreen === 'map') {
        showRulesModal();
        return;
      }
    }

    if (activeScreen !== 'game' || !session) return;
    const round = Core.getCurrentRound(session);
    if (!round) return;

    if (round.phase === 'guessing') {
      if (/^[A-Z]$/.test(k)) {
        onGuessLetter(k);
      } else if (k === 'H' && e.ctrlKey) {
        onUseHint();
      }
    } else if (round.phase === 'verify_limit') {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        if (round.limitOptions[idx]) onChooseLimit(round.limitOptions[idx]);
      }
    } else if ((round.phase === 'round_won' || round.phase === 'round_lost') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onNextRound();
    }
  });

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
  els.btnQuickPlay.addEventListener('click', () => startTier('basic'));
  els.btnToBriefing.addEventListener('click', () => showScreen('briefing'));
  els.btnToMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingMap.addEventListener('click', () => showScreen('map'));
  els.btnBriefingPlay.addEventListener('click', () => startTier('basic'));
  els.btnHint.addEventListener('click', onUseHint);
  els.btnNextRound.addEventListener('click', onNextRound);
  els.btnModalClose.addEventListener('click', closeModal);
  els.modalBackdrop.addEventListener('click', (e) => {
    if (e.target === els.modalBackdrop) closeModal();
  });

  buildKeyboard();
  renderReferenceTable();
  runPreloader();
})();
