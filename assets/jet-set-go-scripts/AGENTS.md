# AGENTS.md — Contributor Guardrails for Jet Set Go

- Keep all game files isolated inside `assets/jet-set-go-assets/`, `assets/jet-set-go-scripts/`, and `tests/jet-set-go.test.cjs`.
- Flight distance (`545 km` HYD -> VIZG), `15.0s` question timer, altitude & 2-consecutive-mistake crash logic, daily 1-star limit, and `localStorage` persistence must stay in `jet-set-go-core.js` with **zero DOM dependencies**.
- Audio pooling, Web Audio zero-lag decoding, and BGM/SFX belong exclusively in `jet-set-go-audio.js` (backed by standalone `jet-set-go-preloader.js` with zero shared dependencies).
- All audio (MP3), video (`jsg-play-video.webm`), images (WebP/PNG), and animations (`jsg-page-2-2-demo.gif`) MUST be preloaded in Page 1 via `JetSetGoPreloader.preloadAll` before revealing `#btn-title-next`.
- UI rendering, 7-step demo flow, parallax clouds, altitude meter animation, and pop-ups belong exclusively in `jet-set-go.js` and `jet-set-go.css`.
- **No Blocking Overlays**: Never add a `rotate-overlay`. Stage must work seamlessly inside `100dvh` with `env(safe-area-inset-*)` on mobile portrait, compact landscape, tablets, and desktop.
- Verification commands:
  - `node --check assets/jet-set-go-scripts/jet-set-go-preloader.js`
  - `node --check assets/jet-set-go-scripts/jet-set-go-core.js`
  - `node --check assets/jet-set-go-scripts/jet-set-go-audio.js`
  - `node --check assets/jet-set-go-scripts/jet-set-go.js`
  - `node --test tests/jet-set-go.test.cjs`
