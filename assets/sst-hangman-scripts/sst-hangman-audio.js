/**
 * SST Hangman — Zero-Lag Web Audio Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.SSTHangmanAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  return RCMedia.createAudioManagerClass({
    bgmVolume: 0.34,
    sfxVolume: 0.65,
    bgmTracks: {
      menu: 'assets/sst-hangman-assets/audio/menu-bgm.wav',
      game: 'assets/sst-hangman-assets/audio/game-bgm.wav'
    },
    sfxTracks: {
      keyCorrect: 'assets/sst-hangman-assets/audio/key-correct.wav',
      keyWrong: 'assets/sst-hangman-assets/audio/key-wrong.wav',
      hint: 'assets/sst-hangman-assets/audio/hint.wav',
      wordWin: 'assets/sst-hangman-assets/audio/word-win.wav',
      limitOk: 'assets/sst-hangman-assets/audio/limit-ok.wav',
      limitBad: 'assets/sst-hangman-assets/audio/limit-bad.wav',
      win: 'assets/sst-hangman-assets/audio/win.wav',
      lose: 'assets/sst-hangman-assets/audio/lose.wav'
    }
  });
});
