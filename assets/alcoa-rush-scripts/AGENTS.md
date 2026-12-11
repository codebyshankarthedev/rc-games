# AGENTS.md — Contributor Guardrails for Batch Guardian: Diamond Standard

- Keep all game files isolated inside `assets/alcoa-rush-assets/`, `assets/alcoa-rush-scripts/`, and `tests/alcoa-rush.test.cjs`.
- **Crystal Meter Stages** (`Raw Coal` -> `Compressed Graphite` -> `Cut Prism` -> `Export-Grade Diamond`, plus `Shatter / Black Coal 483`), 3-Act Refinery shifts, Dual-Path (`Coal Shortcut` vs `Diamond Standard`) encounters, Management Boss Pop-ups, Hidden Inclusion Debt carryover into Act III FDA PAI, Gem Card grading, and `localStorage` persistence must stay in `alcoa-rush-core.js` with **zero DOM dependencies**.
- Crystalline chime, shatter, light beam, X-Ray scan, boss alert, and BGM pooling belong exclusively in `alcoa-rush-audio.js`.
- 2D Crystal Canvas rendering, draggable **UV X-Ray Light Test**, beam-to-crystal FX, FDA Inspector floor walkthrough animation, and mobile touch controls belong exclusively in `alcoa-rush.js` and `alcoa-rush.css`.
- **No Blocking Overlays**: Never add a `rotate-overlay`. Stage must work seamlessly inside `100dvh` with `env(safe-area-inset-*)` on portrait phones, compact landscape (`667×375`), tablets, and desktop.
- Verification commands:
  - `node --check assets/alcoa-rush-scripts/alcoa-rush-core.js`
  - `node --check assets/alcoa-rush-scripts/alcoa-rush-audio.js`
  - `node --check assets/alcoa-rush-scripts/alcoa-rush.js`
  - `node --test tests/alcoa-rush.test.cjs`
