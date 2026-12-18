/**
 * Moisture Monster — Zero-Lag Web Audio Manager (Overall Game BGM + Jar Reaction Clips)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.MoistureMonsterAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.28,
    sfxVolume: 0.85,
    defaultBgm: 'main',
    soloSfx: true,
    bgmTracks: {
      main: 'assets/moisture-monster-assets/audio/bgm.mp3'
    },
    sfxTracks: {
      tickCorrect: 'assets/moisture-monster-assets/audio/happy.mp3',
      crossWrong: 'assets/moisture-monster-assets/audio/sad.mp3',
      correctFall: 'assets/moisture-monster-assets/audio/Correct-1-Moisturefall.mp3',
      correctHappy: 'assets/moisture-monster-assets/audio/Correct-2-Happy.mp3',
      wrongEnter: 'assets/moisture-monster-assets/audio/Wrong-1-Moisturegetinjar.mp3',
      wrongReaction: 'assets/moisture-monster-assets/audio/Wrong-2-Moisturereaction.mp3',
      wrongSmoke: 'assets/moisture-monster-assets/audio/Wrong-3-Smoke.mp3',
      wrongCry: 'assets/moisture-monster-assets/audio/Wrong-4-Cry.mp3',
      happy: 'assets/moisture-monster-assets/audio/Correct-2-Happy.mp3',
      sad: 'assets/moisture-monster-assets/audio/Wrong-4-Cry.mp3'
    }
  });
});
