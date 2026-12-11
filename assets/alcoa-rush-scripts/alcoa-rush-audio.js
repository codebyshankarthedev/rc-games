/**
 * Batch Guardian: Diamond Standard — Crystalline & Shatter Audio Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.AlcoaRushAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/')) {
      return '../' + url.replace(/^assets\//, '');
    }
    return url;
  }

  class AlcoaRushAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && typeof Audio !== 'undefined';
      this.muted = false;
      this.unlocked = false;
      this.currentBgm = null;
      this.currentTrack = null;
      this.bgmVolume = 0.24;
      this.sfxVolume = 0.68;

      this.bgmTracks = {
        menu: 'assets/alcoa-rush-assets/audio/menu-bgm.wav',
        game: 'assets/alcoa-rush-assets/audio/game-bgm.wav'
      };

      this.sfxTracks = {
        chime: 'assets/alcoa-rush-assets/audio/crystal-chime.wav',
        beam: 'assets/alcoa-rush-assets/audio/beam-shoot.wav',
        coal: 'assets/alcoa-rush-assets/audio/coal-thud.wav',
        shatter: 'assets/alcoa-rush-assets/audio/crystal-shatter.wav',
        xray: 'assets/alcoa-rush-assets/audio/xray-hum.wav',
        boss: 'assets/alcoa-rush-assets/audio/boss-alert.wav',
        clear: 'assets/alcoa-rush-assets/audio/diamond-clear.wav',
        gameover: 'assets/alcoa-rush-assets/audio/gameover.wav'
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

    playBgm(trackName) {
      if (!this.isBrowser) return;
      const trackPath = this.bgmTracks[trackName];
      if (!trackPath) return;
      if (this.currentTrack === trackName && this.currentBgm) {
        this.currentBgm.volume = this.muted ? 0 : this.bgmVolume;
        if (!this.muted && this.currentBgm.paused) {
          this.currentBgm.play().catch(() => {});
        }
        return;
      }
      this.stopBgm();
      this.currentTrack = trackName;
      try {
        const bgm = new Audio(resolveAudioUrl(trackPath));
        bgm.loop = true;
        bgm.volume = this.muted ? 0 : this.bgmVolume;
        this.currentBgm = bgm;
        if (!this.muted) {
          bgm.play().catch(() => {});
        }
      } catch (e) {}
    }

    stopBgm() {
      if (this.currentBgm) {
        try {
          this.currentBgm.pause();
          this.currentBgm.currentTime = 0;
        } catch (e) {}
        this.currentBgm = null;
        this.currentTrack = null;
      }
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted) return;
      const pool = this.sfxPool[key];
      if (!pool || pool.length === 0) return;
      let chosen = pool.find((a) => a.paused || a.ended);
      if (!chosen) chosen = pool[0];
      try {
        chosen.currentTime = 0;
        chosen.volume = this.sfxVolume;
        chosen.play().catch(() => {});
      } catch (e) {}
    }
  }

  return AlcoaRushAudioManager;
});
