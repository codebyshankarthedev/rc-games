# Candy Drop Saga — Game Rules, Mechanics & Architecture Specification

## 1. Overview
**Candy Drop Saga** is a responsive, cross-device Match-3 **Drop-to-Collect** puzzle game built for **RC Games**. Inspired by **Candy Crush Saga Level 17 (Gummy Dragons)** and classic ingredient-drop levels, players swap colorful candies to clear paths, shatter frosting and sugar cages underneath trapped collectibles, and guide every **Gummy Dragon** (or classic fruit/nut ingredient) down to the glowing green **Exit Arrows** at the bottom of the board before running out of moves.

---

## 2. Responsive All-Device Flow (Zero Blocking Overlays)
The game runs inside a `100dvh` stage with `env(safe-area-inset-*)` padding that adapts cleanly to portrait phones, compact landscape phones (e.g. `667×375`), tablets, and wide desktop screens with **zero rotate-device blockers** and **zero overlapping HUD/control elements**:

1. **Page 1 — Landing & Asset Preloader**: Concurrent asset preloading with a live 0–100% progress bar, per-asset timeout fallback, and quick-launch actions.
2. **Page 2 — How to Play & Mechanics Guide**: Visual breakdown of Match-3 Swapping, Special Candy Creation, Drop-to-Collect Path Clearing, and Green Exit Arrow Collection.
3. **Page 3 — Kingdom Level Hub**: 8 progressive campaign levels with 0–3 star ratings, best scores, Endless Drop Mode (unlocks after Level 3 or 3 stars), and 4 unlockable Collectible Themes (`Gummy Dragons`, `Ruby Cherries`, `Golden Hazelnuts`, `Star Candies`).
4. **Page 4 — Live Match-3 Playfield**:
   - **Portrait screens**: Compact top HUD bar + `ResizeObserver`-scaled square playfield canvas + bottom action bar (`Hint`, `Restart`, `Pause`).
   - **Landscape / Tablet / Desktop**: Left objective/score dock + centered full-height square canvas + right action/specials dock, with safe clearance from corner pills so nothing ever overlaps.

---

## 3. Core Drop-to-Collect & Match-3 Rules

### 3.1 Board & Candy Types
- **Grid**: `8 × 8` board supporting custom shaped cutouts (blocked void corners/pillars) and bottom **Green Exit Arrows (`⬇`)**.
- **6 Distinct Candy Shapes & Colors** (colorblind-friendly shapes + colors):
  1. **Strawberry Red** (Ruby Orb)
  2. **Lemon Gold** (Sun Teardrop)
  3. **Apple Green** (Emerald Cushion)
  4. **Berry Blue** (Sapphire Oval)
  5. **Grape Purple** (Amethyst Gem)
  6. **Tangerine Orange** (Citrus Diamond)

### 3.2 Swapping & Matching
- Swap any two orthogonally adjacent candies by **swiping/dragging** or **tapping** one candy then tapping an adjacent candy (or using **Arrow Keys / WASD + Space/Enter**).
- A swap is **valid** if it creates a horizontal or vertical line of **3 or more** matching candies, **or** involves a **Color Bomb**, **or** combines **two Special Candies**.
- Invalid swaps smoothly bounce back without costing a move.
- **Collectibles** (`Gummy Dragons` / `Ingredients`) cannot be matched in 3-in-a-row, **can** be swapped with an adjacent candy if that swap creates a match for the other candy, and are **never destroyed** by matches or special blasts.

### 3.3 Special Candies & Combos
- **Striped Candy** *(Match 4 in a line)*: Clears an entire **row** or **column** when matched or blasted.
- **Wrapped Candy** *(Match T or L shape)*: Triggers a `3×3` candy explosion immediately, followed by a **second** `3×3` aftershock once cascades settle.
- **Color Bomb** *(Match 5 in a line)*: Swap with any candy color to destroy **every candy of that color** on the board.
- **Special + Special Combos**:
  - **Striped + Striped**: Fires both a full row AND full column cross-blast.
  - **Striped + Wrapped**: Unleashes a mega `3-row × 3-column` cross-beam blast.
  - **Wrapped + Wrapped**: Detonates a massive `5×5` double explosion.
  - **Color Bomb + Striped / Wrapped**: Transforms every candy of the target color into Striped or Wrapped candies and triggers them!
  - **Color Bomb + Color Bomb**: Clears the entire board (damages all blockers and drops collectibles).

### 3.4 Gravity, Blockers & Collection
- **Gravity & Diagonal Slide**: When candies or blockers are cleared, pieces above fall straight down. Around permanent void cutouts, candies can slide diagonally into adjacent open chutes so paths never soft-lock.
- **Blockers**:
  - **1-Layer Frosting**: Blocks gravity; cleared by any adjacent match or special blast.
  - **2-Layer Thick Icing**: Takes 2 adjacent matches or special blasts to break (`Thick` → `Cracked` → `Clear`).
  - **Sugar Cage (Lock)**: Traps a candy in place (cannot swap or fall) until that candy is matched or hit by a special blast.
- **Exit Collection**: When a Collectible reaches the bottom-most playable cell of a column marked with a **Green Exit Arrow (`⬇`)**:
  - It plays a landing bounce and launches through the exit with golden particle fireworks!
  - The objective counter updates (`Collected / Target`), awarding **+1,000 × Cascade Multiplier** points.
  - Queued collectibles (`pendingDrops`) spawn at the top of eligible columns up to `maxOnBoard`.

### 3.5 Auto-Hint, Auto-Shuffle & Sugar Crush
- **Hint**: Idle boards highlight a valid move after 4.5 seconds, or tap **Hint (`H`)** anytime without penalty.
- **Auto-Shuffle**: If no valid moves remain, non-locked candies automatically reshuffle to guarantee a playable board.
- **Sugar Crush Victory Bonus**: Rescuing all required collectibles with moves remaining awards `+1,500` bonus points per unused move!
- **Defeat**: Running out of moves (`0` left) while collectibles remain ends the attempt.

---

## 4. Campaign Levels & Scoring
- **8 Campaign Levels** progressing from *Sugar Meadow* and *Level 17 Tribute: Dragon Nest* to *Royal Dragon Finale*, plus **Endless Drop Mode** (each cleared wave grants `+8` bonus moves).
- **Star Ratings**:
  - **1 Star**: Rescue all target collectibles (or reach Level 1-Star score threshold).
  - **2 Stars**: Reach `1.35×` the target score.
  - **3 Stars**: Reach `1.85×` the target score.
- Persistence stored in `localStorage` under `rc_candy_drop_save_v1` with `try/catch` Private Browsing protection.

---

## 5. Controls

| Input | Action |
| :--- | :--- |
| **Touch / Mouse Drag** | Swipe a candy toward an adjacent tile to swap |
| **Touch / Click Tap** | Tap a candy to select, then tap an adjacent candy to swap |
| **Arrow Keys / WASD** | Move board cursor |
| **Space / Enter** | Select candy / Confirm swap or primary CTA |
| **H** | Highlight a valid hint move |
| **P** | Pause / Resume |
| **R** | Restart current level |
| **I / ?** | Open Rules modal |
| **M** | Mute / Unmute audio |
| **Esc** | Cancel selection / Close modal / Navigate back |
