/**
 * Moisture Monster — Custom Hygro Audio Manager (Shocked, Happy, Sad MP3s)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.MoistureMonsterAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/')) {
      return '../' + url.replace(/^assets\//, '');
    }
    return url;
  }

  class MoistureMonsterAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && typeof Audio !== 'undefined';
      this.muted = false;
      this.unlocked = false;
      this.sfxVolume = 0.85;
      this.activeAudio = null;
      this.clipTimer = 0;
      this.fadeTimer = 0;

      this.bgmTracks = {};
      this.sfxTracks = {
        happy: 'assets/moisture-monster-assets/audio/happy.mp3',
        sad: 'assets/moisture-monster-assets/audio/sad.mp3',
        shocked1: 'assets/moisture-monster-assets/audio/shocked-1.mp3',
        shocked2: 'assets/moisture-monster-assets/audio/shocked-2.mp3'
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
        try {
          const a = new Audio(url);
          a.preload = 'auto';
          this.sfxPool[key] = [a];
        } catch (e) {
          this.sfxPool[key] = [];
        }
      });
    }

    setupGestureUnlock() {
      const unlock = () => {
        if (this.unlocked) return;
        this.unlocked = true;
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
      if (this.activeAudio) {
        this.activeAudio.volume = this.muted ? 0 : this.sfxVolume;
        if (this.muted) {
          try { this.activeAudio.pause(); } catch (e) {}
        }
      }
      return this.muted;
    }

    stopAll() {
      if (!this.isBrowser) return;
      clearTimeout(this.clipTimer);
      clearTimeout(this.fadeTimer);
      Object.values(this.sfxPool).forEach((pool) => {
        pool.forEach((a) => {
          try {
            a.pause();
            a.currentTime = 0;
          } catch (e) {}
        });
      });
      this.activeAudio = null;
    }

    playBgm() {
      // Custom Hygro Audio clips play per game state (shocked / happy / sad)
    }

    playSfx(key, maxDurationMs) {
      if (!this.isBrowser || this.muted) return;
      const pool = this.sfxPool[key];
      if (!pool || pool.length === 0) return;
      this.stopAll();
      const a = pool[0];
      try {
        a.currentTime = 0;
        a.volume = this.sfxVolume;
        this.activeAudio = a;
        a.play().catch(() => {});

        if (typeof maxDurationMs === 'number' && maxDurationMs > 120) {
          this.fadeTimer = setTimeout(() => {
            if (this.activeAudio === a) a.volume = this.sfxVolume * 0.35;
          }, maxDurationMs - 100);
          this.clipTimer = setTimeout(() => {
            if (this.activeAudio === a) {
              try {
                a.pause();
                a.currentTime = 0;
              } catch (e) {}
              this.activeAudio = null;
            }
          }, maxDurationMs);
        }
      } catch (e) {}
    }
  }

  return MoistureMonsterAudioManager;
});
