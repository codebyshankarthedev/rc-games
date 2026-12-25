# Contamination: The Final War — Game Rules & Specification (GDD v1.1 Aligned)

## 1. Overview & Orientation Lock
- **Title**: Contamination: The Final War (`contamination`)
- **Genre**: Plants-vs-Zombies-inspired 5-lane Contamination Control Defense & Educational Quiz
- **Orientation & Full-Screen Framing**: **Landscape-only full-screen (`100vw × 100dvh`)** without cropping assets. Launching or rotating into portrait triggers `#rotate-overlay` ("Rotate to Landscape") and pauses simulation until rotated horizontally.
- **Zero-Lag Preloading**: Page 1 (`cfw-page-1-title`) calls `window.RCMedia.preloadAll(...)` across every declared `ASSET_MANIFEST` image/sprite and `.wav` audio buffer before revealing `Next`.

---

## 2. Navigation, Video Gate & Screen Flow
1. **First Opening vs. Subsequent Launches (`NAV-01`, `NAV-02`)**:
   - First launch (`demoCompleted === false`): Title `Next` enters the 5-step storyboard **Demo** (`03 → 04 → 05 → 06 → 09`), marking `demoCompleted = true` once finished and routing to **Home**.
   - Subsequent launches (`demoCompleted === true`): Title `Next` enters **Home** (`cfw-page-3-home-page`) directly; `Demo` on Home allows manual replay returning to Home.
2. **Assigned Video & Once-Per-Launch Video Gate (`VID-01`..`VID-03`)**:
   - The first time `Play` is pressed after launching/reloading the game, one entry from `VIDEO_CATALOG` (`5` unique questions) is randomly selected and played inside **Page 10 (`screen-video`)**.
   - Seeking forward past watched time is blocked; `Next` stays desaturated/disabled until **100%** of the briefing has been watched.
   - Once completed in the current launch, `sessionVideoCompleted` stays active: `Retry`, `Play Again`, and subsequent `Play` presses skip straight into gameplay until the player restarts/reloads the game.
3. **Active 5-Lane Lab Defense (`COM-01`..`COM-04`, `SPAWN-01`..`SPAWN-04`)**:
   - **No unapproved HUD/countdown timer**.
   - **5 Lanes / 5 Cannons**: Strictly **at most 1 living contaminant per lane** (`max 5` simultaneous enemies). A lane replacement spawns only after its occupant is defeated, and only before unlimited ammo unlocks.
   - **Single-Lane Assigned Super Germs (`1-2-3` Order) & 2-Hit Normal Germs**: Columns strictly assign the 3 animated Super Germ GIF characters (`greenSpiky`, `pinkSpiky`, `blueSlime`) in `1-2-3` order (left-to-right or right-to-left) while mixing normal **2-bullet** germs (`hazmat`, `flask`, `100 HP`) across the battle waves. Standard germs take **2 bullets**; Super Germs take **3 or 4 bullets** (`150` / `200 HP`). Hits trigger physical backward knockback + hit-stun + `0ms` hit-reaction GIFs.
   - **Preloaded MP3 Audio (iOS-Safe)**: Preloads all 14 `.mp3` audio tracks (`menu-bgm`, `game-bgm-1`/`2`, `bullet`, `get-hit`, `death-sfx`, `bullets-reload`, `correct-answer`, `wrong-answer`, `alert-siren`, `smashed-by-germ`, `gun-destroyed`, `level-failed`, `star-earned`) into decoded WebAudio buffers during Page 1 (`concurrency: 4`, no lazy HTML `<audio>` pipelines).
4. **Reload Quiz, Question-Box Speed Reloader & Bullet Feed (`QUIZ-01`..`QUIZ-07`)**:
   - Tapping an empty (`0/5`) cannon locks all cannon firing (`status = 'reloading'`) and opens the bottom 40% **Question Overlay** (no background dimming). **Enemies continue advancing in real time.**
   - **Question Container Speed Reloader**: An animated circular reloader icon (`#quiz-reloader-badge`, 3 rotating arrows around 5 upright bullets) inside the question panel shifts color and spin speed according to how quickly the player is answering (Green fast -> Amber medium -> Red slow).
   - **Question Rotation**: Always pulls **never-asked questions first**, then cycles previously **missed questions (FIFO)** without repeating an immediate miss if other eligible questions remain. Completed questions are never re-asked.
   - **Wrong Answer**: Red highlight + `✕` cross + `"Oops! Try again"` plaque, 0 ammo added; automatically advances to the next eligible incomplete question inside the same open panel.
   - **Correct Answer & Fixed Bullet-Adding Animation**: Green highlight + `✓` tick + `"Correct! Cannon reloaded"` plaque; immediately runs the consistent sequential `1 → 2 → 3 → 4 → 5` bullet-adding animation on the gun bay after answering right (independent of answer duration).
   - **Unlimited Ammo & Final Clear (`QUIZ-05`, `WIN-01`)**: Solving all **5 distinct questions** unlocks unlimited ammo while **continuing to show all 5 glowing golden bullets** on every cannon, and halts all new spawns (`spawningEnabled = false`). Clearing all remaining contaminants wins the mission.
5. **3-Second Proximity Danger Alert & 2.2s Smash Breach (`LOSS-01`, `LOSS-02`, `RET-01`)**:
   - Whenever any living contaminant is `<= 3.0` seconds away from `HAZARD_Y_PCT`, loops `alert-siren.mp3` (non-overlapping) and flashes red emergency splash lights around the screen (`#danger-vignette`) + hazard boundary pulse until pushed back, defeated, or breached.
   - Any living enemy reaching `y >= 67.5%` (even during active quiz or feedback) cancels active quiz timers, lunges onto the cannon bay smashing it with explosion flames/smoke (`cannon-damage.gif` + `smashed-by-germ.mp3` + `gun-destroyed.mp3`) over **2.2 seconds** (`Page 15`) so the player clearly watches the breach destruction before transitioning to **Page 16 (`Game Over`)**.
   - `Retry` restarts the run immediately with the **same video & 5-question bank without re-watching the video**.
6. **Outcome & Daily 10-Star Cap (`REW-01`..`REW-04`, `RET-02`)**:
   - Awards **1 star per victory**, capped at **10 stars per day** for this game (idempotent per `runId`).
   - Wins `1..10`: **Page 17** (`cfw-page-7-1-star-earned-bg.webp`) + glowing gold star. Wins past cap (`10+`): **Page 18** (`cfw-page-7-2-star-already-earned-bg.webp`) + grey star + *"You've earned all 10 stars for today!"*.
   - Both `Home` and `Play Again` return to **Home**; subsequent `Play` presses jump straight into battle using the current launch's briefing unless the player reloads/restarts the game.
