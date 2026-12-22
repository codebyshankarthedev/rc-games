/**
 * Dissolution (Dissolution Dash) — Game UI, Lab Interactions & Quiz Controller
 */
(function () {
  'use strict';

  const Core = window.DissolutionCore;
  const AudioMgr = new window.DissolutionAudio();

  const els = {
    globalCorners: document.getElementById('global-corners'),
    btnClose: document.getElementById('btn-close'),
    btnMute: document.getElementById('btn-mute'),
    screens: {
      title: document.getElementById('screen-title'),
      demo: document.getElementById('screen-demo'),
      home: document.getElementById('screen-home'),
      prep: document.getElementById('screen-prep'),
      quizIntro: document.getElementById('screen-quiz-intro'),
      quiz: document.getElementById('screen-quiz'),
      complete: document.getElementById('screen-complete'),
      star: document.getElementById('screen-star')
    },
    preloaderCard: document.getElementById('preloader-card'),
    preloaderPct: document.getElementById('preloader-pct'),
    preloaderFill: document.getElementById('preloader-fill'),
    titleActions: document.getElementById('title-actions'),
    btnTitlePlay: document.getElementById('btn-title-play'),
    btnTitleDemo: document.getElementById('btn-title-demo'),

    // Demo
    demoSpeechText: document.getElementById('demo-speech-text'),
    demoVisualSlot: document.getElementById('demo-visual-slot'),
    demoCharImg: document.getElementById('demo-char-img'),
    demoPropSlot: document.getElementById('demo-prop-slot'),
    demoDots: document.getElementById('demo-dots'),
    btnDemoNext: document.getElementById('btn-demo-next'),

    // Home
    btnMissionStart: document.getElementById('btn-mission-start'),

    // STP Overlay
    stpOverlay: document.getElementById('stp-overlay'),
    stpSize: document.getElementById('stp-size'),
    stpVolume: document.getElementById('stp-volume'),
    stpTemp: document.getElementById('stp-temp'),
    stpLabel: document.getElementById('stp-label'),
    stpCountSec: document.getElementById('stp-count-sec'),

    // Prep HUD & Panes
    btnPrepPause: document.getElementById('btn-prep-pause'),
    hudVesselNum: document.getElementById('hud-vessel-num'),
    prepTimerBadge: document.getElementById('prep-timer-badge'),
    prepTimerText: document.getElementById('prep-timer-text'),
    stepDots: Array.from(document.querySelectorAll('.step-dot')),
    btnStpPeek: document.getElementById('btn-stp-peek'),
    stpCdLabel: document.getElementById('stp-cd-label'),
    prepStepTitle: document.getElementById('prep-step-title'),
    panes: {
      0: document.getElementById('pane-vessel'),
      1: document.getElementById('pane-label'),
      2: document.getElementById('pane-liquid'),
      3: document.getElementById('pane-meniscus'),
      4: document.getElementById('pane-lid'),
      5: document.getElementById('pane-heating')
    },

    // Step 0
    vesselSelectPreview: document.getElementById('vessel-select-preview'),
    vesselChoices: Array.from(document.querySelectorAll('.vessel-choice')),
    btnStep0Next: document.getElementById('btn-step0-next'),

    // Step 1
    labelVesselVis: document.getElementById('label-vessel-vis'),
    vesselLabelSlot: document.getElementById('vessel-label-slot'),
    labelPills: Array.from(document.querySelectorAll('.label-pill')),
    btnStep1Next: document.getElementById('btn-step1-next'),

    // Step 2
    btnPour50: document.getElementById('btn-pour-50'),
    btnPour100: document.getElementById('btn-pour-100'),
    pourReadout: document.getElementById('pour-readout'),
    liquidVesselVis: document.getElementById('liquid-vessel-vis'),
    liquidFillBar: document.getElementById('liquid-fill-bar'),
    liquidTag: document.getElementById('liquid-tag'),
    btnStep2Next: document.getElementById('btn-step2-next'),

    // Step 3
    btnMeniscusMinus: document.getElementById('btn-meniscus-minus'),
    btnMeniscusPlus: document.getElementById('btn-meniscus-plus'),
    meniscusTargetLine: document.getElementById('meniscus-target-line'),
    meniscusFill: document.getElementById('meniscus-fill'),
    meniscusReadout: document.getElementById('meniscus-readout'),
    btnStep3Confirm: document.getElementById('btn-step3-confirm'),

    // Step 4
    lidVesselVis: document.getElementById('lid-vessel-vis'),
    fittedLid: document.getElementById('fitted-lid'),
    lidLiquidFill: document.getElementById('lid-liquid-fill'),
    lidTag: document.getElementById('lid-tag'),
    lidChoices: Array.from(document.querySelectorAll('.lid-choice')),
    btnStep4Next: document.getElementById('btn-step4-next'),

    // Step 5
    heatVesselVis: document.getElementById('heat-vessel-vis'),
    heatFittedLid: document.getElementById('heat-fitted-lid'),
    heatLiquidFill: document.getElementById('heat-liquid-fill'),
    heatTag: document.getElementById('heat-tag'),
    chamberGlow: document.getElementById('chamber-glow'),
    tempReadout: document.getElementById('temp-readout'),
    tempSlider: document.getElementById('temp-slider'),
    btnTurnOn: document.getElementById('btn-turn-on'),

    // Modals
    prepModal: document.getElementById('prep-modal'),
    prepModalBadge: document.getElementById('prep-modal-badge'),
    prepModalVisual: document.getElementById('prep-modal-visual'),
    prepModalDesc: document.getElementById('prep-modal-desc'),
    btnPrepModalCta: document.getElementById('btn-prep-modal-cta'),

    pauseModal: document.getElementById('pause-modal'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartAll: document.getElementById('btn-restart-all'),

    // Quiz
    btnQuizStart: document.getElementById('btn-quiz-start'),
    btnQuizPause: document.getElementById('btn-quiz-pause'),
    hudQuizNum: document.getElementById('hud-quiz-num'),
    quizTimerBadge: document.getElementById('quiz-timer-badge'),
    quizTimerText: document.getElementById('quiz-timer-text'),
    quizPrompt: document.getElementById('quiz-prompt'),
    btnPicLeft: document.getElementById('btn-pic-left'),
    btnPicRight: document.getElementById('btn-pic-right'),
    picFrameLeft: document.getElementById('pic-frame-left'),
    picFrameRight: document.getElementById('pic-frame-right'),
    quizFeedbackBar: document.getElementById('quiz-feedback-bar'),
    quizFbBadge: document.getElementById('quiz-fb-badge'),
    quizFbText: document.getElementById('quiz-fb-text'),

    // Complete & Star
    finalScoreText: document.getElementById('final-score-text'),
    btnMissionFinish: document.getElementById('btn-mission-finish'),
    starRewardImg: document.getElementById('star-reward-img'),
    starTitle: document.getElementById('star-title'),
    starDesc: document.getElementById('star-desc'),
    starTotalPill: document.getElementById('star-total-pill'),
    btnPlayAgain: document.getElementById('btn-play-again')
  };

  const DEMO_SLIDES = [
    {
      speech: 'Welcome to the Dissolution Lab!',
      char: '../dissolution-assets/art/scientist.svg',
      propHtml: '',
      chips: []
    },
    {
      speech: "Let's prepare 5 vessels as per the STP.",
      char: '../dissolution-assets/art/scientist.svg',
      propHtml: '<div class="prop-badge-card">STP</div>',
      chips: []
    },
    {
      speech: 'Read for 5 seconds. Recheck every 10 seconds.',
      char: '../dissolution-assets/art/specialist.svg',
      propHtml: '<div class="prop-badge-card is-red">⏱ 10s</div>',
      chips: []
    },
    {
      speech: 'Follow these 6 lab steps in order:',
      char: '../dissolution-assets/art/scientist.svg',
      propHtml: '',
      chips: ['Select vessel', 'Label vessel', 'Collect liquid', 'Adjust meniscus', 'Select lid', 'Set temperature']
    },
    {
      speech: '30 seconds per vessel!',
      char: '../dissolution-assets/art/scientist.svg',
      propHtml: '<div class="prop-badge-card is-red">⏱ 30s</div>',
      chips: []
    },
    {
      speech: 'Next, identify 10 laboratory errors.',
      char: '../dissolution-assets/art/specialist.svg',
      propHtml: '<div class="prop-badge-card">? | ?</div>',
      chips: []
    },
    {
      speech: "Ready? Let's begin!",
      char: '../dissolution-assets/art/specialist.svg',
      propHtml: '',
      chips: [],
      ctaText: 'Play Demo ▶'
    }
  ];

  const STEP_TITLES = [
    'Select Vessel',
    'Label the Vessel',
    'Collect Liquid',
    'Meniscus Check',
    'Select Lid (Optional)',
    'Heating Chamber'
  ];

  let saveData = Core.loadSaveData(window.localStorage);
  let activeScreen = 'title';
  let demoIndex = 0;
  let mission = null;
  let rafId = 0;
  let lastTs = 0;
  let stpTimer = 0;
  let quizLock = false;
  let quizNextTimer = 0;
  let preloadedImages = [];

  AudioMgr.setMuted(!!saveData.muted);
  els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';

  function showScreen(name) {
    activeScreen = name;
    Object.keys(els.screens).forEach((k) => {
      if (els.screens[k]) els.screens[k].classList.toggle('active', k === name);
    });
    const inGame = name === 'prep' || name === 'quiz' || name === 'quizIntro';
    if (els.globalCorners) els.globalCorners.classList.toggle('in-game', inGame);
    if (inGame) {
      AudioMgr.playBgm('lab', 450);
    } else {
      AudioMgr.playBgm('menu', 450);
    }
  }

  function runPreloader() {
    const finish = () => {
      els.preloaderCard.classList.add('hidden');
      els.titleActions.classList.remove('hidden');
    };
    if (window.RCMedia && typeof window.RCMedia.preloadAll === 'function') {
      window.RCMedia.preloadAll({
        manifest: Core.ASSET_MANIFEST,
        audioMgr: AudioMgr,
        onItem: (_item, res) => {
          if (res && res.image) preloadedImages.push(res.image);
        },
        onProgress: ({ pct }) => {
          els.preloaderPct.textContent = `${pct}%`;
          els.preloaderFill.style.width = `${pct}%`;
        }
      }).then(finish);
      return;
    }
    finish();
  }

  function renderDemoSlide() {
    const s = DEMO_SLIDES[demoIndex] || DEMO_SLIDES[0];
    els.demoSpeechText.textContent = s.speech;
    els.demoCharImg.src = s.char;
    els.demoPropSlot.innerHTML = s.propHtml || '';
    els.demoVisualSlot.innerHTML = (s.chips || []).map((c) => `<span class="demo-step-chip">${c}</span>`).join('');
    els.demoDots.innerHTML = DEMO_SLIDES.map((_, idx) => `<span class="demo-dot${idx === demoIndex ? ' active' : ''}"></span>`).join('');
    if (s.ctaText) {
      els.btnDemoNext.textContent = s.ctaText;
      els.btnDemoNext.classList.remove('btn-purple');
      els.btnDemoNext.classList.add('btn-green');
    } else {
      els.btnDemoNext.textContent = 'Next ▶';
      els.btnDemoNext.classList.remove('btn-green');
      els.btnDemoNext.classList.add('btn-purple');
    }
  }

  function showStpPreview(durationSec, onClose) {
    clearInterval(stpTimer);
    if (!mission || !mission.vessel) return;
    const stp = mission.vessel.stp;
    els.stpSize.textContent = `${stp.vesselSize} mL`;
    els.stpVolume.textContent = `${stp.volume} mL`;
    els.stpTemp.textContent = `${stp.tempC.toFixed(1)} °C`;
    els.stpLabel.textContent = stp.label;

    let left = Math.max(1, Math.round(durationSec || Core.STP_PREVIEW_SEC));
    els.stpCountSec.textContent = String(left);
    els.stpOverlay.classList.remove('hidden');
    AudioMgr.playSfx('stp');

    stpTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(stpTimer);
        els.stpOverlay.classList.add('hidden');
        if (onClose) onClose();
      } else {
        els.stpCountSec.textContent = String(left);
      }
    }, 1000);
  }

  function formatTimer(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function applyVesselSizeClass(el, sizeMl) {
    if (!el) return;
    el.classList.remove('size-500', 'size-1000', 'size-2000');
    if (sizeMl === 500 || sizeMl === 1000 || sizeMl === 2000) {
      el.classList.add(`size-${sizeMl}`);
    }
  }

  function updatePrepVisuals() {
    if (!mission || !mission.vessel) return;
    const v = mission.vessel;
    const stp = v.stp;
    const vesselCapacity = v.selectedSize || stp.vesselSize || 1000;
    const fillPct = Math.max(0, Math.min(92, Math.round((v.collectedMl / vesselCapacity) * 85)));

    els.hudVesselNum.textContent = `Vessel ${v.stp.vesselIndex}/${Core.VESSEL_COUNT}`;
    els.prepTimerText.textContent = formatTimer(v.timeLeft);
    els.prepTimerBadge.classList.toggle('is-urgent', v.timeLeft <= 8);

    // Step dots & panes
    els.stepDots.forEach((dot, idx) => {
      dot.classList.toggle('done', idx < v.stepIndex);
      dot.classList.toggle('current', idx === v.stepIndex);
    });
    Object.keys(els.panes).forEach((k) => {
      els.panes[k].classList.toggle('active', Number(k) === v.stepIndex);
    });
    els.prepStepTitle.textContent = STEP_TITLES[v.stepIndex] || 'Prepare Vessel';

    // STP cooldown badge
    const onCd = v.stpCooldownLeft > 0;
    els.btnStpPeek.classList.toggle('is-cooldown', onCd);
    els.stpCdLabel.classList.toggle('hidden', !onCd);
    if (onCd) {
      els.stpCdLabel.textContent = `${Math.ceil(v.stpCooldownLeft)}s`;
    }

    // Step 0: Vessel preview
    els.vesselChoices.forEach((btn) => {
      btn.classList.toggle('selected', Number(btn.dataset.size) === v.selectedSize);
    });
    els.btnStep0Next.disabled = !v.selectedSize;
    if (v.selectedSize) {
      els.vesselSelectPreview.innerHTML = `<div class="glass-vessel size-${v.selectedSize}"><div class="vessel-rim"></div><div class="vessel-applied-tag">${v.selectedSize} mL</div></div>`;
    } else {
      els.vesselSelectPreview.innerHTML = '<div class="vessel-placeholder">Tap a vessel below</div>';
    }

    // Step 1: Label
    applyVesselSizeClass(els.labelVesselVis, v.selectedSize);
    els.labelPills.forEach((p) => p.classList.toggle('selected', p.dataset.label === v.selectedLabel));
    if (v.selectedLabel) {
      els.vesselLabelSlot.textContent = v.selectedLabel;
      els.vesselLabelSlot.classList.add('applied');
      els.btnStep1Next.disabled = false;
    } else {
      els.vesselLabelSlot.textContent = '?';
      els.vesselLabelSlot.classList.remove('applied');
      els.btnStep1Next.disabled = true;
    }

    // Step 2: Liquid Collection
    applyVesselSizeClass(els.liquidVesselVis, v.selectedSize);
    els.pourReadout.textContent = `${v.collectedMl} mL`;
    els.liquidFillBar.style.height = `${fillPct}%`;
    els.liquidTag.textContent = v.selectedLabel || '---';

    // Step 3: Meniscus Check (dashed red target matches STP volume fraction)
    const targetPct = Math.max(20, Math.min(84, Math.round((stp.volume / vesselCapacity) * 85)));
    els.meniscusTargetLine.style.bottom = `${targetPct}%`;
    els.meniscusFill.style.height = `${fillPct}%`;
    els.meniscusReadout.textContent = `${v.collectedMl} mL`;

    // Step 4: Lid Selection
    applyVesselSizeClass(els.lidVesselVis, v.selectedSize);
    els.lidLiquidFill.style.height = `${fillPct}%`;
    els.lidTag.textContent = v.selectedLabel || '---';
    els.lidChoices.forEach((c) => c.classList.toggle('selected', Number(c.dataset.lid) === v.selectedLid));
    els.fittedLid.classList.toggle('hidden', !v.selectedLid);

    // Step 5: Heating Chamber
    applyVesselSizeClass(els.heatVesselVis, v.selectedSize);
    els.heatLiquidFill.style.height = `${fillPct}%`;
    els.heatTag.textContent = v.selectedLabel || '---';
    els.heatFittedLid.classList.toggle('hidden', !v.selectedLid);
    els.tempSlider.value = String(v.tempC);
    els.tempReadout.textContent = `${v.tempC.toFixed(1)} °C`;
  }

  function showPrepModal(badgeText, isError, desc, ctaText, onClick) {
    els.prepModalBadge.textContent = badgeText;
    els.prepModalBadge.classList.toggle('badge-error', !!isError);
    els.prepModalDesc.textContent = desc;
    els.btnPrepModalCta.textContent = ctaText;
    els.prepModal.classList.remove('hidden');
    els.btnPrepModalCta.onclick = () => {
      AudioMgr.playSfx('click');
      els.prepModal.classList.add('hidden');
      if (onClick) onClick();
    };
  }

  function startVesselWithPreview(vesselIdx) {
    Core.startVesselPrep(mission, vesselIdx);
    mission.paused = true; // Pause prep countdown while 5s STP preview is visible
    showScreen('prep');
    updatePrepVisuals();
    showStpPreview(Core.STP_PREVIEW_SEC, () => {
      mission.paused = false;
      lastTs = 0;
      if (!rafId) rafId = requestAnimationFrame(tickLoop);
    });
  }

  function startNewMission() {
    mission = Core.createMission();
    els.prepModal.classList.add('hidden');
    els.pauseModal.classList.add('hidden');
    els.chamberGlow.classList.remove('active');
    startVesselWithPreview(0);
  }

  function handleHeatingTurnOn() {
    if (!mission || mission.phase !== 'prep') return;
    mission.paused = true;
    AudioMgr.playSfx('heat');
    els.chamberGlow.classList.add('active');
    els.btnTurnOn.disabled = true;

    setTimeout(() => {
      els.chamberGlow.classList.remove('active');
      els.btnTurnOn.disabled = false;
      const res = Core.evaluateHeatingResult(mission);
      if (res.ok) {
        AudioMgr.playSfx('success');
        if (res.allVesselsDone) {
          showPrepModal(
            'Level 1 Complete!',
            false,
            'All 5 dissolution vessels were prepared accurately as per the STP!',
            'Next Phase ▶',
            () => {
              Core.advanceAfterVesselSuccess(mission);
              showScreen('quizIntro');
            }
          );
        } else {
          showPrepModal(
            `Vessel ${res.vesselNumber} Completed!`,
            false,
            'Prepared cleanly within STP limits. Proceed to the next vessel!',
            'Continue ▶',
            () => {
              const next = Core.advanceAfterVesselSuccess(mission);
              startVesselWithPreview(next.vesselIdx);
            }
          );
        }
      } else {
        AudioMgr.playSfx('error');
        showPrepModal(
          res.title,
          true,
          `${res.message} Retry restarts all 5 vessels.`,
          'Retry ↺',
          () => {
            Core.retryAllVessels(mission);
            startVesselWithPreview(0);
          }
        );
      }
    }, 680);
  }

  // Crisp cartoon SVG illustrations for each of the 10 Quiz questions
  function renderQuizSceneSvg(scene, isCorrectSide) {
    const vesselBody = (content, extra) => `
      <svg viewBox="0 0 140 175" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="140" height="175" fill="#e0f2fe"/>
        <rect x="12" y="138" width="116" height="24" rx="6" fill="#7c3aed" stroke="#0b1c36" stroke-width="4"/>
        ${extra || ''}
        <rect x="34" y="34" width="72" height="104" rx="16" fill="#ffffff" fill-opacity="0.92" stroke="#0b1c36" stroke-width="4.5"/>
        <rect x="28" y="26" width="84" height="12" rx="6" fill="#f8fafc" stroke="#0b1c36" stroke-width="4"/>
        ${content}
      </svg>`;

    switch (scene) {
      case 'vessel-integrity':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="72" width="64" height="62" rx="10" fill="#38bdf8"/>')
          : vesselBody('<rect x="38" y="72" width="64" height="62" rx="10" fill="#38bdf8"/><path d="M55 44 L72 68 L58 88 L76 112" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>');
      case 'vessel-label':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="74" width="64" height="60" rx="10" fill="#38bdf8"/><rect x="48" y="84" width="44" height="22" rx="6" fill="#fde047" stroke="#0b1c36" stroke-width="3"/><text x="70" y="99" font-size="13" font-weight="900" text-anchor="middle" fill="#0b1c36">V-01</text>')
          : vesselBody('<rect x="38" y="74" width="64" height="60" rx="10" fill="#38bdf8"/><text x="70" y="100" font-size="22" font-weight="900" text-anchor="middle" fill="#ef4444">?</text>');
      case 'meniscus-level':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="78" width="64" height="56" rx="10" fill="#38bdf8"/><line x1="36" y1="78" x2="104" y2="78" stroke="#ef4444" stroke-width="4" stroke-dasharray="6 4"/>')
          : vesselBody('<rect x="38" y="106" width="64" height="28" rx="8" fill="#38bdf8"/><line x1="36" y1="68" x2="104" y2="68" stroke="#ef4444" stroke-width="4" stroke-dasharray="6 4"/>');
      case 'vessel-lid':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/><rect x="26" y="18" width="88" height="10" rx="5" fill="#cbd5e1" stroke="#0b1c36" stroke-width="4"/><rect x="58" y="8" width="24" height="10" rx="4" fill="#e2e8f0" stroke="#0b1c36" stroke-width="3.5"/>')
          : vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/><path d="M54 16 Q60 6 54 0 M84 16 Q90 6 84 0" stroke="#94a3b8" stroke-width="3.5" fill="none"/>');
      case 'bath-temperature':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/><rect x="40" y="48" width="60" height="22" rx="6" fill="#22c55e" stroke="#0b1c36" stroke-width="3"/><text x="70" y="63" font-size="12" font-weight="900" text-anchor="middle" fill="#fff">37.0°C</text>')
          : vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#f97316"/><rect x="40" y="48" width="60" height="22" rx="6" fill="#ef4444" stroke="#0b1c36" stroke-width="3"/><text x="70" y="63" font-size="12" font-weight="900" text-anchor="middle" fill="#fff">50.0°C</text>');
      case 'paddle-alignment':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/><line x1="70" y1="14" x2="70" y2="118" stroke="#475569" stroke-width="6"/><rect x="52" y="114" width="36" height="10" rx="3" fill="#64748b" stroke="#0b1c36" stroke-width="3"/>')
          : vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/><line x1="58" y1="14" x2="88" y2="118" stroke="#ef4444" stroke-width="6"/><rect x="68" y="112" width="34" height="10" rx="3" fill="#ef4444" stroke="#0b1c36" stroke-width="3" transform="rotate(14 85 117)"/>');
      case 'degassed-media':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="72" width="64" height="62" rx="10" fill="#38bdf8"/><ellipse cx="70" cy="126" rx="10" ry="5" fill="#fde047" stroke="#0b1c36" stroke-width="2.5"/>')
          : vesselBody('<rect x="38" y="72" width="64" height="62" rx="10" fill="#38bdf8"/><circle cx="52" cy="92" r="6" fill="#fff"/><circle cx="82" cy="86" r="7" fill="#fff"/><circle cx="62" cy="112" r="6" fill="#fff"/><circle cx="86" cy="116" r="5" fill="#fff"/><circle cx="70" cy="100" r="8" fill="#fff"/>');
      case 'tablet-placement':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="72" width="64" height="62" rx="10" fill="#38bdf8"/><ellipse cx="70" cy="126" rx="11" ry="5" fill="#fde047" stroke="#0b1c36" stroke-width="3"/>')
          : vesselBody('<rect x="38" y="72" width="64" height="62" rx="10" fill="#38bdf8"/><ellipse cx="52" cy="126" rx="10" ry="5" fill="#fde047" stroke="#0b1c36" stroke-width="3"/><ellipse cx="86" cy="84" rx="10" ry="5" fill="#fde047" stroke="#0b1c36" stroke-width="3"/>');
      case 'bench-ppe':
        return isCorrectSide
          ? vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/><circle cx="114" cy="122" r="14" fill="#38bdf8" stroke="#0b1c36" stroke-width="3.5"/><text x="114" y="127" font-size="14" font-weight="900" text-anchor="middle" fill="#fff">✓</text>')
          : vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/>', '<ellipse cx="30" cy="144" rx="22" ry="7" fill="#38bdf8" stroke="#0b1c36" stroke-width="2.5"/><ellipse cx="112" cy="146" rx="18" ry="6" fill="#38bdf8" stroke="#0b1c36" stroke-width="2.5"/>');
      case 'proper-fill':
      default:
        return isCorrectSide
          ? vesselBody('<rect x="38" y="76" width="64" height="58" rx="10" fill="#38bdf8"/>')
          : vesselBody('<rect x="38" y="38" width="64" height="96" rx="10" fill="#38bdf8"/><path d="M32 34 L20 120 M108 34 L120 120" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>');
    }
  }

  function renderQuizQuestion() {
    clearTimeout(quizNextTimer);
    quizLock = false;
    const q = Core.getCurrentQuestion(mission);
    if (!q) return;

    els.hudQuizNum.textContent = `Question ${mission.currentQuestionIdx + 1}/${mission.questions.length}`;
    els.quizPrompt.textContent = q.prompt;
    els.quizTimerText.textContent = formatTimer(mission.quizTimeLeft);
    els.quizTimerBadge.classList.toggle('is-urgent', mission.quizTimeLeft <= 5);
    els.quizFeedbackBar.classList.add('hidden');

    [els.btnPicLeft, els.btnPicRight].forEach((b) => {
      b.disabled = false;
      b.classList.remove('is-correct', 'is-wrong');
    });

    els.picFrameLeft.innerHTML = renderQuizSceneSvg(q.scene, q.correctSide === 'left');
    els.picFrameRight.innerHTML = renderQuizSceneSvg(q.scene, q.correctSide === 'right');
  }

  function handleQuizChoice(side) {
    if (quizLock || !mission || mission.phase !== 'quiz') return;
    quizLock = true;
    const res = Core.submitQuizAnswer(mission, side);
    if (!res.valid) return;

    AudioMgr.playSfx(res.correct ? 'success' : 'error');
    const chosenBtn = side === 'left' ? els.btnPicLeft : els.btnPicRight;
    const correctBtn = res.correctSide === 'left' ? els.btnPicLeft : els.btnPicRight;
    chosenBtn.classList.add(res.correct ? 'is-correct' : 'is-wrong');
    if (!res.correct) correctBtn.classList.add('is-correct');
    els.btnPicLeft.disabled = true;
    els.btnPicRight.disabled = true;

    els.quizFbBadge.textContent = res.correct ? 'Correct!' : 'Wrong!';
    els.quizFbBadge.classList.toggle('is-wrong', !res.correct);
    els.quizFbText.textContent = res.explanation;
    els.quizFeedbackBar.classList.remove('hidden');

    quizNextTimer = setTimeout(() => {
      const adv = Core.nextQuizQuestion(mission);
      if (adv.done) {
        AudioMgr.playSfx('complete');
        els.finalScoreText.textContent = `Final Score: ${adv.score}/${adv.total}`;
        showScreen('complete');
      } else {
        renderQuizQuestion();
      }
    }, 1850);
  }

  function showStarScreen() {
    const res = Core.recordMissionStar(saveData, mission);
    saveData = res.save;
    Core.saveGameData(window.localStorage, saveData);
    AudioMgr.playSfx('complete');

    if (res.starEarnedNow) {
      els.starRewardImg.classList.remove('is-greyed');
      els.starTitle.textContent = 'New Star Unlocked!';
      els.starDesc.textContent = 'Great work preparing all 5 vessels and identifying lab errors today!';
    } else {
      els.starRewardImg.classList.add('is-greyed');
      els.starTitle.textContent = 'Daily Limit Reached!';
      els.starDesc.textContent = 'Come back tomorrow for another star!';
    }
    els.starTotalPill.textContent = `Total Stars: ${saveData.totalStars} ★`;
    showScreen('star');
  }

  function tickLoop(ts) {
    if (!mission || (activeScreen !== 'prep' && activeScreen !== 'quiz')) {
      rafId = 0;
      lastTs = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (activeScreen === 'prep' && mission.phase === 'prep' && !mission.paused) {
      const tRes = Core.tickPrepTimer(mission, dt);
      updatePrepVisuals();
      if (tRes.expired) {
        AudioMgr.playSfx('error');
        showPrepModal(
          tRes.title,
          true,
          `${tRes.message} Retry restarts all 5 vessels.`,
          'Retry ↺',
          () => {
            Core.retryAllVessels(mission);
            startVesselWithPreview(0);
          }
        );
      }
    } else if (activeScreen === 'quiz' && mission.phase === 'quiz' && !mission.paused && !quizLock) {
      const qRes = Core.tickQuizTimer(mission, dt);
      els.quizTimerText.textContent = formatTimer(mission.quizTimeLeft);
      els.quizTimerBadge.classList.toggle('is-urgent', mission.quizTimeLeft <= 5);
      if (qRes.expired) {
        quizLock = true;
        AudioMgr.playSfx('error');
        const rightBtn = qRes.correctSide === 'left' ? els.btnPicLeft : els.btnPicRight;
        rightBtn.classList.add('is-correct');
        els.btnPicLeft.disabled = true;
        els.btnPicRight.disabled = true;
        els.quizFbBadge.textContent = "Time's Up!";
        els.quizFbBadge.classList.add('is-wrong');
        els.quizFbText.textContent = qRes.explanation;
        els.quizFeedbackBar.classList.remove('hidden');
        quizNextTimer = setTimeout(() => {
          const adv = Core.nextQuizQuestion(mission);
          if (adv.done) {
            AudioMgr.playSfx('complete');
            els.finalScoreText.textContent = `Final Score: ${adv.score}/${adv.total}`;
            showScreen('complete');
          } else {
            renderQuizQuestion();
          }
        }, 1850);
      }
    }

    rafId = requestAnimationFrame(tickLoop);
  }

  // Event Bindings
  els.btnMute.addEventListener('click', () => {
    saveData.muted = AudioMgr.setMuted(!AudioMgr.muted);
    Core.saveGameData(window.localStorage, saveData);
    els.btnMute.textContent = AudioMgr.muted ? '🔇' : '🔊';
  });

  els.btnClose.addEventListener('click', () => {
    clearInterval(stpTimer);
    clearTimeout(quizNextTimer);
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (activeScreen === 'demo' || activeScreen === 'home' || activeScreen === 'complete' || activeScreen === 'star') {
      showScreen('title');
    } else {
      const fromParam = new URLSearchParams(window.location.search).get('from') || 'rc-games';
      window.location.href = '../../index.html?view=' + encodeURIComponent(fromParam);
    }
  });

  els.btnTitlePlay.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('click');
    showScreen('home');
  });

  els.btnTitleDemo.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('click');
    demoIndex = 0;
    renderDemoSlide();
    showScreen('demo');
  });

  els.btnDemoNext.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    if (demoIndex < DEMO_SLIDES.length - 1) {
      demoIndex += 1;
      renderDemoSlide();
    } else {
      showScreen('home');
    }
  });

  els.btnMissionStart.addEventListener('click', () => {
    AudioMgr.unlock();
    AudioMgr.playSfx('click');
    startNewMission();
  });

  // Pause & STP Quick-Peek
  const togglePause = () => {
    if (!mission) return;
    AudioMgr.playSfx('click');
    mission.paused = true;
    els.pauseModal.classList.remove('hidden');
  };
  els.btnPrepPause.addEventListener('click', togglePause);
  els.btnQuizPause.addEventListener('click', togglePause);
  els.btnResume.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    els.pauseModal.classList.add('hidden');
    if (mission) mission.paused = false;
    lastTs = 0;
  });
  els.btnRestartAll.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    els.pauseModal.classList.add('hidden');
    clearTimeout(quizNextTimer);
    startNewMission();
  });

  els.btnStpPeek.addEventListener('click', () => {
    if (!mission || mission.phase !== 'prep') return;
    const res = Core.openStpQuickPeek(mission);
    if (!res.allowed) {
      AudioMgr.playSfx('error');
      return;
    }
    mission.paused = true;
    updatePrepVisuals();
    showStpPreview(Core.STP_PREVIEW_SEC, () => {
      mission.paused = false;
      lastTs = 0;
    });
  });

  // Prep Steps 0..5
  els.vesselChoices.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!mission) return;
      AudioMgr.playSfx('click');
      Core.setVesselSize(mission, Number(btn.dataset.size));
      updatePrepVisuals();
    });
  });
  els.btnStep0Next.addEventListener('click', () => {
    if (!mission || !mission.vessel.selectedSize) return;
    AudioMgr.playSfx('click');
    mission.vessel.stepIndex = 1;
    updatePrepVisuals();
  });

  els.labelPills.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!mission) return;
      AudioMgr.playSfx('click');
      Core.setVesselLabel(mission, btn.dataset.label);
      updatePrepVisuals();
    });
  });
  els.btnStep1Next.addEventListener('click', () => {
    if (!mission || !mission.vessel.selectedLabel) return;
    AudioMgr.playSfx('click');
    mission.vessel.stepIndex = 2;
    updatePrepVisuals();
  });

  els.btnPour50.addEventListener('click', () => {
    if (!mission) return;
    AudioMgr.playSfx('pour');
    Core.addLiquid(mission, 50);
    updatePrepVisuals();
  });
  els.btnPour100.addEventListener('click', () => {
    if (!mission) return;
    AudioMgr.playSfx('pour');
    Core.addLiquid(mission, 100);
    updatePrepVisuals();
  });
  els.btnStep2Next.addEventListener('click', () => {
    if (!mission) return;
    AudioMgr.playSfx('click');
    mission.vessel.stepIndex = 3;
    updatePrepVisuals();
  });

  els.btnMeniscusMinus.addEventListener('click', () => {
    if (!mission) return;
    AudioMgr.playSfx('tick');
    Core.adjustMeniscus(mission, -1);
    updatePrepVisuals();
  });
  els.btnMeniscusPlus.addEventListener('click', () => {
    if (!mission) return;
    AudioMgr.playSfx('tick');
    Core.adjustMeniscus(mission, 1);
    updatePrepVisuals();
  });
  els.btnStep3Confirm.addEventListener('click', () => {
    if (!mission) return;
    AudioMgr.playSfx('click');
    mission.vessel.stepIndex = 4;
    updatePrepVisuals();
  });

  els.lidChoices.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!mission) return;
      AudioMgr.playSfx('lid');
      const val = Number(btn.dataset.lid);
      Core.setLid(mission, mission.vessel.selectedLid === val ? null : val);
      updatePrepVisuals();
    });
  });
  els.btnStep4Next.addEventListener('click', () => {
    if (!mission) return;
    AudioMgr.playSfx('click');
    mission.vessel.stepIndex = 5;
    updatePrepVisuals();
  });

  els.tempSlider.addEventListener('input', () => {
    if (!mission) return;
    Core.setTemperature(mission, Number(els.tempSlider.value));
    els.tempReadout.textContent = `${mission.vessel.tempC.toFixed(1)} °C`;
  });
  els.btnTurnOn.addEventListener('click', handleHeatingTurnOn);

  // Quiz Events
  els.btnQuizStart.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    mission.phase = 'quiz';
    mission.paused = false;
    mission.quizTimeLeft = Core.QUIZ_TIME_LIMIT;
    renderQuizQuestion();
    showScreen('quiz');
    lastTs = 0;
    if (!rafId) rafId = requestAnimationFrame(tickLoop);
  });

  els.btnPicLeft.addEventListener('click', () => handleQuizChoice('left'));
  els.btnPicRight.addEventListener('click', () => handleQuizChoice('right'));

  els.btnMissionFinish.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    showStarScreen();
  });
  els.btnPlayAgain.addEventListener('click', () => {
    AudioMgr.playSfx('click');
    showScreen('home');
  });

  runPreloader();
})();
