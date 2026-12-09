/**
 * Moisture Monster — UI Controller, Clean Lid Seal & Green Smoke Sequence
 */
(function () {
  'use strict';

  const Core = window.MoistureMonsterCore;
  const AudioMgr = new window.MoistureMonsterAudio();
  const preloadedImages = [];

  const screens = {
    landing: document.getElementById('screen-landing'),
    game: document.getElementById('screen-game'),
    scoreboard: document.getElementById('screen-scoreboard')
  };

  const els = {
    globalCorners: document.getElementById('global-corners'),
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPercent: document.getElementById('preloader-percent'),
    preloaderFill: document.getElementById('preloader-fill'),
    btnGlobalClose: document.getElementById('btn-global-close'),
    btnGlobalMute: document.getElementById('btn-global-mute'),
    btnStartGame: document.getElementById('btn-start-game'),
    sceneFrame: document.querySelector('#screen-game .scene-frame'),
    qBadgeWrap: document.querySelector('.q-badge-wrap'),
    questionPanelWrap: document.querySelector('.question-panel-wrap'),
    answersRow: document.getElementById('answers-row'),
    hudQNum: document.getElementById('hud-q-num'),
    hudQCount: document.getElementById('hud-q-count'),
    questionText: document.getElementById('question-text'),
    levelPill: document.getElementById('level-pill'),
    bottleStage: document.getElementById('bottle-stage'),
    pedestalBase: document.getElementById('pedestal-base'),
    jarAssembly: document.getElementById('jar-assembly'),
    jarLid: document.getElementById('jar-lid'),
    jarBody: document.getElementById('jar-body'),
    jarMood: document.getElementById('jar-mood'),
    jarGermsInside: document.getElementById('jar-germs-inside'),
    greenSmokeFx: document.getElementById('green-smoke-fx'),
    swarmTop: document.getElementById('swarm-top'),
    swarmDiagLeft: document.getElementById('swarm-diag-left'),
    swarmDiagRight: document.getElementById('swarm-diag-right'),
    swarmLeft: document.getElementById('swarm-left'),
    swarmRight: document.getElementById('swarm-right'),
    germs: Array.from(document.querySelectorAll('#bottle-stage .germ')),
    choiceButtons: {
      A: document.getElementById('btn-choice-A'),
      B: document.getElementById('btn-choice-B'),
      C: document.getElementById('btn-choice-C'),
      D: document.getElementById('btn-choice-D')
    },
    choiceTexts: {
      A: document.getElementById('text-choice-A'),
      B: document.getElementById('text-choice-B'),
      C: document.getElementById('text-choice-C'),
      D: document.getElementById('text-choice-D')
    },
    sbTitle: document.getElementById('sb-title'),
    sbStars: document.getElementById('sb-stars'),
    sbScore: document.getElementById('sb-score'),
    sbSealed: document.getElementById('sb-sealed'),
    sbContaminated: document.getElementById('sb-contaminated'),
    sbStreak: document.getElementById('sb-streak'),
    sbList: document.getElementById('sb-list'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnSbGallery: document.getElementById('btn-sb-gallery'),
    outcomeFxLayer: document.getElementById('outcome-fx-layer'),
    lidDropzone: document.getElementById('lid-dropzone'),
    lidDropzoneQ: document.getElementById('lid-dropzone-q')
  };

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'landing';
  let session = null;
  let rafId = 0;
  let lastTs = 0;
  let lastWholeSec = 6;
  let transitionTimeout = 0;
  let sealFxTimeout = 0;
  let enterTimeout = 0;
  let insideTimeout = 0;
  let hideInsideTimeout = 0;
  let smokeTimeout = 0;
  let contaminateTimeout = 0;
  let streakBannerTimeout = 0;
  let levelAdvanceTimeout = 0;

  const ASSETS = {
    openLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-open-lid.webp',
    closedLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-closed-lid.webp',
    v2OpenLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-open-lid.webp',
    v2ClosedLid: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-closed-lid.webp',
    ansPanel1: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-1.webp',
    ansPanel2: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-answer-panel-2.webp',
    normalJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-normal-jar.webp',
    contaminatedJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-contaminated-jar.webp',
    v2NormalJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-normal-jar.webp',
    v2ContaminatedJar: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-v2-contaminated-jar.webp',
    baseBlue: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-blue.webp',
    baseGreen: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-green.webp',
    baseRed: '../moisture-monster-assets/mm-page-4-main-gameplay-page/mm-base-red.webp',
    shockedGif: '../moisture-monster-assets/gif/container gif/Shocked.gif',
    happyGif: '../moisture-monster-assets/gif/container gif/Happy.gif',
    sadGif: '../moisture-monster-assets/gif/container gif/Sad.gif',
    flyGif: '../moisture-monster-assets/gif/bacteria gif/monster-front.png'
  };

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
    els.globalCorners.classList.toggle('gameplay-mode', name === 'game');
    AudioMgr.playBgm('main');
  }

  function runPreloader() {
    const imgs = Core.ASSET_MANIFEST.images;
    let done = 0;
    const total = imgs.length;

    function tick() {
      done += 1;
      const pct = Math.min(100, Math.round((done / total) * 100));
      els.preloaderPercent.textContent = `${pct}%`;
      els.preloaderFill.style.width = `${pct}%`;
      if (done >= total) {
        els.preloaderCard.classList.add('hidden');
        els.btnStartGame.classList.remove('hidden');
      }
    }

    imgs.forEach((rel) => {
      const img = new Image();
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        preloadedImages.push(img);
        tick();
      };
      const timer = setTimeout(finish, 2500);
      img.onload = () => {
        clearTimeout(timer);
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(finish);
        } else {
          finish();
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        finish();
      };
      img.src = resolveAssetUrl(rel);
    });
  }

  function getLevelAssets() {
    if (session && session.level === 2) {
      return {
        openLid: ASSETS.v2OpenLid,
        closedLid: ASSETS.v2ClosedLid,
        normalJar: ASSETS.v2NormalJar,
        contaminatedJar: ASSETS.v2ContaminatedJar
      };
    }
    return {
      openLid: ASSETS.openLid,
      closedLid: ASSETS.closedLid,
      normalJar: ASSETS.normalJar,
      contaminatedJar: ASSETS.contaminatedJar
    };
  }

  function setPedestalState(state) {
    if (!els.pedestalBase) return;
    els.pedestalBase.classList.remove('is-green', 'is-red');
    if (state === 'green') {
      els.pedestalBase.src = ASSETS.baseGreen;
      els.pedestalBase.classList.add('is-green');
    } else if (state === 'red') {
      els.pedestalBase.src = ASSETS.baseRed;
      els.pedestalBase.classList.add('is-red');
    } else {
      els.pedestalBase.src = ASSETS.baseBlue;
    }
  }

  function showFxBanner(text, isGood) {
    if (!els.outcomeFxLayer) return;
    const old = els.outcomeFxLayer.querySelector('.fx-banner');
    if (old) old.remove();
    const b = document.createElement('div');
    b.className = `fx-banner ${isGood ? 'is-good' : 'is-bad'}`;
    b.textContent = text;
    els.outcomeFxLayer.appendChild(b);
  }

  function clearAllTimers() {
    clearTimeout(transitionTimeout);
    clearTimeout(sealFxTimeout);
    clearTimeout(enterTimeout);
    clearTimeout(insideTimeout);
    clearTimeout(hideInsideTimeout);
    clearTimeout(smokeTimeout);
    clearTimeout(contaminateTimeout);
    clearTimeout(streakBannerTimeout);
    clearTimeout(levelAdvanceTimeout);
  }

  function startRun(level) {
    clearAllTimers();
    AudioMgr.stopAll();
    const targetLevel = level === 2 ? 2 : 1;
    session = Core.createSession({ level: targetLevel });
    lastWholeSec = 6;
    if (els.sceneFrame) {
      els.sceneFrame.classList.toggle('level-2', targetLevel === 2);
    }
    if (els.levelPill) {
      els.levelPill.textContent = `LEVEL ${targetLevel}`;
    }
    setPedestalState('blue');
    showScreen('game');
    renderQuestion();
    startLoop();
  }

  function renderQuestion() {
    if (!session) return;
    const q = Core.getCurrentQuestion(session);
    if (!q) return;

    if (els.hudQCount) {
      els.hudQCount.textContent = `${session.currentIndex + 1}/${session.questions.length}`;
    } else if (els.hudQNum) {
      els.hudQNum.textContent = `Question ${session.currentIndex + 1}/${session.questions.length}`;
    }
    els.questionText.textContent = q.question;

    [els.qBadgeWrap, els.questionPanelWrap].forEach((el) => {
      if (!el) return;
      el.classList.remove('q-pop', 'q-enter');
      void el.offsetWidth;
    });
    if (els.qBadgeWrap) els.qBadgeWrap.classList.add('q-pop');
    if (els.questionPanelWrap) els.questionPanelWrap.classList.add('q-enter');

    const activeChoices = ['A', 'B', 'C', 'D'].filter((k) => Boolean(q.choices[k]));
    const isQTall = (q.question || '').length > 74;
    if (els.sceneFrame) {
      els.sceneFrame.classList.toggle('two-choices', activeChoices.length === 2);
      els.sceneFrame.classList.toggle('q-tall', isQTall);
    }

    ['A', 'B', 'C', 'D'].forEach((k) => {
      const txt = q.choices[k];
      const btn = els.choiceButtons[k];
      if (!txt) {
        btn.classList.add('hidden');
        btn.disabled = true;
        return;
      }
      const textEl = els.choiceTexts[k];
      btn.classList.remove('hidden', 'correct', 'wrong', 'ans-enter');
      textEl.style.fontSize = '';
      textEl.textContent = txt;
      btn.disabled = false;
      void btn.offsetWidth;
      btn.classList.add('ans-enter');
    });

    // State 1: Water fly waiting + jar open & shocked + blue pedestal default
    cancelActiveDrag();
    const lvAssets = getLevelAssets();
    setPedestalState('blue');
    els.jarAssembly.classList.remove('jar-shake');
    els.jarLid.src = lvAssets.openLid;
    els.jarLid.classList.remove('closed');
    els.jarLid.classList.add('open');
    if (els.lidDropzone) {
      els.lidDropzone.classList.remove('hidden', 'is-drag-active', 'is-drag-over');
    }
    els.jarBody.src = lvAssets.normalJar;
    els.jarMood.src = ASSETS.shockedGif;
    els.jarGermsInside.classList.add('hidden');
    els.jarGermsInside.classList.remove('fading');
    els.greenSmokeFx.classList.add('hidden');

    els.germs.forEach((g) => {
      if (!g.src.endsWith('monster-front.png')) {
        g.src = ASSETS.flyGif;
      }
    });
    [els.swarmTop, els.swarmDiagLeft, els.swarmDiagRight, els.swarmLeft, els.swarmRight].forEach((sw) => {
      if (!sw) return;
      if (typeof sw.getAnimations === 'function') {
        sw.getAnimations().forEach((a) => a.cancel());
      }
      sw.classList.remove('repelled', 'grouping', 'entered');
    });
    els.bottleStage.style.setProperty('--rush', '0');
    if (els.sceneFrame) els.sceneFrame.classList.remove('fx-celebrate', 'fx-danger', 'lid-closed-hud');
    if (els.outcomeFxLayer) els.outcomeFxLayer.innerHTML = '';

    // Play Shocked audio synced to 6.0s open-jar waiting phase
    AudioMgr.playSfx(session.currentIndex % 2 === 0 ? 'shocked1' : 'shocked2', 5950);

    fitAllGameText();
    requestAnimationFrame(fitAllGameText);
  }

  function fitTextToContainer(el, minPx, maxPx) {
    if (!el || !el.clientWidth || !el.clientHeight) return minPx;
    el.style.fontSize = '';
    let low = minPx;
    let high = Math.max(minPx, Math.floor(maxPx));
    let best = minPx;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      el.style.fontSize = `${mid}px`;
      if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    el.style.fontSize = `${best}px`;
    return best;
  }

  function fitAllGameText() {
    if (activeScreen !== 'game' || !els.sceneFrame) return;
    const sceneW = els.sceneFrame.clientWidth || 360;
    const sceneH = els.sceneFrame.clientHeight || 640;
    if (els.hudQNum) {
      const maxBadge = Math.min(26, Math.max(13, Math.round(sceneW * 0.04)));
      fitTextToContainer(els.hudQNum, 10, maxBadge);
    }
    if (els.questionText) {
      const maxQ = Math.min(28, Math.max(14, Math.round(sceneW * 0.044)));
      fitTextToContainer(els.questionText, 11, maxQ);
    }
    // Keep exact uniform CSS font size for ALL answers Q1-Q10; let grid stretch both sides equally
    const fixedAnsSize = `${Math.min(22, Math.max(13, Math.round(sceneW * 0.0385)))}px`;
    ['A', 'B', 'C', 'D'].forEach((k) => {
      const btn = els.choiceButtons[k];
      const txtEl = els.choiceTexts[k];
      if (!btn || !txtEl || btn.classList.contains('hidden')) return;
      txtEl.style.fontSize = fixedAnsSize;
    });
    if (els.answersRow && els.bottleStage) {
      const bottomPx = els.answersRow.offsetTop + els.answersRow.offsetHeight;
      const topPct = Math.max(31, Math.min(40, (bottomPx / sceneH) * 100 + 1.2));
      els.bottleStage.style.setProperty('--swarm-top-y', `${topPct.toFixed(1)}%`);
    }
  }

  function updateBacteriaRush() {
    if (!session) return;
    const rush = 1 - session.timeLeft / Core.QUESTION_TIME_LIMIT;
    els.bottleStage.style.setProperty('--rush', rush.toFixed(3));
  }

  function spawnEntryTrail() {
    if (!els.outcomeFxLayer || !els.sceneFrame) return;
    const w = els.sceneFrame.clientWidth || 800;
    const h = els.sceneFrame.clientHeight || 450;
    const mouthX = w * 0.5;
    const mouthY = h * 0.56;
    const insideY = h * 0.74;

    for (let i = 0; i < 18; i++) {
      const fromLeft = i % 2 === 0;
      const drop = document.createElement('span');
      drop.className = 'fx-trail-drop';
      const sxPct = fromLeft ? (37 + Math.random() * 5) : (58 + Math.random() * 5);
      const syPct = 52 + Math.random() * 5;
      const sx = (sxPct / 100) * w;
      const sy = (syPct / 100) * h;
      drop.style.setProperty('--sx', `${sxPct.toFixed(1)}%`);
      drop.style.setProperty('--sy', `${syPct.toFixed(1)}%`);
      drop.style.setProperty('--mx', `${Math.round(mouthX - sx)}px`);
      drop.style.setProperty('--my', `${Math.round(mouthY - sy)}px`);
      drop.style.setProperty('--ex', `${Math.round(mouthX - sx + (Math.random() - 0.5) * 14)}px`);
      drop.style.setProperty('--ey', `${Math.round(insideY - sy + (Math.random() - 0.5) * 16)}px`);
      drop.style.setProperty('--sz', `${Math.round(6 + Math.random() * 6)}px`);
      drop.style.setProperty('--delay', `${(i * 0.022).toFixed(3)}s`);
      els.outcomeFxLayer.appendChild(drop);
    }
  }

  function animateSwarmToJar(el, startTransform, keyframes) {
    if (!el) return;
    el.classList.add('entered');
    if (typeof el.animate === 'function') {
      el.animate([
        { opacity: 1, transform: startTransform },
        ...keyframes
      ], {
        duration: 1120,
        easing: 'cubic-bezier(0.32, 0.08, 0.24, 1)',
        fill: 'forwards'
      });
    }
  }

  function triggerContaminationSequence() {
    // Beat 1 (0ms -> 1120ms, i.e. 5th second): Smooth WAAPI glide directly from exact current rush transform into jar
    triggerOutcomeFx(false);
    const rush = session ? (1 - session.timeLeft / Core.QUESTION_TIME_LIMIT) : 1;
    const tScale = (1 - rush * 0.14).toFixed(3);
    const dScale = (1 - rush * 0.12).toFixed(3);

    animateSwarmToJar(els.swarmTop, `translateX(-50%) translateY(${(rush * 14).toFixed(2)}cqh) scale(${tScale})`, [
      { opacity: 1, transform: 'translateX(-50%) translateY(25cqh) scale(0.56)', offset: 0.55 },
      { opacity: 0.9, transform: 'translateX(-50%) translateY(34cqh) scale(0.32)', offset: 0.85 },
      { opacity: 0, transform: 'translateX(-50%) translateY(40cqh) scale(0.18)', offset: 1 }
    ]);
    animateSwarmToJar(els.swarmDiagLeft, `translate(${(rush * 18).toFixed(2)}cqw, ${(rush * 14).toFixed(2)}cqh) scale(${dScale})`, [
      { opacity: 1, transform: 'translate(31cqw, 22cqh) scale(0.56)', offset: 0.55 },
      { opacity: 0.9, transform: 'translate(41cqw, 30cqh) scale(0.34)', offset: 0.85 },
      { opacity: 0, transform: 'translate(43cqw, 36cqh) scale(0.18)', offset: 1 }
    ]);
    animateSwarmToJar(els.swarmDiagRight, `scaleX(-1) translate(${(rush * 18).toFixed(2)}cqw, ${(rush * 14).toFixed(2)}cqh) scale(${dScale})`, [
      { opacity: 1, transform: 'scaleX(-1) translate(31cqw, 22cqh) scale(0.56)', offset: 0.55 },
      { opacity: 0.9, transform: 'scaleX(-1) translate(41cqw, 30cqh) scale(0.34)', offset: 0.85 },
      { opacity: 0, transform: 'scaleX(-1) translate(43cqw, 36cqh) scale(0.18)', offset: 1 }
    ]);
    animateSwarmToJar(els.swarmLeft, `translate(${(rush * 17).toFixed(2)}cqw, ${(rush * -7).toFixed(2)}cqh) scale(${dScale})`, [
      { opacity: 1, transform: 'translate(32cqw, -8cqh) scale(0.58)', offset: 0.55 },
      { opacity: 0.9, transform: 'translate(44cqw, -3cqh) scale(0.34)', offset: 0.85 },
      { opacity: 0, transform: 'translate(47cqw, 8cqh) scale(0.18)', offset: 1 }
    ]);
    animateSwarmToJar(els.swarmRight, `scaleX(-1) translate(${(rush * 17).toFixed(2)}cqw, ${(rush * -7).toFixed(2)}cqh) scale(${dScale})`, [
      { opacity: 1, transform: 'scaleX(-1) translate(32cqw, -8cqh) scale(0.58)', offset: 0.55 },
      { opacity: 0.9, transform: 'scaleX(-1) translate(44cqw, -3cqh) scale(0.34)', offset: 0.85 },
      { opacity: 0, transform: 'scaleX(-1) translate(47cqw, 8cqh) scale(0.18)', offset: 1 }
    ]);

    // Trailing moisture droplets stream seamlessly right behind the curving swarm
    enterTimeout = setTimeout(() => {
      spawnEntryTrail();
    }, 340);

    // Beat 2 (1120ms): Germs enter inside jar & lid closes shut cleanly
    const lvAssets = getLevelAssets();
    insideTimeout = setTimeout(() => {
      if (els.lidDropzone) els.lidDropzone.classList.add('hidden');
      els.jarLid.src = lvAssets.closedLid;
      els.jarLid.classList.remove('open');
      els.jarLid.classList.add('closed');
      if (els.sceneFrame) els.sceneFrame.classList.add('lid-closed-hud');

      els.jarGermsInside.querySelectorAll('.inside-germ').forEach((g) => {
        g.style.left = `${Math.round(14 + Math.random() * 54)}%`;
        g.style.top = `${Math.round(14 + Math.random() * 44)}%`;
        g.style.right = 'auto';
      });
      els.jarGermsInside.classList.remove('hidden', 'fading');
    }, 1120);

    // Beat 4 (1750ms): Germs fade out before toxic smoke rises
    hideInsideTimeout = setTimeout(() => {
      els.jarGermsInside.classList.add('fading');
    }, 1750);

    // Beat 5 (1950ms): Volumetric green toxic gas + bubbles erupt cleanly for 820ms
    smokeTimeout = setTimeout(() => {
      els.jarGermsInside.classList.add('hidden');
      els.jarGermsInside.classList.remove('fading');
      els.greenSmokeFx.classList.remove('hidden');
      els.greenSmokeFx.querySelectorAll('.gas-core-glow, .smoke-puff, .gas-bubble').forEach((el) => {
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
      });
    }, 1950);

    // Beat 6 (2770ms): Smoke clears -> contaminated jar + Sad reaction + Sad audio
    contaminateTimeout = setTimeout(() => {
      els.greenSmokeFx.classList.add('hidden');
      els.jarBody.src = lvAssets.contaminatedJar;
      els.jarMood.src = ASSETS.sadGif;
      els.jarAssembly.classList.remove('jar-shake');
      void els.jarAssembly.offsetWidth;
      els.jarAssembly.classList.add('jar-shake');
      AudioMgr.playSfx('sad', 850);
    }, 2770);

    streakBannerTimeout = setTimeout(() => {
      const curLv = session ? session.level : 1;
      showFxBanner(`STREAK BROKEN! RESTARTING LEVEL ${curLv}`, false);
    }, 2920);
  }

  function triggerOutcomeFx(isPositive) {
    if (!els.sceneFrame || !els.outcomeFxLayer) return;
    els.sceneFrame.classList.remove('fx-celebrate', 'fx-danger');
    els.outcomeFxLayer.innerHTML = '';
    void els.sceneFrame.offsetWidth;

    if (isPositive) {
      els.sceneFrame.classList.add('fx-celebrate');
      const colors = ['#34d399', '#facc15', '#38bdf8', '#f472b6', '#a78bfa', '#fb923c'];
      const symbols = ['★', '✦', '✨'];
      for (let i = 0; i < 24; i++) {
        const p = document.createElement('span');
        const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25;
        const dist = 70 + Math.random() * 145;
        p.className = i % 3 === 0 ? 'fx-confetti' : 'fx-confetti is-chip';
        p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
        p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 35)}px`);
        p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 320)}deg`);
        if (i % 3 === 0) {
          p.textContent = symbols[i % symbols.length];
          p.style.color = colors[i % colors.length];
        } else {
          p.style.background = colors[i % colors.length];
        }
        els.outcomeFxLayer.appendChild(p);
      }
    } else {
      els.sceneFrame.classList.add('fx-danger');
    }
  }

  function handleOutcome(outcome, chosenKey, correctKey) {
    cancelActiveDrag();
    ['A', 'B', 'C', 'D'].forEach((k) => {
      els.choiceButtons[k].disabled = true;
      if (k === correctKey) els.choiceButtons[k].classList.add('correct');
      else if (k === chosenKey && outcome === 'contaminated') els.choiceButtons[k].classList.add('wrong');
    });

    clearTimeout(sealFxTimeout);

    if (outcome === 'sealed') {
      // Beat 1 (0ms): Pedestal turns green, lid snaps shut, HUD hides, monsters repel outward
      setPedestalState('green');
      if (els.lidDropzone) els.lidDropzone.classList.add('hidden');
      els.jarLid.src = getLevelAssets().closedLid;
      els.jarLid.classList.remove('open');
      els.jarLid.classList.add('closed');
      if (els.sceneFrame) els.sceneFrame.classList.add('lid-closed-hud');
      if (els.swarmTop) els.swarmTop.classList.add('repelled');
      if (els.swarmDiagLeft) els.swarmDiagLeft.classList.add('repelled');
      if (els.swarmDiagRight) els.swarmDiagRight.classList.add('repelled');
      els.swarmLeft.classList.add('repelled');
      els.swarmRight.classList.add('repelled');

      // Beat 2 (280ms): Happy reaction + confetti celebration + synced Happy audio
      sealFxTimeout = setTimeout(() => {
        els.jarMood.src = ASSETS.happyGif;
        triggerOutcomeFx(true);
        AudioMgr.playSfx('happy', 1100);
      }, 280);
    } else {
      setPedestalState('red');
      AudioMgr.stopAll();
      triggerContaminationSequence();
    }

    clearTimeout(transitionTimeout);
    transitionTimeout = setTimeout(() => {
      if (!session) return;
      if (outcome === 'contaminated') {
        // Streak break: reset & restart current level cleanly from Question 1/10
        startRun(session.level);
        return;
      }
      const adv = Core.nextQuestion(session);
      if (adv.finished) {
        if (session.level === 1 && Core.getNextLevel(session) === 2) {
          triggerOutcomeFx(true);
          showFxBanner('LEVEL 1 CLEAR! STARTING LEVEL 2', true);
          levelAdvanceTimeout = setTimeout(() => {
            startRun(2);
          }, 1500);
        } else {
          showScoreboard();
        }
      } else {
        renderQuestion();
      }
    }, outcome === 'sealed' ? 1850 : 4050);
  }

  function selectChoice(choiceKey) {
    if (!session || session.status !== 'playing' || session.bottleState !== 'open') return;
    const res = Core.submitAnswer(session, choiceKey);
    if (!res.valid) return;
    handleOutcome(res.outcome, choiceKey, res.correctAnswer);
  }

  function showScoreboard() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    AudioMgr.stopAll();
    const stars = Core.calculateStars(session);

    saveData = Core.recordRunResult(saveData, session);
    Core.saveGameData(window.localStorage, saveData);

    els.sbTitle.textContent = session.level === 2
      ? 'Level 2 Clear! Master Lab Champion'
      : (stars >= 2 ? 'Sample Protected!' : 'Lab Run Complete');
    els.sbStars.textContent = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
    els.sbScore.textContent = session.score.toLocaleString();
    els.sbSealed.textContent = `${session.correctCount} / ${session.questions.length}`;
    els.sbContaminated.textContent = `${session.contaminatedCount} / ${session.questions.length}`;
    els.sbStreak.textContent = String(session.bestStreak);

    els.sbList.innerHTML = '';
    session.results.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'sb-row';
      row.innerHTML = `
        <span><strong>Q${idx + 1}:</strong> ${r.question}</span>
        <span class="sb-row-tag ${r.outcome}">${
          r.outcome === 'sealed' ? `SEALED (+${r.points})` : `CONTAMINATED (${r.correctAnswer})`
        }</span>
      `;
      els.sbList.appendChild(row);
    });

    showScreen('scoreboard');
  }

  function tickLoop(ts) {
    if (activeScreen !== 'game' || !session || session.status !== 'playing') {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 500px)').matches) {
      lastTs = ts;
      rafId = requestAnimationFrame(tickLoop);
      return;
    }

    if (session.bottleState === 'open') {
      const res = Core.tickTimer(session, dt);
      updateBacteriaRush();
      if (res.expired) {
        handleOutcome('contaminated', 'TIMEOUT', res.correctAnswer);
      }
    }
    rafId = requestAnimationFrame(tickLoop);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = requestAnimationFrame(tickLoop);
  }

  // ==================== DRAG & DROP ANSWER PILLS ONTO LID ====================
  let activeDrag = null;

  function cancelActiveDrag() {
    if (!activeDrag) return;
    if (activeDrag.ghost && activeDrag.ghost.parentNode) {
      activeDrag.ghost.parentNode.removeChild(activeDrag.ghost);
    }
    if (activeDrag.btn) {
      activeDrag.btn.classList.remove('is-dragging');
    }
    if (els.lidDropzone) {
      els.lidDropzone.classList.remove('is-drag-active', 'is-drag-over');
    }
    activeDrag = null;
  }

  function isPointerOverLid(clientX, clientY) {
    const target = els.jarLid || els.lidDropzone;
    if (!target) return false;
    const r = target.getBoundingClientRect();
    const pad = 26;
    return (
      clientX >= r.left - pad &&
      clientX <= r.right + pad &&
      clientY >= r.top - pad &&
      clientY <= r.bottom + pad
    );
  }

  function setupChoiceDrag() {
    ['A', 'B', 'C', 'D'].forEach((k) => {
      const btn = els.choiceButtons[k];
      if (!btn) return;

      btn.addEventListener('pointerdown', (e) => {
        if (!session || session.status !== 'playing' || session.bottleState !== 'open') return;
        if (btn.disabled || btn.classList.contains('hidden')) return;
        e.preventDefault();
        cancelActiveDrag();

        const rect = btn.getBoundingClientRect();
        const ghost = btn.cloneNode(true);
        ghost.removeAttribute('id');
        ghost.className = 'answer-btn answer-drag-ghost';
        ghost.style.width = `${rect.width}px`;
        ghost.style.height = `${rect.height}px`;
        ghost.style.left = `${e.clientX}px`;
        ghost.style.top = `${e.clientY}px`;
        const ghostText = ghost.querySelector('.answer-content');
        if (ghostText) {
          ghostText.removeAttribute('id');
          ghostText.style.fontSize = window.getComputedStyle(els.choiceTexts[k]).fontSize;
        }
        document.body.appendChild(ghost);

        btn.classList.add('is-dragging');
        if (els.lidDropzone) els.lidDropzone.classList.add('is-drag-active');
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}

        activeDrag = {
          key: k,
          btn,
          ghost,
          pointerId: e.pointerId
        };
      });

      btn.addEventListener('pointermove', (e) => {
        if (!activeDrag || activeDrag.pointerId !== e.pointerId) return;
        e.preventDefault();
        activeDrag.ghost.style.left = `${e.clientX}px`;
        activeDrag.ghost.style.top = `${e.clientY}px`;
        const over = isPointerOverLid(e.clientX, e.clientY);
        activeDrag.ghost.classList.toggle('is-over-lid', over);
        if (els.lidDropzone) els.lidDropzone.classList.toggle('is-drag-over', over);
      });

      function finishDrag(e) {
        if (!activeDrag || activeDrag.pointerId !== e.pointerId) return;
        const droppedOnLid = isPointerOverLid(e.clientX, e.clientY);
        const key = activeDrag.key;
        cancelActiveDrag();
        if (droppedOnLid) {
          selectChoice(key);
        }
      }

      btn.addEventListener('pointerup', finishDrag);
      btn.addEventListener('pointercancel', () => cancelActiveDrag());
    });
  }

  setupChoiceDrag();

  els.btnStartGame.addEventListener('click', () => startRun(1));
  els.btnPlayAgain.addEventListener('click', () => startRun(1));
  els.btnSbGallery.addEventListener('click', () => { window.location.href = '../../index.html'; });
  els.btnGlobalMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    updateMuteIcon();
  });
  els.btnGlobalClose.addEventListener('click', () => {
    cancelActiveDrag();
    clearAllTimers();
    AudioMgr.stopAll();
    if (activeScreen === 'game' || activeScreen === 'scoreboard') {
      showScreen('landing');
    } else {
      window.location.href = '../../index.html';
    }
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') {
      saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
      Core.saveGameData(window.localStorage, saveData);
      updateMuteIcon();
      return;
    }
    if (k === 'escape') { els.btnGlobalClose.click(); return; }
    if (activeScreen !== 'game' || !session || session.status !== 'playing') return;
    if (k === 'r') { startRun(session.level); return; }
    const keyMap = { a: 'A', '1': 'A', b: 'B', '2': 'B', c: 'C', '3': 'C', d: 'D', '4': 'D' };
    if (keyMap[k]) selectChoice(keyMap[k]);
  });

  window.addEventListener('resize', () => requestAnimationFrame(fitAllGameText));
  window.addEventListener('orientationchange', () => setTimeout(fitAllGameText, 120));

  runPreloader();
})();
