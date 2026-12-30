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
        normalHit1: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-1.mp3',
        normalHit2: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-2.mp3',
        normalHit3: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-3.mp3',
        normalHit4: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-4.mp3',
        normalHit5: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-5.mp3',
        normalHit6: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-6.mp3',
        normalHit7: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-7.mp3',
        normalHit8: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-8.mp3',
        normalHit9: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-9.mp3',
        normalHit10: 'assets/contamination-the-final-war-assets/audio/normal-germ-hit-10.mp3',
        hitSuper: 'assets/contamination-the-final-war-assets/audio/get-hit-super.mp3',
        superDude1: 'assets/contamination-the-final-war-assets/audio/super-dude-hit-1.mp3',
        superDude2: 'assets/contamination-the-final-war-assets/audio/super-dude-hit-2.mp3',
        superDude3: 'assets/contamination-the-final-war-assets/audio/super-dude-hit-3.mp3',
        superDude4: 'assets/contamination-the-final-war-assets/audio/super-dude-hit-4.mp3',
        superDude5: 'assets/contamination-the-final-war-assets/audio/super-dude-hit-5.mp3',
        superMike1: 'assets/contamination-the-final-war-assets/audio/super-mike-hit-1.mp3',
        superMike2: 'assets/contamination-the-final-war-assets/audio/super-mike-hit-2.mp3',
        superMike3: 'assets/contamination-the-final-war-assets/audio/super-mike-hit-3.mp3',
        superMike4: 'assets/contamination-the-final-war-assets/audio/super-mike-hit-4.mp3',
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
        hit: 0.50,
        normalHit1: 0.68,
        normalHit2: 0.68,
        normalHit3: 0.68,
        normalHit4: 0.68,
        normalHit5: 0.68,
        normalHit6: 0.68,
        normalHit7: 0.68,
        normalHit8: 0.68,
        normalHit9: 0.68,
        normalHit10: 0.68,
        hitSuper: 0.76,
        superDude1: 0.88,
        superDude2: 0.88,
        superDude3: 0.88,
        superDude4: 0.88,
        superDude5: 0.88,
        superMike1: 0.88,
        superMike2: 0.88,
        superMike3: 0.88,
        superMike4: 0.88,
        splat: 0.80,
        empty: 0.65,
        reload: 0.82,
        correct: 0.85,
        wrong: 1.0,
        warning: 0.58,
        smash: 0.86,
        gunDestroyed: 0.82,
        gameover: 0.88,
        victory: 0.90
      };

      // Dedicated signature hit sound for each of the 10 normal germs (with legacy aliases)
      this.normalHitVoiceMap = {
        normalGerm1: 'normalHit1',
        flask: 'normalHit1',
        normalGerm2: 'normalHit2',
        normalGerm3: 'normalHit3',
        microbeBlue: 'normalHit3',
        normalGerm4: 'normalHit4',
        normalGerm5: 'normalHit5',
        normalGerm6: 'normalHit6',
        hazmat: 'normalHit6',
        normalGerm7: 'normalHit7',
        normalGerm8: 'normalHit8',
        normalGerm9: 'normalHit9',
        normalGerm10: 'normalHit10'
      };

      // Per-hit voice progressions across all 5 super germ characters (4 hits each)
      this.superHitVoiceMap = {
        pinkSpiky: ['superDude1', 'superDude2', 'superDude3', 'superDude4'],
        yellowTickler: ['superDude2', 'superDude3', 'superDude4', 'superDude5'],
        purpleTentacle: ['superDude5', 'superDude1', 'superDude3', 'superDude2'],
        blueSlime: ['superMike1', 'superMike2', 'superMike3', 'superMike4'],
        orangeNacheee: ['superMike3', 'superMike1', 'superMike4', 'superMike2']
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
        this.heartbeatDucking = false;
        this._heartbeatDuckTimer = 0;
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
        this.heartbeatDucking = false;
        this._heartbeatDuckTimer = 0;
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
          this.heartbeatChannel.play(resolveAudioUrl(this.sfxTracks.heartbeat), this.heartbeatDucking ? 0 : 0.86, 280);
        } else if (!this.heartbeatDucking) {
          this.heartbeatChannel.fadeTo(0.86, 220);
        }
      } else {
        clearTimeout(this._heartbeatDuckTimer);
        this._heartbeatDuckTimer = 0;
        this.heartbeatDucking = false;
        if (this.heartbeatActive) {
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
    }

    duckHeartbeat(durationMs) {
      if (!this.isBrowser || !this.heartbeatChannel) return;
      clearTimeout(this._heartbeatDuckTimer);
      this._heartbeatDuckTimer = 0;
      if (!this.heartbeatActive || this.muted) return;
      this.heartbeatDucking = true;
      this.heartbeatChannel.fadeTo(0, 45);
      const waitMs = Math.max(400, Number(durationMs) || 1150);
      this._heartbeatDuckTimer = setTimeout(() => {
        this._heartbeatDuckTimer = 0;
        this.heartbeatDucking = false;
        if (this.heartbeatActive && !this.muted && this.heartbeatChannel) {
          this.heartbeatChannel.fadeTo(0.86, 240);
        }
      }, waitMs);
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

    _playAmplifiedBuffer(rawUrl, boostGain) {
      if (!this.isBrowser || this.muted || !this.engine) return false;
      const ctx = this.engine.ensureContext ? this.engine.ensureContext() : null;
      if (!ctx || !this.engine.decodedBuffers) return false;
      const resolved = resolveAudioUrl(rawUrl);
      let key = resolved;
      try { key = new URL(resolved, window.location.href).href; } catch (_e) {}
      const buf = this.engine.decodedBuffers.get(key) || this.engine.decodedBuffers.get(resolved);
      if (!buf) return false;
      try {
        if (ctx.state !== 'running' && typeof ctx.resume === 'function') {
          ctx.resume().catch(() => {});
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(Math.max(1.0, Math.min(3.5, boostGain || 2.6)), now);

        // DynamicsCompressor acts as a clean limiter so amplified sound stays punchy without harsh clipping
        const comp = typeof ctx.createDynamicsCompressor === 'function' ? ctx.createDynamicsCompressor() : null;
        if (comp) {
          comp.threshold.setValueAtTime(-8, now);
          comp.knee.setValueAtTime(6, now);
          comp.ratio.setValueAtTime(8, now);
          comp.attack.setValueAtTime(0.002, now);
          comp.release.setValueAtTime(0.08, now);
          src.connect(gain);
          gain.connect(comp);
          comp.connect(this.engine.masterGain || ctx.destination);
        } else {
          src.connect(gain);
          gain.connect(this.engine.masterGain || ctx.destination);
        }
        src.start(now);
        src.onended = () => {
          try { src.disconnect(); gain.disconnect(); if (comp) comp.disconnect(); } catch (_e) {}
        };
        return true;
      } catch (_e) {
        return false;
      }
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted || !this.engine) return;
      const raw = this.sfxTracks[key];
      if (!raw) return;
      if (key === 'wrong') {
        // Mute heartbeat cleanly for ~1.15s while wrong-answer SFX plays so audio cuts through clearly
        this.duckHeartbeat(1150);
        if (this._playAmplifiedBuffer(raw, 2.6)) {
          return;
        }
      }
      if (key === 'hit') {
        // Slight pitch randomization keeps rapid normal-germ pops pleasant and non-repetitive
        const ctx = this.engine.ensureContext ? this.engine.ensureContext() : null;
        const resolved = resolveAudioUrl(raw);
        let bufKey = resolved;
        try { bufKey = new URL(resolved, window.location.href).href; } catch (_e) {}
        const buf = (ctx && this.engine.decodedBuffers)
          ? (this.engine.decodedBuffers.get(bufKey) || this.engine.decodedBuffers.get(resolved))
          : null;
        if (ctx && buf) {
          try {
            if (ctx.state !== 'running' && typeof ctx.resume === 'function') ctx.resume().catch(() => {});
            const src = ctx.createBufferSource();
            src.buffer = buf;
            src.playbackRate.value = 0.90 + Math.random() * 0.22;
            const gain = ctx.createGain();
            gain.gain.value = this.sfxVolumes.hit;
            src.connect(gain);
            gain.connect(this.engine.masterGain || ctx.destination);
            src.start(ctx.currentTime);
            src.onended = () => { try { src.disconnect(); gain.disconnect(); } catch (_e) {} };
            return;
          } catch (_e) {}
        }
      }
      this.engine.playSfx(resolveAudioUrl(raw), {
        volume: this.sfxVolumes[key] || 0.72
      });
    }

    playNormalHit(typeKey) {
      if (!this.isBrowser || this.muted || !this.engine) return;
      const key = this.normalHitVoiceMap[typeKey] || 'hit';
      this.playSfx(key);
    }

    playSuperHit(typeKey, hitCount) {
      if (!this.isBrowser || this.muted || !this.engine) return;
      const seq = this.superHitVoiceMap[typeKey] || this.superHitVoiceMap.pinkSpiky;
      const idx = Math.max(0, (Number(hitCount) || 1) - 1) % seq.length;
      this.playSfx(seq[idx] || 'hitSuper');
    }
  }

  return ContaminationAudioManager;
});
