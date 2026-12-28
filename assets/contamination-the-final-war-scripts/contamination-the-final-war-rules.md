# Contamination: The Final War — Game Rules & Specification (Portrait 9:16 v2.0)

## 1. Overview & Portrait Orientation Lock
- **Title**: Contamination: The Final War (`contamination-the-final-war`)
- **Genre**: Plants-vs-Zombies-inspired Portrait 4-lane Contamination Control Defense & Continuous Live Quiz
- **Orientation, Native `9:16` Unstretched Full-Screen Display & Mobile Zoom/Keypad Lock**: **Portrait-only `100dvh` stage** with centered `9:16` `.scene-core` (`aspect-ratio: 9 / 16`, `object-fit: contain`) plus mirrored seamless top/bottom `.edge-fill` extensions and `requestFullscreen()` invocation on CTA clicks—eliminating dark top/bottom bars on taller portrait phones with **zero** zooming, **zero** stretching, and **zero** blurred ambient backgrounds. Rotating into landscape triggers `#rotate-overlay` ("Rotate to Portrait") and pauses simulation until rotated vertically. Strict global `touch-action: none !important`, `selectstart`/`contextmenu`/`gesturestart`/`touchmove`/`wheel(ctrl)` interception, `pointer-events: none` on visual children, and immediate `blur()` prevent iOS/Android zoom-in lockups and OS keyboard/Siri popups across devices (keeping `<meta name="viewport">` clean without `user-scalable=no` or `maximum-scale`).
- **Zero-Lag Preloading**: Page 1 (`cfw-page-1-title`) calls `window.RCMedia.preloadAll(...)` across every declared `ASSET_MANIFEST` image/sprite/animation and MP3/WAV audio buffer before revealing `Next`.

---

## 2. Navigation, Direct Play & Screen Flow
1. **First Opening vs. Subsequent Launches (`NAV-01`, `NAV-02`)**:
   - First launch (`demoCompleted === false`): Title `Next` enters the 5-step storyboard **Demo** (`cfw-demo-2-1..5`, rendered cleanly unstretched in a `16:9` showcase card), marking `demoCompleted = true` once finished and routing to **Home**.
   - Subsequent launches (`demoCompleted === true`): Title `Next` enters **Home** (`cfw-page-3-home-page`) directly; `Demo` on Home allows manual replay returning to Home.
2. **Direct-to-Battle Launch (No Video Section)**:
   - Pressing **Play** on Home starts the **4-lane Portrait Battle** immediately without any briefing video gate (`screen-video` removed).
   - A **10-question** mission deck is randomly drawn from `VIDEO_CATALOG` (`30` total curated questions across `3` mission banks) for each run (`Retry` replays the same deck immediately).
3. **Active 4-Lane Portrait Lab Defense (`COM-01`..`COM-04`, `SPAWN-01`..`SPAWN-04`)**:
   - **No unapproved HUD/countdown timer**.
   - **4 Lanes / 4 Cannons**: Mounted along the `56.0%–70.5%` steel defense wall (`LANE_COUNT = 4`, centers `[18.0, 39.5, 60.5, 82.0]`), guarding the top battlefield against south-marching microbes. Up to **2 vertically spaced contaminants per lane** (`16.5%` minimum spawn gap, capped at **`7` active enemies** total).
   - **Mixed Even/Random Wave Pacing & Strict Hit Counts**: Waves mix random batches (`1`, `2`, `3`) with occasional even `4`-lane waves across lanes with clear spawn entry (`1.65s–3.7s` intervals). Normal **2-hit** germs (`normal-germ-1..10.png`, strictly `100 HP`) arrive first; Super Germs follow staggered at `3.02–3.18` base `%/s` while staying locked to 1 unique color per lane (`pinkSpiky`, `purpleTentacle`, `blueSlime`, `yellowTickler`, `orangeNacheee`), strictly **`200 HP` -> killed after 4th bullet hit**. Launch always runs in **`normal`** mode (`0.30x` slowed advance while quiz panel is active).
   - **QA Testing Difficulty Toggle (`Easy` / `Normal` / `Hard`, Hidden by Default)**: `Core.DIFFICULTIES` (`easy: 0.80x` / `0.22x` reload slowdown, `normal: 1.00x` / `0.30x` reload slowdown, `hard: 1.22x` / `0.45x` reload slowdown), CSS `.difficulty-picker` styling, and the guarded listener in `contamination-the-final-war.js` are preserved for QA testing by uncommenting `#difficulty-picker` in `contamination-the-final-war.html`.
   - **Preloaded MP3 Audio + Heartbeat Tension Loop (iOS-Safe)**: Preloads all `.mp3`/`.wav` audio tracks (including `heartbeat.mp3`) into decoded WebAudio buffers during Page 1 (`concurrency: 4`, no lazy HTML `<audio>` pipelines) and loops `heartbeat.mp3` via `setHeartbeat(true)` whenever the reload quiz pops out.
