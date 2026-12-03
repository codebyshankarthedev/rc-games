# Neon Pinball — Game Rules, Physics & Architecture Specification

## 1. Overview
**Neon Pinball** is a responsive, cross-device arcade pinball mini-game built for **RC Games**. Players launch chrome energy balls into a neon-lit cybernetic table, aiming with dual precision flippers to ricochet off pop bumpers, shatter drop-target banks, spin orbit gates, and trigger **Multiball** across 6 progressive missions plus Endless Arcade mode.

---

## 2. Responsive All-Device Flow (Zero Blocking Overlays)
The game runs across 4 seamless screens inside a dynamic `100dvh` stage that adapts cleanly to portrait phones, landscape phones (e.g. `667×375`), tablets, and wide desktop monitors with **zero rotate-device blockers** and **zero overlapping HUD/control elements**:

1. **Page 1 — Landing & Asset Preloader**: Concurrent image preloading with visible 0–100% progress bar, per-asset timeout safety, and memory caching.
2. **Page 2 — Mission Briefing**: Visual interactive breakdown of Plunger Launch, Flippers, Bumpers/Targets, Multiball, and Ball Save.
3. **Page 3 — Sector Table Hub**: 6 campaign levels with 0–3 star ratings, high scores, and unlockable ball trail skins (`Chrome Steel`, `Plasma Cyan`, `Solar Gold`, `Hyper Magenta`). Endless mode unlocks after Level 3.
4. **Page 4 — Live Pinball Table**:
   - **Portrait screens**: Compact top HUD + scaled pinball canvas + dedicated bottom arcade deck (`Left Flip`, `Launch / Nudge`, `Right Flip`) placed strictly below the table.
   - **Landscape / Tablet / Desktop**: Left & right tactile control docks positioned beside the centered canvas so the entire playfield stays 100% unobstructed.

---

## 3. Core Pinball Rules & Mechanics
- **3 Balls Per Game**: Drain all 3 balls to end the run.
- **Plunger Launch**: Pull and release the spring plunger (or hold `Space` / `Launch`) to fire the ball up the right plunger lane through a one-way top arch gate into play.
- **Flippers**: Bat balls with Left and Right flippers. Contact angle and flipper swing velocity determine shot trajectory across the table.
- **Pop Bumpers**: Glowing circular bumpers kick the ball outward (`+480–540 px/s`) and award `150 × Multiplier` points.
- **Slingshots**: Angled triangular kickers above the inlanes rebound balls diagonally across the lower playfield (`100 × Multiplier`).
- **Drop Target Banks**: Knock down all targets in a bank to award a `1,500 × Multiplier` bank clear bonus and advance the **Score Multiplier** (`1x` → `2x` → `3x` → `4x` → `5x`).
- **Spinner & Orbit Gate**: Passing through the top orbit gate spins the multiplier wheel for rapid bonus ticks (`75 × Multiplier`).
- **Multiball Core**: Strike the central Core Lock 3 times to release an extra ball into play simultaneously!
- **Ball Save**: Active for the first `10–12 seconds` after launch on each ball; early drains automatically relaunch the ball without losing a ball count.
- **Table Nudge**: Tap Nudge (`↑` / `W`) to apply a gentle lateral/upward impulse. Excessive nudging builds Tilt heat; 3 rapid nudges trigger a temporary **TILT** disabling flippers until the ball drains.

---

## 4. Physics Constants (`pinball-core.js`)
- **Playfield Dimensions**: `450 × 720` logical units (`5:8` aspect ratio).
- **Sub-stepping**: `8` sub-steps per frame (`max dt = 1/30s`) to prevent ball tunneling.
- **Gravity**: `680 px/s²` downward along the table slope.
- **Ball Radius**: `10 px`, Max Speed: `1350 px/s`.
- **Flipper Angular Speed**: `24 rad/s` active swing with capsule surface velocity transfer.

---

## 5. Star Ratings & Scoring
- **1 Star**: Reach or exceed the mission's target score.
- **2 Stars**: Reach `1.5×` the target score.
- **3 Stars**: Reach `2.2×` the target score.
- Persistence stored safely in `localStorage` under `rc_pinball_save_v1` with `try/catch` Private Browsing protection.

---

## 6. Controls

| Input | Action |
| :--- | :--- |
| `←` / `A` / `Z` / Left Shift / Left Button / Left Canvas Touch | Left Flipper |
| `→` / `D` / `/` / Right Shift / Right Button / Right Canvas Touch | Right Flipper |
| `Space` / `Enter` / `↓` / `S` / Launch Button / Drag Plunger | Charge & Launch Plunger |
| `↑` / `W` / Nudge Button | Table Nudge |
| `P` | Pause / Resume |
| `R` | Restart Mission |
| `I` / `?` | Toggle Rules Modal |
| `M` | Mute / Unmute Audio |
| `Esc` | Close Modal / Return |
