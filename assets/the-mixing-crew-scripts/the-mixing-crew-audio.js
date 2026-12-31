/**
 * The Mixing Crew — Zero-Lag Web Audio Manager (RCMedia.ZeroLagAudioEngine)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.MixingCrewAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/') && !url.startsWith('blob:')) {
      return '../../' + url;
    }
    return url;
  }

  class MixingCrewAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && (
        typeof Audio !== 'undefined' ||
        typeof window.AudioContext !== 'undefined' ||
        typeof window.webkitAudioContext !== 'undefined'
      );
      this.muted = false;
      this.unlocked = false;
      this.currentTrack = null;

      this.bgmTracks = {
        menu: 'assets/the-mixing-crew-assets/audio/tmc-bgm-menu.wav',
        play: 'assets/the-mixing-crew-assets/audio/tmc-bgm-play.wav'
      };

      this.sfxTracks = {
        tap: 'assets/the-mixing-crew-assets/audio/tmc-tap.wav',
        clink: 'assets/the-mixing-crew-assets/audio/tmc-clink.wav',
        pour: 'assets/the-mixing-crew-assets/audio/tmc-pour.wav',
        shutter: 'assets/the-mixing-crew-assets/audio/tmc-shutter.wav',
        shuffle: 'assets/the-mixing-crew-assets/audio/tmc-shuffle.wav',
        wrong: 'assets/the-mixing-crew-assets/audio/tmc-wrong.wav',
        alert: 'assets/the-mixing-crew-assets/audio/tmc-alert.wav',
        success: 'assets/the-mixing-crew-assets/audio/tmc-success.wav',
        victory: 'assets/the-mixing-crew-assets/audio/tmc-victory.wav',
        tick: 'assets/the-mixing-crew-assets/audio/tmc-tick.wav'
      };

      this.sfxVolumes = {
        tap: 0.50,
        clink: 0.62,
        pour: 0.48,
        shutter: 0.60,
        shuffle: 0.52,
        wrong: 0.72,
        alert: 0.76,
        success: 0.78,
        victory: 0.84,
        tick: 0.40
      };

      const RCMedia = typeof window !== 'undefined' ? window.RCMedia : null;
      this.engine = (this.isBrowser && RCMedia && RCMedia.ZeroLagAudioEngine)
        ? new RCMedia.ZeroLagAudioEngine({ muted: this.muted })
        : null;

      if (this.engine) {
        this.bgmChannel = this.engine.createLoopChannel({ volume: 0.24 });
        this.pourChannel = this.engine.createLoopChannel({ volume: 0.36 });
        this.engine.onUnlock(() => { this.unlocked = true; });
      } else {
        this.bgmChannel = null;
        this.pourChannel = null;
      }
    }

    unlock() {
      if (this.engine) this.engine.unlock();
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.engine) this.engine.setMuted(this.muted, 90);
      if (this.muted && this.pourChannel) this.pourChannel.stop(60);
      return this.muted;
    }

    playBgm(trackName, fadeInMs) {
      if (!this.isBrowser || !this.bgmChannel) return;
      const track = this.bgmTracks[trackName] || this.bgmTracks.menu;
      const vol = trackName === 'play' ? 0.18 : 0.22;
      this.currentTrack = trackName;
      this.bgmChannel.play(resolveAudioUrl(track), vol, typeof fadeInMs === 'number' ? fadeInMs : 350);
    }

    stopBgm(fadeOutMs) {
      this.currentTrack = null;
      if (this.bgmChannel) this.bgmChannel.stop(typeof fadeOutMs === 'number' ? fadeOutMs : 250);
    }

    startPour() {
      if (!this.isBrowser || this.muted || !this.pourChannel) return;
      this.pourChannel.play(resolveAudioUrl(this.sfxTracks.pour), 0.38, 60);
    }

    stopPour() {
      if (this.pourChannel) this.pourChannel.stop(80);
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted || !this.engine) return;
      const raw = this.sfxTracks[key];
      if (!raw) return;
      this.engine.playSfx(resolveAudioUrl(raw), { volume: this.sfxVolumes[key] || 0.65 });
    }
  }

  return MixingCrewAudioManager;
});
