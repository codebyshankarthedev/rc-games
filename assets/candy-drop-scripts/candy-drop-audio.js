/**
 * Candy Drop Saga — Audio Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.CandyDropAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/')) {
      return '../' + url.replace(/^assets\//, '');
    }
    return url;
  }

  class CandyDropAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && typeof Audio !== 'undefined';
      this.muted = false;
      this.unlocked = false;
      this.currentBgm = null;
      this.currentTrack = null;
      this.bgmVolume = 0.28;
      this.sfxVolume = 0.65;

      this.bgmTracks = {
        menu: 'assets/candy-drop-assets/audio/menu-bgm.wav',
        game: 'assets/candy-drop-assets/audio/game-bgm.wav'
      };

      this.sfxTracks = {
        swap: 'assets/candy-drop-assets/audio/swap.wav',
        invalid: 'assets/candy-drop-assets/audio/invalid.wav',
        match: 'assets/candy-drop-assets/audio/match.wav',
        combo: 'assets/candy-drop-assets/audio/combo.wav',
        special: 'assets/candy-drop-assets/audio/special.wav',
        collect: 'assets/candy-drop-assets/audio/collect.wav',
        blocker: 'assets/candy-drop-assets/audio/blocker.wav',
        win: 'assets/candy-drop-assets/audio/win.wav',
        lose: 'assets/candy-drop-assets/audio/lose.wav'
      };

      this.sfxPool = {};
      if (this.isBrowser) {
        this.initPools();
        this.setupGestureUnlock();
      }
    }

    initPools() {
      Object.keys(this.sfxTracks).forEach((key) => {
        const url = resolveAudioUrl(this.sfxTracks[key]);
        this.sfxPool[key] = [];
        for (let i = 0; i < 3; i++) {
          try {
            const a = new Audio(url);
            a.preload = 'auto';
            this.sfxPool[key].push(a);
          } catch (e) {}
        }
      });
    }

    setupGestureUnlock() {
      const unlock = () => {
        if (this.unlocked) return;
        this.unlocked = true;
        if (this.currentBgm && !this.muted && this.currentBgm.paused) {
          this.currentBgm.play().catch(() => {});
        }
        ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
          window.removeEventListener(evt, unlock, { capture: true });
        });
      };
      ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
        window.addEventListener(evt, unlock, { capture: true, once: true });
      });
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.currentBgm) {
        this.currentBgm.volume = this.muted ? 0 : this.bgmVolume;
      }
      return this.muted;
    }

    playBgm(name) {
      if (!this.isBrowser) return;
      const track = this.bgmTracks[name];
      if (!track) return;
      if (this.currentTrack === name && this.currentBgm && !this.currentBgm.paused) return;

      if (this.currentBgm) {
        try {
          this.currentBgm.pause();
          this.currentBgm.currentTime = 0;
        } catch (e) {}
      }

      try {
        const a = new Audio(resolveAudioUrl(track));
        a.loop = true;
        a.volume = this.muted ? 0 : this.bgmVolume;
        this.currentBgm = a;
        this.currentTrack = name;
        a.play().catch(() => {});
      } catch (e) {}
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted) return;
      const pool = this.sfxPool[key];
      if (!pool || pool.length === 0) return;
      const a = pool.find((el) => el.paused || el.ended) || pool[0];
      try {
        a.currentTime = 0;
        a.volume = this.sfxVolume;
        a.play().catch(() => {});
      } catch (e) {}
    }
  }

  return CandyDropAudioManager;
});
