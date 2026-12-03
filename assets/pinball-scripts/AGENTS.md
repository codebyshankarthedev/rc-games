# AGENTS.md — Contributor Guardrails for Neon Pinball

- Keep all game files isolated inside `assets/pinball-assets/`, `assets/pinball-scripts/`, and `tests/pinball.test.cjs`.
- Pure physics, collision math, level definitions, scoring, and `localStorage` helpers must stay in `pinball-core.js` with **zero DOM dependencies**.
- Audio pooling, Web Audio / WAV playback, and BGM management belong exclusively in `pinball-audio.js`.
- UI rendering, canvas drawing, and responsive controls belong exclusively in `pinball.js` and `pinball.css`.
- **No Blocking Overlays**: Never add a rotate-device overlay or floating controls that cover the playfield. Portrait, landscape, tablet, and desktop layouts must all be 100% playable without overlap.
- Verification commands:
  - `node --check assets/pinball-scripts/pinball-core.js`
  - `node --check assets/pinball-scripts/pinball.js`
  - `node --test tests/pinball.test.cjs`
