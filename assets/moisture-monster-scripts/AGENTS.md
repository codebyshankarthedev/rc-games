# AGENTS.md — Contributor Guardrails for Moisture Monster

- Keep all game files isolated inside `assets/moisture-monster-assets/`, `assets/moisture-monster-scripts/`, and `tests/moisture-monster.test.cjs`.
- Question bank, 4-second timer logic, contamination/seal state transitions, scoring, star calculation, and `localStorage` persistence must stay in `moisture-monster-core.js` with **zero DOM dependencies**.
- Audio pooling and BGM/SFX belong exclusively in `moisture-monster-audio.js`.
- UI rendering and responsive controls belong exclusively in `moisture-monster.js` and `moisture-monster.css`.
- **No Blocking Overlays**: Never add a rotate-device overlay or floating controls that cover the gameplay area. Portrait, compact landscape (`667×375`), tablet, and desktop layouts must all be 100% playable without overlap.
- Verification commands:
  - `node --check assets/moisture-monster-scripts/moisture-monster-core.js`
  - `node --check assets/moisture-monster-scripts/moisture-monster-audio.js`
  - `node --check assets/moisture-monster-scripts/moisture-monster.js`
  - `node --test tests/moisture-monster.test.cjs`
