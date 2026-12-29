/**
 * BioVerdict — Zero-Lag Web Audio Manager (RCMedia.ZeroLagAudioEngine)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.BioVerdictAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/') && !url.startsWith('blob:')) {
      return '../../' + url;
    }
    return url;
  }

  class BioVerdictAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && (typeof Audio !== 'undefined' || typeof window.AudioContext !== 'undefined' || typeof window.webkitAudioContext !== 'undefined');
      this.muted = false;
      this.unlocked = false;
      this.currentTrack = null;

      this.bgmTracks = {
        menu: 'assets/bio-verdict-assets/audio/bv-bgm-menu.wav',
        play: 'assets/bio-verdict-assets/audio/bv-bgm-play.wav'
      };

      this.sfxTracks = {
        tap: 'assets/bio-verdict-assets/audio/bv-tap.wav',
        swipe: 'assets/bio-verdict-assets/audio/bv-swipe.wav',
        correct: 'assets/bio-verdict-assets/audio/bv-correct.wav',
        combo: 'assets/bio-verdict-assets/audio/bv-combo.wav',
        wrong: 'assets/bio-verdict-assets/audio/bv-wrong.wav',
        blast: 'assets/bio-verdict-assets/audio/bv-blast.wav',
        win: 'assets/bio-verdict-assets/audio/bv-win.wav',
        fail: 'assets/bio-verdict-assets/audio/bv-fail.wav'
      };

      this.sfxVolumes = {
        tap: 0.45,
        swipe: 0.42,
        correct: 0.72,
        combo: 0.78,
        wrong: 0.72,
        blast: 0.80,
        win: 0.82,
        fail: 0.72
      };

      const RCMedia = typeof window !== 'undefined' ? window.RCMedia : null;
      this.engine = (this.isBrowser && RCMedia && RCMedia.ZeroLagAudioEngine)
        ? new RCMedia.ZeroLagAudioEngine({ muted: this.muted })
        : null;

      if (this.engine) {
        this.bgmChannel = this.engine.createLoopChannel({ volume: 0.24 });
        this.engine.onUnlock(() => { this.unlocked = true; });
      } else {
        this.bgmChannel = null;
      }
    }

    unlock() {
      if (this.engine) this.engine.unlock();
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.engine) this.engine.setMuted(this.muted, 90);
      return this.muted;
    }

    playBgm(trackName, fadeInMs) {
      if (!this.isBrowser || !this.bgmChannel) return;
      const track = this.bgmTracks[trackName] || this.bgmTracks.menu;
      const vol = trackName === 'play' ? 0.20 : 0.22;
      this.currentTrack = trackName;
      this.bgmChannel.play(resolveAudioUrl(track), vol, typeof fadeInMs === 'number' ? fadeInMs : 400);
    }

    stopBgm(fadeOutMs) {
      this.currentTrack = null;
      if (this.bgmChannel) this.bgmChannel.stop(typeof fadeOutMs === 'number' ? fadeOutMs : 280);
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted || !this.engine) return;
      const raw = this.sfxTracks[key];
      if (!raw) return;
      this.engine.playSfx(resolveAudioUrl(raw), { volume: this.sfxVolumes[key] || 0.65 });
    }
  }

  return BioVerdictAudioManager;
});
