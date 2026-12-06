# Bomber Blast (NES Classic) — Game Rules, Power-Ups & Architecture

## 1. Overview
**Bomber Blast** is a faithful, fast-paced arcade maze action game built for **RC Games**, inspired by classic NES **Bomberman**. Plant timed or remote-detonated bombs, blast destructible brick walls to uncover hidden power-ups and the Stage Exit Door, defeat every roaming enemy, and escape before the 200-second reactor timer runs out!

---

## 2. Responsive All-Device Flow (Zero Blocking Overlays)
The game runs inside a `100dvh` stage with `env(safe-area-inset-*)` padding that adapts cleanly to portrait phones, compact landscape phones (`667×375`), tablets, and wide desktop screens with **zero rotate-device blockers** and **zero overlapping HUD/control elements**:

1. **Page 1 — Landing & Asset Preloader**: Concurrent asset preloading with a live 0–100% progress bar and quick-launch controls.
2. **Page 2 — Combat Briefing**: Visual breakdown of Maze Movement & Corner-Slide, Bomb Placement & Chain Reactions, Classic Power-Ups, and Exit Door Escape.
3. **Page 3 — Sector Stage Hub**: 8 progressive floors with 0–3 star ratings, high scores, Endless Survival mode (unlocks after Stage 3 or 3 stars), and 4 unlockable Bomber Helmet Skins (`Classic White`, `Cobalt Striker`, `Solar Gold`, `Shadow Crimson`).
4. **Page 4 — Live Arena (`13 × 11` Maze)**:
   - **Portrait screens**: Compact Top HUD → Centered `ResizeObserver`-scaled Arena Canvas → Dedicated Bottom Arcade Deck (`D-Pad` on left, `BOMB` + `DETONATE` on right) strictly below the playfield.
   - **Landscape / Tablet / Desktop**: Left Dock (`HUD + D-Pad`) + Maximized Centered Arena Canvas + Right Dock (`BOMB / DETONATE + Active Power-Ups + Pause/Restart`).

---

## 3. Core NES Bomberman Rules

### 3.1 Maze & Obstacles
- **Grid**: `13 × 11` tile maze (`COLS = 13`, `ROWS = 11`).
- **Indestructible Concrete Pillars**: Outer perimeter walls and checkerboard interior pillars (`even row, even col`) block movement and stop bomb flames.
- **Destructible Brick Walls**: Soft brown brick tiles block movement until destroyed by a bomb explosion. Bricks conceal **one hidden Power-Up** and **one hidden Exit Door** per stage.
- **Corner-Sliding Assist**: Moving slightly off-center against concrete pillars smoothly nudges Bomber into the open lane for crisp keyboard and touch D-pad control.

### 3.2 Bombs, Blast & Chain Reactions
- **Plant Bomb**: Places a bomb on your current tile (up to your active `maxBombs` capacity).
- **Fuse & Flame**: Standard bombs detonate after `2.4 seconds`, projecting flames up to `fireRange` tiles in all 4 cardinal directions (stopped by concrete pillars; destroys the first brick wall hit in each direction).
- **Chain Reactions**: If a bomb explosion reaches another active bomb, that second bomb detonates **immediately**!
- **Lethal Hazards**: Getting caught in a bomb blast (unless holding **Flame Pass**) or touching an enemy costs `1 Life` (`3 Lives` per run). Losing a life resets temporary pass/detonator abilities and respawns at `(1, 1)` with brief invulnerability.

### 3.3 Hidden Power-Ups
- **💣 Bomb Up**: `+1` simultaneous active bomb (max `6`).
- **🔥 Fire Up**: `+1` tile explosion range in all 4 directions (max `6`).
- **👟 Speed Skates**: Increases movement speed for tighter dodges.
- **❤️ Remote Detonator**: Bombs wait for manual trigger (`Detonate` / `E` / `B` / `Shift`) instead of auto-fusing.
- **🥾 Bomb Pass**: Walk directly over your placed bombs.
- **🧱 Wall Pass**: Walk straight through destructible brick walls.
- **🛡️ Flame Pass**: Complete immunity to your own bomb flames!

### 3.4 Enemies & Stage Timer
- **Ballom** (`100 pts`): Slow pink/orange balloon; wanders randomly.
- **Onil** (`200 pts`): Medium blue teardrop; changes direction at junctions and steers occasionally toward Bomber.
- **Dahl** (`400 pts`): Fast cyan spinner; charges along open rows/columns when aligned with Bomber.
- **Minvo** (`800 pts`): Fiery red hunter; actively pursues Bomber through maze corridors.
- **Kondoria** (`1,000 pts`): Ethereal purple phantom; phases slowly straight through destructible bricks!
- **Pontan** (`2,000 pts`): Fast golden hazard; spawns in a swarm if the **200-second Stage Timer** hits `0`!
- **Blasting Revealed Items Penalty**: Blasting an already-exposed **Exit Door** destroys no door, but spawns a **Penalty Wave** of extra fast enemies! Blasting an exposed uncollected Power-Up destroys it and also triggers penalty enemies.

---

## 4. Star Ratings & Controls
- **Stage Clear**: Eliminate all enemies and step onto the revealed **Exit Door**.
- **Stars**: `1★` for clearing the stage, `2★` for clearing at or above `1.4×` target score, `3★` for `2.0×` target score (fast clear + multi-enemy chain combos boost score!).
- Persistence stored in `localStorage` under `rc_bomberman_save_v1` with Private Browsing protection.

| Input | Action |
| :--- | :--- |
| `↑ ↓ ← →` / `W A S D` / On-Screen D-Pad | Move Bomber |
| `Space` / `Z` / `Enter` / **BOMB** Button | Plant Bomb |
| `E` / `B` / `Shift` / **DETONATE** Button | Remote Detonate (with Detonator) |
| `P` | Pause / Resume |
| `R` | Restart Stage |
| `I` / `?` | Open Rules Modal |
| `M` | Mute / Unmute Audio |
| `Esc` | Close Modal / Navigate Back |
