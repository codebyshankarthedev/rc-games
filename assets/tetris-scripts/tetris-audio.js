/**
 * Tetris Audio Controller & Zero-Lag Web Audio SFX Engine
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.TetrisAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.45,
    sfxVolume: 0.5,
    bgmTracks: {
      menu: 'assets/tetris-assets/audio/menu-bgm.wav',
      game: 'assets/tetris-assets/audio/game-bgm.wav'
    },
    sfxTracks: {
      move: 'assets/tetris-assets/audio/move.wav',
      rotate: 'assets/tetris-assets/audio/rotate.wav',
      drop: 'assets/tetris-assets/audio/drop.wav',
      clear: 'assets/tetris-assets/audio/clear.wav',
      tetris: 'assets/tetris-assets/audio/tetris.wav',
      gameover: 'assets/tetris-assets/audio/gameover.wav'
    },
    sfxVolumes: {
      tetris: 0.8
    }
  });
});
