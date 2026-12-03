/**
 * Neon Pinball — Audio Manager
 * Handles HTML5 Audio SFX pooling, gesture unlock, and looping menu/game BGM.
 */
(function (root, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = factory();
  } else {
    root.PinballAudio = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/')) {
      return '../' + url.replace(/^assets\//, '');
    }
    return url;
  }

  class PinballAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && typeof Audio !== 'undefined';
      this.muted = false;
      this.unlocked = false;
      this.currentBgm = null;
      this.currentTrack = null;
      this.bgmVolume = 0.38;
      this.sfxVolume = 0.68;

      this.bgmTracks = {
        menu: 'assets/pinball-assets/audio/menu-bgm.wav',
        game: 'assets/pinball-assets/audio/game-bgm.wav'
      };

      this.sfxTracks = {
        launch: 'assets/pinball-assets/audio/launch.wav',
        flipper: 'assets/pinball-assets/audio/flipper.wav',
        bumper: 'assets/pinball-assets/audio/bumper.wav',
        slingshot: 'assets/pinball-assets/audio/slingshot.wav',
        target: 'assets/pinball-assets/audio/target.wav',
        ramp: 'assets/pinball-assets/audio/ramp.wav',
        multiball: 'assets/pinball-assets/audio/multiball.wav',
        drain: 'assets/pinball-assets/audio/drain.wav',
        win: 'assets/pinball-assets/audio/win.wav',
        gameover: 'assets/pinball-assets/audio/gameover.wav'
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
        for (let i = 0; i < 4; i++) {
          try {
            const audio = new Audio(url);
            audio.preload = 'auto';
            this.sfxPool[key].push(audio);
          } catch (e) {}
        }
      });
    }

    setupGestureUnlock() {
      const unlockHandler = () => {
        if (this.unlocked) return;
        this.unlocked = true;
        if (this.currentBgm && !this.muted && this.currentBgm.paused) {
          this.currentBgm.play().catch(() => {});
        }
        ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
          window.removeEventListener(evt, unlockHandler, { capture: true });
        });
      };

      ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
        window.addEventListener(evt, unlockHandler, { capture: true, once: true });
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
      const path = this.bgmTracks[trackName];
      if (!path) return;
      if (this.currentTrack === trackName && this.currentBgm && !this.currentBgm.paused) return;

      if (this.currentBgm) {
        try {
          this.currentBgm.pause();
          this.currentBgm.currentTime = 0;
        } catch (e) {}
      }

      try {
        const audio = new Audio(resolveAudioUrl(path));
        audio.loop = true;
        audio.volume = this.muted ? 0 : this.bgmVolume;
        this.currentBgm = audio;
        this.currentTrack = trackName;
        audio.play().catch(() => {});
      } catch (e) {}
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted) return;
      const pool = this.sfxPool[key];
      if (!pool || pool.length === 0) return;

      const available = pool.find((a) => a.paused || a.ended) || pool[0];
      try {
        available.currentTime = 0;
        available.volume = this.sfxVolume;
        available.play().catch(() => {});
      } catch (e) {}
    }
  }

  return PinballAudioManager;
});
