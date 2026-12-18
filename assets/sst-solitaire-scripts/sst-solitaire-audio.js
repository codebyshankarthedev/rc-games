/**
 * SST Spider Solitaire — Zero-Lag Web Audio Manager
 * Pre-fetches and decodes all WAV BGM & SFX via RCMedia.ZeroLagAudioEngine
 * before launch, unlocks cleanly on first user gesture, and crossfades BGM.
 */
(function (root) {
  'use strict';

  const MUTE_KEY = 'sst_spider_solitaire_muted_v1';
  const RCMedia = (typeof window !== 'undefined' && window.RCMedia)
    ? window.RCMedia
    : (typeof require === 'function' ? require('../shared/rc-media-preloader.js') : null);

  const SFX_FILES = {
    pick: 'assets/sst-solitaire-assets/audio/card-pick.wav',
    place: 'assets/sst-solitaire-assets/audio/card-place.wav',
    flip: 'assets/sst-solitaire-assets/audio/card-flip.wav',
    deal: 'assets/sst-solitaire-assets/audio/deal.wav',
    link: 'assets/sst-solitaire-assets/audio/link.wav',
    clear: 'assets/sst-solitaire-assets/audio/clear.wav',
    wrong: 'assets/sst-solitaire-assets/audio/wrong.wav',
    win: 'assets/sst-solitaire-assets/audio/win.wav',
    fail: 'assets/sst-solitaire-assets/audio/fail.wav'
  };

  const BGM_FILES = {
    menu: 'assets/sst-solitaire-assets/audio/bgm-menu.wav',
    game: 'assets/sst-solitaire-assets/audio/bgm-game.wav'
  };

  class SSTAudioManager {
    constructor() {
      this.muted = this._readMutePreference();
      this.unlocked = false;
      this.activeBgmKey = null;
      this.bgmTracks = BGM_FILES;
      this.sfxTracks = SFX_FILES;

      this.engine = RCMedia && RCMedia.ZeroLagAudioEngine
        ? new RCMedia.ZeroLagAudioEngine({ muted: this.muted })
        : null;
      this.bgmChannel = this.engine
        ? this.engine.createLoopChannel({ volume: 0.28 })
        : null;

      if (this.engine) {
        this.engine.onUnlock(() => {
          this.unlocked = true;
        });
      }
    }

    _readMutePreference() {
      try {
        return typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(MUTE_KEY) === '1';
      } catch (_e) {
        return false;
      }
    }

    _saveMutePreference() {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
        }
      } catch (_e) {}
    }

    unlock() {
      this.unlocked = true;
      if (this.engine) this.engine.unlock();
      if (this.activeBgmKey) {
        const key = this.activeBgmKey;
        this.switchBgm(key);
      }
    }

    preloadAll(onEach) {
      if (!this.engine) return Promise.resolve([]);
      const urls = [...Object.values(SFX_FILES), ...Object.values(BGM_FILES)];
      return this.engine.preloadUrls(urls, onEach);
    }

    playSfx(name) {
      if (this.muted || !this.engine) return;
      const raw = SFX_FILES[name];
      if (!raw) return;
      this.engine.playSfx(raw, { volume: 0.78 });
    }

    switchBgm(nextKey) {
      this.activeBgmKey = nextKey;
      if (!this.bgmChannel) return;
      if (!nextKey || !BGM_FILES[nextKey]) {
        this.bgmChannel.stop(450);
        return;
      }
      this.bgmChannel.play(BGM_FILES[nextKey], 0.28, 550);
    }

    toggleMute() {
      this.muted = !this.muted;
      this._saveMutePreference();
      if (this.engine) this.engine.setMuted(this.muted, 50);
      return this.muted;
    }
  }

  const instance = new SSTAudioManager();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = instance;
  }
  root.SSTAudioManager = instance;
})(typeof globalThis !== 'undefined' ? globalThis : this);
