# Jet Set Go — Flight Quiz Rules, Scoring & Test Cases

## 1. Overview
**Jet Set Go** is a portrait-only 2D aviation-themed quiz adventure built for **RC Games**. Pilot your aircraft along randomized routes across **32 global airport IATA locations** (with calculated geodesic distance) by answering **10 two-choice questions**.

---

## 2. Screen Flow & Gameplay Loop
1. **Portrait Orientation Lock**: On landscape launches/mobile/tablet viewports, an animated **Rotate to Portrait** overlay (`#rotate-overlay`) prompts the player to rotate vertically.
2. **Title Screen**: Zero-lag dedicated preloader (`JetSetGoPreloader.preloadAll` in `jet-set-go-preloader.js`) downloads and decodes all audio (`mp3` into Web Audio `AudioBuffer`s), video (`jsg-play-video.webm` Blob), images (`webp`/`png`), and animations (`jsg-page-2-2-demo.gif`) to `100%` before revealing the `Next >` button (routes to Demo on first visit or Home Flight Plan afterward).
3. **7-Step Demo**: Interactive walkthrough covering Route Progression, Choosing Answers Before Crash, Climb on Correct, Descend on Mistake, Altitude Recovery, Crash on 2 Consecutive Mistakes, and Daily Star Reward.
4. **Flight Plan (Home)**: Displays randomized departure & destination IATA codes and total route distance (`km`), with `Play >` (plays takeoff video with smooth audio/visual crossfade into gameplay) and `Demo` replay.
5. **Per-Question Gameplay Flow (`10` Questions)**:
   - **Question Reading (`5s`)**: Displays Question card with a 5-second red progress bar (`5s` loader; dissolves cleanly into console standby).
   - **Get Ready Countdown (`3-2-1`, `3s`)**: Question card hides to reveal the clean cockpit console while the screen dims, `3-2-1` counts down inside the lower console bay (1s cadence per digit), and the aircraft begins descending (`wait-tense`).
   - **Answer Selection (`5s` internal window, no HUD timer pill)**:
     - Answer **Option A** and **Option B** dissolve in while the plane continues descending (`descend-wait`, escalating at `<= 2.5s` with red vignette, turbulence, and `low-altitude.mp3`).
     - **Correct Answer**: Plays `correct-answer.mp3`, aircraft pitches upward and **ascends** (`climb` or `recover` if recovering from prior mistake), advances route progress, then dissolves smoothly into the next question.
     - **1st Wrong Answer**: Altitude drops from `30,000 ft` to `15,000 ft` (`critical` warning badge + `low-altitude-hit.mp3`), then advances to the next question.
     - **2nd Consecutive Wrong Answer OR `5s` Timeout**: Altitude drops to `0 ft` (`status = 'crashed'`), plays `mayday-mayday.mp3` **immediately**, executes physics crash dive & ground explosion, and opens **Level Failed** (`Retry`).
6. **Landing & Star Reward**: Completing all 10 questions plays `final-destination-reached.mp3`, opens **Level Complete**, and awards **1 Star** per day (`rc_jet_set_go_save_v1` in `localStorage`).

---

## 3. Feed Points Rules & `console.log` Telemetry
To support multi-unit / multi-team / multi-player backend leaderboards where tied response speeds award identical points, each response is scored on remaining answer seconds (`QUESTION_TIME_LIMIT = 5.0`s) via `Core.calculateFeedPoints(timeLeftSec, isCorrect)`:

| Answer Timing (`timeLeft`) | Result | Formula (`remainingSec * multiplier`) | Feed Points (`points`) |
| :--- | :--- | :--- | :--- |
| `4.01s – 5.00s` left (`< 1s` response) | Correct | `5 * 2 = 10` | **10** |
| `3.01s – 4.00s` left | Correct | `4 * 2 = 8` | **8** |
| `2.01s – 3.00s` left | Correct | `3 * 2 = 6` | **6** |
| `1.01s – 2.00s` left | Correct | `2 * 2 = 4` | **4** |
| `0.01s – 1.00s` left | Correct | `1 * 2 = 2` | **2** |
| Any remaining time | Wrong | `0 * 0 = 0` | **0** |
| `0.00s` left (Timeout) | Missed | `0 * 0 = 0` | **0** |

