/**
 * Candy Drop Saga — Core Match-3 & Drop-to-Collect Engine (Zero DOM dependencies)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.CandyDropCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const GRID_SIZE = 8;
  const SAVE_KEY = 'rc_candy_drop_save_v1';
  const CANDY_COLORS = ['red', 'yellow', 'green', 'blue', 'purple', 'orange'];

  const COLLECTIBLE_THEMES = [
    { id: 'dragon', name: 'Gummy Dragons', unlockStars: 0, icon: '🐉', accent: '#10b981' },
    { id: 'cherry', name: 'Ruby Cherries', unlockStars: 0, icon: '🍒', accent: '#ef4444' },
    { id: 'hazelnut', name: 'Golden Hazelnuts', unlockStars: 4, icon: '🌰', accent: '#f59e0b' },
    { id: 'star', name: 'Star Candies', unlockStars: 10, icon: '🌟', accent: '#eab308' }
  ];

  const ASSET_MANIFEST = {
    images: [
      'assets/candy-drop-assets/page-1/page-1-bg.svg',
      'assets/candy-drop-assets/page-1/emblem.svg',
      'assets/candy-drop-assets/page-2/match-guide.svg',
      'assets/candy-drop-assets/page-2/special-guide.svg',
      'assets/candy-drop-assets/page-2/drop-guide.svg',
      'assets/candy-drop-assets/page-2/exit-guide.svg',
      'assets/candy-drop-assets/page-4/board-bg.svg'
    ],
    audio: [
      'assets/candy-drop-assets/audio/menu-bgm.wav',
      'assets/candy-drop-assets/audio/game-bgm.wav',
      'assets/candy-drop-assets/audio/swap.wav',
      'assets/candy-drop-assets/audio/invalid.wav',
      'assets/candy-drop-assets/audio/match.wav',
      'assets/candy-drop-assets/audio/combo.wav',
      'assets/candy-drop-assets/audio/special.wav',
      'assets/candy-drop-assets/audio/collect.wav',
      'assets/candy-drop-assets/audio/blocker.wav',
      'assets/candy-drop-assets/audio/win.wav',
      'assets/candy-drop-assets/audio/lose.wav'
    ]
  };

  const LEVELS = [
    {
      id: 1,
      name: 'Sugar Meadow',
      subtitle: 'Clear candies beneath Gummy Dragons to guide them to green exit arrows.',
      moves: 22,
      targetCollectibles: 2,
      maxOnBoard: 2,
      numColors: 5,
      starTargets: [4500, 7500, 12000],
      exitCols: [0, 1, 2, 3, 4, 5, 6, 7],
      dropCols: [2, 5],
      initialDrops: [{ r: 0, c: 2 }, { r: 0, c: 5 }],
      voids: [],
      frosting: [],
      locks: []
    },
    {
      id: 2,
      name: 'Frosting Path',
      subtitle: 'Match next to 1-layer Frosting blocks to open a chute to the exits.',
      moves: 24,
      targetCollectibles: 3,
      maxOnBoard: 2,
      numColors: 5,
      starTargets: [6500, 10500, 16000],
      exitCols: [1, 2, 3, 4, 5, 6],
      dropCols: [1, 4, 6],
      initialDrops: [{ r: 0, c: 1 }, { r: 0, c: 6 }],
      voids: [],
      frosting: [
        { r: 5, c: 1, hp: 1 }, { r: 5, c: 2, hp: 1 },
        { r: 5, c: 5, hp: 1 }, { r: 5, c: 6, hp: 1 },
        { r: 6, c: 3, hp: 1 }, { r: 6, c: 4, hp: 1 }
      ],
      locks: []
    },
    {
      id: 3,
      name: 'Twin Chutes',
      subtitle: 'Only marked columns have Green Exit Arrows. Steer dragons down the chutes!',
      moves: 25,
      targetCollectibles: 3,
      maxOnBoard: 2,
      numColors: 5,
      starTargets: [7500, 12000, 18000],
      exitCols: [1, 2, 5, 6],
      dropCols: [1, 2, 5, 6],
      initialDrops: [{ r: 0, c: 1 }, { r: 0, c: 6 }],
      voids: [[6, 0], [7, 0], [6, 7], [7, 7]],
      frosting: [
        { r: 4, c: 1, hp: 1 }, { r: 4, c: 2, hp: 1 },
        { r: 4, c: 5, hp: 1 }, { r: 4, c: 6, hp: 1 },
        { r: 6, c: 3, hp: 2 }, { r: 6, c: 4, hp: 2 }
      ],
      locks: []
    },
    {
      id: 4,
      name: 'Dragon Nest (Lv.17)',
      subtitle: 'Classic Level 17 tribute! Rescue 4 Gummy Dragons past frosting and cages.',
      moves: 26,
      targetCollectibles: 4,
      maxOnBoard: 2,
      numColors: 5,
      starTargets: [9500, 15000, 22500],
      exitCols: [2, 3, 4, 5],
      dropCols: [2, 3, 4, 5],
      initialDrops: [{ r: 0, c: 2 }, { r: 0, c: 5 }],
      voids: [[0, 0], [0, 7], [7, 0], [7, 7]],
      frosting: [
        { r: 5, c: 2, hp: 1 }, { r: 5, c: 3, hp: 2 },
        { r: 5, c: 4, hp: 2 }, { r: 5, c: 5, hp: 1 }
      ],
      locks: [{ r: 3, c: 2 }, { r: 3, c: 5 }]
    },
    {
      id: 5,
      name: 'Licorice Vault',
      subtitle: 'Match locked candies to break Sugar Cages and unleash cascades.',
      moves: 28,
      targetCollectibles: 4,
      maxOnBoard: 2,
      numColors: 6,
      starTargets: [11000, 17500, 26000],
      exitCols: [1, 3, 4, 6],
      dropCols: [1, 3, 4, 6],
      initialDrops: [{ r: 0, c: 1 }, { r: 0, c: 4 }],
      voids: [],
      frosting: [
        { r: 6, c: 1, hp: 2 }, { r: 6, c: 3, hp: 1 },
        { r: 6, c: 4, hp: 1 }, { r: 6, c: 6, hp: 2 }
      ],
      locks: [
        { r: 2, c: 1 }, { r: 2, c: 3 }, { r: 2, c: 4 }, { r: 2, c: 6 }
      ]
    },
    {
      id: 6,
      name: 'Hourglass Cascade',
      subtitle: 'Shaped board! Break the frosting barriers and steer drops to the bottom exits.',
      moves: 28,
      targetCollectibles: 4,
      maxOnBoard: 2,
      numColors: 6,
      starTargets: [12000, 19000, 28000],
      exitCols: [1, 2, 3, 4, 5, 6],
      dropCols: [1, 3, 4, 6],
      initialDrops: [{ r: 0, c: 1 }, { r: 0, c: 6 }],
      voids: [
        [3, 0], [4, 0], [3, 7], [4, 7],
        [6, 0], [7, 0],
        [6, 7], [7, 7]
      ],
      frosting: [
        { r: 5, c: 2, hp: 2 }, { r: 5, c: 5, hp: 2 },
        { r: 6, c: 3, hp: 1 }, { r: 6, c: 4, hp: 1 }
      ],
      locks: [{ r: 2, c: 3 }, { r: 2, c: 4 }]
    },
    {
      id: 7,
      name: 'Dual Frost Peak',
      subtitle: 'Thick 2-layer icing guards the exits. Craft Striped & Wrapped combos!',
      moves: 30,
      targetCollectibles: 5,
      maxOnBoard: 3,
      numColors: 6,
      starTargets: [14000, 22000, 32000],
      exitCols: [0, 2, 3, 4, 5, 7],
      dropCols: [0, 3, 4, 7],
      initialDrops: [{ r: 0, c: 0 }, { r: 0, c: 4 }, { r: 0, c: 7 }],
      voids: [[7, 1], [7, 6]],
      frosting: [
        { r: 4, c: 0, hp: 2 }, { r: 4, c: 7, hp: 2 },
        { r: 5, c: 2, hp: 2 }, { r: 5, c: 3, hp: 2 },
        { r: 5, c: 4, hp: 2 }, { r: 5, c: 5, hp: 2 }
      ],
      locks: [{ r: 2, c: 2 }, { r: 2, c: 5 }, { r: 3, c: 3 }, { r: 3, c: 4 }]
    },
    {
      id: 8,
      name: 'Royal Dragon Finale',
      subtitle: 'Master all 5 rescues across thick icing, cages, and dual exit chutes.',
      moves: 30,
      targetCollectibles: 5,
      maxOnBoard: 3,
      numColors: 6,
      starTargets: [16000, 25000, 36000],
      exitCols: [1, 2, 5, 6],
      dropCols: [1, 2, 5, 6],
      initialDrops: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 6 }],
      voids: [[0, 0], [0, 7], [3, 3], [3, 4], [7, 0], [7, 3], [7, 4], [7, 7]],
      frosting: [
        { r: 5, c: 1, hp: 2 }, { r: 5, c: 2, hp: 2 },
        { r: 5, c: 5, hp: 2 }, { r: 5, c: 6, hp: 2 },
        { r: 6, c: 1, hp: 1 }, { r: 6, c: 6, hp: 1 }
      ],
      locks: [
        { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 5 }, { r: 2, c: 6 }
      ]
    }
  ];

  let nextPieceId = 1;
  function makeRng(seed) {
    if (typeof seed !== 'number') return Math.random;
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeCandy(color, special) {
    return {
      id: nextPieceId++,
      kind: 'candy',
      color,
      special: special || 'none',
      primedWrapped: false
    };
  }

  function makeColorBomb() {
    return {
      id: nextPieceId++,
      kind: 'bomb',
      color: null,
      special: 'none',
      primedWrapped: false
    };
  }

  function makeCollectible() {
    return {
      id: nextPieceId++,
      kind: 'collectible',
      color: null,
      special: 'none',
      primedWrapped: false
    };
  }

  function clonePiece(p) {
    return p ? { ...p } : null;
  }

  function cloneBoard(board) {
    return board.map((row) =>
      row.map((cell) => ({
        void: cell.void,
        exit: cell.exit,
        blocker: cell.blocker ? { ...cell.blocker } : null,
        locked: cell.locked,
        piece: clonePiece(cell.piece)
      }))
    );
  }

  function inBounds(r, c) {
    return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE;
  }

  function getBottomPlayableRow(board, c) {
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (!board[r][c].void) return r;
    }
    return -1;
  }

  function getTopPlayableRow(board, c) {
    for (let r = 0; r < GRID_SIZE; r++) {
      if (!board[r][c].void) return r;
    }
    return -1;
  }

  function getLevelConfig(levelId) {
    if (levelId === 'endless') {
      return {
        id: 'endless',
        name: 'Endless Drop Mode',
        subtitle: 'Rescue waves of Gummy Dragons! Every cleared wave grants +8 bonus moves.',
        moves: 25,
        targetCollectibles: 3,
        maxOnBoard: 2,
        numColors: 6,
        starTargets: [10000, 20000, 35000],
        exitCols: [1, 2, 3, 4, 5, 6],
        dropCols: [1, 3, 4, 6],
        initialDrops: [{ r: 0, c: 1 }, { r: 0, c: 6 }],
        voids: [],
        frosting: [{ r: 5, c: 2, hp: 1 }, { r: 5, c: 5, hp: 1 }],
        locks: []
      };
    }
    return LEVELS.find((l) => l.id === Number(levelId)) || LEVELS[0];
  }

  function isMatchableCandy(cell) {
    return !!(cell && !cell.void && !cell.blocker && cell.piece && cell.piece.kind === 'candy');
  }

  function findMatchClusters(board) {
    const hMatched = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
    const vMatched = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
    const hRuns = [];
    const vRuns = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let c = 0;
      while (c < GRID_SIZE) {
        if (!isMatchableCandy(board[r][c])) {
          c++;
          continue;
        }
        const color = board[r][c].piece.color;
        let end = c + 1;
        while (end < GRID_SIZE && isMatchableCandy(board[r][end]) && board[r][end].piece.color === color) {
          end++;
        }
        if (end - c >= 3) {
          const cells = [];
          for (let k = c; k < end; k++) {
            hMatched[r][k] = true;
            cells.push({ r, c: k });
          }
          hRuns.push({ color, dir: 'h', cells });
        }
        c = end;
      }
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let r = 0;
      while (r < GRID_SIZE) {
        if (!isMatchableCandy(board[r][c])) {
          r++;
          continue;
        }
        const color = board[r][c].piece.color;
        let end = r + 1;
        while (end < GRID_SIZE && isMatchableCandy(board[end][c]) && board[end][c].piece.color === color) {
          end++;
        }
        if (end - r >= 3) {
          const cells = [];
          for (let k = r; k < end; k++) {
            vMatched[k][c] = true;
            cells.push({ r: k, c });
          }
          vRuns.push({ color, dir: 'v', cells });
        }
        r = end;
      }
    }

    const allMatched = Array.from({ length: GRID_SIZE }, (_, r) =>
      Array.from({ length: GRID_SIZE }, (__, c) => hMatched[r][c] || vMatched[r][c])
    );

    const visited = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
    const clusters = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!allMatched[r][c] || visited[r][c]) continue;
        const color = board[r][c].piece.color;
        const queue = [{ r, c }];
        visited[r][c] = true;
        const cells = [];
        let hasH = false;
        let hasV = false;
        while (queue.length > 0) {
          const cur = queue.shift();
          cells.push(cur);
          if (hMatched[cur.r][cur.c]) hasH = true;
          if (vMatched[cur.r][cur.c]) hasV = true;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (const [dr, dc] of dirs) {
            const nr = cur.r + dr;
            const nc = cur.c + dc;
            if (
              inBounds(nr, nc) &&
              !visited[nr][nc] &&
              allMatched[nr][nc] &&
              board[nr][nc].piece.color === color
            ) {
              visited[nr][nc] = true;
              queue.push({ r: nr, c: nc });
            }
          }
        }

        // Determine max straight run inside cluster
        let maxLine = 0;
        let lineDir = hasH ? 'h' : 'v';
        for (const run of hRuns) {
          if (run.color === color && run.cells.some((p) => cells.some((q) => q.r === p.r && q.c === p.c))) {
            if (run.cells.length > maxLine) {
              maxLine = run.cells.length;
              lineDir = 'h';
            }
          }
        }
        for (const run of vRuns) {
          if (run.color === color && run.cells.some((p) => cells.some((q) => q.r === p.r && q.c === p.c))) {
            if (run.cells.length > maxLine) {
              maxLine = run.cells.length;
              lineDir = 'v';
            }
          }
        }

        let spawnSpecial = null;
        if (maxLine >= 5) {
          spawnSpecial = 'bomb';
        } else if (hasH && hasV && cells.length >= 5) {
          spawnSpecial = 'wrapped';
        } else if (maxLine === 4) {
          spawnSpecial = lineDir === 'h' ? 'striped_v' : 'striped_h';
        }

        clusters.push({ color, cells, hasH, hasV, maxLine, spawnSpecial });
      }
    }

    return clusters;
  }

  function canCellsSwap(board, r1, c1, r2, c2) {
    if (!inBounds(r1, c1) || !inBounds(r2, c2)) return false;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
    const a = board[r1][c1];
    const b = board[r2][c2];
    if (a.void || b.void || a.blocker || b.blocker || a.locked || b.locked) return false;
    if (!a.piece || !b.piece) return false;
    return true;
  }

  function isValidMove(board, r1, c1, r2, c2) {
    if (!canCellsSwap(board, r1, c1, r2, c2)) return false;
    const p1 = board[r1][c1].piece;
    const p2 = board[r2][c2].piece;
    if (p1.kind === 'bomb' || p2.kind === 'bomb') return true;
    if (p1.kind === 'candy' && p1.special !== 'none' && p2.kind === 'candy' && p2.special !== 'none') {
      return true;
    }
    const testBoard = cloneBoard(board);
    const tmp = testBoard[r1][c1].piece;
    testBoard[r1][c1].piece = testBoard[r2][c2].piece;
    testBoard[r2][c2].piece = tmp;
    return findMatchClusters(testBoard).length > 0;
  }

  function findValidMoves(board) {
    const moves = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (c + 1 < GRID_SIZE && isValidMove(board, r, c, r, c + 1)) {
          moves.push({ r1: r, c1: c, r2: r, c2: c + 1 });
        }
        if (r + 1 < GRID_SIZE && isValidMove(board, r, c, r + 1, c)) {
          moves.push({ r1: r, c1: c, r2: r + 1, c2: c });
        }
      }
    }
    return moves;
  }

  function getActiveColors(numColors) {
    return CANDY_COLORS.slice(0, Math.max(4, Math.min(CANDY_COLORS.length, numColors || 5)));
  }

  function fillInitialCandies(board, colors, rng) {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = board[r][c];
        if (cell.void || cell.blocker || cell.piece) continue;
        const forbidden = new Set();
        if (
          c >= 2 &&
          isMatchableCandy(board[r][c - 1]) &&
          isMatchableCandy(board[r][c - 2]) &&
          board[r][c - 1].piece.color === board[r][c - 2].piece.color
        ) {
          forbidden.add(board[r][c - 1].piece.color);
        }
        if (
          r >= 2 &&
          isMatchableCandy(board[r - 1][c]) &&
          isMatchableCandy(board[r - 2][c]) &&
          board[r - 1][c].piece.color === board[r - 2][c].piece.color
        ) {
          forbidden.add(board[r - 1][c].piece.color);
        }
        const choices = colors.filter((col) => !forbidden.has(col));
        const picked = (choices.length ? choices : colors)[Math.floor(rng() * (choices.length ? choices.length : colors.length))];
        cell.piece = makeCandy(picked);
      }
    }
  }

  function shuffleBoardCandies(state, rngFn) {
    const rng = rngFn || state._rng || Math.random;
    const coords = [];
    const pieces = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.board[r][c];
        if (!cell.void && !cell.blocker && !cell.locked && cell.piece && cell.piece.kind === 'candy') {
          coords.push({ r, c });
          pieces.push(cell.piece);
        }
      }
    }
    if (coords.length < 3) return false;

    for (let attempt = 0; attempt < 40; attempt++) {
      for (let i = pieces.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = pieces[i];
        pieces[i] = pieces[j];
        pieces[j] = tmp;
      }
      coords.forEach((pos, idx) => {
        state.board[pos.r][pos.c].piece = pieces[idx];
      });
      if (findMatchClusters(state.board).length === 0 && findValidMoves(state.board).length > 0) {
        return true;
      }
    }
    return findValidMoves(state.board).length > 0;
  }

  function createSession(levelId, options) {
    const opts = options || {};
    const cfg = getLevelConfig(levelId);
    const rng = makeRng(opts.seed);
    const colors = getActiveColors(cfg.numColors);

    const board = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => ({
        void: false,
        exit: false,
        blocker: null,
        locked: false,
        piece: null
      }))
    );

    (cfg.voids || []).forEach(([r, c]) => {
      if (inBounds(r, c)) board[r][c].void = true;
    });

    (cfg.exitCols || []).forEach((c) => {
      const br = getBottomPlayableRow(board, c);
      if (br >= 0) board[br][c].exit = true;
    });

    (cfg.frosting || []).forEach((f) => {
      if (inBounds(f.r, f.c) && !board[f.r][f.c].void) {
        board[f.r][f.c].blocker = { type: 'frosting', hp: f.hp || 1 };
      }
    });

    (cfg.locks || []).forEach((lk) => {
      if (inBounds(lk.r, lk.c) && !board[lk.r][lk.c].void && !board[lk.r][lk.c].blocker) {
        board[lk.r][lk.c].locked = true;
      }
    });

    let placedInitial = 0;
    (cfg.initialDrops || []).forEach((pos) => {
      if (inBounds(pos.r, pos.c) && !board[pos.r][pos.c].void && !board[pos.r][pos.c].blocker && !board[pos.r][pos.c].locked) {
        board[pos.r][pos.c].piece = makeCollectible();
        placedInitial++;
      }
    });

    fillInitialCandies(board, colors, rng);

    const state = {
      levelId: cfg.id,
      config: cfg,
      colors,
      themeId: opts.themeId || 'dragon',
      board,
      score: 0,
      movesLeft: cfg.moves,
      movesUsed: 0,
      targetCollectibles: cfg.targetCollectibles,
      collected: 0,
      pendingDrops: Math.max(0, cfg.targetCollectibles - placedInitial),
      waveNumber: 1,
      status: 'playing', // 'playing' | 'won' | 'lost'
      sugarCrushBonus: 0,
      bestCascade: 0,
      _rng: rng
    };

    if (findValidMoves(state.board).length === 0) {
      shuffleBoardCandies(state, rng);
    }

    return state;
  }

  function countBoardCollectibles(board) {
    let count = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (board[r][c].piece && board[r][c].piece.kind === 'collectible') {
          count++;
        }
      }
    }
    return count;
  }

  function getMostCommonColor(board, fallbackColors) {
    const counts = {};
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const p = board[r][c].piece;
        if (p && p.kind === 'candy') {
          counts[p.color] = (counts[p.color] || 0) + 1;
        }
      }
    }
    let best = fallbackColors[0];
    let bestCount = -1;
    for (const col of Object.keys(counts)) {
      if (counts[col] > bestCount) {
        bestCount = counts[col];
        best = col;
      }
    }
    return best;
  }

  function expandSpecialClear(board, startR, startC, toClearSet, unlockSet, damagedBlockerMap, primedOut, fallbackColors) {
    const visitedSpecials = new Set();
    const queue = [{ r: startR, c: startC }];

    function addTarget(tr, tc, fromSpecial) {
      if (!inBounds(tr, tc)) return;
      const cell = board[tr][tc];
      if (cell.void) return;
      const key = `${tr},${tc}`;
      if (cell.blocker) {
        damagedBlockerMap.set(key, (damagedBlockerMap.get(key) || 0) + 1);
        return;
      }
      if (cell.locked) {
        unlockSet.add(key);
        return;
      }
      if (!cell.piece) return;
      if (cell.piece.kind === 'collectible') return; // Never destroy collectibles

      if (fromSpecial && (cell.piece.special !== 'none' || cell.piece.kind === 'bomb')) {
        if (!visitedSpecials.has(key)) {
          queue.push({ r: tr, c: tc });
        }
      }
      toClearSet.add(key);
    }

    while (queue.length > 0) {
      const { r, c } = queue.shift();
      const key = `${r},${c}`;
      if (visitedSpecials.has(key)) continue;
      visitedSpecials.add(key);

      const cell = board[r][c];
      const p = cell.piece;
      if (!p) continue;
      toClearSet.add(key);

      if (p.kind === 'bomb') {
        const targetColor = getMostCommonColor(board, fallbackColors);
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            const target = board[rr][cc];
            if (target.piece && target.piece.kind === 'candy' && target.piece.color === targetColor) {
              addTarget(rr, cc, true);
            }
          }
        }
      } else if (p.special === 'striped_h') {
        for (let cc = 0; cc < GRID_SIZE; cc++) addTarget(r, cc, true);
      } else if (p.special === 'striped_v') {
        for (let rr = 0; rr < GRID_SIZE; rr++) addTarget(rr, c, true);
      } else if (p.special === 'wrapped') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            addTarget(r + dr, c + dc, !(dr === 0 && dc === 0));
          }
        }
        if (!p.primedWrapped) {
          primedOut.add(key);
        }
      }
    }
  }

  function applyGravityAndSpawn(state) {
    const board = state.board;
    const rng = state._rng || Math.random;
    const falls = [];
    const spawns = [];

    function canReceive(r, c) {
      if (!inBounds(r, c)) return false;
      const cell = board[r][c];
      return !cell.void && !cell.blocker && !cell.locked && !cell.piece;
    }

    function canMoveFrom(r, c) {
      if (!inBounds(r, c)) return false;
      const cell = board[r][c];
      return !cell.void && !cell.blocker && !cell.locked && !!cell.piece;
    }

    let moved = true;
    while (moved) {
      moved = false;
      // 1. Vertical fall
      for (let c = 0; c < GRID_SIZE; c++) {
        for (let r = GRID_SIZE - 1; r > 0; r--) {
          if (canReceive(r, c) && canMoveFrom(r - 1, c)) {
            board[r][c].piece = board[r - 1][c].piece;
            board[r - 1][c].piece = null;
            falls.push({ fromR: r - 1, fromC: c, toR: r, toC: c, id: board[r][c].piece.id });
            moved = true;
          }
        }
      }

      // 2. Diagonal slide past void/blocker/locked obstacles
      if (!moved) {
        for (let r = GRID_SIZE - 1; r > 0; r--) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (!canReceive(r, c)) continue;
            const above = board[r - 1][c];
            const blockedDirectlyAbove = above.void || above.blocker || above.locked;
            if (!blockedDirectlyAbove) continue;
            const diagDirs = c % 2 === 0 ? [-1, 1] : [1, -1];
            for (const dc of diagDirs) {
              if (canMoveFrom(r - 1, c + dc)) {
                board[r][c].piece = board[r - 1][c + dc].piece;
                board[r - 1][c + dc].piece = null;
                falls.push({ fromR: r - 1, fromC: c + dc, toR: r, toC: c, id: board[r][c].piece.id });
                moved = true;
                break;
              }
            }
          }
        }
      }

      // 3. Top refill if top playable cell is open
      const eligibleDropCols = (state.config.dropCols && state.config.dropCols.length
        ? state.config.dropCols
        : state.config.exitCols || [2, 5]);
      for (let c = 0; c < GRID_SIZE; c++) {
        const topR = getTopPlayableRow(board, c);
        if (topR >= 0 && canReceive(topR, c)) {
          let newPiece = null;
          const activeDrops = countBoardCollectibles(board);
          if (
            state.pendingDrops > 0 &&
            activeDrops < (state.config.maxOnBoard || 2) &&
            eligibleDropCols.includes(c)
          ) {
            newPiece = makeCollectible();
            state.pendingDrops -= 1;
          } else {
            const col = state.colors[Math.floor(rng() * state.colors.length)];
            newPiece = makeCandy(col);
          }
          board[topR][c].piece = newPiece;
          spawns.push({ r: topR, c, piece: clonePiece(newPiece) });
          moved = true;
        }
      }
    }

    return { falls, spawns };
  }

  function collectExitItems(state, cascadeIndex) {
    const board = state.board;
    const collected = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const br = getBottomPlayableRow(board, c);
      if (br < 0) continue;
      const cell = board[br][c];
      if (cell.exit && cell.piece && cell.piece.kind === 'collectible') {
        const piece = clonePiece(cell.piece);
        cell.piece = null;
        state.collected += 1;
        const pts = 1000 * Math.max(1, cascadeIndex);
        state.score += pts;
        collected.push({ r: br, c, piece, points: pts });
      }
    }
    return collected;
  }

  function applyClearAndBlockers(state, toClearSet, unlockSet, damagedBlockerMap, primedSet, specialSpawns, cascadeIndex) {
    const board = state.board;
    const cleared = [];
    const damagedBlockers = [];
    const unlocked = [];
    const createdSpecials = [];

    // Damage frosting adjacent to normal cleared candies (only non-special/match clears or explicitly damaged)
    const extraBlockerHits = new Map(damagedBlockerMap);
    for (const key of toClearSet) {
      const [r, c] = key.split(',').map(Number);
      const cell = board[r][c];
      if (!cell.piece || cell.piece.kind === 'collectible') continue;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc].blocker) {
          const bKey = `${nr},${nc}`;
          extraBlockerHits.set(bKey, (extraBlockerHits.get(bKey) || 0) + 1);
        }
      }
    }

    // Apply unlocks
    for (const key of unlockSet) {
      const [r, c] = key.split(',').map(Number);
      if (board[r][c].locked) {
        board[r][c].locked = false;
        state.score += 150 * cascadeIndex;
        unlocked.push({ r, c });
      }
    }

    // Apply blocker damage (max 1 HP per wave per blocker so 2-layer icing requires 2 separate waves/hits)
    for (const [key] of extraBlockerHits) {
      const [r, c] = key.split(',').map(Number);
      const cell = board[r][c];
      if (cell.blocker) {
        cell.blocker.hp -= 1;
        const destroyed = cell.blocker.hp <= 0;
        if (destroyed) cell.blocker = null;
        state.score += 120 * cascadeIndex;
        damagedBlockers.push({ r, c, destroyed, remainingHp: cell.blocker ? cell.blocker.hp : 0 });
      }
    }

    // Remove cleared pieces (except primed wrapped which stay for 2nd blast, or specialSpawns)
    for (const key of toClearSet) {
      const [r, c] = key.split(',').map(Number);
      const cell = board[r][c];
      if (!cell.piece || cell.piece.kind === 'collectible') continue;
      if (cell.locked) {
        cell.locked = false;
        unlocked.push({ r, c });
        continue;
      }
      if (primedSet.has(key) && cell.piece.special === 'wrapped' && !cell.piece.primedWrapped) {
        cell.piece.primedWrapped = true;
        state.score += 200 * cascadeIndex;
        continue;
      }
      cleared.push({ r, c, piece: clonePiece(cell.piece) });
      cell.piece = null;
      state.score += 60 * cascadeIndex;
    }

    // Place newly formed special candies
    for (const sp of specialSpawns) {
      const cell = board[sp.r][sp.c];
      if (!cell.void && !cell.blocker) {
        const piece = sp.type === 'bomb' ? makeColorBomb() : makeCandy(sp.color, sp.type);
        cell.piece = piece;
        createdSpecials.push({ r: sp.r, c: sp.c, piece: clonePiece(piece) });
        state.score += 250 * cascadeIndex;
      }
    }

    return { cleared, damagedBlockers, unlocked, createdSpecials };
  }

  function executeSwap(state, r1, c1, r2, c2) {
    if (state.status !== 'playing') {
      return { valid: false, reason: 'not_playing', waves: [] };
    }
    if (!canCellsSwap(state.board, r1, c1, r2, c2)) {
      return { valid: false, reason: 'blocked', waves: [] };
    }

    const p1 = state.board[r1][c1].piece;
    const p2 = state.board[r2][c2].piece;
    const isBombSwap = p1.kind === 'bomb' || p2.kind === 'bomb';
    const isDualSpecial =
      p1.kind === 'candy' && p1.special !== 'none' && p2.kind === 'candy' && p2.special !== 'none';

    // Perform tentative swap
    state.board[r1][c1].piece = p2;
    state.board[r2][c2].piece = p1;

    const initialClusters = findMatchClusters(state.board);
    if (!isBombSwap && !isDualSpecial && initialClusters.length === 0) {
      // Revert invalid swap
      state.board[r1][c1].piece = p1;
      state.board[r2][c2].piece = p2;
      return { valid: false, reason: 'no_match', waves: [] };
    }

    state.movesLeft = Math.max(0, state.movesLeft - 1);
    state.movesUsed += 1;

    const waves = [];
    let cascadeIndex = 1;

    // Handle special direct swap combo first if applicable
    if (isBombSwap || isDualSpecial) {
      const toClear = new Set();
      const unlockSet = new Set();
      const damagedBlockerMap = new Map();
      const primedSet = new Set();
      let specialKind = 'combo';

      const swappedA = state.board[r1][c1].piece; // originally p2
      const swappedB = state.board[r2][c2].piece; // originally p1

      if (swappedA.kind === 'bomb' && swappedB.kind === 'bomb') {
        specialKind = 'double_bomb';
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            const cell = state.board[rr][cc];
            if (cell.void) continue;
            if (cell.blocker) damagedBlockerMap.set(`${rr},${cc}`, 1);
            else if (cell.locked) unlockSet.add(`${rr},${cc}`);
            else if (cell.piece && cell.piece.kind !== 'collectible') toClear.add(`${rr},${cc}`);
          }
        }
      } else if (swappedA.kind === 'bomb' || swappedB.kind === 'bomb') {
        const bombPos = swappedA.kind === 'bomb' ? { r: r1, c: c1 } : { r: r2, c: c2 };
        const otherPos = swappedA.kind === 'bomb' ? { r: r2, c: c2 } : { r: r1, c: c1 };
        const otherPiece = state.board[otherPos.r][otherPos.c].piece;
        toClear.add(`${bombPos.r},${bombPos.c}`);

        if (otherPiece && otherPiece.kind === 'candy') {
          const targetColor = otherPiece.color;
          const promoteSpecial = otherPiece.special !== 'none' ? otherPiece.special : null;
          specialKind = promoteSpecial ? 'bomb_special' : 'bomb_color';
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            for (let cc = 0; cc < GRID_SIZE; cc++) {
              const cell = state.board[rr][cc];
              if (!cell.void && !cell.blocker && cell.piece && cell.piece.kind === 'candy' && cell.piece.color === targetColor) {
                if (promoteSpecial) {
                  cell.piece.special = promoteSpecial === 'wrapped' ? 'wrapped' : (cc % 2 === 0 ? 'striped_h' : 'striped_v');
                }
                expandSpecialClear(state.board, rr, cc, toClear, unlockSet, damagedBlockerMap, primedSet, state.colors);
              }
            }
          }
        }
      } else if (isDualSpecial) {
        const spA = swappedA.special;
        const spB = swappedB.special;
        const center = { r: r2, c: c2 };
        toClear.add(`${r1},${c1}`);
        toClear.add(`${r2},${c2}`);

        const addCell = (rr, cc) => {
          if (!inBounds(rr, cc) || state.board[rr][cc].void) return;
          const cell = state.board[rr][cc];
          if (cell.blocker) damagedBlockerMap.set(`${rr},${cc}`, 1);
          else if (cell.locked) unlockSet.add(`${rr},${cc}`);
          else if (cell.piece && cell.piece.kind !== 'collectible') {
            if (cell.piece.special !== 'none' || cell.piece.kind === 'bomb') {
              expandSpecialClear(state.board, rr, cc, toClear, unlockSet, damagedBlockerMap, primedSet, state.colors);
            }
            toClear.add(`${rr},${cc}`);
          }
        };

        if (spA === 'wrapped' && spB === 'wrapped') {
          specialKind = 'double_wrapped';
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) addCell(center.r + dr, center.c + dc);
          }
        } else if (spA === 'wrapped' || spB === 'wrapped') {
          specialKind = 'striped_wrapped';
          for (let dr = -1; dr <= 1; dr++) {
            for (let cc = 0; cc < GRID_SIZE; cc++) addCell(center.r + dr, cc);
          }
          for (let dc = -1; dc <= 1; dc++) {
            for (let rr = 0; rr < GRID_SIZE; rr++) addCell(rr, center.c + dc);
          }
        } else {
          specialKind = 'double_striped';
          for (let cc = 0; cc < GRID_SIZE; cc++) addCell(center.r, cc);
          for (let rr = 0; rr < GRID_SIZE; rr++) addCell(rr, center.c);
        }
      }

      const applied = applyClearAndBlockers(state, toClear, unlockSet, damagedBlockerMap, primedSet, [], cascadeIndex);
      const grav = applyGravityAndSpawn(state);
      let collected = collectExitItems(state, cascadeIndex);
      while (collected.length > 0) {
        const extraGrav = applyGravityAndSpawn(state);
        grav.falls.push(...extraGrav.falls);
        grav.spawns.push(...extraGrav.spawns);
        const more = collectExitItems(state, cascadeIndex);
        if (more.length === 0) break;
        collected.push(...more);
      }

      waves.push({
        type: 'special_combo',
        specialKind,
        cascadeIndex,
        ...applied,
        ...grav,
        collected,
        afterBoard: cloneBoard(state.board)
      });
      cascadeIndex++;
    }

    // Cascade loop: resolve match clusters + primed wrapped aftershocks
    let safety = 0;
    while (safety < 30) {
      safety++;
      const clusters = findMatchClusters(state.board);
      const primedCells = [];
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          const p = state.board[rr][cc].piece;
          if (p && p.primedWrapped) primedCells.push({ r: rr, c: cc });
        }
      }

      if (clusters.length === 0 && primedCells.length === 0) break;

      const toClear = new Set();
      const unlockSet = new Set();
      const damagedBlockerMap = new Map();
      const primedSet = new Set();
      const specialSpawns = [];

      for (const cl of clusters) {
        let spawnPos = null;
        if (cl.spawnSpecial) {
          spawnPos =
            cl.cells.find((p) => (p.r === r1 && p.c === c1) || (p.r === r2 && p.c === c2)) ||
            cl.cells[Math.floor(cl.cells.length / 2)];
          specialSpawns.push({ r: spawnPos.r, c: spawnPos.c, color: cl.color, type: cl.spawnSpecial });
        }
        for (const pos of cl.cells) {
          const cell = state.board[pos.r][pos.c];
          if (cell.locked) {
            unlockSet.add(`${pos.r},${pos.c}`);
            continue;
          }
          if (cell.piece && (cell.piece.special !== 'none' || cell.piece.kind === 'bomb')) {
            expandSpecialClear(state.board, pos.r, pos.c, toClear, unlockSet, damagedBlockerMap, primedSet, state.colors);
          } else {
            toClear.add(`${pos.r},${pos.c}`);
          }
        }
      }

      for (const pr of primedCells) {
        expandSpecialClear(state.board, pr.r, pr.c, toClear, unlockSet, damagedBlockerMap, primedSet, state.colors);
      }

      const applied = applyClearAndBlockers(
        state,
        toClear,
        unlockSet,
        damagedBlockerMap,
        primedSet,
        specialSpawns,
        cascadeIndex
      );
      const grav = applyGravityAndSpawn(state);
      const collected = collectExitItems(state, cascadeIndex);
      while (true) {
        const extraGrav = applyGravityAndSpawn(state);
        grav.falls.push(...extraGrav.falls);
        grav.spawns.push(...extraGrav.spawns);
        const more = collectExitItems(state, cascadeIndex);
        if (more.length === 0) break;
        collected.push(...more);
      }

      waves.push({
        type: primedCells.length > 0 && clusters.length === 0 ? 'aftershock' : 'match',
        cascadeIndex,
        ...applied,
        ...grav,
        collected,
        afterBoard: cloneBoard(state.board)
      });

      state.bestCascade = Math.max(state.bestCascade, cascadeIndex);
      cascadeIndex++;
    }

    // Check Endless wave advance or win/loss
    let shuffled = false;
    if (state.collected >= state.targetCollectibles) {
      if (state.levelId === 'endless') {
        state.waveNumber += 1;
        state.movesLeft += 8;
        state.targetCollectibles += 3;
        state.pendingDrops += 3;
        const grav = applyGravityAndSpawn(state);
        waves.push({
          type: 'endless_wave',
          cascadeIndex,
          cleared: [],
          damagedBlockers: [],
          unlocked: [],
          createdSpecials: [],
          ...grav,
          collected: [],
          afterBoard: cloneBoard(state.board)
        });
      } else {
        state.status = 'won';
        state.sugarCrushBonus = state.movesLeft * 1500;
        state.score += state.sugarCrushBonus;
      }
    } else if (state.movesLeft <= 0) {
      state.status = 'lost';
    }

    if (state.status === 'playing' && findValidMoves(state.board).length === 0) {
      shuffled = shuffleBoardCandies(state);
    }

    return {
      valid: true,
      swap: { r1, c1, r2, c2 },
      waves,
      shuffled,
      status: state.status
    };
  }

  function getHintMove(state) {
    const moves = findValidMoves(state.board);
    if (moves.length === 0) return null;
    // Prefer moves near or beneath collectibles for smart drop-to-collect hints
    const dropCols = new Set();
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (state.board[r][c].piece && state.board[r][c].piece.kind === 'collectible') {
          dropCols.add(c);
        }
      }
    }
    const smart = moves.find((m) => dropCols.has(m.c1) || dropCols.has(m.c2));
    return smart || moves[0];
  }

  function calculateStars(stateOrScore, levelIdOrTargets) {
    let score = 0;
    let targets = [4500, 7500, 12000];
    let won = true;
    if (typeof stateOrScore === 'object' && stateOrScore !== null) {
      score = stateOrScore.score || 0;
      targets = stateOrScore.config ? stateOrScore.config.starTargets : targets;
      won = stateOrScore.status === 'won' || stateOrScore.collected >= stateOrScore.targetCollectibles;
    } else {
      score = stateOrScore || 0;
      if (Array.isArray(levelIdOrTargets)) targets = levelIdOrTargets;
      else targets = getLevelConfig(levelIdOrTargets).starTargets;
    }
    if (!won) return 0;
    if (score >= targets[2]) return 3;
    if (score >= targets[1]) return 2;
    return 1;
  }

  function getDefaultSaveData() {
    return {
      unlockedLevel: 1,
      levelStars: {},
      levelBestScores: {},
      selectedTheme: 'dragon',
      muted: false,
      totalRescued: 0
    };
  }

  function loadSaveData(storage) {
    const base = getDefaultSaveData();
    try {
      if (!storage || typeof storage.getItem !== 'function') return base;
      const raw = storage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return { ...base, ...parsed };
    } catch (e) {
      return base;
    }
  }

  function saveGameData(storage, data) {
    try {
      if (!storage || typeof storage.setItem !== 'function') return false;
      storage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getTotalStars(save) {
    return Object.values(save.levelStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function recordLevelResult(save, levelId, score, stars, rescuedCount) {
    const next = {
      ...getDefaultSaveData(),
      ...save,
      levelStars: { ...(save && save.levelStars) },
      levelBestScores: { ...(save && save.levelBestScores) }
    };
    const key = String(levelId);
    next.levelBestScores[key] = Math.max(next.levelBestScores[key] || 0, score || 0);
    next.levelStars[key] = Math.max(next.levelStars[key] || 0, stars || 0);
    next.totalRescued = (next.totalRescued || 0) + (rescuedCount || 0);

    if (typeof levelId === 'number' && stars > 0 && levelId < LEVELS.length) {
      next.unlockedLevel = Math.max(next.unlockedLevel || 1, levelId + 1);
    }
    return next;
  }

  function isEndlessUnlocked(save) {
    return (save.unlockedLevel || 1) >= 4 || getTotalStars(save) >= 3;
  }

  return {
    GRID_SIZE,
    SAVE_KEY,
    CANDY_COLORS,
    COLLECTIBLE_THEMES,
    ASSET_MANIFEST,
    LEVELS,
    getLevelConfig,
    createSession,
    canCellsSwap,
    isValidMove,
    findMatchClusters,
    findValidMoves,
    executeSwap,
    getHintMove,
    shuffleBoardCandies,
    calculateStars,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    getTotalStars,
    recordLevelResult,
    isEndlessUnlocked
  };
});
