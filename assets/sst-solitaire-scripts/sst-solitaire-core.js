/**
 * SST Spider Solitaire — Pure Game Engine (Zero DOM dependencies)
 * Implements the 7 TPSSRRR System Suitability Testing card sets,
 * Basic (2-card pairs), Advanced & Pro (3-card chains), holding slots,
 * deal pile, undo stack, deadlock detection, hint finder, and progression state.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SSTSolitaireCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SST_SETS = [
    {
      id: 'rsd',
      order: 1,
      param: '%RSD',
      obj: 'Precision',
      limit: '≤ 2.0%',
      shortLabel: '%RSD',
      accent: '#d97706',
      icon: 'percent',
    },
    {
      id: 'res',
      order: 2,
      param: 'Resolution',
      obj: 'Separation',
      limit: '≥ 2.0',
      shortLabel: 'Res',
      accent: '#0284c7',
      icon: 'peaks',
    },
    {
      id: 'plate',
      order: 3,
      param: 'Plate Count',
      obj: 'Efficiency',
      limit: '≥ 2000',
      shortLabel: 'Plate',
      accent: '#059669',
      icon: 'columns',
    },
    {
      id: 'tail',
      order: 4,
      param: 'Tailing Factor',
      obj: 'Peak Symmetry',
      limit: '≤ 2.0',
      shortLabel: 'Tail',
      accent: '#7c3aed',
      icon: 'symmetry',
    },
    {
      id: 'rt',
      order: 5,
      param: 'Retention Time',
      obj: 'Peak Confirmation',
      limit: 'Matches Std',
      shortLabel: 'RT',
      accent: '#dc2626',
      icon: 'clock',
    },
    {
      id: 'std',
      order: 6,
      param: 'Standard Agreement',
      obj: 'Consistency',
      limit: '98% – 102%',
      shortLabel: 'Std Agr',
      accent: '#0d9488',
      icon: 'balance',
    },
    {
      id: 'snr',
      order: 7,
      param: 'Signal to Noise Ratio',
      obj: 'Sensitivity',
      limit: '≥ 10',
      shortLabel: 'S/N',
      accent: '#b45309',
      icon: 'signal',
    },
  ];

  const SST_SET_MAP = Object.freeze(
    SST_SETS.reduce((acc, s) => {
      acc[s.id] = s;
      return acc;
    }, {})
  );

  const ROLE_ORDER = { param: 0, obj: 1, limit: 2 };
  const ROLE_LABEL = {
    param: 'Parameter',
    obj: 'Objective',
    limit: 'Acceptance Limit',
  };

  const ASSET_MANIFEST = {
    images: [
      'assets/sst-solitaire-assets/page-1/page-1-bg.jpg',
      'assets/sst-solitaire-assets/page-3/page-3-bg.jpg',
      'assets/sst-solitaire-assets/page-4/table-bg.jpg',
      'assets/sst-solitaire-assets/page-4/card-back.svg',
    ],
    audio: [
      'assets/sst-solitaire-assets/audio/bgm-menu.wav',
      'assets/sst-solitaire-assets/audio/bgm-game.wav',
      'assets/sst-solitaire-assets/audio/card-pick.wav',
      'assets/sst-solitaire-assets/audio/card-place.wav',
      'assets/sst-solitaire-assets/audio/card-flip.wav',
      'assets/sst-solitaire-assets/audio/deal.wav',
      'assets/sst-solitaire-assets/audio/link.wav',
      'assets/sst-solitaire-assets/audio/clear.wav',
      'assets/sst-solitaire-assets/audio/wrong.wav',
      'assets/sst-solitaire-assets/audio/win.wav',
      'assets/sst-solitaire-assets/audio/fail.wav',
    ],
  };

  const LEVEL_CONFIGS = {
    basic: {
      id: 'basic',
      title: 'BASIC',
      subtitle: '2-Card Pairs (Param + Obj)',
      cardTypes: ['param', 'obj'],
      chainLength: 2,
      setsPerParam: 2,
      totalSets: 14,
      timeLimitSec: 180,
      holdingSlots: 2,
      penaltySec: 5,
      instantFailOnMistake: false,
      allowHint: true,
      columns: 5,
      initialColSizes: [4, 4, 4, 3, 3], // 18 tableau + 10 deal = 28 cards
      targetStars: 3,
    },
    advanced: {
      id: 'advanced',
      title: 'ADVANCED',
      subtitle: '3-Card Chains (Param + Obj + Limit)',
      cardTypes: ['param', 'obj', 'limit'],
      chainLength: 3,
      setsPerParam: 2,
      totalSets: 14,
      timeLimitSec: 180,
      holdingSlots: 1,
      penaltySec: 10,
      instantFailOnMistake: false,
      allowHint: true,
      columns: 5,
      initialColSizes: [5, 5, 4, 4, 4], // 22 tableau + 20 deal = 42 cards
      targetStars: 3,
    },
    pro: {
      id: 'pro',
      title: 'PRO',
      subtitle: '3-Card Chains • 0 Mistakes • 0 Slots',
      cardTypes: ['param', 'obj', 'limit'],
      chainLength: 3,
      setsPerParam: 2,
      totalSets: 14,
      timeLimitSec: 180,
      holdingSlots: 0,
      penaltySec: 0,
      instantFailOnMistake: true,
      allowHint: false,
      columns: 5,
      initialColSizes: [5, 5, 4, 4, 4], // 22 tableau + 20 deal = 42 cards
      dailyCap: 10,
    },
  };

  const STORAGE_KEY = 'sst_spider_solitaire_progress_v1';

  function cloneStateSnapshot(state) {
    return {
      columns: state.columns.map((col) => col.map((c) => ({ ...c }))),
      holdingSlots: state.holdingSlots.map((slot) => (slot ? { ...slot } : null)),
      dealPile: state.dealPile.map((c) => ({ ...c })),
      collected: { ...state.collected },
      clearedSets: state.clearedSets,
      mistakes: state.mistakes,
      nextLinkSeq: state.nextLinkSeq,
    };
  }

  function shuffleArray(arr, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function buildDeck(levelId) {
    const cfg = LEVEL_CONFIGS[levelId];
    if (!cfg) throw new Error(`Unknown levelId: ${levelId}`);
    const cards = [];
    for (let copy = 1; copy <= cfg.setsPerParam; copy++) {
      for (const set of SST_SETS) {
        for (const role of cfg.cardTypes) {
          cards.push({
            id: `${set.id}-${role}-${copy}`,
            setId: set.id,
            role,
            label: set[role],
            setName: set.param,
            shortLabel: set.shortLabel,
            faceUp: false,
            linkId: null,
          });
        }
      }
    }
    return cards;
  }

  function createCollectedMap() {
    const map = {};
    for (const set of SST_SETS) {
      map[set.id] = 0;
    }
    return map;
  }

  function dealCardsIntoBoard(cfg, deck) {
    const columns = Array.from({ length: cfg.columns }, () => []);
    let cursor = 0;
    for (let colIdx = 0; colIdx < cfg.columns; colIdx++) {
      const count = cfg.initialColSizes[colIdx];
      for (let i = 0; i < count; i++) {
        const card = { ...deck[cursor++] };
        card.faceUp = i === count - 1;
        card.linkId = null;
        columns[colIdx].push(card);
      }
    }
    const dealPile = deck.slice(cursor).map((c) => ({ ...c, faceUp: false, linkId: null }));
    return { columns, dealPile };
  }

  function createGameState(levelId, options = {}) {
    const cfg = LEVEL_CONFIGS[levelId];
    if (!cfg) throw new Error(`Unknown levelId: ${levelId}`);

    const rng = options.rng;
    const skipMatchGuarantee = Boolean(options.customDeck || options.skipMatchGuarantee);
    let deck = options.customDeck ? options.customDeck.map((c) => ({ ...c })) : shuffleArray(buildDeck(levelId), rng);
    let board = dealCardsIntoBoard(cfg, deck);

    if (!skipMatchGuarantee) {
      // Ensure the opening board always offers at least 1 immediate match for snappy play
      for (let attempt = 0; attempt < 25; attempt++) {
        const probeState = {
          levelId,
          config: cfg,
          columns: board.columns,
          holdingSlots: Array(cfg.holdingSlots).fill(null),
          dealPile: board.dealPile,
        };
        if (hasImmediateBoardMatch(probeState)) break;
        deck = shuffleArray(buildDeck(levelId), rng);
        board = dealCardsIntoBoard(cfg, deck);
      }
    }

    return {
      levelId,
      config: cfg,
      columns: board.columns,
      holdingSlots: Array(cfg.holdingSlots).fill(null),
      dealPile: board.dealPile,
      collected: createCollectedMap(),
      clearedSets: 0,
      timeLeftSec: cfg.timeLimitSec,
      mistakes: 0,
      status: 'playing', // 'playing' | 'won' | 'times_up' | 'failed'
      nextLinkSeq: 1,
      undoStack: [],
      movesCount: 0,
      practiceMode: Boolean(options.practiceMode),
    };
  }

  /**
   * Returns the top movable unit of a column:
   * - If the top card has a linkId, returns all contiguous top cards with that linkId (a locked 2-card mini-stack).
   * - Otherwise returns [topCard].
   * - Returns [] if column is empty.
   */
  function getTopUnit(col) {
    if (!col || col.length === 0) return [];
    const top = col[col.length - 1];
    if (!top.faceUp) return [];
    if (!top.linkId) return [top];
    const unit = [];
    for (let i = col.length - 1; i >= 0; i--) {
      if (col[i].faceUp && col[i].linkId === top.linkId) {
        unit.unshift(col[i]);
      } else {
        break;
      }
    }
    return unit;
  }

  function getUnitAtLocation(state, loc) {
    if (!loc) return [];
    if (loc.type === 'col') {
      const col = state.columns[loc.index];
      return col ? getTopUnit(col) : [];
    }
    if (loc.type === 'slot') {
      const card = state.holdingSlots[loc.index];
      return card ? [card] : [];
    }
    return [];
  }

  function isSameLocation(a, b) {
    return a && b && a.type === b.type && a.index === b.index;
  }

  /**
   * Evaluates dropping `from` unit onto `to` target.
   * Returns an evaluation object:
   *   { valid: true, kind: 'clear' | 'link' | 'park', combinedCards? }
   *   { valid: false, kind: 'wrong_match' | 'invalid_noop' | 'duplicate_role' | 'slot_full' | 'slot_multi_card', mismatch? }
   */
  function evaluateMove(state, from, to) {
    if (!from || !to || isSameLocation(from, to)) {
      return { valid: false, kind: 'invalid_noop' };
    }
    const sourceUnit = getUnitAtLocation(state, from);
    if (sourceUnit.length === 0) {
      return { valid: false, kind: 'invalid_noop' };
    }

    // Target is a holding slot
    if (to.type === 'slot') {
      if (to.index < 0 || to.index >= state.holdingSlots.length) {
        return { valid: false, kind: 'invalid_noop' };
      }
      const targetCard = state.holdingSlots[to.index];
      if (!targetCard) {
        if (sourceUnit.length > 1) {
          return { valid: false, kind: 'slot_multi_card' };
        }
        return { valid: true, kind: 'park' };
      }
      // Dropping onto a card inside a holding slot -> attempt match/link!
      return evaluateMatchUnits(state.config, sourceUnit, [targetCard]);
    }

    // Target is a tableau column
    if (to.type === 'col') {
      if (to.index < 0 || to.index >= state.columns.length) {
        return { valid: false, kind: 'invalid_noop' };
      }
      const targetCol = state.columns[to.index];
      if (targetCol.length === 0) {
        return { valid: true, kind: 'park' };
      }
      const targetUnit = getTopUnit(targetCol);
      if (targetUnit.length === 0) {
        return { valid: false, kind: 'invalid_noop' };
      }
      return evaluateMatchUnits(state.config, sourceUnit, targetUnit);
    }

    return { valid: false, kind: 'invalid_noop' };
  }

  function evaluateMatchUnits(cfg, sourceUnit, targetUnit) {
    const combined = [...targetUnit, ...sourceUnit];
    const setIds = new Set(combined.map((c) => c.setId));

    // Different SST sets -> WRONG MATCH (penalty / fail!)
    if (setIds.size > 1) {
      const a = sourceUnit[sourceUnit.length - 1];
      const b = targetUnit[targetUnit.length - 1];
      return {
        valid: false,
        kind: 'wrong_match',
        mismatch: {
          draggedLabel: a.label,
          draggedSet: a.setName,
          draggedRole: ROLE_LABEL[a.role],
          targetLabel: b.label,
          targetSet: b.setName,
          targetRole: ROLE_LABEL[b.role],
        },
      };
    }

    // Same SST set: check roles don't duplicate
    const roles = combined.map((c) => c.role);
    const uniqueRoles = new Set(roles);
    if (uniqueRoles.size !== combined.length) {
      // Same set & duplicate role (e.g. %RSD onto %RSD) -> harmless bounce back
      return { valid: false, kind: 'duplicate_role' };
    }

    // Valid match! Either completes full chain/pair or links 2 cards in Adv/Pro
    if (combined.length >= cfg.chainLength) {
      const sorted = combined.slice().sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
      return {
        valid: true,
        kind: 'clear',
        setId: combined[0].setId,
        combinedCards: sorted,
      };
    }

    // Partial 2-card link in Advanced/Pro
    const sorted = combined.slice().sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
    return {
      valid: true,
      kind: 'link',
      setId: combined[0].setId,
      combinedCards: sorted,
    };
  }

  function removeUnitFromLocation(state, loc, count) {
    if (loc.type === 'col') {
      const col = state.columns[loc.index];
      return col.splice(col.length - count, count);
    }
    if (loc.type === 'slot') {
      const card = state.holdingSlots[loc.index];
      state.holdingSlots[loc.index] = null;
      return card ? [card] : [];
    }
    return [];
  }

  function flipTopHiddenCards(state) {
    const flipped = [];
    for (let i = 0; i < state.columns.length; i++) {
      const col = state.columns[i];
      if (col.length > 0) {
        const top = col[col.length - 1];
        if (!top.faceUp) {
          top.faceUp = true;
          flipped.push({ colIndex: i, cardId: top.id, card: { ...top } });
        }
      }
    }
    return flipped;
  }

  /**
   * Executes a move from `from` to `to`.
   * Mutates `state` in place (safe & fast) and returns a rich result descriptor for UI animations/audio.
   */
  function applyMove(state, from, to) {
    if (state.status !== 'playing') {
      return { ok: false, kind: 'game_ended' };
    }

    const evalRes = evaluateMove(state, from, to);
    if (!evalRes.valid) {
      if (evalRes.kind === 'wrong_match') {
        state.mistakes += 1;
        if (state.config.instantFailOnMistake) {
          state.status = 'failed';
          return {
            ok: false,
            kind: 'pro_fail',
            mismatch: evalRes.mismatch,
          };
        }
        state.timeLeftSec = Math.max(0, state.timeLeftSec - state.config.penaltySec);
        if (state.timeLeftSec <= 0) {
          state.status = 'times_up';
        }
        return {
          ok: false,
          kind: 'wrong_match',
          penaltySec: state.config.penaltySec,
          timedOut: state.status === 'times_up',
          mismatch: evalRes.mismatch,
        };
      }
      return { ok: false, kind: evalRes.kind };
    }

    const sourceUnit = getUnitAtLocation(state, from);
    const targetUnit = to.type === 'col' ? getTopUnit(state.columns[to.index]) : (state.holdingSlots[to.index] ? [state.holdingSlots[to.index]] : []);

    if (evalRes.kind === 'clear') {
      // Clearing moves cannot be undone per spec
      state.undoStack = [];
      removeUnitFromLocation(state, from, sourceUnit.length);
      removeUnitFromLocation(state, to, targetUnit.length);

      state.collected[evalRes.setId] = (state.collected[evalRes.setId] || 0) + 1;
      state.clearedSets += 1;
      state.movesCount += 1;

      const flippedCards = flipTopHiddenCards(state);
      const won = state.clearedSets >= state.config.totalSets;
      if (won) {
        state.status = 'won';
      }

      return {
        ok: true,
        kind: 'clear',
        setId: evalRes.setId,
        clearedCards: evalRes.combinedCards,
        flippedCards,
        won,
      };
    }

    // Non-clearing move ('park' or 'link'): push snapshot for Undo
    state.undoStack.push(cloneStateSnapshot(state));
    if (state.undoStack.length > 40) {
      state.undoStack.shift();
    }

    if (evalRes.kind === 'park') {
      const moved = removeUnitFromLocation(state, from, sourceUnit.length);
      if (to.type === 'slot') {
        state.holdingSlots[to.index] = moved[0];
      } else {
        state.columns[to.index].push(...moved);
      }
      state.movesCount += 1;
      const flippedCards = flipTopHiddenCards(state);
      return {
        ok: true,
        kind: 'park',
        movedCards: moved,
        flippedCards,
      };
    }

    if (evalRes.kind === 'link') {
      removeUnitFromLocation(state, from, sourceUnit.length);
      removeUnitFromLocation(state, to, targetUnit.length);
      const linkId = `link-${state.nextLinkSeq++}`;
      const linkedCards = evalRes.combinedCards.map((c) => ({ ...c, faceUp: true, linkId }));

      if (to.type === 'slot') {
        // Linking onto a card in a holding slot moves the 2-card mini-stack to source col if col, or keeps in col!
        //Wait: holding slot only holds 1 card, so if target was in a holding slot and from was a col,
        // move linked mini-stack back to `from.index` if `from.type === 'col'`, otherwise first empty col or `from`.
        if (from.type === 'col') {
          state.columns[from.index].push(...linkedCards);
        } else {
          const emptyIdx = state.columns.findIndex((c) => c.length === 0);
          const destColIdx = emptyIdx >= 0 ? emptyIdx : 0;
          state.columns[destColIdx].push(...linkedCards);
        }
      } else {
        state.columns[to.index].push(...linkedCards);
      }
      state.movesCount += 1;
      const flippedCards = flipTopHiddenCards(state);
      return {
        ok: true,
        kind: 'link',
        linkedCards,
        flippedCards,
      };
    }

    return { ok: false, kind: 'invalid_noop' };
  }

  function canDeal(state) {
    return state.status === 'playing' && state.dealPile.length > 0;
  }

  function dealFromPile(state) {
    if (!canDeal(state)) {
      return { ok: false, dealt: [] };
    }
    state.undoStack.push(cloneStateSnapshot(state));
    if (state.undoStack.length > 40) {
      state.undoStack.shift();
    }

    const dealt = [];
    for (let colIdx = 0; colIdx < state.columns.length; colIdx++) {
      if (state.dealPile.length === 0) break;
      const card = state.dealPile.pop();
      card.faceUp = true;
      card.linkId = null;
      state.columns[colIdx].push(card);
      dealt.push({ colIndex: colIdx, card: { ...card } });
    }
    state.movesCount += 1;
    return { ok: true, dealt };
  }

  function canUndo(state) {
    return state.status === 'playing' && state.undoStack.length > 0;
  }

  function undoMove(state) {
    if (!canUndo(state)) return { ok: false };
    const snap = state.undoStack.pop();
    state.columns = snap.columns;
    state.holdingSlots = snap.holdingSlots;
    state.dealPile = snap.dealPile;
    state.collected = snap.collected;
    state.clearedSets = snap.clearedSets;
    state.nextLinkSeq = snap.nextLinkSeq;
    // Note: mistakes & timer are NOT restored on undo
    return { ok: true };
  }

  function listActiveLocations(state) {
    const locs = [];
    for (let i = 0; i < state.columns.length; i++) {
      locs.push({ type: 'col', index: i });
    }
    for (let i = 0; i < state.holdingSlots.length; i++) {
      locs.push({ type: 'slot', index: i });
    }
    return locs;
  }

  function hasImmediateBoardMatch(state) {
    const locs = listActiveLocations(state);
    for (const from of locs) {
      const unit = getUnitAtLocation(state, from);
      if (unit.length === 0) continue;
      for (const to of locs) {
        if (isSameLocation(from, to)) continue;
        // Skip empty target for immediate match check
        if (to.type === 'col' && state.columns[to.index].length === 0) continue;
        if (to.type === 'slot' && !state.holdingSlots[to.index]) continue;
        const res = evaluateMove(state, from, to);
        if (res.valid && (res.kind === 'clear' || res.kind === 'link')) {
          return true;
        }
      }
    }
    return false;
  }

  function findHintMove(state) {
    if (state.status !== 'playing') return null;
    const locs = listActiveLocations(state);

    // Priority 1: Clearing move
    for (const from of locs) {
      if (getUnitAtLocation(state, from).length === 0) continue;
      for (const to of locs) {
        if (isSameLocation(from, to)) continue;
        const res = evaluateMove(state, from, to);
        if (res.valid && res.kind === 'clear') {
          return { from, to, kind: 'clear' };
        }
      }
    }

    // Priority 2: Linking move (Adv / Pro)
    for (const from of locs) {
      if (getUnitAtLocation(state, from).length === 0) continue;
      for (const to of locs) {
        if (isSameLocation(from, to)) continue;
        const res = evaluateMove(state, from, to);
        if (res.valid && res.kind === 'link') {
          return { from, to, kind: 'link' };
        }
      }
    }

    // Priority 3: Park a card that uncovers a face-down card
    for (let c = 0; c < state.columns.length; c++) {
      const col = state.columns[c];
      const unit = getTopUnit(col);
      if (unit.length === 0) continue;
      const belowIdx = col.length - unit.length - 1;
      const uncoversHidden = belowIdx >= 0 && !col[belowIdx].faceUp;
      if (!uncoversHidden) continue;

      for (let s = 0; s < state.holdingSlots.length; s++) {
        if (!state.holdingSlots[s] && unit.length === 1) {
          return { from: { type: 'col', index: c }, to: { type: 'slot', index: s }, kind: 'park' };
        }
      }
      for (let tc = 0; tc < state.columns.length; tc++) {
        if (tc !== c && state.columns[tc].length === 0) {
          return { from: { type: 'col', index: c }, to: { type: 'col', index: tc }, kind: 'park' };
        }
      }
    }

    // Priority 4: Deal if deal pile has cards
    if (state.dealPile.length > 0) {
      return { kind: 'deal' };
    }

    return null;
  }

  /**
   * Checks if no legal progress is possible:
   * - Deal pile is empty
   * - No valid clear or link exists
   * - No useful park exists (empty holding slot, or empty column when a column has >1 unit/card or a slot is occupied)
   */
  function isDeadlocked(state) {
    if (state.status !== 'playing') return false;
    if (state.dealPile.length > 0) return false;
    if (hasImmediateBoardMatch(state)) return false;

    // Empty holding slot + any tableau card can be parked
    const hasEmptySlot = state.holdingSlots.some((s) => s === null);
    const hasTableauCard = state.columns.some((col) => col.length > 0);
    if (hasEmptySlot && hasTableauCard) return false;

    // Empty column is useful if some other column has cards underneath its top unit (face-down or multiple units)
    const hasEmptyCol = state.columns.some((col) => col.length === 0);
    if (hasEmptyCol) {
      const hasMovableStackWithCardBelow = state.columns.some((col) => {
        const unit = getTopUnit(col);
        return unit.length > 0 && col.length > unit.length;
      });
      if (hasMovableStackWithCardBelow) return false;
    }

    return true;
  }

  function tickTimer(state, deltaSec = 1) {
    if (state.status !== 'playing') return state.status;
    state.timeLeftSec = Math.max(0, state.timeLeftSec - deltaSec);
    if (state.timeLeftSec <= 0) {
      state.status = 'times_up';
    }
    return state.status;
  }

  function formatTimer(totalSec) {
    const clamped = Math.max(0, Math.floor(totalSec));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  // --- Progression & Persistence ---

  function getTodayDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function createDefaultProgress(todayKey = getTodayDateKey()) {
    return {
      hasSeenDemo: false,
      basicStars: 0,
      basicCompleted: false,
      advancedUnlocked: false,
      advancedStars: 0,
      advancedCompleted: false,
      proUnlocked: false,
      proDailyStars: 0,
      proDate: todayKey,
    };
  }

  function normalizeProgress(raw, todayKey = getTodayDateKey()) {
    const base = createDefaultProgress(todayKey);
    if (!raw || typeof raw !== 'object') return base;

    const merged = {
      ...base,
      hasSeenDemo: Boolean(raw.hasSeenDemo),
      basicStars: Math.max(0, Math.min(3, Number(raw.basicStars) || 0)),
      basicCompleted: Boolean(raw.basicCompleted) || (Number(raw.basicStars) || 0) >= 3,
      advancedUnlocked: Boolean(raw.advancedUnlocked) || (Number(raw.basicStars) || 0) >= 3,
      advancedStars: Math.max(0, Math.min(3, Number(raw.advancedStars) || 0)),
      advancedCompleted: Boolean(raw.advancedCompleted) || (Number(raw.advancedStars) || 0) >= 3,
      proUnlocked: Boolean(raw.proUnlocked) || (Number(raw.advancedStars) || 0) >= 3,
      proDailyStars: raw.proDate === todayKey ? Math.max(0, Math.min(10, Number(raw.proDailyStars) || 0)) : 0,
      proDate: todayKey,
    };
    return merged;
  }

  function loadProgress(storage, todayKey = getTodayDateKey()) {
    try {
      if (!storage || typeof storage.getItem !== 'function') {
        return createDefaultProgress(todayKey);
      }
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProgress(todayKey);
      return normalizeProgress(JSON.parse(raw), todayKey);
    } catch (_err) {
      return createDefaultProgress(todayKey);
    }
  }

  function saveProgress(storage, progress) {
    try {
      if (storage && typeof storage.setItem === 'function') {
        storage.setItem(STORAGE_KEY, JSON.stringify(progress));
      }
    } catch (_err) {
      // Ignore quota / private browsing errors gracefully
    }
    return progress;
  }

  /**
   * Records a level win and determines which result screen (Page 7, 8, 11, 12, 15, or 16) to display.
   */
  function recordWin(progress, levelId, todayKey = getTodayDateKey()) {
    const next = normalizeProgress(progress, todayKey);
    let resultPage = 7;
    let newlyUnlocked = null;
    let starAwarded = false;

    if (levelId === 'basic') {
      if (next.basicStars < 3) {
        next.basicStars += 1;
        starAwarded = true;
      }
      if (next.basicStars >= 3) {
        if (!next.advancedUnlocked) newlyUnlocked = 'advanced';
        next.basicCompleted = true;
        next.advancedUnlocked = true;
        resultPage = 8; // Page 8: Basic Cleared — Advanced Unlocked (3/3)
      } else {
        resultPage = 7; // Page 7: Basic Star Earned (1-2/3)
      }
    } else if (levelId === 'advanced') {
      if (next.advancedStars < 3) {
        next.advancedStars += 1;
        starAwarded = true;
      }
      if (next.advancedStars >= 3) {
        if (!next.proUnlocked) newlyUnlocked = 'pro';
        next.advancedCompleted = true;
        next.proUnlocked = true;
        resultPage = 12; // Page 12: Advanced Cleared — Pro Unlocked (3/3)
      } else {
        resultPage = 11; // Page 11: Advanced Star Earned (1-2/3)
      }
    } else if (levelId === 'pro') {
      if (next.proDailyStars < 10) {
        next.proDailyStars += 1;
        starAwarded = true;
        resultPage = next.proDailyStars >= 10 ? 16 : 15;
      } else {
        resultPage = 16; // Daily Cap 10/10 reached
      }
    }

    return {
      progress: next,
      resultPage,
      newlyUnlocked,
      starAwarded,
    };
  }

  return {
    SST_SETS,
    SST_SET_MAP,
    ROLE_ORDER,
    ROLE_LABEL,
    ASSET_MANIFEST,
    LEVEL_CONFIGS,
    STORAGE_KEY,
    buildDeck,
    createGameState,
    getTopUnit,
    getUnitAtLocation,
    evaluateMove,
    applyMove,
    canDeal,
    dealFromPile,
    canUndo,
    undoMove,
    findHintMove,
    isDeadlocked,
    tickTimer,
    formatTimer,
    getTodayDateKey,
    createDefaultProgress,
    normalizeProgress,
    loadProgress,
    saveProgress,
    recordWin,
  };
});