4. **Shared 15-Bullet Revolver & Reference-Exact Quiz Overlay (`QUIZ-01`..`QUIZ-07`)**:
   - **Bottom Bay (`70.6%–100%` Y)**:
     - **State `4-1` (`ammo > 0`)**: Displays the centered **15-bullet** revolver cylinder (`cfw-revolver-bullet-holder.webp`, `15` gold `cfw-bullet-1.webp` cartridges fitting flush inside each chamber and disappearing cleanly when spent, bold yellow center count `15`). Every cannon shot across all 4 lanes draws from this single `15`-bullet pool (`15 → 14 → … → 0`).
     - **State `4-2` (`ammo === 0`)**: Displays the empty revolver with centered **`Answer to reload`** plaque (`cfw-answer-to-reload-panel.webp`). Tapping **`Answer to reload`**, any empty cannon, or tapping the revolver wheel below `15` bullets opens the full-width Quiz panel inside the same `70.6%–100%` bay while germs slow down (`0.30x`) and `heartbeat.mp3` plays.
     - **State `5-1` / `5-2` / `5-3` (Bottom Bay Quiz)**: Full-width wooden question board (`cfw-page-5-1-question-panel.webp`) featuring the live **`1/10..10/10`** question counter badge centered in its top wooden tab (`#question-count-badge`) above vertically stacked **Option A** & **Option B** bars (`cfw-page-5-1-option-panel.webp`).
   - **Question Rotation**: Always pulls **never-asked questions first**, then cycles previously **missed questions (FIFO)**.
   - **Wrong Answer (`5-3`)**: Turns clicked option red (`cfw-page-5-2-wrong-option-panel.webp`), **0 bullets reloaded**, and advances to the next eligible question.
   - **Correct Answer (`5-2`)**: Turns clicked option green (`cfw-page-5-2-correct-option-panel.webp`), stops heartbeat, returns cleanly to the revolver view, and progressively refills all **15 bullets** (`0.045s` per chamber).
   - **10-Answer Mission Clear (`WIN-01`)**: Players must answer **10 right answers** to finish the game (`TOTAL_QUESTIONS_PER_VIDEO = 10`). Once all **10 distinct questions** are answered right, new spawns halt (`spawningEnabled = false`); if bullets still run out while clearing remaining enemies, answering right on follow-up questions continues reloading the 15 bullets. Clearing all remaining germs wins!
5. **3-Second Proximity Danger Alert & 1.5s Realistic Lab Breach Destruction (`LOSS-01`, `LOSS-02`, `RET-01`)**:
   - Whenever any living contaminant is `<= 3.0` seconds away from `HAZARD_Y_PCT` (`53.5%`), loops `alert-siren.mp3` and flashes red emergency splash lights (`#danger-vignette`) + hazard boundary pulse.
   - Any living enemy reaching `y >= 53.5%` cancels the live quiz, lunges onto **only that breached lane's cannon**, and plays the localized **1.5-second** gun destruction sequence (`cannon-damage.gif` + `smashed-by-germ.mp3` + `gun-destroyed.mp3` + localized fireball, arcs, debris & smoke) before transitioning to **Game Over** (`cfw-page-6-game-over-bg.webp`).
6. **Outcome & Daily 10-Star Cap (`REW-01`..`REW-04`, `RET-02`)**:
   - Awards **1 star per victory**, capped at **10 stars per day** for this game (idempotent per `runId`).
   - Wins `1..10`: `cfw-page-7-1-star-earned-bg.webp` + glowing gold star. Wins past cap (`10+`): `cfw-page-7-2-star-already-earned-bg.webp` + grey star.
   - Both `Home` and `Play Again` return to **Home**; `Retry` restarts the mission immediately.
