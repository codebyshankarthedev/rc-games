/**
 * Jet Set Go — Pooled Audio & BGM Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.JetSetGoAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/')) {
      return '../' + url.replace(/^assets\//, '');
    }
    return url;
  }

  class JetSetGoAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && typeof Audio !== 'undefined';
      this.muted = false;
      this.unlocked = false;
      this.currentBgm = null;
      this.currentTrack = null;
      this.bgmVolume = 0.25;
      this.sfxVolume = 0.68;

      this.bgmTracks = {
        menu: 'assets/jet-set-go-assets/audio/menu-bgm.mp3',
        game: 'assets/jet-set-go-assets/audio/game-bgm.mp3'
      };

      this.sfxTracks = {
        correct: 'assets/jet-set-go-assets/audio/correct.mp3',
        wrong: 'assets/jet-set-go-assets/audio/wrong.mp3',
        timeout: 'assets/jet-set-go-assets/audio/wrong.mp3',
        crash: 'assets/jet-set-go-assets/audio/wrong.mp3',
        takeoff: 'assets/jet-set-go-assets/audio/correct.mp3',
        star: 'assets/jet-set-go-assets/audio/star-earned.mp3'
      };

      this.suspenseTrack = 'assets/jet-set-go-assets/audio/intenseheartbeat.mp3';
      this.suspenseAudio = null;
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
      try {
        const susp = new Audio(resolveAudioUrl(this.suspenseTrack));
        susp.preload = 'auto';
        susp.loop = true;
        this.suspenseAudio = susp;
      } catch (e) {}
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
      if (this.suspenseAudio) {
        this.suspenseAudio.volume = this.muted ? 0 : 0.88;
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
      this.stopSuspense();
      if (this.currentBgm) {
        try {
          this.currentBgm.pause();
          this.currentBgm.currentTime = 0;
        } catch (e) {}
        this.currentBgm = null;
        this.currentTrack = null;
      }
    }

    playSuspense() {
      if (!this.isBrowser || !this.suspenseAudio) return;
      if (this.currentBgm && !this.muted) {
        this.currentBgm.volume = 0.06;
      }
      try {
        this.suspenseAudio.currentTime = 0;
        this.suspenseAudio.volume = this.muted ? 0 : 0.88;
        if (!this.muted) {
          this.suspenseAudio.play().catch(() => {});
        }
      } catch (e) {}
    }

    stopSuspense() {
      if (this.suspenseAudio) {
        try {
          this.suspenseAudio.pause();
          this.suspenseAudio.currentTime = 0;
        } catch (e) {}
      }
      if (this.currentBgm) {
        this.currentBgm.volume = this.muted ? 0 : this.bgmVolume;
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

    playExplosion() {
      if (!this.isBrowser || this.muted) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        if (!this.ctx) this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        const now = this.ctx.currentTime;
        const dur = 0.85;
        const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.24));
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(260, now);
        filter.frequency.exponentialRampToValueAtTime(42, now + dur);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.65, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + dur);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
      } catch (e) {}
    }
  }

  return JetSetGoAudioManager;
});
