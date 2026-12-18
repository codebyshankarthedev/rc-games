/**
 * Candy Drop Saga — Zero-Lag Web Audio Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.CandyDropAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.28,
    sfxVolume: 0.65,
    bgmTracks: {
      menu: 'assets/candy-drop-assets/audio/menu-bgm.wav',
      game: 'assets/candy-drop-assets/audio/game-bgm.wav'
    },
    sfxTracks: {
      swap: 'assets/candy-drop-assets/audio/swap.wav',
      invalid: 'assets/candy-drop-assets/audio/invalid.wav',
      match: 'assets/candy-drop-assets/audio/match.wav',
      combo: 'assets/candy-drop-assets/audio/combo.wav',
      special: 'assets/candy-drop-assets/audio/special.wav',
      collect: 'assets/candy-drop-assets/audio/collect.wav',
      blocker: 'assets/candy-drop-assets/audio/blocker.wav',
      win: 'assets/candy-drop-assets/audio/win.wav',
      lose: 'assets/candy-drop-assets/audio/lose.wav'
    }
  });
});
