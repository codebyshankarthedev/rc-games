# The Mixing Crew — Authoritative Game Rules & Technical Specification

> Implements the 5-page **The Mixing Crew — Game Flow & Gameplay Requirements** GDD, plus root repository mandates from `AGENTS.md` (§1 Zero-Lag Media Preloading, §2 Native Fullscreen Toggle).

## 1. Core Theme & Dynamic Crew Structure
- Tropical juice-bar analogy for pharmaceutical laboratory **STP adherence, measurement accuracy, contamination prevention, and team handover**.
- Teams contain **3 players** (`90 ml` main beaker, `30 ml` per player) or **4 players** (`100 ml` main beaker, `25 ml` per player).
- Each player completes **3 predefined STPs** per Mix (selected from a **12-juice shelf** with confusable lookalike flavor names).
- **Dynamic Mix Count**: `Today's Recipes` displays `Mix 1`, `Mix 2`, … dynamically based on team formations (never hardcoded to 3 or 4).
- **Local Testing Architecture**: Runs offline with `localStorage` persistence. Uses a **22-employee roster** (`EMP001`–`EMP022`, including 3-player and 4-player team formations across 3 rounds), an employee dropdown on Page 1, and a teammate-switch option so a single tester can walk through `Your Turn!`, `Waiting for Your Turn`, `Your Turn Is Complete!`, `Mix Completed!`, `Star Earned!`, and `Crew Ranking` end-to-end.
- **Independent Team Progress**: Each team advances on its own schedule without waiting for other teams in the same round.

## 2. Screen Flow (Pages 1–7)
1. **Page 1 — Landing Page (`screen-title`)**
   - Displays *The Mixing Crew* artwork, media preloader bar (`RCMedia.preloadAll`), and `Next` button (hidden/locked until preload completes).
   - **Local testing**: shows hardcoded employee dropdown (`EMP001`–`EMP022`).
   - **Production / backend device-restriction mode**: pass `?emp=<EMP_ID>` or set `window.TMC_LOCKED_EMPLOYEE = '<EMP_ID>'` — hides the dropdown completely and shows **only** that assigned employee's Name & ID.
2. **Page 2 — Demo / Tutorial (`screen-demo`)**
   - Shows all 10 portrait tutorial slides (`tmc-demo-2-1.webp`–`tmc-demo-2-10.webp`) with step dots, `Skip`, and `Next`.
3. **Page 3 — Home Page (`screen-home`)**
   - **Today's Crew**: shows team members' names, employee IDs, live statuses, and highlights current player as `You`.
   - **Today's Recipes**: dynamic `Mix 1..N` list showing:
     - Completed → green tick
     - Available/current → `Status` button
     - Locked → padlock icon + `Locked`
   - `Play` button launches Page 4 when it is the current player's turn.
4. **Page 4 — Main Gameplay (`screen-game`) & Team STP Checklist (`screen-checklist`)**
   - **STP Viewing (§5.1)**:
     - Auto-opens as a **fullscreen in-game modal overlay** (does NOT invoke browser `requestFullscreen()`).
     - Shelf behind the STP panel is **blurred** while open, clear when closed.
     - Each viewing lasts exactly **5 seconds**.
     - All **12 juice beakers shuffle into new positions** after every STP viewing closes.
     - **Maximum 3 views total** (1 automatic initial view + 2 manual views).
   - **Manual STP Viewing (§5.2)**:
     - Manual view #1 unlocks at **35 seconds** elapsed (remains available until used).
     - Manual view #2 unlocks at **75 seconds** elapsed, **only after manual view #1 has been used**.
   - **Juice-Mixing Process (§5.3)** (any ingredient order allowed):
     1. Select the required juice beaker from the 12-jar shelf (highlighted).
     2. Select a fresh `5 ml` or `10 ml` measuring glass from **New Glassware**.
     3. **Tap-and-hold** to pour the required quantity into the measuring glass (liquid rises smoothly along tick marks; release near target level with fair touch tolerance).
     4. Tap the filled measuring glass to select it.
     5. Tap the main beaker to pour the measured juice into it.
     6. After pouring, the measuring glass becomes **used** (cloudy/droplet sprite) and sits in front of the main beaker.
     7. **Drag** (or tap-to-place for accessibility) the used measuring glass to the **Used Glassware** zone on the left:
        - Large left dashed slot = `10 ml` used cups (stack by size).
        - Small right dashed slot = `5 ml` used cups (stack by size).
   - **Team STP Checklist & Handover (§5.4)**:
     - After pouring all 3 ingredients, player presses `Submit`.
     - Displays **all team STPs** (`9` for 3-player teams, `12` for 4-player teams).
     - Player ticks the **3 STPs** they completed and presses `Pass`.
     - Control passes to the next teammate (or completes the mix if last player).
