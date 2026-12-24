/**
 * Contamination: The Final War — Zero-Lag Web Audio & Preload Manager
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.ContaminationAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function resolveAudioUrl(url) {
    if (typeof window !== 'undefined' && url && !url.startsWith('../') && !url.startsWith('http') && !url.startsWith('/') && !url.startsWith('blob:')) {
      return '../../' + url;
    }
    return url;
  }

  class ContaminationAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && (typeof Audio !== 'undefined' || typeof window.AudioContext !== 'undefined' || typeof window.webkitAudioContext !== 'undefined');
      this.muted = false;
      this.unlocked = false;
      this.currentTrack = null;

      this.bgmMenuVolume = 0.28;
      this.bgmBattleVolume = 0.30;

      this.bgmTracks = {
        menu: 'assets/contamination-assets/audio/bgm-menu.wav',
        battle: 'assets/contamination-assets/audio/bgm-battle.wav'
      };

      this.sfxTracks = {
        click: 'assets/contamination-assets/audio/sfx-click.wav',
        shoot: 'assets/contamination-assets/audio/sfx-shoot.wav',
        hit: 'assets/contamination-assets/audio/sfx-hit.wav',
        splat: 'assets/contamination-assets/audio/sfx-splat.wav',
        empty: 'assets/contamination-assets/audio/sfx-empty.wav',
        reload: 'assets/contamination-assets/audio/sfx-reload.wav',
        correct: 'assets/contamination-assets/audio/sfx-correct.wav',
        wrong: 'assets/contamination-assets/audio/sfx-wrong.wav',
        warning: 'assets/contamination-assets/audio/sfx-warning.wav',
        gameover: 'assets/contamination-assets/audio/sfx-gameover.wav',
        victory: 'assets/contamination-assets/audio/sfx-victory.wav'
      };

      this.sfxVolumes = {
        click: 0.65,
        shoot: 0.78,
        hit: 0.62,
        splat: 0.80,
        empty: 0.70,
        reload: 0.82,
        correct: 0.85,
        wrong: 0.82,
        warning: 0.62,
        gameover: 0.88,
        victory: 0.90
      };

      const RCMedia = typeof window !== 'undefined' ? window.RCMedia : null;
      this.engine = (this.isBrowser && RCMedia && RCMedia.ZeroLagAudioEngine)
        ? new RCMedia.ZeroLagAudioEngine({ muted: this.muted })
        : null;

      if (this.engine) {
        this.bgmChannel = this.engine.createLoopChannel({ volume: this.bgmMenuVolume });
        this.warningChannel = this.engine.createLoopChannel({ volume: 0.45 });
        this.warningActive = false;
        this.engine.onUnlock(() => {
          this.unlocked = true;
        });
      } else {
        this.bgmChannel = null;
        this.warningChannel = null;
        this.warningActive = false;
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
      const vol = trackName === 'battle' ? this.bgmBattleVolume : this.bgmMenuVolume;
      this.currentTrack = trackName || 'menu';
      this.bgmChannel.play(resolveAudioUrl(track), vol, typeof fadeInMs === 'number' ? fadeInMs : 420);
    }

    stopBgm(fadeOutMs) {
      this.currentTrack = null;
      if (this.bgmChannel) {
        this.bgmChannel.stop(typeof fadeOutMs === 'number' ? fadeOutMs : 320);
      }
      this.setDangerWarning(false);
    }

    setDangerWarning(active, intensity) {
      if (!this.isBrowser || !this.warningChannel) return;
      const shouldPlay = !!active;
      const vol = 0.30 + Math.max(0, Math.min(1, Number(intensity) || 0)) * 0.34;
      if (shouldPlay) {
        const trackUrl = resolveAudioUrl(this.sfxTracks.warning);
        if (!this.warningActive) {
          this.warningActive = true;
          this.warningChannel.play(trackUrl, vol, 100);
        } else {
          this.warningChannel.fadeTo(vol, 100);
        }
      } else if (this.warningActive) {
        this.warningActive = false;
        this.warningChannel.stop(150);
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

  return ContaminationAudioManager;
});
