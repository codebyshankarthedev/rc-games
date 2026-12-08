# Moisture Monster — Hygroscopic Defense Rules & Architecture

## 1. Overview
**Moisture Monster** is a fast-paced laboratory Q&A defense game built for **RC Games**. An open sample bottle sits on the QC bench while moisture-loving bacteria swarm toward it. Players must answer **10 hygroscopicity & moisture-control questions (A / B / C / D)** within **4.0 seconds per question** to snap the lid shut before contamination occurs!

---

## 2. Core Gameplay Loop
1. **Open Bottle State**: At the start of each question, the sample bottle is **open** (`mm-open-lid.webp` / `Shocked.gif`) and incoming bacteria (`water fly.gif`) rush toward the jar from both sides.
2. **4-Second Response Timer**:
   - Each question gives **4.0 seconds** (`4000 ms`) to select one of the **4 choices (`A`, `B`, `C`, `D`)**.
   - **Correct Answer within 4s**:
     - The bottle **snaps shut with the lid** (`mm-closed-lid.webp` / `Happy.gif`).
     - Bacteria are blocked (`+100` base points + up to `+100` speed bonus + streak multiplier).
     - After a brief seal confirmation, the next question begins.
   - **Timeout (4s elapsed) or Wrong Answer**:
     - The bacteria (`water angry.gif`) enter the open bottle and **contaminate** the sample (`mm-contaminated-jar.webp` / `Sad.gif`).
     - Streak resets to `0`, the sample is logged as **Contaminated**, and the game advances to the next question.
3. **10-Question Run & Final Scoreboard**:
   - After all **10 questions**, a full **Scoreboard** displays Total Score, Sealed Samples (`Correct / 10`), Contaminated Samples, Accuracy %, Best Streak, Star Rating (`0–3 ★`), and a question-by-question breakdown.

---

## 3. Question Content Structure
- Temporary **10 hygroscopicity questions** with `A`, `B`, `C`, `D` options are defined in `DEFAULT_QUESTIONS` inside `moisture-monster-core.js` for easy replacement with production QC question banks.

---

## 4. Responsive Zero-Overlay Compliance & Controls
- **Zero Blocking Overlays**: No `rotate-overlay`; `100dvh` stage with `env(safe-area-inset-*)` adapts cleanly to portrait phones, compact landscape phones (`667×375`), tablets, and desktops.
- **Inputs**:
  - **Tap / Click**: Select answer button `A`, `B`, `C`, or `D`.
  - **Keyboard**: `A` / `B` / `C` / `D` or `1` / `2` / `3` / `4` to answer, `P` Pause, `R` Restart, `M` Mute, `I` / `?` Rules, `Esc` Back/Close.
- **Star Ratings**:
  - `1 ★`: `≥ 5 / 10` samples sealed
  - `2 ★`: `≥ 7 / 10` samples sealed
  - `3 ★`: `≥ 9 / 10` samples sealed
- Persistence stored in `localStorage` under `rc_moisture_monster_save_v1` with Private Browsing protection.
