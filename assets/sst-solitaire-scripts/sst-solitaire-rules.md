# SST Spider Solitaire — Approved Rules & Screen Flow

1. **7 SST (TPSSRRR) Sets**:
   - `%RSD` ↔ `Precision` ↔ `≤ 2.0%`
   - `Resolution` ↔ `Separation` ↔ `≥ 2.0`
   - `Plate Count` ↔ `Efficiency` ↔ `≥ 2000`
   - `Tailing Factor` ↔ `Peak Symmetry` ↔ `≤ 2.0`
   - `Retention Time` ↔ `Peak Confirmation` ↔ `Matches Std`
   - `Standard Agreement` ↔ `Consistency` ↔ `98% – 102%`
   - `Signal to Noise Ratio` ↔ `Sensitivity` ↔ `≥ 10`
2. **Tiers**:
   - **Basic**: 14 pairs (28 cards), `03:00`, 2 holding slots, `-5s` wrong-match penalty, 3 cumulative stars unlock Advanced.
   - **Advanced**: 14 3-card chains (42 cards), `03:00`, 1 holding slot, `-10s` wrong-match penalty, 3 cumulative stars unlock Pro.
   - **Pro**: 14 3-card chains (42 cards), `03:00`, 0 holding slots, 1st mistake = instant fail, `10/10` daily star cap (resets per local `YYYY-MM-DD`).
3. **16-Page Flow**: Pages 1–16 implemented in `sst-solitaire.html` & `sst-solitaire.js` with concurrent asset preloading, animated 2-slide demo, level hub, interactive board, mistake overlays, time's-up, star progression, unlocks, Pro fail, and Pro daily cap.
