/**
 * The Mixing Crew — Pure UMD Game Core, Dynamic Team Scheduler & State Machine
 * Zero DOM dependency so contract tests execute directly in Node.js.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.MixingCrewCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'rc_tmc_state_v6';

  const PLAYER_TIME_LIMIT = 120; // 2 minutes per player (§5.5)
  const PENALTY_SECONDS = 10; // immediate deduction per qualifying mistake (§5.5)
  const STP_VIEW_DURATION_SEC = 5; // exact 5 seconds per STP viewing (§5.1)
  const MAX_STP_VIEWS = 3; // 1 auto + 2 manual (§5.1, §5.2)
  const MANUAL_VIEW_1_UNLOCK_ELAPSED = 35; // 1st manual view unlocks at 35s (§5.2)
  const MANUAL_VIEW_2_UNLOCK_ELAPSED = 75; // 2nd manual view unlocks at 75s after #1 used (§5.2)

  // Demo slides that already have a baked green center "Next >" button in the artwork
  const DEMO_BAKED_NEXT_SLIDES = new Set([0, 1]);

  // Complete runtime asset manifest (AGENTS.md §1 zero-lag preloading)
  const ASSET_MANIFEST = {
    images: [
      'assets/the-mixing-crew-assets/tmc-game-icon-500x500.webp',
      'assets/the-mixing-crew-assets/tmc-connector-bar.webp',
      'assets/the-mixing-crew-assets/tmc-mixing-panel.webp',
      'assets/the-mixing-crew-assets/tmc-waiting-panel.webp',
      'assets/the-mixing-crew-assets/tmc-name-panel.webp',
      'assets/the-mixing-crew-assets/tmc-you-panel.webp',
      'assets/the-mixing-crew-assets/tmc-player-base-panel.webp',
      'assets/the-mixing-crew-assets/tmc-player-icon.webp',
      'assets/the-mixing-crew-assets/tmc-tick.webp',
      'assets/the-mixing-crew-assets/tmc-next-button.webp',
      // Page 1
      'assets/the-mixing-crew-assets/tmc-page-1-title/tmc-page-1-title-bg.webp',
      // Page 2 (all 10 demo slides)
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-1.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-2.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-3.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-4.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-5.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-6.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-7.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-8.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-9.webp',
      'assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-10.webp',
      // Page 3
      'assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-page-3-home-page-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-todays-recipe-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-mix-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-locked-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-demo-button.webp',
      'assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-play-button.webp',
      'assets/the-mixing-crew-assets/tmc-page-3-home-page/tmc-status-button.webp',
      // Page 4
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-page-4-1-gameplay-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-page-4-2-checklist-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-page-4-2-checklist-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-100-ml-beaker.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-90-ml-beaker.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-beaker-placeholder.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-10-ml-glassware-new.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-10-ml-glassware-used.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-shelf-jar.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-5-ml-glassware-new.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-5-ml-glassware-used.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-stp-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-stp-panel-shutter.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-timer-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-new-glassware-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-used-glassware-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-view-button.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-submit-button.webp',
      'assets/the-mixing-crew-assets/tmc-page-4-gameplay/tmc-pass-button.webp',
      // Page 5
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-1-incorrect-juice-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-2-incorrect-measure-level-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-3-time-up-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-4-wrong-checklist-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-5-cont-glassware-used-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-6-used-glassware-not-placed-panel.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-7-one-player-portion-complete-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-page-5-8-each-juice-complete-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-5-right-answer-wrong-answer/tmc-retry-button.webp',
      // Page 6
      'assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-back-button.webp',
      'assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-page-6-1-your-turn-page-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-page-6-2-waiting-for-your-turn-page-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-6-status-pages/tmc-page-6-3-your-turn-is-complete-bg.webp',
      // Page 7
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-star.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-continue-button.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-home-button.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-page-7-1-star-earned-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-page-7-2-crew-ranking-bg.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-page-7-2-crew-ranking-1st.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-page-7-2-crew-ranking-2nd.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-page-7-2-crew-ranking-3rd.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-page-7-2-crew-ranking-plain.webp',
      'assets/the-mixing-crew-assets/tmc-page-7-star-ranking-pages/tmc-page-7-3-star-already-earned-bg.webp'
    ],
    animations: [],
    videos: [],
    audio: [
      'assets/the-mixing-crew-assets/audio/tmc-bgm-menu.wav',
      'assets/the-mixing-crew-assets/audio/tmc-bgm-play.wav',
      'assets/the-mixing-crew-assets/audio/tmc-tap.wav',
      'assets/the-mixing-crew-assets/audio/tmc-clink.wav',
      'assets/the-mixing-crew-assets/audio/tmc-pour.wav',
      'assets/the-mixing-crew-assets/audio/tmc-shutter.wav',
      'assets/the-mixing-crew-assets/audio/tmc-shuffle.wav',
      'assets/the-mixing-crew-assets/audio/tmc-wrong.wav',
      'assets/the-mixing-crew-assets/audio/tmc-alert.wav',
      'assets/the-mixing-crew-assets/audio/tmc-success.wav',
      'assets/the-mixing-crew-assets/audio/tmc-victory.wav',
      'assets/the-mixing-crew-assets/audio/tmc-tick.wav'
    ]
  };

  // All 150 exact user-provided names grouped into confusable families
  const CHOCOLATE_NAMES = [
    'Chocolate sour & sweet', 'Chocolate sugar & sour', 'Chocolate cream & sugar',
    'Chocolate almond cream', 'Chocolate almond crisp', 'Chocolate cinnamon & sour',
    'Chocolate sweet & cream', 'Chocolate sour & sugar', 'Chocolate cream & crisp',
    'Chocolate almond & sugar', 'Chocolate cinnamon & sugar', 'Chocolate cream & sour',
    'Chocolate almond & sour', 'Chocolate sugar & crisp', 'Chocolate cinnamon cream',
    'Chocolate almond & cinnamon', 'Chocolate sweet & crisp', 'Chocolate sugar & almond',
    'Chocolate cinnamon & cream', 'Chocolate sour & crisp', 'Chocolate almond sugar & cream',
    'Chocolate sweet cinnamon', 'Chocolate cream & almond', 'Chocolate cinnamon & crisp',
    'Chocolate sugar & cinnamon', 'Chocolate sweet almond cream', 'Chocolate sour cinnamon & sugar',
    'Chocolate almond cream & crisp', 'Chocolate sweet & sour cream', 'Chocolate cinnamon sugar & cream'
  ];

  const ALMOND_NAMES = [
    'Almond sour & sweet', 'Almond sugar & sour', 'Almond cream & sugar',
    'Almond strawberry cream', 'Almond strawberry crisp', 'Almond cinnamon & sour',
    'Almond sweet & cream', 'Almond sour & sugar', 'Almond cream & crisp',
    'Almond strawberry & sugar', 'Almond cinnamon & sugar', 'Almond cream & sour',
    'Almond strawberry & sour', 'Almond sugar & crisp', 'Almond cinnamon cream',
    'Almond strawberry & cinnamon', 'Almond sweet & crisp', 'Almond sugar & strawberry',
    'Almond cinnamon & cream', 'Almond sour & crisp', 'Almond strawberry sugar & cream',
    'Almond sweet cinnamon', 'Almond cream & strawberry', 'Almond cinnamon & crisp',
    'Almond sugar & cinnamon', 'Almond sweet strawberry cream', 'Almond sour cinnamon & sugar',
    'Almond strawberry cream & crisp', 'Almond sweet & sour cream', 'Almond cinnamon sugar & cream'
  ];

  const PISTACHIO_NAMES = [
    'Pistachio sour & sweet', 'Pistachio sugar & sour', 'Pistachio cream & sugar',
    'Pistachio almond cream', 'Pistachio almond crisp', 'Pistachio cinnamon & sour',
    'Pistachio sweet & cream', 'Pistachio sour & sugar', 'Pistachio cream & crisp',
    'Pistachio almond & sugar', 'Pistachio cinnamon & sugar', 'Pistachio cream & sour',
    'Pistachio almond & sour', 'Pistachio sugar & crisp', 'Pistachio cinnamon cream',
    'Pistachio almond & cinnamon', 'Pistachio sweet & crisp', 'Pistachio sugar & almond',
    'Pistachio cinnamon & cream', 'Pistachio sour & crisp', 'Pistachio almond sugar & cream',
    'Pistachio sweet cinnamon', 'Pistachio cream & almond', 'Pistachio cinnamon & crisp',
    'Pistachio sugar & cinnamon', 'Pistachio sweet almond cream', 'Pistachio sour cinnamon & sugar',
    'Pistachio almond cream & crisp', 'Pistachio sweet & sour cream', 'Pistachio cinnamon sugar & cream'
  ];

  const CANDY_AE_NAMES = [
    'Almond Caramel Nougat', 'Almond Chocolate Praline', 'Almond Vanilla Truffle',
    'Apple Caramel Praline', 'Apple Cinnamon Nougat', 'Apricot Vanilla Truffle',
    'Banana Caramel Nougat', 'Banana Chocolate Praline', 'Banana Vanilla Truffle',
    'Blackberry Vanilla Praline', 'Blackberry Caramel Truffle', 'Blueberry Vanilla Nougat',
    'Caramel Almond Praline', 'Caramel Hazelnut Nougat', 'Cherry Chocolate Truffle',
    'Cherry Vanilla Praline', 'Chocolate Almond Nougat', 'Coconut Vanilla Truffle',
    'Espresso Hazelnut Praline', 'Espresso Caramel Nougat'
  ];

  const CANDY_FJ_NAMES = [
    'Fig Caramel Nougat', 'Fig Vanilla Praline', 'Fudge Almond Truffle',
    'Fudge Hazelnut Praline', 'Fudge Caramel Nougat', 'Ginger Chocolate Truffle',
    'Ginger Caramel Praline', 'Ginger Vanilla Nougat', 'Grape Vanilla Praline',
    'Guava Caramel Nougat', 'Hazelnut Chocolate Truffle', 'Hazelnut Caramel Praline',
    'Hazelnut Vanilla Nougat', 'Honey Almond Praline', 'Honey Hazelnut Nougat',
    'Honey Vanilla Truffle', 'Jackfruit Caramel Nougat', 'Jaggery Almond Praline',
    'Jaggery Coconut Nougat', 'Jasmine Vanilla Truffle'
  ];

  const CANDY_KO_NAMES = [
    'Kesar Almond Praline', 'Kesar Vanilla Nougat', 'Kiwi Vanilla Truffle',
    'Kiwi Coconut Praline', 'Kulfi Pistachio Nougat', 'Lemon Vanilla Praline',
    'Lemon Coconut Truffle', 'Lime Coconut Nougat', 'Lychee Vanilla Praline',
    'Lychee Coconut Truffle', 'Macadamia Caramel Nougat', 'Macadamia Chocolate Praline',
    'Mango Vanilla Truffle', 'Mango Coconut Nougat', 'Maple Almond Praline',
    'Maple Hazelnut Nougat', 'Mocha Caramel Truffle', 'Nutmeg Vanilla Praline',
    'Orange Chocolate Truffle', 'Orange Caramel Nougat'
  ];

  function slugify(str) {
    return str.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function colorForFlavor(name, idx) {
    const n = name.toLowerCase();
    if (n.includes('strawberry') || n.includes('cherry')) return { color: '#cf2a5c', topColor: '#fb7185' };
    if (n.includes('pistachio') || n.includes('kiwi') || n.includes('lime')) return { color: '#4d9a32', topColor: '#86efac' };
    if (n.includes('blueberry') || n.includes('blackberry') || n.includes('grape')) return { color: '#5b3fa8', topColor: '#a78bfa' };
    if (n.includes('chocolate') || n.includes('fudge') || n.includes('espresso') || n.includes('mocha')) {
      const shades = [
        { color: '#5c2d14', topColor: '#9c5c34' },
        { color: '#8f471e', topColor: '#d0824d' },
        { color: '#47210f', topColor: '#824628' },
        { color: '#b46224', topColor: '#f09e54' },
        { color: '#70381a', topColor: '#b56e40' },
        { color: '#a0522d', topColor: '#e09160' }
      ];
      return shades[idx % shades.length];
    }
    if (n.includes('guava') || n.includes('fig')) return { color: '#c45b68', topColor: '#f299a4' };
    if (n.includes('orange') || n.includes('apricot') || n.includes('kesar')) return { color: '#e57c04', topColor: '#ffb74d' };
    if (n.includes('lemon') || n.includes('mango') || n.includes('banana') || n.includes('jackfruit')) return { color: '#eab308', topColor: '#fde047' };
    if (n.includes('caramel') || n.includes('honey') || n.includes('maple') || n.includes('cinnamon') || n.includes('jaggery')) return { color: '#c6731f', topColor: '#f6b25c' };
    if (n.includes('vanilla') || n.includes('coconut') || n.includes('lychee') || n.includes('jasmine') || n.includes('kulfi')) return { color: '#cbb190', topColor: '#f0e1c9' };
    const almondShades = [
      { color: '#c49764', topColor: '#e9c89f' },
      { color: '#d89b4b', topColor: '#f7c980' },
      { color: '#b8834d', topColor: '#dfaf78' },
      { color: '#d97254', topColor: '#f8a68d' }
    ];
    return almondShades[idx % almondShades.length];
  }

  function makeEntries(names, family) {
    return names.map((name, idx) => {
      const c = colorForFlavor(name, idx);
      return {
        id: `${family}-${idx + 1}-${slugify(name)}`,
        name,
        family,
        color: c.color,
        topColor: c.topColor
      };
    });
  }

  const JUICE_POOLS = {
    chocolate: makeEntries(CHOCOLATE_NAMES, 'chocolate'),
    almond: makeEntries(ALMOND_NAMES, 'almond'),
    pistachio: makeEntries(PISTACHIO_NAMES, 'pistachio'),
    candyAE: makeEntries(CANDY_AE_NAMES, 'ae'),
    candyFJ: makeEntries(CANDY_FJ_NAMES, 'fj'),
    candyKO: makeEntries(CANDY_KO_NAMES, 'ko')
  };

  // Flat catalog containing all 150 unique names
  const JUICE_CATALOG = [
    ...JUICE_POOLS.chocolate,
    ...JUICE_POOLS.almond,
    ...JUICE_POOLS.pistachio,
    ...JUICE_POOLS.candyAE,
    ...JUICE_POOLS.candyFJ,
    ...JUICE_POOLS.candyKO
  ];

  // Default 22 employees (ready to be replaced by backend roster payload with optional activityScore!)
  const EMPLOYEES = [
    { id: 'EMP001', name: 'Alex Kumar', activityScore: 95 },
    { id: 'EMP002', name: 'Priya Nair', activityScore: 88 },
    { id: 'EMP003', name: 'Rohit Verma', activityScore: 82 },
    { id: 'EMP004', name: 'Nita Rao', activityScore: 91 },
    { id: 'EMP005', name: 'Nirmal Das', activityScore: 76 },
    { id: 'EMP006', name: 'Shanker S', activityScore: 98 },
    { id: 'EMP007', name: 'Palani M', activityScore: 84 },
    { id: 'EMP008', name: 'Siva K', activityScore: 79 },
    { id: 'EMP009', name: 'Roopa Devi', activityScore: 87 },
    { id: 'EMP010', name: 'Anand Raj', activityScore: 93 },
    { id: 'EMP011', name: 'Muni Babu', activityScore: 74 },
    { id: 'EMP012', name: 'Deepa S', activityScore: 89 },
    { id: 'EMP013', name: 'Karthik V', activityScore: 85 },
    { id: 'EMP014', name: 'Meera Iyer', activityScore: 90 },
    { id: 'EMP015', name: 'Vijay R', activityScore: 77 },
    { id: 'EMP016', name: 'Lakshmi P', activityScore: 86 },
    { id: 'EMP017', name: 'Arun Kumar', activityScore: 80 },
    { id: 'EMP018', name: 'Swathi N', activityScore: 92 },
    { id: 'EMP019', name: 'Ganesh T', activityScore: 72 },
    { id: 'EMP020', name: 'Kavya M', activityScore: 83 },
    { id: 'EMP021', name: 'Suresh B', activityScore: 78 },
    { id: 'EMP022', name: 'Divya R', activityScore: 81 }
  ];

  // Clean mixed 5ml/10ml multiple 3-STP splits summing exactly to player target (§5.6)
  // Always requires BOTH 10 ml and 5 ml beakers (never all 10+10+10)!
  const THREE_PLAYER_SPLITS = [
    [15, 10, 5],
    [20, 5, 5],
    [15, 5, 10],
    [5, 15, 10],
    [5, 20, 5]
  ];
  const FOUR_PLAYER_SPLITS = [
    [10, 10, 5],
    [15, 5, 5],
    [5, 10, 10],
    [5, 15, 5],
    [10, 5, 10]
  ];

  const DEMO_SLIDES = Array.from({ length: 10 }, (_, idx) => (
    `assets/the-mixing-crew-assets/tmc-page-2-demo/tmc-demo-2-${idx + 1}.webp`
  ));

  function todayKey(nowMs) {
    const d = new Date(typeof nowMs === 'number' ? nowMs : Date.now());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createRng(seed) {
    let a = (seed >>> 0) || 123456789;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function shuffleArray(arr, rng) {
    const out = arr.slice();
    const rand = typeof rng === 'function' ? rng : Math.random;
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getTeamSpecs(teamSize) {
    if (teamSize === 4) {
      return { teamSize: 4, beakerCapacity: 100, playerTargetMl: 25, checklistCount: 12, selectionsPerPlayer: 3 };
    }
    return { teamSize: 3, beakerCapacity: 90, playerTargetMl: 30, checklistCount: 9, selectionsPerPlayer: 3 };
  }

    function getEmployee(empId, employees) {
      const list = Array.isArray(employees) && employees.length ? employees : EMPLOYEES;
      return list.find((e) => e.id === empId) || list[0];
    }

      function getJuiceById(juiceId) {
        return JUICE_CATALOG.find((j) => j.id === juiceId) || null;
      }

      /**
       * Pick a 10-jar shelf pool (5 per row × 2 rows for large readable labels) across all 6 flavor families.
       */
      function pickShelfPool(teamId, rng) {
        const families = shuffleArray(['chocolate', 'almond', 'pistachio', 'candyAE', 'candyFJ', 'candyKO'], rng);
        const picked = [];
        families.forEach((key, idx) => {
          const take = idx < 4 ? 2 : 1; // 4×2 + 2×1 = 10 unique jars across all 6 families
          picked.push(...shuffleArray(JUICE_POOLS[key], rng).slice(0, take));
        });
        return shuffleArray(picked, rng);
      }

      function buildStpsForMember(teamId, memberEmpId, teamSize, shelfPool, rng, overrideSplit) {
        const splits = teamSize === 4 ? FOUR_PLAYER_SPLITS : THREE_PLAYER_SPLITS;
        const chosenSplit = Array.isArray(overrideSplit) && overrideSplit.length === 3
          ? overrideSplit.slice()
          : shuffleArray(splits[Math.floor(rng() * splits.length)], rng);
        const chosenJuices = shelfPool.length === 3 ? shelfPool.slice() : shuffleArray(shelfPool, rng).slice(0, 3);
        return chosenJuices.map((juice, idx) => ({
          stpId: `${teamId}:${memberEmpId}:${idx + 1}`,
          ownerId: memberEmpId,
          juiceId: juice.id,
          juiceName: juice.name,
          color: juice.color,
          targetMl: chosenSplit[idx]
        }));
      }

      /**
       * Backend-ready team assignment engine (§9):
       * - Never relies on employee ID order!
       * - `mode: 'random'` (default) shuffles all employees & turn orders randomly.
       * - `mode: 'activity'` prioritizes grouping active employees (via `activityScore` from backend) while still maximizing fresh teammates.
       */
        function buildTeamsForRound(employees, roundNum, pairCount, rng, mode) {
          const ordered = mode === 'activity'
            ? employees.slice().sort((a, b) => (b.activityScore || 0) - (a.activityScore || 0) + (rng() - 0.5) * 18)
            : shuffleArray(employees, rng);

          // Partition cleanly into teams of 3 and 4 only (no leftovers!)
          const n = ordered.length;
          let fours = n % 3 === 0 ? 0 : (n % 3 === 1 ? 1 : 2);
          if (fours * 4 > n) fours = 0;
          const threes = Math.floor((n - fours * 4) / 3);
          const teamSizes = shuffleArray(
            [...Array(fours).fill(4), ...Array(threes).fill(3)],
            rng
          );

          const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
            const used = new Set();
            const roundTeams = [];

            for (let tIdx = 0; tIdx < teamSizes.length; tIdx++) {
              const size = teamSizes[tIdx];
              const group = [];
              const first = ordered.find((e) => !used.has(e.id));
              if (!first) break;
              group.push(first.id);
              used.add(first.id);

              while (group.length < size) {
                let bestId = null;
                let bestScore = Infinity;
                for (const cand of ordered) {
                  if (used.has(cand.id)) continue;
                  let repeats = 0;
                  for (const m of group) repeats += pairCount.get(pairKey(cand.id, m)) || 0;
                  const jitter = rng() * 0.4;
                  if (repeats + jitter < bestScore) {
                    bestScore = repeats + jitter;
                    bestId = cand.id;
                  }
                }
                if (!bestId) break;
                group.push(bestId);
                used.add(bestId);
              }

              for (let i = 0; i < group.length; i++) {
                for (let j = i + 1; j < group.length; j++) {
                  const k = pairKey(group[i], group[j]);
                  pairCount.set(k, (pairCount.get(k) || 0) + 1);
                }
              }

              // Truly randomized turn order within every team — NEVER sequential by employee ID!
              const turnOrder = shuffleArray(group, rng);
              const teamId = `R${roundNum}-T${tIdx + 1}`;
              const specs = getTeamSpecs(size);
              const shelfPool = pickShelfPool(teamId, rng);
              // Deal 3 UNIQUE juices per member from the 10-jar shelf pool (0 duplicate checklist labels!)
              const teamJuiceDeck = shuffleArray(shelfPool, rng);
              const memberStps = {};
              const memberStatuses = {};
              const memberTimes = {};
              const usedPairs = new Set();
              for (let mi = 0; mi < turnOrder.length; mi++) {
                const empId = turnOrder[mi];
                let slice;
                let customSplit = null;
                if (mi < 3 || teamJuiceDeck.length >= 12) {
                  slice = teamJuiceDeck.slice(mi * 3, mi * 3 + 3);
                } else {
                  // 4th player shares 2 juices with earlier players using DIFFERENT ml values so all 12 labels stay unique!
                  const j9 = teamJuiceDeck[9];
                  const sharedA = teamJuiceDeck[0];
                  const sharedB = teamJuiceDeck[3];
                  slice = [j9, sharedA, sharedB];
                  const perms = [
                    [15, 5, 5], [5, 15, 5], [5, 5, 15],
                    [10, 10, 5], [10, 5, 10], [5, 10, 10]
                  ];
                  customSplit = perms.find((p) => !usedPairs.has(`${sharedA.id}|${p[1]}`) && !usedPairs.has(`${sharedB.id}|${p[2]}`)) || perms[0];
                }
                const stps = buildStpsForMember(teamId, empId, size, slice.length === 3 ? slice : shelfPool, rng, customSplit);
                stps.forEach((s) => usedPairs.add(`${s.juiceId}|${s.targetMl}`));
                memberStps[empId] = stps;
                memberStatuses[empId] = 'pending';
                memberTimes[empId] = null;
              }

                roundTeams.push({
                  teamId,
                  round: roundNum,
                  teamSize: size,
                  beakerCapacity: specs.beakerCapacity,
                  playerTargetMl: specs.playerTargetMl,
                  shelfJuiceIds: shelfPool.map((j) => j.id),
                  members: turnOrder,
                  memberStps,
                  memberStatuses,
                  memberTimes,
                  currentTurnIndex: 0,
                  lastPassAt: null,
                  completed: false,
                  completedAt: null
                });
              }
              return roundTeams;
            }

            /**
             * Generates a dynamic schedule across 3 rounds with randomized / activity-aware teams.
             * Plug in real backend data later via `options.employees`, `options.mode`, or `options.formations`.
             */
            function generateDailySchedule(dayStr, options) {
              const opts = options || {};
              const day = dayStr || todayKey();
              const roster = Array.isArray(opts.employees) && opts.employees.length >= 3
                ? opts.employees.map((e) => Object.assign({}, e))
                : EMPLOYEES.map((e) => Object.assign({}, e));
              const mode = opts.mode || 'random'; // 'random' | 'activity'
              const seed = hashString(`tmc:${day}:${mode}:${opts.seed || 0}`);
              const rng = createRng(seed);
              const rounds = typeof opts.rounds === 'number' ? opts.rounds : 3;

              let formations = [];
              if (Array.isArray(opts.formations) && opts.formations.length) {
                formations = opts.formations.slice();
              } else {
                const pairCount = new Map();
                for (let r = 1; r <= rounds; r++) {
                  formations.push(...buildTeamsForRound(roster, r, pairCount, rng, mode));
                }
              }

              const rivalBenchmarks = [
                { teamId: 'BENCH-1', name: 'Tropic Titans', avgSec: 46 },
                { teamId: 'BENCH-2', name: 'Citrus Squad', avgSec: 59 },
                { teamId: 'BENCH-3', name: 'Mango Makers', avgSec: 74 }
              ];

              const shuffledActivePool = shuffleArray(roster, rng);
              return {
                dayKey: day,
                assignmentMode: mode,
                employees: roster,
                formations,
                rivalBenchmarks,
                activeEmployeeId: opts.activeEmployeeId || shuffledActivePool[0].id,
                starsByEmployee: {},
                demoSeenByEmployee: {}
              };
            }

              function createInitialState(dayStr, options) {
                return generateDailySchedule(dayStr, options);
              }

              function loadState(storage) {
                const today = todayKey();
                if (!storage) return createInitialState(today);
                try {
                  const raw = storage.getItem(STORAGE_KEY);
                  if (!raw) return createInitialState(today);
                  const parsed = JSON.parse(raw);
                  if (!parsed || parsed.dayKey !== today || !Array.isArray(parsed.formations)) {
                    return createInitialState(today);
                  }
                  const validSplits = parsed.formations.every((f) =>
                    f &&
                    Array.isArray(f.shelfJuiceIds) &&
                    f.shelfJuiceIds.length === 10 &&
                    f.memberStps &&
                    Object.values(f.memberStps).every((list) =>
                      Array.isArray(list) &&
                      list.length === 3 &&
                      list.every((s) => s && Number(s.targetMl) > 0 && Number(s.targetMl) % 5 === 0) &&
                      !list.every((s) => Number(s.targetMl) === 10)
                    )
                  );
                  if (!validSplits) {
                    return createInitialState(today);
                  }
                  return parsed;
                } catch (_e) {
                  return createInitialState(today);
                }
              }

              function saveState(storage, state) {
                if (!storage || !state) return;
                try {
                  storage.setItem(STORAGE_KEY, JSON.stringify(state));
              } catch (_e) { }
            }

            function getEmployeeMixes(state, empId) {
              if (!state || !empId) return [];
              const list = state.formations
                .filter((f) => f.members.includes(empId))
                .sort((a, b) => a.round - b.round);

              let foundActive = false;
              return list.map((team, idx) => {
                let uiStatus = 'locked';
                if (team.completed) {
                  uiStatus = 'completed';
                } else if (!foundActive) {
                  uiStatus = 'available';
                  foundActive = true;
                }
                return {
                  mixNumber: idx + 1,
                  label: `Mix ${idx + 1}`,
                  teamId: team.teamId,
                  round: team.round,
                  teamSize: team.teamSize,
                  beakerCapacity: team.beakerCapacity,
                  playerTargetMl: team.playerTargetMl,
                  members: team.members.slice(),
                  memberStatuses: Object.assign({}, team.memberStatuses),
                  currentTurnEmpId: team.completed ? null : team.members[team.currentTurnIndex],
                  isYourTurn: !team.completed && team.members[team.currentTurnIndex] === empId,
                  youCompleted: team.memberStatuses[empId] === 'completed',
                  teamCompleted: team.completed,
                  uiStatus,
                  lastPassAt: team.lastPassAt
                };
              });
            }

            function getTeamById(state, teamId) {
              return state.formations.find((f) => f.teamId === teamId) || null;
            }

            function getTeamChecklistOptions(team) {
              if (!team) return [];
              const all = [];
              for (const empId of team.members) {
                const list = team.memberStps[empId] || [];
                for (const stp of list) {
                  all.push({
                    stpId: stp.stpId,
                    ownerId: empId,
                    juiceId: stp.juiceId,
                    juiceName: stp.juiceName,
                    color: stp.color,
                    targetMl: stp.targetMl,
          displayLabel: `${stp.juiceName} — ${stp.targetMl} ml`
                  });
                }
              }
              return shuffleArray(all, createRng(hashString(`chk:${team.teamId}`)));
            }

            function formatTimeMMSS(totalSeconds) {
              const s = Math.max(0, Math.ceil(totalSeconds));
              const m = Math.floor(s / 60);
              const r = s % 60;
              return `${String(m).padStart(2, '0')} : ${String(r).padStart(2, '0')}`;
            }

            function formatElapsedHuman(elapsedMs) {
              const sec = Math.max(0, Math.floor(elapsedMs / 1000));
              if (sec < 60) return `${sec}s`;
              const m = Math.floor(sec / 60);
              const s = sec % 60;
              if (m < 60) return `${m}m ${String(s).padStart(2, '0')}s`;
              const h = Math.floor(m / 60);
              const rm = m % 60;
              return `${h}h ${String(rm).padStart(2, '0')}m`;
            }

            // ==================== PAGE 4: GAMEPLAY SESSION ENGINE ====================

            function createGameplaySession(team, empId, opts) {
              const o = opts || {};
              const specs = getTeamSpecs(team.teamSize);
              const stps = (team.memberStps[empId] || []).map((s) => Object.assign({}, s, { pouredMl: 0, done: false }));
              const shelfIds = Array.isArray(team.shelfJuiceIds) && team.shelfJuiceIds.length >= 10
                ? team.shelfJuiceIds.slice()
                : JUICE_CATALOG.slice(0, 10).map((j) => j.id);
              const rng = o.deterministic ? createRng(42) : Math.random;
              const beakerOrder = shuffleArray(shelfIds, typeof rng === 'function' ? rng : Math.random);

              return {
                teamId: team.teamId,
                empId,
                teamSize: specs.teamSize,
                beakerCapacity: specs.beakerCapacity,
                playerTargetMl: specs.playerTargetMl,
                stps,
                shelfJuiceIds: shelfIds,
                beakerOrder,
                timeRemaining: PLAYER_TIME_LIMIT,
                elapsedSec: 0,
                penaltiesCount: 0,
                totalPenaltySec: 0,
                // STP viewing state (§5.1, §5.2)
                stpViewsUsed: 1,
                stpOpen: true,
                stpCountdown: STP_VIEW_DURATION_SEC,
                manualView1Used: false,
                manualView2Used: false,
                // Glassware & pouring state (§5.3)
                selectedJuiceId: null,
                activeCup: null,
                usedGlassSeq: 0,
                used10mlCount: 0,
                used5mlCount: 0,
                used10mlIds: [],
                used5mlIds: [],
                pendingDiscardCup: null,
                mainBeakerMl: 0,
                mainBeakerLayers: [],
                usedContaminatedGlass: false,
                phase: 'stp_modal',
                rng: typeof rng === 'function' ? rng : Math.random
              };
            }

            function shuffleBeakers(session) {
              session.beakerOrder = shuffleArray(session.shelfJuiceIds.slice(), session.rng);
              return session.beakerOrder;
            }

            function closeStpModal(session) {
              if (!session.stpOpen) return false;
              session.stpOpen = false;
              session.stpCountdown = 0;
              if (session.phase === 'stp_modal') session.phase = 'playing';
              shuffleBeakers(session);
              return true;
            }

            function canOpenManualStp(session) {
              if (session.phase !== 'playing' || session.stpOpen) {
                return { allowed: false, reason: 'unavailable', unlocksIn: 0 };
              }
              if (session.stpViewsUsed >= MAX_STP_VIEWS) {
                return { allowed: false, reason: 'exhausted', unlocksIn: 0 };
              }
              if (!session.manualView1Used) {
                if (session.elapsedSec >= MANUAL_VIEW_1_UNLOCK_ELAPSED) {
                  return { allowed: true, slot: 1, unlocksIn: 0 };
                }
                return { allowed: false, reason: 'locked', unlocksIn: Math.ceil(MANUAL_VIEW_1_UNLOCK_ELAPSED - session.elapsedSec) };
              }
              if (!session.manualView2Used) {
                if (session.elapsedSec >= MANUAL_VIEW_2_UNLOCK_ELAPSED) {
                  return { allowed: true, slot: 2, unlocksIn: 0 };
                }
                return { allowed: false, reason: 'locked', unlocksIn: Math.ceil(MANUAL_VIEW_2_UNLOCK_ELAPSED - session.elapsedSec) };
              }
              return { allowed: false, reason: 'exhausted', unlocksIn: 0 };
            }

            function openManualStp(session) {
              const check = canOpenManualStp(session);
              if (!check.allowed) return { ok: false, reason: check.reason, unlocksIn: check.unlocksIn };
              session.stpViewsUsed += 1;
              if (check.slot === 1) session.manualView1Used = true;
              else if (check.slot === 2) session.manualView2Used = true;
              session.stpOpen = true;
              session.stpCountdown = STP_VIEW_DURATION_SEC;
              session.phase = 'stp_modal';
              return { ok: true, viewsRemaining: MAX_STP_VIEWS - session.stpViewsUsed };
            }

            function applyPenalty(session, reason) {
              session.penaltiesCount += 1;
              session.totalPenaltySec += PENALTY_SECONDS;
              session.timeRemaining = Math.max(0, session.timeRemaining - PENALTY_SECONDS);
              if (session.timeRemaining <= 0) {
                session.phase = 'failed_time';
                return { penalty: PENALTY_SECONDS, reason, timeUp: true, timeRemaining: 0 };
              }
              return { penalty: PENALTY_SECONDS, reason, timeUp: false, timeRemaining: session.timeRemaining };
            }

            function tickGameplay(session, dt) {
              if (session.phase !== 'playing' && session.phase !== 'stp_modal' && session.phase !== 'checklist') {
                return { timeUp: false, stpClosed: false };
              }
              let stpClosed = false;
              if (session.stpOpen) {
                session.stpCountdown -= dt;
                if (session.stpCountdown <= 0) {
                  closeStpModal(session);
                  stpClosed = true;
                }
              }
              session.elapsedSec += dt;
              session.timeRemaining = Math.max(0, session.timeRemaining - dt);
              if (session.timeRemaining <= 0) {
                session.stpOpen = false;
                session.phase = 'failed_time';
                return { timeUp: true, stpClosed };
              }
              return { timeUp: false, stpClosed };
            }

            function selectJuiceBeaker(session, juiceId) {
              if (session.phase !== 'playing') return { ok: false, reason: 'not_playing' };
              if (session.pendingDiscardCup) {
                const pen = applyPenalty(session, 'bad_practice');
                return { ok: false, error: 'bad_practice', message: 'Place the used glass in Used Glassware first!', ...pen };
              }
              if (session.activeCup && session.activeCup.fillMl > 0) {
                return { ok: false, error: 'cup_busy', message: 'Finish pouring your current glass into the main beaker first.' };
              }
              const stp = session.stps.find((s) => s.juiceId === juiceId);
              if (!stp) {
                const pen = applyPenalty(session, 'wrong_juice');
                return { ok: false, error: 'wrong_juice', message: 'Wrong juice selected!', ...pen };
              }
              if (stp.done) {
                const pen = applyPenalty(session, 'wrong_juice');
                return { ok: false, error: 'wrong_juice', message: `${stp.juiceName} is already poured!`, ...pen };
              }
              session.selectedJuiceId = juiceId;
              return { ok: true, stp };
            }

            function selectMeasuringGlass(session, size, opts) {
              const o = opts || {};
              if (session.phase !== 'playing') return { ok: false, reason: 'not_playing' };
              if (session.pendingDiscardCup) {
                const pen = applyPenalty(session, 'bad_practice');
                return { ok: false, error: 'bad_practice', message: 'Drag the used glass to Used Glassware first!', ...pen };
              }
              if (!session.selectedJuiceId) {
                return { ok: false, error: 'no_juice', message: 'Tap a juice beaker on the shelf first.' };
              }
              if (size !== 5 && size !== 10) return { ok: false, error: 'invalid_size' };

              const stp = session.stps.find((s) => s.juiceId === session.selectedJuiceId);
              if (!stp || stp.done) return { ok: false, error: 'no_juice' };

              const isReuse = !!o.reuseUsed;
              if (isReuse) {
                const count = size === 10 ? session.used10mlCount : session.used5mlCount;
                if (count <= 0) return { ok: false, error: 'no_used_glass' };
                session.usedContaminatedGlass = true;
              }

              const remMl = stp.targetMl - stp.pouredMl;
              const expectedPourMl = Math.min(size, remMl);

              session.usedGlassSeq += 1;
              session.activeCup = {
                id: `cup-${session.usedGlassSeq}`,
                size,
                fillMl: 0,
                expectedPourMl,
                juiceId: stp.juiceId,
                juiceName: stp.juiceName,
                color: stp.color,
                isFilled: false,
                isSelectedForMain: false,
                isUsed: false,
                isContaminated: isReuse,
                state: 'ready'
              };
              return { ok: true, cup: session.activeCup, expectedPourMl, remainingForJuice: remMl };
            }

            /**
             * Exact 10 ml / 5 ml beaker validation: cup pours its full capacity (10 or 5)
             * when <= remaining ml for the selected STP, otherwise triggers wrong_measure (-10s).
             */
              function tapPourIntoCup(session, chosenMl) {
                if (session.phase !== 'playing' || !session.activeCup) return { ok: false, error: 'no_cup' };
                const cup = session.activeCup;
                if (cup.state !== 'ready') return { ok: false, error: 'already_filled' };
                const stp = session.stps.find((s) => s.juiceId === cup.juiceId);
                const remMl = stp ? (stp.targetMl - stp.pouredMl) : 0;
                const val = typeof chosenMl === 'undefined' ? cup.size : Math.round(Number(chosenMl));
                const validFull = Number.isFinite(val) && val === cup.size && cup.size <= remMl;

                  if (!validFull) {
                    cup.fillMl = 0;
                    cup.state = 'ready';
                    const pen = applyPenalty(session, 'wrong_measure');
                    return {
                      ok: false,
                      error: 'wrong_measure',
                      measuredMl: val,
                      expectedMl: Math.min(cup.size, remMl),
                      message: 'The measured juice level is incorrect.',
                      ...pen
                    };
                  }

                  cup.fillMl = cup.size;
                  cup.isFilled = true;
                  cup.state = 'filled';
                  return { ok: true, cup, measuredMl: cup.size };
                }

                function selectFilledCup(session) {
                  if (!session.activeCup || !session.activeCup.isFilled) return { ok: false, error: 'not_filled' };
                  session.activeCup.isSelectedForMain = true;
                  return { ok: true, cup: session.activeCup };
                }

                function pourCupIntoMainBeaker(session) {
                  if (session.phase !== 'playing') return { ok: false, error: 'not_playing' };
                  const cup = session.activeCup;
                  if (!cup || !cup.isFilled) return { ok: false, error: 'not_filled' };
                  cup.isSelectedForMain = true;

                  const stp = session.stps.find((s) => s.juiceId === cup.juiceId);
                  if (!stp) return { ok: false, error: 'invalid_stp' };

                  stp.pouredMl = Math.min(stp.targetMl, stp.pouredMl + cup.fillMl);
                  if (stp.pouredMl >= stp.targetMl) stp.done = true;

                  session.mainBeakerMl += cup.fillMl;
                  session.mainBeakerLayers.push({
                    juiceId: cup.juiceId,
                    color: cup.color,
                    ml: cup.fillMl
                  });

                  cup.isUsed = true;
                  cup.fillMl = 0;
                  cup.isFilled = false;
                  cup.isSelectedForMain = false;
                  cup.state = 'pending_discard';

                  session.pendingDiscardCup = cup;
                  session.activeCup = null;
                  if (stp.done) session.selectedJuiceId = null;

                  return {
                    ok: true,
                    pouredMl: session.mainBeakerMl,
                    targetTotalMl: session.playerTargetMl,
                    pendingDiscardCup: cup,
                    stpDone: stp.done
                  };
                }

                function placeUsedGlass(session, slotSize) {
                  if (session.phase !== 'playing') return { ok: false, error: 'not_playing' };
                  const cup = session.pendingDiscardCup;
                  if (!cup) return { ok: false, error: 'no_pending_cup' };
                  if (slotSize !== cup.size) {
                    const pen = applyPenalty(session, 'bad_practice');
                    return {
                      ok: false,
                      error: 'bad_practice',
                      message: 'Used glassware not placed in the right position.',
                      ...pen
                    };
                  }

                  if (cup.size === 10) {
                    session.used10mlCount += 1;
                    session.used10mlIds.push(cup.id);
                  } else {
                    session.used5mlCount += 1;
                    session.used5mlIds.push(cup.id);
                  }
                  session.pendingDiscardCup = null;
                  return { ok: true, slotSize, used10mlCount: session.used10mlCount, used5mlCount: session.used5mlCount };
                }

                function submitMix(session) {
                  if (session.phase !== 'playing') return { ok: false, error: 'not_playing' };
                  if (session.pendingDiscardCup) {
                    const pen = applyPenalty(session, 'bad_practice');
                    return { ok: false, error: 'bad_practice', message: 'Used glassware not placed in the right position.', ...pen };
                  }
                  if (session.usedContaminatedGlass) {
                    session.phase = 'failed_contam';
                    return { ok: false, error: 'contamination', retry: true };
                  }
                  const allDone = session.stps.every((s) => s.done);
                  if (!allDone) {
                    const missing = session.stps.filter((s) => !s.done).length;
                    return { ok: false, error: 'incomplete', message: `Complete ${missing} remaining STP juice${missing > 1 ? 's' : ''} before submitting.` };
                  }
                  session.phase = 'checklist';
                  return { ok: true, phase: 'checklist' };
                }

                function submitChecklist(session, selectedStpIds, allOptions) {
                  if (session.phase !== 'checklist') return { ok: false, error: 'not_checklist' };
                  const picked = Array.isArray(selectedStpIds) ? selectedStpIds : [];
                  if (picked.length !== 3 || new Set(picked).size !== 3) {
                    session.phase = 'failed_checklist';
                    return { ok: false, error: 'wrong_checklist', retry: true };
                  }
                  const expectedIds = new Set(session.stps.map((s) => s.stpId));
                  const exactMatch = picked.every((id) => expectedIds.has(id));
                  let labelMatch = false;
                  if (!exactMatch && Array.isArray(allOptions) && allOptions.length) {
                    const byId = new Map(allOptions.map((o) => [o.stpId, `${o.juiceId}|${o.targetMl}`]));
                    const want = session.stps.map((s) => `${s.juiceId}|${s.targetMl}`).sort().join(',');
                    const got = picked.map((id) => byId.get(id) || '').sort().join(',');
                    labelMatch = want === got;
                  }
                  if (!exactMatch && !labelMatch) {
                    session.phase = 'failed_checklist';
                    return { ok: false, error: 'wrong_checklist', retry: true };
                  }
                  session.phase = 'complete';
                  return { ok: true, phase: 'complete', completionSec: Math.max(1, Math.round(PLAYER_TIME_LIMIT - session.timeRemaining)) };
                }

                function recordTurnCompletion(state, teamId, empId, completionSec, nowMs) {
                  const team = getTeamById(state, teamId);
                  if (!team) return { ok: false };
                  const ts = typeof nowMs === 'number' ? nowMs : Date.now();
                  team.memberStatuses[empId] = 'completed';
                  team.memberTimes[empId] = Math.max(1, Math.round(completionSec));
                  team.lastPassAt = ts;

                  const nextIdx = team.members.findIndex((id) => team.memberStatuses[id] !== 'completed');
                  if (nextIdx === -1) {
                    team.completed = true;
                    team.completedAt = ts;
                    team.currentTurnIndex = team.members.length;
                  } else {
                    team.currentTurnIndex = nextIdx;
                  }

                  const myMixes = getEmployeeMixes(state, empId);
                  const allMyMixesDone = myMixes.length > 0 && myMixes.every((m) => m.teamCompleted || m.youCompleted);
                  let starNewlyEarned = false;
                  let starAlreadyEarned = false;
                  if (team.completed) {
                    const existing = state.starsByEmployee[empId];
                    if (allMyMixesDone) {
                      if (existing && existing.dayKey === state.dayKey) {
                        starAlreadyEarned = true;
                      } else {
                        state.starsByEmployee[empId] = { dayKey: state.dayKey, count: 1, earnedAt: ts };
                        starNewlyEarned = true;
                      }
                    }
                  }

                  return {
                    ok: true,
                    teamCompleted: team.completed,
                    nextPlayerEmpId: team.completed ? null : team.members[team.currentTurnIndex],
                    allMyMixesDone,
                    starNewlyEarned,
                    starAlreadyEarned
                  };
                }

                function computeCrewRanking(state, teamId) {
                  const entries = (state.rivalBenchmarks || []).map((b) => ({
                    teamId: b.teamId,
                    avgSec: b.avgSec,
                    isYou: false
                  }));

                  const yourTeam = getTeamById(state, teamId);
                  if (yourTeam) {
                    const recorded = yourTeam.members
                      .map((id) => yourTeam.memberTimes[id])
                      .filter((v) => typeof v === 'number' && v > 0);
                    const yourAvg = recorded.length
                      ? Math.round(recorded.reduce((a, b) => a + b, 0) / recorded.length)
                      : 65;
                    entries.push({ teamId: yourTeam.teamId, avgSec: yourAvg, isYou: true });
                  }

                  entries.sort((a, b) => a.avgSec - b.avgSec);
                  const idx = Math.max(0, entries.findIndex((e) => e.isYou));
                  const rank = idx + 1;
                  const yourEntry = entries[idx];
                  const aboveEntry = idx > 0 ? entries[idx - 1] : null;
                  const reduceBySec = aboveEntry ? Math.max(1, yourEntry.avgSec - aboveEntry.avgSec + 1) : 0;

                  let badge = 'plain';
                  if (rank === 1) badge = '1st';
                  else if (rank === 2) badge = '2nd';
                  else if (rank === 3) badge = '3rd';

                  return {
                    rank,
                    badge,
                    avgSec: yourEntry ? yourEntry.avgSec : 0,
                    reduceBySec,
                    totalTeams: entries.length,
                    leaderboard: entries
                  };
                }

                return {
                  STORAGE_KEY,
                  PLAYER_TIME_LIMIT,
                  PENALTY_SECONDS,
                  STP_VIEW_DURATION_SEC,
                  MAX_STP_VIEWS,
                  MANUAL_VIEW_1_UNLOCK_ELAPSED,
                  MANUAL_VIEW_2_UNLOCK_ELAPSED,
                  DEMO_BAKED_NEXT_SLIDES,
                  ASSET_MANIFEST,
                  JUICE_POOLS,
                  JUICE_CATALOG,
                  EMPLOYEES,
                  DEMO_SLIDES,
                  todayKey,
                  getEmployee,
                  getJuiceById,
                  getTeamSpecs,
                  generateDailySchedule,
                  createInitialState,
                  loadState,
                  saveState,
                  getEmployeeMixes,
                  getTeamById,
                  getTeamChecklistOptions,
                  formatTimeMMSS,
                  formatElapsedHuman,
                  createGameplaySession,
                  shuffleBeakers,
                  closeStpModal,
                  canOpenManualStp,
                  openManualStp,
                  applyPenalty,
                  tickGameplay,
                  selectJuiceBeaker,
                  selectMeasuringGlass,
                  tapPourIntoCup,
                  finishPourIntoCup: tapPourIntoCup,
                  selectFilledCup,
                  pourCupIntoMainBeaker,
                  placeUsedGlass,
                  submitMix,
                  submitChecklist,
                  recordTurnCompletion,
                  computeCrewRanking
                };
              });
