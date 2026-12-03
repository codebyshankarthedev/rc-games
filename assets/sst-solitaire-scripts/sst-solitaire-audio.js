/**
 * SST Spider Solitaire — Zero-Lag Web Audio Manager
 * Unlocks AudioContext on first user gesture (iOS Safari / Chrome compliant),
 * decodes WAV SFX into in-memory AudioBuffers for instant zero-lag playback,
 * and crossfades smoothly between Menu and Gameplay BGM.
 */
(function (root) {
  'use strict';

  const MUTE_KEY = 'sst_spider_solitaire_muted_v1';

  const SFX_FILES = {
    pick: '../../assets/sst-solitaire-assets/audio/card-pick.wav',
    place: '../../assets/sst-solitaire-assets/audio/card-place.wav',
    flip: '../../assets/sst-solitaire-assets/audio/card-flip.wav',
    deal: '../../assets/sst-solitaire-assets/audio/deal.wav',
    link: '../../assets/sst-solitaire-assets/audio/link.wav',
    clear: '../../assets/sst-solitaire-assets/audio/clear.wav',
    wrong: '../../assets/sst-solitaire-assets/audio/wrong.wav',
    win: '../../assets/sst-solitaire-assets/audio/win.wav',
    fail: '../../assets/sst-solitaire-assets/audio/fail.wav',
  };

  const BGM_FILES = {
    menu: '../../assets/sst-solitaire-assets/audio/bgm-menu.wav',
    game: '../../assets/sst-solitaire-assets/audio/bgm-game.wav',
  };

  class SSTAudioManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.bgmGain = null;
      this.buffers = new Map();
      this.loadingPromises = new Map();
      this.unlocked = false;
      this.muted = this._readMutePreference();
      this.activeBgmKey = null;
      this.activeBgmNode = null;
      this.activeBgmSubGain = null;
      this._preloaded = false;
    }

    _readMutePreference() {
      try {
        return localStorage.getItem(MUTE_KEY) === '1';
      } catch (_e) {
        return false;
      }
    }

    _saveMutePreference() {
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch (_e) {}
    }

    ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.28;
      this.bgmGain.connect(this.masterGain);
      return this.ctx;
    }

    async unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch (_e) {}
      }
      this.unlocked = true;
      if (!this._preloaded) {
        this._preloaded = true;
        this.preloadAll();
      }
      if (this.activeBgmKey && !this.activeBgmNode) {
        const key = this.activeBgmKey;
        this.activeBgmKey = null;
        this.switchBgm(key);
      }
    }

    async _loadBuffer(key, url) {
      if (this.buffers.has(key)) return this.buffers.get(key);
      if (this.loadingPromises.has(key)) return this.loadingPromises.get(key);

      const p = (async () => {
        try {
          const ctx = this.ensureContext();
          if (!ctx) return null;
          const res = await fetch(url);
          if (!res.ok) return null;
          const arr = await res.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arr);
          this.buffers.set(key, decoded);
          return decoded;
        } catch (_e) {
          return null;
        }
      })();
      this.loadingPromises.set(key, p);
      return p;
    }

    preloadAll() {
      const tasks = [];
      for (const [k, url] of Object.entries(SFX_FILES)) {
        tasks.push(this._loadBuffer(`sfx:${k}`, url));
      }
      for (const [k, url] of Object.entries(BGM_FILES)) {
        tasks.push(this._loadBuffer(`bgm:${k}`, url));
      }
      return Promise.all(tasks);
    }

    playSfx(name) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const buf = this.buffers.get(`sfx:${name}`);
      if (!buf) {
        const url = SFX_FILES[name];
        if (url) this._loadBuffer(`sfx:${name}`, url);
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.sfxGain);
      src.start(0);
    }

    async switchBgm(nextKey) {
      if (this.activeBgmKey === nextKey && this.activeBgmNode) return;
      this.activeBgmKey = nextKey;

      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      // Crossfade out current BGM
      if (this.activeBgmNode && this.activeBgmSubGain) {
        const oldNode = this.activeBgmNode;
        const oldGain = this.activeBgmSubGain;
        const now = ctx.currentTime;
        try {
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setValueAtTime(oldGain.gain.value, now);
          oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
          oldNode.stop(now + 0.48);
        } catch (_e) {}
        this.activeBgmNode = null;
        this.activeBgmSubGain = null;
      }

      if (!nextKey || !BGM_FILES[nextKey]) return;

      const buf = await this._loadBuffer(`bgm:${nextKey}`, BGM_FILES[nextKey]);
      if (!buf || this.activeBgmKey !== nextKey) return;

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const subGain = ctx.createGain();
      const now = ctx.currentTime;
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(1.0, now + 0.6);

      src.connect(subGain);
      subGain.connect(this.bgmGain);
      src.start(0);

      this.activeBgmNode = src;
      this.activeBgmSubGain = subGain;
    }

    toggleMute() {
      this.muted = !this.muted;
      this._saveMutePreference();
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
      }
      return this.muted;
    }
  }

  root.SSTAudioManager = new SSTAudioManager();
})(window);
