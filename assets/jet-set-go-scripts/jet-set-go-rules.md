# Jet Set Go — Flight Quiz Rules & Architecture

## 1. Overview
**Jet Set Go** is a 2D aviation-themed quiz adventure built for **RC Games**. Pilot your aircraft from **HYD (Hyderabad)** to **VIZG (Visakhapatnam)** across **545 km** by answering **10 two-choice questions** within **15 seconds** each!

---

## 2. Screen Flow (Storyboard)
1. **Title Screen**: `Jet Set GO` title artwork with preloader bar and `Next >` button.
2. **7-Step Demo**: Interactive walkthrough covering Journey, Timer (`00:15`), Climb on Correct, Descend on Mistake, Altitude Recovery, 2-in-a-row Crash, and Star Reward.
3. **Flight Plan**: Route preview (`HYD → VIZG · 545 km`) with `Play >` button.
4. **Main Gameplay**:
   - **Correct Answer**: Plane climbs, distance advances (`+54.5 km`), and if recovering from a prior mistake, displays **Altitude Recovered!**.
   - **Wrong Answer or Time's Up**: Plane descends (`-10,000 ft`), shows **Critical Altitude!** warning after 1 mistake, and **crashes** on **2 wrong/missed answers in a row** (`Flight Failed!` → `Retry`).
5. **Landing & Star Reward**: Completing all 10 questions lands safely (`Successful Landing!`) and awards **1 Star** (up to **1 Star per day**; subsequent clears show **Star Already Earned / Daily star limit reached**).

---

## 3. Controls & Persistence
- Tap/click **Option A** or **Option B** (or press `A`/`1` and `B`/`2`).
- `M` toggles Mute, `Esc` navigates back.
- Persistence stored safely in `localStorage` under `rc_jet_set_go_save_v1`.
