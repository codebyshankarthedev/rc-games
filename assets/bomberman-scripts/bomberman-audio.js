/**
 * Bomber Blast (NES Classic) — Zero-Lag Web Audio Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.BombermanAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.28,
    sfxVolume: 0.65,
    bgmTracks: {
      menu: 'assets/bomberman-assets/audio/menu-bgm.wav',
      game: 'assets/bomberman-assets/audio/game-bgm.wav'
    },
    sfxTracks: {
      place: 'assets/bomberman-assets/audio/place-bomb.wav',
      explode: 'assets/bomberman-assets/audio/explode.wav',
      powerup: 'assets/bomberman-assets/audio/powerup.wav',
      enemyPop: 'assets/bomberman-assets/audio/enemy-pop.wav',
      doorOpen: 'assets/bomberman-assets/audio/door-open.wav',
      penalty: 'assets/bomberman-assets/audio/penalty.wav',
      hurt: 'assets/bomberman-assets/audio/hurt.wav',
      clear: 'assets/bomberman-assets/audio/stage-clear.wav',
      gameover: 'assets/bomberman-assets/audio/gameover.wav'
    }
  });
});
