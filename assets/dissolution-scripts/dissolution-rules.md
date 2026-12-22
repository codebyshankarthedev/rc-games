# Dissolution (Dissolution Dash) — Game Rules & Specification

## 1. Overview & Orientation
- **Title**: Dissolution *(working title: Dissolution Dash)*
- **Orientation**: **Portrait-only (`9:16`)**. If launched or rotated into landscape (`width > height`), the `#rotate-overlay` blocker pauses gameplay and instructs the player to rotate their device back to portrait.
- **Zero-Lag Media Preloading**: Page 1 runs `window.RCMedia.preloadAll(...)` across all declared `ASSET_MANIFEST` images and `.wav` audio buffers before unlocking the `Play` and `Demo` CTA buttons.

---

## 2. Screen Flow & Storyboard Alignment (26 Screens)
1. **Title Screen (Page 01)**:
   - Displays the `DISSOLUTION DASH` emblem, three dissolution vessels (`500 mL`, `1000 mL`, `2000 mL`) on the lab counter, preloader bar (`0% -> 100%`), then green `Play` and purple `Demo` buttons.
2. **7-Step Interactive Demo (Pages 02–08)**:
   - Slide 1: Lab Scientist — *"Welcome to the Dissolution Lab!"*
   - Slide 2: Lab Scientist + STP Clipboard — *"Let's prepare 5 vessels as per the STP."*
   - Slide 3: Lab Specialist + 10s Stopwatch — *"Read for 5 seconds. Recheck every 10 seconds."*
   - Slide 4: 6 Procedure Steps — `Select vessel`, `Label the vessel`, `Collect the liquid`, `Adjust meniscus`, `Select the lid`, `Set the temperature`.
   - Slide 5: Timer Rule — *"30 seconds per vessel!"*
   - Slide 6: Questions Preview — *"Next, identify 10 laboratory errors."*
   - Slide 7: Call to Action — *"Ready? Let's begin!"* + `Play Demo ▶`.
3. **Home Page — Lab Mission (Page 09)**:
   - *"Your Lab Mission: 1. Prepare 5 dissolution vessels as per the STP. 2. Answer 10 picture-based questions."* + `Start ▶`.
4. **STP Preview — 5 Seconds (Page 10)**:
   - Shows the current vessel's Standard Test Procedure (`Vessel Size`, `Volume`, `Temperature`, `Label`) with a `Closing in 5... 4... 3... 2... 1...` countdown banner before starting the `30s` preparation timer.
   - During preparation, the top-left **STP Quick-Peek** button opens the STP for `5 seconds` and enforces a **10-second recheck cooldown**.
5. **Phase 1 — Vessel Preparation (`5 Vessels`, `30s` per vessel, Pages 11–20)**:
   - **Step 1 — Vessel Selection**: Pick `500 mL`, `1000 mL`, or `2000 mL` from the conveyor belt.
   - **Step 2 — Labelling**: Apply one of `V-01` through `V-05` onto the vessel's dashed label slot.
   - **Step 3 — Liquid Collection**: Dispense liquid using `+50 mL` and `+100 mL` spouts.
   - **Step 4 — Meniscus Check**: Align the concave liquid meniscus with the red dashed target line using `-` / `+` (`±25 mL` fine steps) and confirm (`✓`).
   - **Step 5 — Lid Selection**: Fit the matching vessel lid (`500 mL`, `1000 mL`, or `2000 mL`) onto the vessel.
   - **Step 6 — Heating Chamber**: Set the digital temperature slider (`20.0 °C` – `55.0 °C`, target `37.0 °C ± 0.5 °C`) and press `Turn On`.
   - **Deferred Post-Heating Feedback (Page 19)**:
     - Validation checks run **only after heating (`Turn On`)** or when the `00:30` timer hits `00:00`:
       - `Time's Up!`, `Wrong Vessel!`, `Incorrect Label!`, `Incorrect Volume!`, `Forgot the Lid!`, `Wrong Lid!`, `Too Hot!`, `Too Cold!`.
     - Any mistake restarts **all 5 vessels** from `Vessel 1/5` upon clicking `Retry`.
     - Completing Vessel 1–4 shows `Vessel X Completed!` (`Continue ▶`); completing Vessel 5 shows `Level 1 Complete!` (`Next Phase ▶`).
6. **Phase 2 — Picture-Based Lab Error Quiz (`10 Questions`, `15s` each, Pages 21–24)**:
   - Intro screen (`All 5 vessels are prepared! Answer 10 picture-based questions to complete your lab mission.`).
   - 10 side-by-side cartoon lab setups asking *"Which image shows the CORRECT lab setup?"* with `00:15` countdown per question and immediate `Correct!` / `Wrong!` educational feedback.
   - End screen shows `All 10 Questions Answered!`, `Final Score: X/10`, and `Lab Mission Complete!`.
7. **Daily Star Reward (Pages 25–26)**:
   - Completing the mission awards **1 Star per day** (`rc_dissolution_save_v1` in `localStorage`). Subsequent completions on the same day display `Daily Limit Reached! Come back tomorrow for another star!`.
