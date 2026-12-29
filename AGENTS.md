# AGENTS.md — Root Engineering Rules for RC Games (Existing & Future Games)

All games in `rc-games` must obey the following rules in addition to their game-specific `<game>-scripts/AGENTS.md` and `<game>-rules.md` files:

## 1. Zero-Lag Media Preloading (Mandatory for Audio, Video, Images & Animations)
To eliminate mobile/browser playback lag on first tap or mid-game transitions:
- Every game HTML MUST load `<script src="../shared/rc-media-preloader.js?v=1"></script>` before `<game>-core.js`, `<game>-audio.js`, and `<game>.js`.
- Every game MUST list all media in `<game>-core.js` under `ASSET_MANIFEST` (or `ASSETS`):
  - `images`: static `.webp`, `.png`, `.jpg`, `.svg` assets (including CSS/HTML backgrounds & dynamic swap assets).
  - `animations`: `.gif` and animated sprite/FX assets.
  - `videos`: `.webm` / `.mp4` video sequences.
  - `audio`: all BGM, ambience, alert, and SFX `.mp3` / `.wav` / `.ogg` files.
- Page 1 preloading MUST call `window.RCMedia.preloadAll({ manifest, audioMgr, videoEls, onItem, onProgress, onComplete })` and keep the launch CTA hidden/locked until `onComplete` fires.
- Audio MUST use `RCMedia.ZeroLagAudioEngine` (or `RCMedia.createAudioManagerClass`): fetch raw `ArrayBuffer` + Blob fallback during preload, pre-decode `AudioBuffer`s in RAM, unlock `AudioContext` synchronously on the first user gesture, and never call lazy `new Audio(url)` inside `playSfx` / `playBgm`.
- Videos MUST be pre-fetched into Blob URLs (`URL.createObjectURL`) and bound to `<video>` elements via `preloadVideoAsset` (never relying solely on `<video preload="auto">` on hidden elements).
- Register every new game's `/assets/<game>-` prefix in `sw.js`, `build.cjs`, `index.html`, and add a contract test suite in `tests/<game>.test.cjs`.

## 2. Native Fullscreen Toggle (Mandatory for Launcher & All Future Games)
Every game (and the `index.html` launcher) MUST provide an optional native fullscreen toggle that never distorts or alters game layout on any device:
- Include a `#btn-fullscreen` button next to the audio/mute control in the global top-right corner bar (with matching enter/exit SVG icons, `aria-label="Toggle Fullscreen"`, and `aria-pressed`).
- Use ONLY the native browser Fullscreen API (`document.documentElement.requestFullscreen({ navigationUI: 'hide' })` / `document.exitFullscreen()`, with `webkit` fallbacks and `.catch(() => {})` safety).
- NEVER trigger fullscreen automatically on Play/Next/start buttons, and NEVER add CSS stretch/distortion modes (e.g., `is-stretched-fullscreen`) that alter the game screen or aspect ratio.
- Automatically hide `#btn-fullscreen` on browsers that disallow webpage fullscreen (e.g., iPhone Safari where `fullscreenEnabled === false` or `requestFullscreen` is unavailable).
- Listen to `fullscreenchange` and `webkitfullscreenchange` to sync the icon/active state and refresh viewport height (`syncViewportHeight()` / `--app-h`) and dynamic text sizing (`fitPopupTexts()` or equivalent).
