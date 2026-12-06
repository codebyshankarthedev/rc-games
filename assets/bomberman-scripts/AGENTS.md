# AGENTS.md — Contributor Guardrails for Bomber Blast (NES Classic)

- Keep all game files isolated inside `assets/bomberman-assets/`, `assets/bomberman-scripts/`, and `tests/bomberman.test.cjs`.
- Pure grid generation, movement/corner-sliding math, bomb/flame propagation, chain reactions, enemy AI, power-ups, penalty spawns, scoring, and `localStorage` helpers must stay in `bomberman-core.js` with **zero DOM dependencies**.
- Audio pooling, retro SFX WAV playback, and BGM management belong exclusively in `bomberman-audio.js`.
- UI rendering, sprite/canvas drawing, D-pad & keyboard input, and responsive layout belong exclusively in `bomberman.js` and `bomberman.css`.
- **No Blocking Overlays**: Never add a rotate-device overlay or floating controls that cover the playfield. Portrait, compact landscape (`667×375`), tablet, and desktop layouts must all be 100% playable without overlap.
- Follow `bomberman-rules.md` as the specification for all gameplay rules.
- Verification commands:
  - `node --check assets/bomberman-scripts/bomberman-core.js`
  - `node --check assets/bomberman-scripts/bomberman-audio.js`
  - `node --check assets/bomberman-scripts/bomberman.js`
  - `node --test tests/bomberman.test.cjs`
