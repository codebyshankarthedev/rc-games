/**
 * Moisture Monster — Audio Manager (Overall Game BGM + Jar Reaction Clips)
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
      this.bgmVolume = 0.28;
      this.sfxVolume = 0.85;
      this.currentBgm = null;
      this.currentTrack = null;
      this.activeAudio = null;
      this.clipTimer = 0;
      this.fadeTimer = 0;

      this.bgmTracks = {
        main: 'assets/moisture-monster-assets/audio/bgm.mp3'
      };
      this.sfxTracks = {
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
        if (this.currentBgm && !this.muted && this.currentBgm.paused) {
          this.currentBgm.play().catch(() => { });
        }
        // Prime SFX elements on first user gesture so iOS Safari plays happy/sad with zero delay
        Object.values(this.sfxPool).forEach((pool) => {
          pool.forEach((a) => {
            try {
              const prevVol = a.volume;
              a.volume = 0;
              const p = a.play();
              if (p && typeof p.then === 'function') {
                p.then(() => {
                  a.pause();
                  a.currentTime = 0;
                  a.volume = prevVol;
                }).catch(() => {
                  a.volume = prevVol;
                });
              } else {
                a.pause();
                a.currentTime = 0;
                a.volume = prevVol;
              }
            } catch (e) { }
          });
        });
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
      if (this.activeAudio) {
        this.activeAudio.volume = this.muted ? 0 : this.sfxVolume;
        if (this.muted) {
          try { this.activeAudio.pause(); } catch (e) { }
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
          } catch (e) { }
        });
      });
      this.activeAudio = null;
    }

    playBgm(name = 'main') {
      if (!this.isBrowser) return;
      const track = this.bgmTracks[name] || this.bgmTracks.main;
      if (!track) return;
      if (this.currentTrack === name && this.currentBgm && !this.currentBgm.paused) return;

      if (this.currentBgm) {
        try {
          this.currentBgm.pause();
          this.currentBgm.currentTime = 0;
        } catch (e) { }
      }

      try {
        const a = new Audio(resolveAudioUrl(track));
        a.loop = true;
        a.volume = this.muted ? 0 : this.bgmVolume;
        this.currentBgm = a;
        this.currentTrack = name;
        a.play().catch(() => { });
      } catch (e) { }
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
        a.play().catch(() => { });

        if (typeof maxDurationMs === 'number' && maxDurationMs > 120) {
          this.fadeTimer = setTimeout(() => {
            if (this.activeAudio === a) a.volume = this.sfxVolume * 0.35;
          }, maxDurationMs - 100);
          this.clipTimer = setTimeout(() => {
            if (this.activeAudio === a) {
              try {
                a.pause();
                a.currentTime = 0;
              } catch (e) { }
              this.activeAudio = null;
            }
          }, maxDurationMs);
        }
      } catch (e) { }
    }
  }

  return MoistureMonsterAudioManager;
});
