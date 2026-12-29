# BioVerdict — Microbiology Verdict & Match Arcade Rules

## Concept
A Duolingo-inspired portrait 2D microbiology learning arcade designed for **both** pharmaceutical microbiologists and non-microbiologists (QC chemists, QA, production). Combines fast swipeable **True / False** bio-sample cards with a glowing **Match It! Blast It!** pair-linking arcade round, spaced-repetition re-queueing, daily streaks, XP, and 1-line **Lab Impact** explanations.

## Core Nodes & Modes
1. **Cleanroom Basics** (True/False, 10 cards): Universal gowning, hand sanitization, jewelry/gown integrity, expired media, incubator monitoring, GDP, and contemporaneous records — upgraded from basic statements into realistic lab scenarios.
2. **Micro Core Lab** (True/False, 14 cards): Gram staining (crystal violet, safranin, Gram iodine, E. coli), autoclave sterilization (moist heat, 121 °C), CFU, colony counter calibration, dilution factor, SCDA total aerobic microbial count, aseptic technique, GPT, TNTC SOP reporting, environmental monitoring, and cross-contamination.
3. **Match It! Blast It!** (Pair Matching, 10 pairs across 2 × 5-pair waves): All 10 team concept pairs (with **TNTC** corrected to *"Too Numerous To Count"*). Link matching Term ↔ Purpose tiles to trigger plasma blasts and combo points.
4. **Audit Trap (Pro)** (True/False, 10 cards): Subtle real-world pharma microbiology edge cases (over-decolorization, IPA vs spores, chemical vs biological indicators, SCDA vs selective media, spreading colonies, clear broth myth, hold times, data integrity) to challenge experienced microbiologists.

## Rules & Mechanics
- **3 Hearts** per round. Getting a card wrong costs 1 heart, displays a crisp 1-line **Lab Impact** explanation, and **re-queues** the statement at the end of the round (spaced repetition) until mastered.
- **Combo Multiplier**: Consecutive correct answers build `×2`, `×3`, `×4+` XP bonuses and intensify the live Petri Dish companion animation.
- **Controls**: Drag/swipe cards left (`FALSE`) or right (`TRUE`), tap bottom `FALSE` / `TRUE` buttons, or use `←` / `→` / `A` / `D` keys. Match mode uses tap-to-link across left/right columns.
- **Zero-Lag Preloading**: Uses `../shared/rc-media-preloader.js` with `RCMedia.ZeroLagAudioEngine` and full `ASSET_MANIFEST` preloading on Title Screen before unlocking `PLAY`.
- **Awareness Notice**: Built as a training awareness reinforcement game, not a substitute for approved SOPs.
