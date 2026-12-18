/**
 * Orbital Slingshot — Zero-Lag Web Audio Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.OrbitalSlingshotAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.5,
    sfxVolume: 0.7,
    bgmTracks: {
      menu: 'assets/orbital-slingshot-assets/audio/menu-bgm.wav',
      game: 'assets/orbital-slingshot-assets/audio/game-bgm.wav'
    },
    sfxTracks: {
      launch: 'assets/orbital-slingshot-assets/audio/launch.wav',
      star: 'assets/orbital-slingshot-assets/audio/star.wav',
      warp: 'assets/orbital-slingshot-assets/audio/warp.wav',
      crash: 'assets/orbital-slingshot-assets/audio/crash.wav'
    }
  });
});
