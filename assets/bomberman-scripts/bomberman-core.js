/**
 * Bomber Blast (NES Classic) — Core Maze, Bomb & AI Engine (Zero DOM dependencies)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.BombermanCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const COLS = 13;
  const ROWS = 11;
  const SAVE_KEY = 'rc_bomberman_save_v1';

  const TILE = {
    EMPTY: 0,
    SOLID: 1,
    BRICK: 2
  };

  const POWERUP_META = {
    bomb_up: { id: 'bomb_up', name: 'Bomb Up', icon: '💣', desc: '+1 Max Bomb' },
    fire_up: { id: 'fire_up', name: 'Fire Up', icon: '🔥', desc: '+1 Blast Range' },
    speed_up: { id: 'speed_up', name: 'Speed Skates', icon: '👟', desc: '+Movement Speed' },
    detonator: { id: 'detonator', name: 'Remote Detonator', icon: '❤️', desc: 'Manual Bomb Detonation' },
    bomb_pass: { id: 'bomb_pass', name: 'Bomb Pass', icon: '🥾', desc: 'Walk Over Bombs' },
    wall_pass: { id: 'wall_pass', name: 'Wall Pass', icon: '🧱', desc: 'Walk Through Bricks' },
    flame_pass: { id: 'flame_pass', name: 'Flame Vest', icon: '🛡️', desc: 'Blast Immunity' }
  };

  const ENEMY_TYPES = {
    ballom: { id: 'ballom', name: 'Ballom', speed: 1.6, score: 100, phaseBrick: false, chase: 0.1, color: '#fb7185' },
    onil: { id: 'onil', name: 'Onil', speed: 2.1, score: 200, phaseBrick: false, chase: 0.35, color: '#38bdf8' },
    dahl: { id: 'dahl', name: 'Dahl', speed: 2.6, score: 400, phaseBrick: false, chase: 0.55, color: '#f59e0b' },
    minvo: { id: 'minvo', name: 'Minvo', speed: 3.0, score: 800, phaseBrick: false, chase: 0.8, color: '#ef4444' },
    kondoria: { id: 'kondoria', name: 'Kondoria', speed: 1.5, score: 1000, phaseBrick: true, chase: 0.65, color: '#a855f7' },
    pontan: { id: 'pontan', name: 'Pontan', speed: 3.4, score: 2000, phaseBrick: true, chase: 0.92, color: '#facc15' }
  };

  const BOMBER_SKINS = [
    { id: 'classic', name: 'Classic White', unlockStars: 0, helmet: '#f8fafc', suit: '#2563eb', visor: '#fde68a' },
    { id: 'cobalt', name: 'Cobalt Striker', unlockStars: 0, helmet: '#38bdf8', suit: '#1e3a8a', visor: '#e0f2fe' },
    { id: 'gold', name: 'Solar Gold', unlockStars: 5, helmet: '#fde047', suit: '#b45309', visor: '#fffbeb' },
    { id: 'crimson', name: 'Shadow Crimson', unlockStars: 12, helmet: '#fb7185', suit: '#881337', visor: '#ffe4e6' }
  ];

  const ASSET_MANIFEST = {
    images: [
      'assets/bomberman-assets/page-1/page-1-bg.svg',
      'assets/bomberman-assets/page-1/emblem.svg',
      'assets/bomberman-assets/page-2/move-guide.svg',
      'assets/bomberman-assets/page-2/bomb-guide.svg',
      'assets/bomberman-assets/page-2/powerup-guide.svg',
      'assets/bomberman-assets/page-2/exit-guide.svg',
      'assets/bomberman-assets/page-4/arena-bg.svg'
    ],
    audio: [
      'assets/bomberman-assets/audio/menu-bgm.wav',
      'assets/bomberman-assets/audio/game-bgm.wav',
      'assets/bomberman-assets/audio/place-bomb.wav',
      'assets/bomberman-assets/audio/explode.wav',
      'assets/bomberman-assets/audio/powerup.wav',
      'assets/bomberman-assets/audio/enemy-pop.wav',
      'assets/bomberman-assets/audio/door-open.wav',
      'assets/bomberman-assets/audio/penalty.wav',
      'assets/bomberman-assets/audio/hurt.wav',
      'assets/bomberman-assets/audio/stage-clear.wav',
      'assets/bomberman-assets/audio/gameover.wav'
    ]
  };

  const STAGES = [
    {
      id: 1,
      name: 'Reactor Entry',
      subtitle: 'Blast bricks, collect Fire Up, defeat 3 Balloms, and enter the Exit Door.',
      brickDensity: 0.36,
      powerup: 'fire_up',
      timeLimit: 200,
      starTargets: [800, 1500, 2400],
      enemies: ['ballom', 'ballom', 'ballom']
    },
    {
      id: 2,
      name: 'Brick Corridor',
      subtitle: 'Grab Bomb Up to plant double traps against Onils and Balloms.',
      brickDensity: 0.4,
      powerup: 'bomb_up',
      timeLimit: 200,
      starTargets: [1200, 2100, 3200],
      enemies: ['ballom', 'ballom', 'ballom', 'onil']
    },
    {
      id: 3,
      name: 'Detonator Vault',
      subtitle: 'Unlock the Remote Detonator (❤️) to trigger bombs on your exact command!',
      brickDensity: 0.42,
      powerup: 'detonator',
      timeLimit: 200,
      starTargets: [1800, 3000, 4400],
      enemies: ['ballom', 'ballom', 'onil', 'onil', 'dahl']
    },
    {
      id: 4,
      name: 'Turbo Grid',
      subtitle: 'Outrun fast Dahls and Minvo hunters with Speed Skates!',
      brickDensity: 0.44,
      powerup: 'speed_up',
      timeLimit: 200,
      starTargets: [2600, 4200, 6200],
      enemies: ['onil', 'onil', 'dahl', 'dahl', 'minvo']
    },
    {
      id: 5,
      name: 'Bomb Bridge',
      subtitle: 'Use Bomb Pass to weave straight over active bombs and ambush hunters.',
      brickDensity: 0.46,
      powerup: 'bomb_pass',
      timeLimit: 200,
      starTargets: [3400, 5400, 7800],
      enemies: ['ballom', 'dahl', 'dahl', 'minvo', 'minvo']
    },
    {
      id: 6,
      name: 'Phantom Bricks',
      subtitle: 'Kondoria ghosts phase through bricks! Find Wall Pass to counter them.',
      brickDensity: 0.48,
      powerup: 'wall_pass',
      timeLimit: 200,
      starTargets: [4200, 6800, 9600],
      enemies: ['dahl', 'dahl', 'minvo', 'minvo', 'kondoria']
    },
    {
      id: 7,
      name: 'Inferno Chamber',
      subtitle: 'Equip the Flame Vest to stand inside your own blasts while trapping Minvos.',
      brickDensity: 0.48,
      powerup: 'flame_pass',
      timeLimit: 200,
      starTargets: [5200, 8200, 11800],
      enemies: ['dahl', 'dahl', 'minvo', 'minvo', 'kondoria', 'kondoria']
    },
    {
      id: 8,
      name: 'Core Citadel',
      subtitle: 'Final showdown! Remote-blast Minvos, Kondorias, and a roaming Pontan.',
      brickDensity: 0.5,
      powerup: 'detonator',
      timeLimit: 200,
      starTargets: [6500, 10000, 14500],
      enemies: ['minvo', 'minvo', 'minvo', 'kondoria', 'kondoria', 'pontan']
    }
  ];

  function makeRng(seed) {
    if (typeof seed !== 'number') return Math.random;
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function inBounds(r, c) {
    return r >= 0 && r < ROWS && c >= 0 && c < COLS;
  }

  function isSafeSpawnZone(r, c) {
    return r <= 2 && c <= 2;
  }

  function getStageConfig(stageId) {
    if (stageId === 'endless') {
      return {
        id: 'endless',
        name: 'Endless Survival',
        subtitle: 'Clear infinite underground floors while carrying your power-ups forward!',
        brickDensity: 0.44,
        powerup: 'fire_up',
        timeLimit: 200,
        starTargets: [4000, 9000, 16000],
        enemies: ['ballom', 'ballom', 'onil', 'dahl']
      };
    }
    return STAGES.find((s) => s.id === Number(stageId)) || STAGES[0];
  }

  let nextId = 1;

  function buildMaze(cfg, rng, floorNum) {
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(TILE.EMPTY));
    const brickCells = [];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) {
          grid[r][c] = TILE.SOLID;
        } else if (r % 2 === 0 && c % 2 === 0) {
          grid[r][c] = TILE.SOLID;
        } else if (!isSafeSpawnZone(r, c) && rng() < cfg.brickDensity) {
          grid[r][c] = TILE.BRICK;
          brickCells.push({ r, c });
        }
      }
    }

    // Guarantee at least 4 bricks so exit + powerup always fit cleanly
    while (brickCells.length < 4) {
      const r = 1 + Math.floor(rng() * (ROWS - 2));
      const c = 1 + Math.floor(rng() * (COLS - 2));
      if (grid[r][c] === TILE.EMPTY && !isSafeSpawnZone(r, c)) {
        grid[r][c] = TILE.BRICK;
        brickCells.push({ r, c });
      }
    }

    // Shuffle brickCells to place hidden exit door and power-up
    for (let i = brickCells.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = brickCells[i];
      brickCells[i] = brickCells[j];
      brickCells[j] = tmp;
    }

    const exitPos = brickCells[0];
    const powerPos = brickCells[1];
    const powerCycle = ['fire_up', 'bomb_up', 'speed_up', 'detonator', 'bomb_pass', 'wall_pass', 'flame_pass'];
    const powerType = cfg.id === 'endless' ? powerCycle[(floorNum - 1) % powerCycle.length] : cfg.powerup;

    const exitDoor = { r: exitPos.r, c: exitPos.c, revealed: false, grace: 0 };
    const hiddenPowerup = {
      r: powerPos.r,
      c: powerPos.c,
      type: powerType,
      revealed: false,
      collected: false,
      destroyed: false,
      grace: 0
    };

    // Spawn enemies on empty tiles at Manhattan distance >= 5 from (1,1)
    const openSpots = [];
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (grid[r][c] === TILE.EMPTY && r + c >= 6) {
          openSpots.push({ r, c });
        }
      }
    }
    for (let i = openSpots.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = openSpots[i];
      openSpots[i] = openSpots[j];
      openSpots[j] = tmp;
    }

    let enemyList = cfg.enemies;
    if (cfg.id === 'endless' && floorNum > 1) {
      const pool = ['ballom', 'onil', 'dahl', 'minvo', 'kondoria'];
      const extra = Math.min(6, floorNum);
      enemyList = [];
      for (let k = 0; k < 3 + extra; k++) {
        enemyList.push(pool[Math.min(pool.length - 1, Math.floor((k + floorNum - 1) / 2))]);
      }
    }

    const enemies = enemyList.map((typeId, idx) => {
      const meta = ENEMY_TYPES[typeId] || ENEMY_TYPES.ballom;
      const spot = openSpots[idx % Math.max(1, openSpots.length)] || { r: ROWS - 2, c: COLS - 2 };
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const d = dirs[Math.floor(rng() * dirs.length)];
      return {
        id: nextId++,
        type: meta.id,
        name: meta.name,
        x: spot.c + 0.5,
        y: spot.r + 0.5,
        dx: d[0],
        dy: d[1],
        speed: meta.speed,
        score: meta.score,
        phaseBrick: meta.phaseBrick,
        chase: meta.chase,
        color: meta.color,
        alive: true
      };
    });

    return { grid, exitDoor, hiddenPowerup, enemies };
  }

  function createSession(stageId, options) {
    const opts = options || {};
    const cfg = getStageConfig(stageId);
    const rng = makeRng(opts.seed);
    const floorNum = opts.floorNum || 1;
    const built = buildMaze(cfg, rng, floorNum);

    return {
      stageId: cfg.id,
      config: cfg,
      floorNum,
      skinId: opts.skinId || 'classic',
      grid: built.grid,
      exitDoor: built.exitDoor,
      hiddenPowerup: built.hiddenPowerup,
      enemies: built.enemies,
      bombs: [],
      flames: [],
      crumblingBricks: [],
      player: {
        x: 1.5,
        y: 1.5,
        facing: 'down',
        alive: true,
        invulnTimer: 1.5,
        speed: 3.8,
        maxBombs: 1,
        fireRange: 1,
        detonator: false,
        bombPass: false,
        wallPass: false,
        flamePass: false,
        lives: opts.lives !== undefined ? opts.lives : 3
      },
      score: opts.score || 0,
      timeLeft: cfg.timeLimit,
      pontanSpawned: false,
      status: 'playing', // 'playing' | 'won' | 'lost'
      events: [],
      _rng: rng
    };
  }

  function isTileBlockedForPlayer(state, r, c) {
    if (!inBounds(r, c)) return true;
    const t = state.grid[r][c];
    if (t === TILE.SOLID) return true;
    if (t === TILE.BRICK && !state.player.wallPass) return true;
    if (!state.player.bombPass) {
      const bomb = state.bombs.find((b) => b.r === r && b.c === c);
      if (bomb && !bomb.graceForPlayer) return true;
    }
    return false;
  }

  function movePlayer(state, inputX, inputY, dt) {
    const p = state.player;
    if (!p.alive || state.status !== 'playing') return;
    if (inputX === 0 && inputY === 0) return;

    // Normalize cardinal/diagonal input
    let vx = inputX;
    let vy = inputY;
    if (Math.abs(vx) > Math.abs(vy)) {
      vy = 0;
      p.facing = vx > 0 ? 'right' : 'left';
    } else {
      vx = 0;
      p.facing = vy > 0 ? 'down' : 'up';
    }

    const step = p.speed * dt;
    const half = 0.34;
    const curR = Math.floor(p.y);
    const curC = Math.floor(p.x);

    if (vx !== 0) {
      const dir = vx > 0 ? 1 : -1;
      const nextX = p.x + dir * step;
      const edgeC = Math.floor(nextX + dir * half);
      const topR = Math.floor(p.y - half);
      const botR = Math.floor(p.y + half);

      if (!isTileBlockedForPlayer(state, topR, edgeC) && !isTileBlockedForPlayer(state, botR, edgeC)) {
        p.x = nextX;
      } else {
        // Corner-sliding assist into open horizontal lane
        const laneY = curR + 0.5;
        if (!isTileBlockedForPlayer(state, curR, edgeC) && Math.abs(p.y - laneY) <= 0.42) {
          const nudge = Math.min(step, Math.abs(laneY - p.y));
          p.y += Math.sign(laneY - p.y) * nudge;
        } else {
          // Clamp to edge of current tile
          if (dir > 0) p.x = Math.min(nextX, edgeC - half - 0.001);
          else p.x = Math.max(nextX, edgeC + 1 + half + 0.001);
        }
      }
    } else if (vy !== 0) {
      const dir = vy > 0 ? 1 : -1;
      const nextY = p.y + dir * step;
      const edgeR = Math.floor(nextY + dir * half);
      const leftC = Math.floor(p.x - half);
      const rightC = Math.floor(p.x + half);

      if (!isTileBlockedForPlayer(state, edgeR, leftC) && !isTileBlockedForPlayer(state, edgeR, rightC)) {
        p.y = nextY;
      } else {
        const laneX = curC + 0.5;
        if (!isTileBlockedForPlayer(state, edgeR, curC) && Math.abs(p.x - laneX) <= 0.42) {
          const nudge = Math.min(step, Math.abs(laneX - p.x));
          p.x += Math.sign(laneX - p.x) * nudge;
        } else {
          if (dir > 0) p.y = Math.min(nextY, edgeR - half - 0.001);
          else p.y = Math.max(nextY, edgeR + 1 + half + 0.001);
        }
      }
    }

    // Update bomb walk-off grace
    state.bombs.forEach((b) => {
      if (b.graceForPlayer) {
        const dist = Math.hypot(p.x - (b.c + 0.5), p.y - (b.r + 0.5));
        if (dist > 0.85) b.graceForPlayer = false;
      }
    });
  }

  function placeBomb(state) {
    if (state.status !== 'playing' || !state.player.alive) return null;
    if (state.bombs.length >= state.player.maxBombs) return null;
    const r = Math.floor(state.player.y);
    const c = Math.floor(state.player.x);
    if (!inBounds(r, c) || state.grid[r][c] !== TILE.EMPTY) return null;
    if (state.bombs.some((b) => b.r === r && b.c === c)) return null;

    const bomb = {
      id: nextId++,
      r,
      c,
      range: state.player.fireRange,
      fuse: 2.4,
      remote: !!state.player.detonator,
      graceForPlayer: true
    };
    state.bombs.push(bomb);
    state.events.push({ type: 'place_bomb', r, c });
    return bomb;
  }

  function spawnPenaltyEnemies(state, r, c, count = 2) {
    const type = state.floorNum >= 4 ? 'dahl' : 'onil';
    const meta = ENEMY_TYPES[type];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < count; i++) {
      const d = dirs[i % dirs.length];
      state.enemies.push({
        id: nextId++,
        type: meta.id,
        name: meta.name,
        x: c + 0.5,
        y: r + 0.5,
        dx: d[0],
        dy: d[1],
        speed: meta.speed,
        score: meta.score,
        phaseBrick: meta.phaseBrick,
        chase: meta.chase,
        color: meta.color,
        alive: true
      });
    }
    state.events.push({ type: 'penalty', r, c, count });
  }

  function detonateBombAt(state, startIdx) {
    if (startIdx < 0 || startIdx >= state.bombs.length) return [];
    const queue = [state.bombs.splice(startIdx, 1)[0]];
    const allFlameCells = [];
    const visited = new Set();

    while (queue.length > 0) {
      const b = queue.shift();
      const originKey = `${b.r},${b.c}`;
      if (visited.has(originKey)) continue;
      visited.add(originKey);

      const cells = [{ r: b.r, c: b.c, dir: 'center' }];
      const dirs = [
        { dr: -1, dc: 0, dir: 'v' },
        { dr: 1, dc: 0, dir: 'v' },
        { dr: 0, dc: -1, dir: 'h' },
        { dr: 0, dc: 1, dir: 'h' }
      ];

      for (const d of dirs) {
        for (let step = 1; step <= b.range; step++) {
          const rr = b.r + d.dr * step;
          const cc = b.c + d.dc * step;
          if (!inBounds(rr, cc)) break;
          const tile = state.grid[rr][cc];
          if (tile === TILE.SOLID) break;

          if (tile === TILE.BRICK) {
            state.grid[rr][cc] = TILE.EMPTY;
            state.crumblingBricks.push({ r: rr, c: cc, timer: 0.35 });
            state.score += 10;

            if (state.exitDoor.r === rr && state.exitDoor.c === cc && !state.exitDoor.revealed) {
              state.exitDoor.revealed = true;
              state.exitDoor.grace = 0.65;
              state.events.push({ type: 'door_revealed', r: rr, c: cc });
            }
            if (
              state.hiddenPowerup.r === rr &&
              state.hiddenPowerup.c === cc &&
              !state.hiddenPowerup.revealed &&
              !state.hiddenPowerup.destroyed
            ) {
              state.hiddenPowerup.revealed = true;
              state.hiddenPowerup.grace = 0.65;
              state.events.push({ type: 'powerup_revealed', r: rr, c: cc });
            }
            cells.push({ r: rr, c: cc, dir: d.dir });
            break;
          }

          cells.push({ r: rr, c: cc, dir: d.dir });

          // Check chain reaction with another bomb
          const chainIdx = state.bombs.findIndex((other) => other.r === rr && other.c === cc);
          if (chainIdx !== -1) {
            queue.push(state.bombs.splice(chainIdx, 1)[0]);
          }
        }
      }

      for (const cell of cells) {
        allFlameCells.push(cell);
        state.flames.push({ r: cell.r, c: cell.c, dir: cell.dir, timer: 0.45 });

        // Check blasting already-revealed exit or powerup
        if (state.exitDoor.revealed && state.exitDoor.grace <= 0 && state.exitDoor.r === cell.r && state.exitDoor.c === cell.c) {
          state.exitDoor.grace = 1.0;
          spawnPenaltyEnemies(state, cell.r, cell.c, 2);
        }
        if (
          state.hiddenPowerup.revealed &&
          !state.hiddenPowerup.collected &&
          !state.hiddenPowerup.destroyed &&
          state.hiddenPowerup.grace <= 0 &&
          state.hiddenPowerup.r === cell.r &&
          state.hiddenPowerup.c === cell.c
        ) {
          state.hiddenPowerup.destroyed = true;
          spawnPenaltyEnemies(state, cell.r, cell.c, 2);
        }
      }
    }

    state.events.push({ type: 'explode', cells: allFlameCells });
    return allFlameCells;
  }

  function detonateRemote(state) {
    if (state.status !== 'playing' || !state.player.alive) return false;
    if (!state.player.detonator || state.bombs.length === 0) return false;
    detonateBombAt(state, 0);
    return true;
  }

  function applyPowerup(state, type) {
    const p = state.player;
    if (type === 'bomb_up') p.maxBombs = Math.min(6, p.maxBombs + 1);
    else if (type === 'fire_up') p.fireRange = Math.min(6, p.fireRange + 1);
    else if (type === 'speed_up') p.speed = Math.min(6.2, p.speed + 0.65);
    else if (type === 'detonator') p.detonator = true;
    else if (type === 'bomb_pass') p.bombPass = true;
    else if (type === 'wall_pass') p.wallPass = true;
    else if (type === 'flame_pass') p.flamePass = true;
    state.score += 500;
    state.events.push({ type: 'powerup_collected', powerup: type });
  }

  function damagePlayer(state) {
    const p = state.player;
    if (!p.alive || p.invulnTimer > 0 || state.status !== 'playing') return;
    p.lives -= 1;
    state.events.push({ type: 'player_hurt', livesLeft: p.lives });
    if (p.lives <= 0) {
      p.alive = false;
      state.status = 'lost';
      state.events.push({ type: 'gameover' });
    } else {
      // Classic NES penalty: reset temporary pass/detonator abilities and respawn at (1,1)
      p.x = 1.5;
      p.y = 1.5;
      p.invulnTimer = 2.4;
      p.maxBombs = 1;
      p.fireRange = 1;
      p.speed = 3.8;
      p.detonator = false;
      p.bombPass = false;
      p.wallPass = false;
      p.flamePass = false;
    }
  }

  function isTileBlockedForEnemy(state, enemy, r, c) {
    if (!inBounds(r, c)) return true;
    const t = state.grid[r][c];
    if (t === TILE.SOLID) return true;
    if (t === TILE.BRICK && !enemy.phaseBrick) return true;
    if (state.bombs.some((b) => b.r === r && b.c === c)) return true;
    return false;
  }

  function updateEnemies(state, dt) {
    const rng = state._rng || Math.random;
    const p = state.player;
    for (const en of state.enemies) {
      if (!en.alive) continue;
      const curR = Math.floor(en.y);
      const curC = Math.floor(en.x);
      const cx = curC + 0.5;
      const cy = curR + 0.5;

      const step = en.speed * dt;
      const nextX = en.x + en.dx * step;
      const nextY = en.y + en.dy * step;
      const targetR = Math.floor(nextY + en.dy * 0.42);
      const targetC = Math.floor(nextX + en.dx * 0.42);

      const nearCenter = Math.abs(en.x - cx) < 0.09 && Math.abs(en.y - cy) < 0.09;
      if (isTileBlockedForEnemy(state, en, targetR, targetC) || (nearCenter && rng() < 0.25)) {
        const candidates = [
          [1, 0], [-1, 0], [0, 1], [0, -1]
        ].filter(([dx, dy]) => !isTileBlockedForEnemy(state, en, curR + dy, curC + dx));

        if (candidates.length > 0) {
          let chosen = null;
          if (rng() < en.chase) {
            candidates.sort((a, b) => {
              const da = Math.hypot((curC + a[0] + 0.5) - p.x, (curR + a[1] + 0.5) - p.y);
              const db = Math.hypot((curC + b[0] + 0.5) - p.x, (curR + b[1] + 0.5) - p.y);
              return da - db;
            });
            chosen = candidates[0];
          } else {
            chosen = candidates[Math.floor(rng() * candidates.length)];
          }
          en.x = cx;
          en.y = cy;
          en.dx = chosen[0];
          en.dy = chosen[1];
        } else {
          en.dx = -en.dx;
          en.dy = -en.dy;
        }
      } else {
        en.x = nextX;
        en.y = nextY;
      }
    }
  }

  function step(state, dt, input) {
    if (state.status !== 'playing') return [];
    state.events = [];
    const safeDt = Math.min(0.05, Math.max(0, dt || 0));

    // Timer countdown
    state.timeLeft = Math.max(0, state.timeLeft - safeDt);
    if (state.timeLeft <= 0 && !state.pontanSpawned) {
      state.pontanSpawned = true;
      const corners = [[1, COLS - 2], [ROWS - 2, 1], [ROWS - 2, COLS - 2]];
      corners.forEach(([r, c]) => {
        if (state.grid[r][c] === TILE.EMPTY) {
          const meta = ENEMY_TYPES.pontan;
          state.enemies.push({
            id: nextId++,
            type: 'pontan',
            name: meta.name,
            x: c + 0.5,
            y: r + 0.5,
            dx: -1,
            dy: 0,
            speed: meta.speed,
            score: meta.score,
            phaseBrick: true,
            chase: meta.chase,
            color: meta.color,
            alive: true
          });
        }
      });
      state.events.push({ type: 'pontan_swarm' });
    }

    if (state.player.invulnTimer > 0) {
      state.player.invulnTimer = Math.max(0, state.player.invulnTimer - safeDt);
    }
    if (state.exitDoor.grace > 0) state.exitDoor.grace = Math.max(0, state.exitDoor.grace - safeDt);
    if (state.hiddenPowerup.grace > 0) state.hiddenPowerup.grace = Math.max(0, state.hiddenPowerup.grace - safeDt);

    // Move player
    if (input) {
      movePlayer(state, input.x || 0, input.y || 0, safeDt);
    }

    // Update bomb fuses (non-remote bombs auto-detonate)
    for (let i = state.bombs.length - 1; i >= 0; i--) {
      const b = state.bombs[i];
      if (!b.remote) {
        b.fuse -= safeDt;
        if (b.fuse <= 0) {
          detonateBombAt(state, i);
        }
      }
    }

    // Update crumbling bricks
    state.crumblingBricks = state.crumblingBricks.filter((cb) => {
      cb.timer -= safeDt;
      return cb.timer > 0;
    });

    // Update flames & check hits against enemies and player
    state.flames = state.flames.filter((fl) => {
      fl.timer -= safeDt;
      return fl.timer > 0;
    });

    if (state.flames.length > 0) {
      let killsThisTick = 0;
      for (const en of state.enemies) {
        if (!en.alive) continue;
        const er = Math.floor(en.y);
        const ec = Math.floor(en.x);
        if (state.flames.some((fl) => fl.r === er && fl.c === ec)) {
          en.alive = false;
          killsThisTick += 1;
          const bonus = en.score * Math.pow(2, killsThisTick - 1);
          state.score += bonus;
          state.events.push({ type: 'enemy_killed', enemy: en.type, r: er, c: ec, points: bonus });
        }
      }
      state.enemies = state.enemies.filter((e) => e.alive);

      if (!state.player.flamePass) {
        const pr = Math.floor(state.player.y);
        const pc = Math.floor(state.player.x);
        if (state.flames.some((fl) => fl.r === pr && fl.c === pc)) {
          damagePlayer(state);
        }
      }
    }

    // Move enemies & check player collision
    updateEnemies(state, safeDt);
    for (const en of state.enemies) {
      if (!en.alive) continue;
      if (Math.hypot(en.x - state.player.x, en.y - state.player.y) < 0.62) {
        damagePlayer(state);
        break;
      }
    }

    // Check powerup pickup
    const pr = Math.floor(state.player.y);
    const pc = Math.floor(state.player.x);
    if (
      state.hiddenPowerup.revealed &&
      !state.hiddenPowerup.collected &&
      !state.hiddenPowerup.destroyed &&
      state.hiddenPowerup.r === pr &&
      state.hiddenPowerup.c === pc
    ) {
      state.hiddenPowerup.collected = true;
      applyPowerup(state, state.hiddenPowerup.type);
    }

    // Check Exit Door escape (only when all enemies are defeated)
    const enemiesRemaining = state.enemies.filter((e) => e.alive).length;
    if (
      enemiesRemaining === 0 &&
      state.exitDoor.revealed &&
      state.exitDoor.r === pr &&
      state.exitDoor.c === pc &&
      state.status === 'playing'
    ) {
      const timeBonus = Math.round(state.timeLeft * 5);
      state.score += timeBonus + 500;
      state.status = 'won';
      state.events.push({ type: 'stage_clear', timeBonus });
    }

    return state.events;
  }

  function calculateStars(stateOrScore, stageId) {
    let score = 0;
    let targets = [800, 1500, 2400];
    let won = true;
    if (typeof stateOrScore === 'object' && stateOrScore !== null) {
      score = stateOrScore.score || 0;
      targets = stateOrScore.config ? stateOrScore.config.starTargets : targets;
      won = stateOrScore.status === 'won';
    } else {
      score = stateOrScore || 0;
      targets = getStageConfig(stageId).starTargets;
    }
    if (!won) return 0;
    if (score >= targets[2]) return 3;
    if (score >= targets[1]) return 2;
    return 1;
  }

  function getDefaultSaveData() {
    return {
      unlockedStage: 1,
      stageStars: {},
      stageBestScores: {},
      selectedSkin: 'classic',
      muted: false,
      totalDefeated: 0
    };
  }

  function loadSaveData(storage) {
    const base = getDefaultSaveData();
    try {
      if (!storage || typeof storage.getItem !== 'function') return base;
      const raw = storage.getItem(SAVE_KEY);
      if (!raw) return base;
      return { ...base, ...JSON.parse(raw) };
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
    return Object.values(save.stageStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function recordStageResult(save, stageId, score, stars, defeatedCount) {
    const next = {
      ...getDefaultSaveData(),
      ...save,
      stageStars: { ...(save && save.stageStars) },
      stageBestScores: { ...(save && save.stageBestScores) }
    };
    const key = String(stageId);
    next.stageBestScores[key] = Math.max(next.stageBestScores[key] || 0, score || 0);
    next.stageStars[key] = Math.max(next.stageStars[key] || 0, stars || 0);
    next.totalDefeated = (next.totalDefeated || 0) + (defeatedCount || 0);

    if (typeof stageId === 'number' && stars > 0 && stageId < STAGES.length) {
      next.unlockedStage = Math.max(next.unlockedStage || 1, stageId + 1);
    }
    return next;
  }

  function isEndlessUnlocked(save) {
    return (save.unlockedStage || 1) >= 4 || getTotalStars(save) >= 3;
  }

  return {
    COLS,
    ROWS,
    TILE,
    SAVE_KEY,
    POWERUP_META,
    ENEMY_TYPES,
    BOMBER_SKINS,
    ASSET_MANIFEST,
    STAGES,
    getStageConfig,
    createSession,
    movePlayer,
    placeBomb,
    detonateBombAt,
    detonateRemote,
    step,
    calculateStars,
    getDefaultSaveData,
    loadSaveData,
    saveGameData,
    getTotalStars,
    recordStageResult,
    isEndlessUnlocked
  };
});
