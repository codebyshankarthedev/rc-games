/**
 * Dissolution — Zero-Lag Web Audio & Preload Manager (backed by RCMedia)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.DissolutionAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/') && !url.startsWith('blob:')) {
      return '../../' + url;
    }
    return url;
  }

  class DissolutionAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && (typeof Audio !== 'undefined' || typeof window.AudioContext !== 'undefined' || typeof window.webkitAudioContext !== 'undefined');
      this.muted = false;
      this.unlocked = false;
      this.currentTrack = null;

      this.bgmMenuVolume = 0.28;
      this.bgmLabVolume = 0.32;

      this.bgmTracks = {
        menu: 'assets/dissolution-assets/audio/bgm-menu.wav',
        lab: 'assets/dissolution-assets/audio/bgm-lab.wav'
      };

      this.sfxTracks = {
        click: 'assets/dissolution-assets/audio/sfx-click.wav',
        pour: 'assets/dissolution-assets/audio/sfx-pour.wav',
        tick: 'assets/dissolution-assets/audio/sfx-tick.wav',
        lid: 'assets/dissolution-assets/audio/sfx-lid-snap.wav',
        heat: 'assets/dissolution-assets/audio/sfx-heat.wav',
        success: 'assets/dissolution-assets/audio/sfx-success.wav',
        error: 'assets/dissolution-assets/audio/sfx-error.wav',
        stp: 'assets/dissolution-assets/audio/sfx-stp.wav',
        complete: 'assets/dissolution-assets/audio/sfx-mission-complete.wav'
      };

      this.sfxVolumes = {
        click: 0.65,
        pour: 0.72,
        tick: 0.45,
        lid: 0.72,
        heat: 0.75,
        success: 0.84,
        error: 0.80,
        stp: 0.68,
        complete: 0.88
      };

      const RCMedia = typeof window !== 'undefined' ? window.RCMedia : null;
      this.engine = (this.isBrowser && RCMedia && RCMedia.ZeroLagAudioEngine)
        ? new RCMedia.ZeroLagAudioEngine({ muted: this.muted })
        : null;

      if (this.engine) {
        this.bgmChannel = this.engine.createLoopChannel({ volume: this.bgmMenuVolume });
        this.engine.onUnlock(() => {
          this.unlocked = true;
        });
      } else {
        this.bgmChannel = null;
      }
    }

    unlock() {
      if (this.engine) this.engine.unlock();
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.engine) {
        this.engine.setMuted(this.muted, 90);
      }
      return this.muted;
    }

    playBgm(trackName, fadeInMs) {
      if (!this.isBrowser || !this.bgmChannel) return;
      const track = this.bgmTracks[trackName] || this.bgmTracks.menu;
      const vol = trackName === 'lab' ? this.bgmLabVolume : this.bgmMenuVolume;
      this.currentTrack = trackName || 'menu';
      this.bgmChannel.play(resolveAudioUrl(track), vol, typeof fadeInMs === 'number' ? fadeInMs : 420);
    }

    stopBgm(fadeOutMs) {
      this.currentTrack = null;
      if (this.bgmChannel) {
        this.bgmChannel.stop(typeof fadeOutMs === 'number' ? fadeOutMs : 320);
      }
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted || !this.engine) return;
      const raw = this.sfxTracks[key];
      if (!raw) return;
      this.engine.playSfx(resolveAudioUrl(raw), {
        volume: this.sfxVolumes[key] || 0.72
      });
    }
  }

  return DissolutionAudioManager;
});
