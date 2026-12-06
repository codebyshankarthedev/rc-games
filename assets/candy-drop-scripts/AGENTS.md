# AGENTS.md — Contributor Guardrails for Candy Drop Saga

- Keep all game files isolated inside `assets/candy-drop-assets/`, `assets/candy-drop-scripts/`, and `tests/candy-drop.test.cjs`.
- Pure board logic, match detection, special candy combos, gravity, drop-to-collect rules, level configs, scoring, and `localStorage` helpers must stay in `candy-drop-core.js` with **zero DOM dependencies**.
- Audio pooling, WAV playback, and BGM management belong exclusively in `candy-drop-audio.js`.
- UI rendering, canvas drawing, animations, and responsive pointer/keyboard controls belong exclusively in `candy-drop.js` and `candy-drop.css`.
- **No Blocking Overlays**: Never add a rotate-device overlay or floating controls that cover the playfield. Portrait, short landscape (`667×375`), tablet, and desktop layouts must all be 100% playable without overlap.
- Follow `candy-drop-rules.md` as the source of truth for mechanics and level definitions.
- Verification commands:
  - `node --check assets/candy-drop-scripts/candy-drop-core.js`
  - `node --check assets/candy-drop-scripts/candy-drop-audio.js`
  - `node --check assets/candy-drop-scripts/candy-drop.js`
  - `node --test tests/candy-drop.test.cjs`
