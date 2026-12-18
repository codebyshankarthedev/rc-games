/**
 * Neon Pinball — Zero-Lag Web Audio Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.PinballAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.38,
    sfxVolume: 0.68,
    bgmTracks: {
      menu: 'assets/pinball-assets/audio/menu-bgm.wav',
      game: 'assets/pinball-assets/audio/game-bgm.wav'
    },
    sfxTracks: {
      launch: 'assets/pinball-assets/audio/launch.wav',
      flipper: 'assets/pinball-assets/audio/flipper.wav',
      bumper: 'assets/pinball-assets/audio/bumper.wav',
      slingshot: 'assets/pinball-assets/audio/slingshot.wav',
      target: 'assets/pinball-assets/audio/target.wav',
      ramp: 'assets/pinball-assets/audio/ramp.wav',
      multiball: 'assets/pinball-assets/audio/multiball.wav',
      drain: 'assets/pinball-assets/audio/drain.wav',
      win: 'assets/pinball-assets/audio/win.wav',
      gameover: 'assets/pinball-assets/audio/gameover.wav'
    }
  });
});
