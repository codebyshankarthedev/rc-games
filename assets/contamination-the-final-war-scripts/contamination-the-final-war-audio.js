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

      this.bgmMenuVolume = 0.30;
      this.bgmBattleVolume = 0.32;
      this.battleTrackIndex = 0;

      this.bgmTracks = {
        menu: 'assets/contamination-the-final-war-assets/audio/menu-bgm.mp3',
        battle: 'assets/contamination-the-final-war-assets/audio/game-bgm-1.mp3',
        battleAlt: 'assets/contamination-the-final-war-assets/audio/game-bgm-2.mp3'
      };

      this.sfxTracks = {
        click: 'assets/contamination-the-final-war-assets/audio/sfx-click.wav',
        shoot: 'assets/contamination-the-final-war-assets/audio/bullet.mp3',
        hit: 'assets/contamination-the-final-war-assets/audio/get-hit.mp3',
        hitSuper: 'assets/contamination-the-final-war-assets/audio/get-hit-super.mp3',
        splat: 'assets/contamination-the-final-war-assets/audio/death-sfx.mp3',
        empty: 'assets/contamination-the-final-war-assets/audio/sfx-empty.wav',
        reload: 'assets/contamination-the-final-war-assets/audio/bullets-reload.mp3',
        correct: 'assets/contamination-the-final-war-assets/audio/correct-answer.mp3',
        wrong: 'assets/contamination-the-final-war-assets/audio/wrong-answer.mp3',
        warning: 'assets/contamination-the-final-war-assets/audio/alert-siren.mp3',
        heartbeat: 'assets/contamination-the-final-war-assets/audio/heartbeat.mp3',
        smash: 'assets/contamination-the-final-war-assets/audio/smashed-by-germ.mp3',
        gunDestroyed: 'assets/contamination-the-final-war-assets/audio/gun-destroyed.mp3',
        gameover: 'assets/contamination-the-final-war-assets/audio/level-failed.mp3',
        victory: 'assets/contamination-the-final-war-assets/audio/star-earned.mp3'
      };

      this.sfxVolumes = {
        click: 0.55,
        shoot: 0.72,
        hit: 0.68,
        hitSuper: 0.76,
        splat: 0.80,
        empty: 0.65,
        reload: 0.82,
        correct: 0.85,
        wrong: 0.82,
        warning: 0.58,
        smash: 0.86,
        gunDestroyed: 0.82,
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
        this.heartbeatChannel = this.engine.createLoopChannel({ volume: 0.86 });
        this.warningActive = false;
        this.heartbeatActive = false;
        this.currentBgmVolume = this.bgmMenuVolume;
        this.currentWarningVolume = 0;
        this.engine.onUnlock(() => {
          this.unlocked = true;
        });
      } else {
        this.bgmChannel = null;
        this.warningChannel = null;
        this.heartbeatChannel = null;
        this.warningActive = false;
        this.heartbeatActive = false;
        this.currentBgmVolume = this.bgmMenuVolume;
        this.currentWarningVolume = 0;
      }
    }

    unlock() {
      if (this.engine) this.engine.unlock();
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.muted) this.setHeartbeat(false);
      if (this.engine) {
        this.engine.setMuted(this.muted, 90);
      }
      return this.muted;
    }

    playBgm(trackName, fadeInMs) {
      if (!this.isBrowser || !this.bgmChannel) return;
      let resolvedName = trackName || 'menu';
      if (resolvedName === 'battle') {
        resolvedName = (this.battleTrackIndex % 2 === 1) ? 'battleAlt' : 'battle';
        this.battleTrackIndex += 1;
      }
      const track = this.bgmTracks[resolvedName] || this.bgmTracks.menu;
      const vol = (trackName === 'battle') ? this.bgmBattleVolume : this.bgmMenuVolume;
      this.currentTrack = resolvedName;
      this.currentBgmVolume = vol;
      const effectiveVol = this.heartbeatActive ? 0 : vol;
      this.bgmChannel.play(resolveAudioUrl(track), effectiveVol, typeof fadeInMs === 'number' ? fadeInMs : 420);
    }

    stopBgm(fadeOutMs) {
      this.currentTrack = null;
      this.currentBgmVolume = 0;
      this.currentWarningVolume = 0;
      if (this.bgmChannel) {
        this.bgmChannel.stop(typeof fadeOutMs === 'number' ? fadeOutMs : 320);
      }
      this.setDangerWarning(false);
      this.setHeartbeat(false);
    }

    setHeartbeat(active) {
      if (!this.isBrowser || !this.heartbeatChannel) return;
      const shouldPlay = !!(active && !this.muted);
      if (shouldPlay) {
        if (!this.heartbeatActive) {
          this.heartbeatActive = true;
          // Smoothly silence all other background loops so heartbeat takes clean sonic foreground
          if (this.bgmChannel && this.currentTrack) {
            this.bgmChannel.fadeTo(0, 280);
          }
          if (this.warningChannel && this.warningActive) {
            this.warningChannel.fadeTo(0, 240);
          }
          this.heartbeatChannel.play(resolveAudioUrl(this.sfxTracks.heartbeat), 0.86, 280);
        }
      } else if (this.heartbeatActive) {
        this.heartbeatActive = false;
        this.heartbeatChannel.stop(320);
        // Smoothly crossfade background loops back in without hard jump
        if (this.bgmChannel && this.currentTrack && !this.muted) {
          this.bgmChannel.fadeTo(this.currentBgmVolume || this.bgmBattleVolume, 380);
        }
        if (this.warningChannel && this.warningActive && this.currentWarningVolume > 0 && !this.muted) {
          this.warningChannel.fadeTo(this.currentWarningVolume, 320);
        }
      }
    }

    setDangerWarning(active, intensity) {
      if (!this.isBrowser || !this.warningChannel) return;
      const shouldPlay = !!active;
      const vol = 0.30 + Math.max(0, Math.min(1, Number(intensity) || 0)) * 0.34;
      this.currentWarningVolume = shouldPlay ? vol : 0;
      const effectiveVol = this.heartbeatActive ? 0 : vol;
      if (shouldPlay) {
        const trackUrl = resolveAudioUrl(this.sfxTracks.warning);
        if (!this.warningActive) {
          this.warningActive = true;
          this.warningChannel.play(trackUrl, effectiveVol, 180);
        } else {
          this.warningChannel.fadeTo(effectiveVol, 180);
        }
      } else if (this.warningActive) {
        this.warningActive = false;
        this.warningChannel.stop(220);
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
