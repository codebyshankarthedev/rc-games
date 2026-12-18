# RC Games — Global Game Architecture & Zero-Lag Preload Rules

Applies to all existing mini-games and every new game built in this repository:

1. **Three-Script Separation + Shared Preloader**:
   - `assets/shared/rc-media-preloader.js` provides unified preloading & zero-lag Web Audio (`RCMedia`).
   - `<game>-core.js`: Pure zero-DOM game logic, state machine, timers, scoring, `localStorage` helpers, and `ASSET_MANIFEST` (`images`, `animations`, `videos`, `audio`).
   - `<game>-audio.js`: Built on `RCMedia.ZeroLagAudioEngine` / `RCMedia.createAudioManagerClass`. Pre-fetches and decodes all `.mp3`/`.wav`/`.ogg` audio buffers before launch with automatic iOS/Android gesture unlock and Blob-`<audio>` fallback.
   - `<game>.js`: UI, rendering, animation loop, input, and Page 1 preloader calling `window.RCMedia.preloadAll(...)`.

2. **Mandatory Preloading Across All 4 Media Types**:
   - **Audio**: Downloaded as `ArrayBuffer` and decoded into `AudioBuffer`s in RAM during Page 1 preloading (`playSfx` and `playBgm` use `AudioBufferSourceNode` + `GainNode` for `< 5ms` trigger latency).
   - **Video**: Downloaded as `Blob` URLs during Page 1 and bound directly to `<video>` elements so frame 0 starts immediately with zero buffering stall.
   - **Images**: Preloaded via `Image` + async `img.decode()` and retained in memory to prevent GPU/CPU bitmap eviction.
   - **Animations**: `.gif` and animated assets loaded as both `Image` and RAM `Blob` streams during Page 1.

3. **Verification**:
   - Run `npm run build` before committing; `tests/media-preloader.test.cjs` verifies preloader wiring and manifest asset integrity across every game.