### Backend Console Feeds
- **`[JetSetGo Feed Points]`**: Emitted on every answer submission and `5s` timeout with `questionIndex`, `questionId`, `correct`, `timedOut`, `timeWindowSec` (`5`), `remainingSec`, `exactTimeRemainingSec`, `responseTimeSec`, `formula`, `points`, `exactPoints`, `cumulativeFeedPoints`, and `answeredAt`.
- **`[JetSetGo Feed Summary]`**: Emitted on `flight-complete`, `flight-crashed`, or `flight-timeout` with full `feedLog` history and `totalFeedPoints`.

---

## 4. Maximum & Minimum Possible Scores (Except `0`)

### Feed Points (`5*2` to `0*0`)
| Scope | Maximum Possible Score | Minimum Possible Score (Non-Zero) |
| :--- | :--- | :--- |
| **Per Question** | **10** (`5 * 2 = 10`) | **2** (`1 * 2 = 2`, answered with `0.01s–1.00s` left; sub-second `exactPoints`: `0.002`) |
| **Any Flight (even if crashed later)** | **100** (`10 / 10` fast correct) | **2** (1 slow right answer `1*2 = 2`, then 2 consecutive wrong/timeout crash) |
| **Completed 10-Question Flight (no crash)** | **100** (`10 / 10` fast correct) | **10** (`5` slow right × `2` pts + `5` non-consecutive wrong × `0` pts, e.g. `W-R-W-R-W-R-W-R-W-R`) |

*(Completing all 10 questions without triggering a 2-consecutive-mistake crash requires at least **5** correct answers alternating with at most **5** single wrong answers.)*

### Internal Game Score (`state.score`: `100 + Math.round(timeLeft * 30)`)
- **Per Question**: Max **250** (`timeLeft = 5.0s`) · Min non-zero **100** (`timeLeft` near `0s`).
- **Completed 10-Question Flight**: Max **2500** (`10 × 250`) · Min **500** (`5 × 100` alternating right/wrong).
- **Any Flight with ≥ 1 Right Answer (including later crash)**: Min **100**.

---

## 5. Automated Test Cases (`tests/jet-set-go.test.cjs`)
Run with:
```bash
node --test tests/jet-set-go.test.cjs
```

1. **Asset Manifest Integrity**: Verifies every image in `Core.ASSET_MANIFEST.images`, every audio track in `Core.ASSET_MANIFEST.audio`, and `jet-set-go-rules.md` exist on disk and are non-empty.
2. **Flight Mechanics & Crash Logic**: Verifies `30,000 ft` start, `5.0s` answer timer, altitude drop to `15,000 ft` (`critical`) on 1st wrong answer, recovery to `30,000 ft` (`recovered`) on subsequent right answer, crash (`altitudeFt = 0`, `status = 'crashed'`) on 2 consecutive wrong answers, and immediate timeout crash (`0*0 = 0`) after `5.0s` inactivity.
3. **Daily 1-Star Limit & Persistence**: Verifies first daily landing awards `1` star, repeat same-day landing enforces the daily star cap, and `localStorage` storage failures are safely ignored.
4. **Orientation Lock & RC Games Integration**: Verifies `rotate-overlay` is present, no `maximum-scale` blocks zooming, `100dvh` & `-webkit-backdrop-filter` CSS rules exist, and `index.html` + `sw.js` wire Jet Set Go assets cleanly.
5. **Feed Points Tiers (`5*2` to `0*0`) & Multi-Unit Tie Parity**:
   - Validates all tiers (`4.85s -> 5*2 = 10`, `3.40s -> 4*2 = 8`, `2.15s -> 3*2 = 6`, `1.50s -> 2*2 = 4`, `0.40s -> 1*2 = 2`, wrong `-> 0*0 = 0`, `0s -> 0*0 = 0`).
   - Simulates two players from different units/teams answering at equal speed (`3.6s` left) and asserts identical `4*2 = 8` feed points.
   - Asserts `session.feedPoints` (`18`) and `session.feedLog` accumulation across sequential questions.

---

## 6. Controls & Persistence
- Tap/click **Option A** or **Option B** (or press `A`/`1` and `B`/`2`).
- `M` toggles Mute, `Esc` navigates back.
- Persistence stored safely in `localStorage` under `rc_jet_set_go_save_v1`.
