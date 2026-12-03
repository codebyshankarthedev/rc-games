# AGENTS.md — Contributor Guardrails for SST Hangman

- Keep all files isolated inside `assets/sst-hangman-assets/`, `assets/sst-hangman-scripts/`, and `tests/sst-hangman.test.cjs`.
- All 7 SST (TPSSRRR) sets, puzzle deck generation, letter guessing, limit verification, scoring, star ratings, and `localStorage` persistence live in `sst-hangman-core.js` with **zero DOM dependencies**.
- Audio pooling and BGM live in `sst-hangman-audio.js`.
- Maintain 100% responsive playability across portrait, short landscape, tablet, and desktop screens with zero blocking overlays and zero element overlap.
- Run verification before deploying:
  - `node --check assets/sst-hangman-scripts/sst-hangman-core.js`
  - `node --check assets/sst-hangman-scripts/sst-hangman.js`
  - `node --test tests/sst-hangman.test.cjs`
