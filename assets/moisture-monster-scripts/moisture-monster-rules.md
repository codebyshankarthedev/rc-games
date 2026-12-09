# Moisture Monster — Hygroscopic Defense Rules & Architecture

## 1. Overview
**Moisture Monster** is a fast-paced laboratory Q&A defense game built for **RC Games**. An open sample jar sits on the QC pedestal while moisture bacteria swarm toward it. Players must answer **10 hygroscopicity & moisture-control questions (A / B / C / D)** within **6.0 seconds per question** to snap the lid shut before germs enter and contaminate the sample!

---

## 2. Screen Flow & Exact Design
1. **Title Screen**:
   - Displays the `Moisture Monster` title artwork (`mm-page-1-title-page-bg.webp`), a top-left **Close (`✕`)** button, a top-right **Mute (`🔊`)** button, and a bottom-center loading bar.
   - Once assets finish loading (`100%`), the loading card hides and the **`Next >>`** button (`mm-next-button.webp`) appears cleanly at the bottom center.
2. **Main Gameplay Screen**:
   - Top-left Question Counter badge (`mm-no-of-questions-panel.webp`, showing `1 / 10`), top-center Question Banner (`mm-question-panel.webp`), and top-right Pause (`⏸`) + Close (`✕`) + Mute (`🔊`).
   - Center pedestal with the glass **Jar** (`mm-normal-jar.webp`), hinged **Open Lid** (`mm-open-lid.webp`), animated jar mood (`Shocked.gif` / `Happy.gif` / `Sad.gif`), and incoming **Bacteria** (`water fly.gif` / `water angry.gif`), flanked by the 4 **Answer Panels** (`mm-answer-panel-1.webp` / `mm-answer-panel-2.webp`).
   - **Correct within 6.0s**: The lid snaps closed (`mm-closed-lid.webp`), jar turns happy (`Happy.gif`), bacteria are repelled, and the next question appears.
   - **6.0s Timeout or Wrong Answer**: Bacteria enter the open jar, triggering a **green toxic smoke effect**, then switching the jar content to **contaminated** (`mm-contaminated-jar.webp` + `Sad.gif`).
3. **Final Scoreboard**:
   - After 10 questions, displays Total Score, Sealed (`Correct / 10`), Contaminated (`X / 10`), Best Streak, Star Rating (`0–3 ★`), and per-question breakdown.

---

## 3. Responsive Zero-Overlay Compliance & Controls
- **Zero Blocking Overlays**: No `rotate-overlay`; `100dvh` stage with `env(safe-area-inset-*)` adapts cleanly to portrait phones, compact landscape phones (`667×375`), tablets, and desktops.
- **Inputs**: Tap/click any answer panel (`A–D`) or press keyboard keys `A` / `B` / `C` / `D` (or `1`–`4`), `P` Pause, `R` Restart, `M` Mute, `Esc` Close/Exit.
- **Star Ratings**: `1 ★` (`≥ 5/10`), `2 ★` (`≥ 7/10`), `3 ★` (`≥ 9/10`).
- Persistence stored in `localStorage` under `rc_moisture_monster_save_v1` with Private Browsing protection.
