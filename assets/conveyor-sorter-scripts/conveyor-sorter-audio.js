/**
 * Conveyor Sorter — Zero-Lag Web Audio Controller & SFX Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.ConveyorSorterAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.45,
    sfxVolume: 0.55,
    bgmTracks: {
      menu: 'assets/conveyor-sorter-assets/audio/menu-bgm.wav',
      game: 'assets/conveyor-sorter-assets/audio/game-bgm.wav'
    },
    sfxTracks: {
      grab: 'assets/conveyor-sorter-assets/audio/grab.wav',
      'drop-success': 'assets/conveyor-sorter-assets/audio/drop-success.wav',
      'drop-fail': 'assets/conveyor-sorter-assets/audio/drop-fail.wav',
      combo: 'assets/conveyor-sorter-assets/audio/combo.wav',
      'level-clear': 'assets/conveyor-sorter-assets/audio/level-clear.wav',
      gameover: 'assets/conveyor-sorter-assets/audio/gameover.wav'
    },
    sfxVolumes: {
      'level-clear': 0.8
    }
  });
});
