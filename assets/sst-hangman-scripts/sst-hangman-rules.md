# SST Hangman — Game Rules, TPSSRRR Sets & Architecture

## 1. Overview
**SST Hangman** adapts classic Hangman word-guessing gameplay to master the **7 System Suitability Testing (TPSSRRR)** analytical parameters, objectives, and acceptance limits.

---

## 2. The 7 SST (TPSSRRR) Sets
Every puzzle round draws from the 7 official TPSSRRR sets:

| # | Parameter | Objective | Acceptance Limit |
| :--- | :--- | :--- | :--- |
| 1 | `%RSD` | `Precision` | `≤ 2.0%` |
| 2 | `Resolution` | `Separation` | `≥ 2.0` |
| 3 | `Plate Count` | `Efficiency` | `≥ 2000` |
| 4 | `Tailing Factor` | `Peak Symmetry` | `≤ 2.0` |
| 5 | `Retention Time` | `Peak Confirmation` | `Matches Std` |
| 6 | `Standard Agreement` | `Consistency` | `98% – 102%` |
| 7 | `Signal to Noise Ratio` | `Sensitivity` | `≥ 10` |

---

## 3. Core Gameplay Loop
1. **Clue & Blank Tiles**: Each round presents an SST puzzle target (Parameter or Objective) with blank letter slots (spaces are pre-revealed as word breaks) and a contextual clue from the paired TPSSRRR entry.
2. **Letter Guessing**: Select letters using the on-screen A–Z keyboard or a physical keyboard (`A–Z`).
   - **Correct Letter**: Reveals all matching positions, plays chime, and adds `+100 × Streak` points.
   - **Wrong Letter**: Adds one segment to the 6-part chalkboard Hangman figure (`Head`, `Body`, `Left Arm`, `Right Arm`, `Left Leg`, `Right Leg`), resets combo streak, and costs 1 life.
3. **Hint Action**: Reveals one unguessed letter in the puzzle (up to 2 hints per round in Basic/Advanced; 1 in Pro).
4. **Acceptance Limit Lock-In**: Once all letters are uncovered, select the matching **Acceptance Limit** from 3 choices to lock in the complete TPSSRRR triad (`Parameter ↔ Objective ↔ Limit`) for bonus points!
5. **Tiers**:
   - **Basic**: 7 rounds covering all 7 SST sets, 6 mistakes allowed per word, Parameter/Limit clues shown.
   - **Advanced** (unlocks at 3 cumulative stars or clearing Basic): 7 rounds with masked limit clues and 5 mistakes allowed per word.
   - **Pro** (unlocks at 6 cumulative stars or clearing Advanced): 7 rounds, 4 mistakes allowed per word, 3-minute session timer.

---

## 4. Responsive Zero-Overlay Compliance
- Zero rotate-device blocking overlays.
- `100dvh` stage with `env(safe-area-inset-*)` padding.
- **Portrait**: Vertical layout (`HUD` → `Chalkboard Figure + Clue` → `Word Tiles` → `A–Z Keyboard`).
- **Landscape / Tablet / Desktop**: Two-column split (`Left`: Chalkboard Figure + Clue; `Right`: Word Tiles + Keyboard / Limit Picker) fitting cleanly even on compact `667×375` landscape phones.

---

## 5. Controls & Shortcuts
- `A–Z`: Guess letter
- `1`, `2`, `3`: Pick Acceptance Limit option during verification phase
- `Ctrl+H` / `Hint Button`: Use Hint
- `Enter` / `Space`: Advance to next round / Primary CTA
- `M`: Mute / Unmute audio
- `?` / `I`: Toggle Rules modal
- `Esc`: Close modal / Navigate back