5. **Page 5 — Feedback, Errors & Completion Pop-ups**
   - **Immediate `-10 sec` Deductions** (no cap; every qualifying mistake deducts another 10s; supersedes demo slide wording):
     - `5-1` **Incorrect Mixing — Wrong Juice**: selecting a jar not in the player's STP (or already completed).
     - `5-2` **Incorrect Mixing — Incorrect Measure Level**: releasing the pour at a wrong `ml` level (or exceeding the juice's remaining required `ml`).
     - `5-6` **Bad Practice**: placing a used glass in the wrong size slot (or attempting to leave a used glass unplaced when starting another pour/submit).
   - **Retry Conditions** (restart the current player's game session from the beginning):
     - `5-3` **Time's Up!**: timer hits `00:00` → *"Your portion is incomplete"* + `Retry`.
     - `5-5` **Contamination Alert!**: player reused a used glass to pour → checked **after `Submit`** → `Retry`.
     - `5-4` **Oops!**: wrong STP name(s) selected in Team STP Checklist → checked **after `Pass`** → `Retry`.
   - **Completion Screens**:
     - `5-7` **Perfect Mix!**: individual player's portion complete (green tick on player profile, `Next`).
     - `5-8` **Mix Completed!**: all crew members completed their portions (green ticks on all profiles, `Next`).
6. **Page 6 — Player Turn Status (`screen-status`)**
   - Accessed manually via the `Status` button on Home (not automatic transitions).
   - `6-1` **Your Turn!**: current player highlighted as `You`, teammates waiting.
   - `6-2` **Waiting for Your Turn**: active teammate highlighted, live dynamically updating elapsed time since previous player pressed `Pass`.
   - `6-3` **Your Turn Is Complete!**: completed player with green tick, next player highlighted as mixing, handover info, `Back` button.
7. **Page 7 — Star Earned & Crew Ranking**
   - `7-1` **Star Earned!**: shown when team completes all assigned mixes (`"Star Earned!"`, `"Mix Completed!"`, `Continue`).
   - `7-2` **Crew Ranking**: team rank (`1st`, `2nd`, `3rd`, or plain badge beyond 3rd), current average completion time, and seconds needed to improve to reach the next higher rank (`Home`).
   - `7-3` **Star Already Earned!**: shown if already earned a star today (`"You've already earned a star today."`, `Home`). Resets daily at 12:00 AM local time.

## 3. Terminology Standard
- Home Page section: **Today's Recipes**
- Individual items: **Mix 1**, **Mix 2**, … (dynamic count)
- Gameplay screen panel: **STP** / **STP instructions**
- Checklist screen: **Team STP Checklist**

## 4. Engineering Mandates (`AGENTS.md`)
- **Zero-Lag Media Preloading (§1)**: load `../shared/rc-media-preloader.js?v=1` before game scripts, list all images & synthesized `.wav` audio in `ASSET_MANIFEST`, preload via `RCMedia.preloadAll`, decode audio in RAM via `RCMedia.ZeroLagAudioEngine`, register `/assets/the-mixing-crew-` in `sw.js`, `build.cjs`, `index.html`, and add contract tests in `tests/the-mixing-crew.test.cjs`.
- **Native Fullscreen Toggle (§2)**: include `#btn-fullscreen` next to `#btn-mute` using ONLY native `requestFullscreen({ navigationUI: 'hide' })` / `exitFullscreen()` with `webkit` fallbacks, never auto-trigger fullscreen, never stretch/distort layout, auto-hide if unsupported, sync on `fullscreenchange` / `webkitfullscreenchange`.
