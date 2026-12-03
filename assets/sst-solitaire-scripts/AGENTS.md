# SST Spider Solitaire — Contributor Guardrails

- Keep all logic isolated inside `assets/sst-solitaire-scripts/` and `assets/sst-solitaire-assets/`.
- Pure rules, card generation, chain matching, undo, deadlock detection, and star persistence live in `sst-solitaire-core.js` with zero DOM dependencies.
- Maintain responsive playability across all portrait, landscape, tablet, and desktop screens with zero blocking overlays and zero element overlap.
- Run syntax and unit checks before any release:
  - `node --check assets/sst-solitaire-scripts/sst-solitaire-core.js`
  - `node --check assets/sst-solitaire-scripts/sst-solitaire.js`
  - `node --test tests/sst-solitaire.test.cjs`
