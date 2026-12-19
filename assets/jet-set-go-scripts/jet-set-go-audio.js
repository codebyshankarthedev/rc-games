/**
 * Jet Set Go — Zero-Lag Web Audio Transitions, Ducking, Ambience & Preloaded SFX Manager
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
    if (typeof window !== 'undefined' && window.JetSetGoPreloader && typeof window.JetSetGoPreloader.resolveAssetUrl === 'function') {
      return window.JetSetGoPreloader.resolveAssetUrl(url);
    }
    if (typeof window !== 'undefined' && url && url.startsWith('assets/')) {
      return '../' + url.slice('assets/'.length);
    }
    return url;
  }

  class JetSetGoAudioManager {
    constructor() {
      this.isBrowser = typeof window !== 'undefined' && (typeof Audio !== 'undefined' || typeof window.AudioContext !== 'undefined' || typeof window.webkitAudioContext !== 'undefined');
      this.muted = false;
      this.unlocked = false;

      this.bgmMenuVolume = 0.24;
      this.bgmGameVolume = 1.0;
      this.ambienceTargetVolume = 0.15;
      this.lowAltTargetVolume = 0.78;

      this.bgmVolume = this.bgmMenuVolume;
      this.duckFactor = 1;
      this.duckTimer = 0;

      this.currentTrack = null;
      this.ambienceWanted = false;
      this.lowAltActive = false;
      this.lastDestinationAt = 0;

      this.fadeRafs = new Map();

      this.bgmTracks = {
        menu: 'assets/jet-set-go-assets/audio/game-bgm1.mp3',
        game: 'assets/jet-set-go-assets/audio/game-bgm1.mp3'
      };

      this.ambienceTrack = 'assets/jet-set-go-assets/audio/flight-ambience.mp3';
      this.lowAltitudeTrack = 'assets/jet-set-go-assets/audio/low-altitude.mp3';

      this.sfxTracks = {
        popup: 'assets/jet-set-go-assets/audio/question-answer-pop-up.mp3',
        correct: 'assets/jet-set-go-assets/audio/correct-answer.mp3',
        crash: 'assets/jet-set-go-assets/audio/mayday-mayday.mp3',
        destination: 'assets/jet-set-go-assets/audio/final-destination-reached.mp3',
        star: 'assets/jet-set-go-assets/audio/final-destination-reached.mp3'
      };

      this.sfxVolumes = {
        popup: 0.70,
        correct: 0.86,
        wrong: 0.78,
        timeout: 0.78,
        crash: 0.94,
        destination: 0.88,
        star: 0.88
      };

      this.sfxDuckDurations = {
        correct: 2300,
        wrong: 2000,
        timeout: 2200,
        crash: 3200,
        destination: 4600,
        star: 4600
      };

      this.sfxPool = {};
      const Preloader = typeof window !== 'undefined' ? window.JetSetGoPreloader : null;
      this.engine = (this.isBrowser && Preloader && Preloader.ZeroLagAudioEngine)
        ? new Preloader.ZeroLagAudioEngine({ muted: this.muted })
        : null;

      if (this.engine) {
        this.bgmChannel = this.engine.createLoopChannel({ volume: this.bgmMenuVolume });
        this.ambienceChannel = this.engine.createLoopChannel({ volume: this.ambienceTargetVolume });
        this.lowAltChannel = this.engine.createLoopChannel({ volume: this.lowAltTargetVolume });
        this.engine.onUnlock(() => {
          this.unlocked = true;
        });
      } else {
        this.bgmChannel = null;
        this.ambienceChannel = null;
        this.lowAltChannel = null;
      }
    }

    getAllUrls() {
      const urls = [
        ...Object.values(this.bgmTracks),
        ...Object.values(this.sfxTracks),
        this.ambienceTrack,
        this.lowAltitudeTrack
      ].filter(Boolean);
      return Array.from(new Set(urls.map(resolveAudioUrl)));
    }

    preload(onEach) {
      if (!this.isBrowser) return Promise.resolve([]);
      if (this.engine) {
        return this.engine.preloadUrls(this.getAllUrls(), onEach);
      }
      return Promise.resolve([]);
    }

    unlock() {
      if (this.engine) {
        this.engine.unlock();
      }
    }

    holdForTakeoff(fadeMs) {
      clearTimeout(this.duckTimer);
      this.duckFactor = 1;
      this.setLowAltitudeAlert(false);
      this.stopAmbience(fadeMs || 380);
      if (this.bgmChannel && this.currentTrack) {
        this.bgmChannel.fadeTo(0.0001, fadeMs || 380);
      }
    }

    cancelFade(audioEl) {
      if (!audioEl) return;
      const id = this.fadeRafs.get(audioEl);
      if (id) {
        cancelAnimationFrame(id);
        this.fadeRafs.delete(audioEl);
      }
    }

    fadeVolume(audioEl, toVol, durationMs, onDone) {
      if (!audioEl) {
        if (onDone) onDone();
        return;
      }
      this.cancelFade(audioEl);
      const target = Math.max(0, Math.min(1, toVol));
      if (!durationMs || durationMs <= 0) {
        try { audioEl.volume = target; } catch (e) {}
        if (onDone) onDone();
        return;
      }
      const from = typeof audioEl.volume === 'number' ? audioEl.volume : 0;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / durationMs);
        const eased = p * (2 - p);
        try {
          audioEl.volume = Math.max(0, Math.min(1, from + (target - from) * eased));
        } catch (e) {}
        if (p < 1) {
          this.fadeRafs.set(audioEl, requestAnimationFrame(step));
        } else {
          this.fadeRafs.delete(audioEl);
          if (onDone) onDone();
        }
      };
      this.fadeRafs.set(audioEl, requestAnimationFrame(step));
    }

    applyBedVolumes(fadeMs) {
      if (!this.engine) return;
      const targetBgm = this.muted ? 0 : this.bgmVolume * this.duckFactor;
      const targetAmb = (this.muted || !this.ambienceWanted) ? 0 : this.ambienceTargetVolume * this.duckFactor;
      if (this.bgmChannel && this.currentTrack) {
        this.bgmChannel.fadeTo(targetBgm, fadeMs);
      }
      if (this.ambienceChannel && this.ambienceWanted) {
        this.ambienceChannel.fadeTo(targetAmb, fadeMs);
      }
    }

    duckBedsForSfx(durationMs) {
      clearTimeout(this.duckTimer);
      this.duckFactor = 0.42;
      this.applyBedVolumes(220);
      this.duckTimer = setTimeout(() => {
        this.duckFactor = 1;
        this.applyBedVolumes(620);
      }, durationMs);
    }

    setMuted(muted) {
      this.muted = !!muted;
      clearTimeout(this.duckTimer);
      this.duckFactor = 1;
      if (this.engine) {
        this.engine.setMuted(this.muted, 90);
      }
      return this.muted;
    }

    setBgmVolume(vol, fadeMs) {
      clearTimeout(this.duckTimer);
      this.duckFactor = 1;
      const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
      this.bgmVolume = clamped;
      if (!this.isBrowser || !this.bgmChannel) return clamped;
      if (!this.muted && this.currentTrack) {
        this.bgmChannel.fadeTo(clamped, typeof fadeMs === 'number' ? fadeMs : 320);
      }
      return clamped;
    }

    playBgm(trackName, fadeInMs) {
      if (!this.isBrowser || !this.bgmChannel) return;
      const trackPath = this.bgmTracks[trackName];
      if (!trackPath) return;

      const fadeMs = typeof fadeInMs === 'number' ? fadeInMs : 520;
      this.bgmVolume = trackName === 'game' ? this.bgmGameVolume : this.bgmMenuVolume;
      this.currentTrack = trackName;
      this.bgmChannel.play(resolveAudioUrl(trackPath), this.bgmVolume * this.duckFactor, fadeMs);
    }

    fadeOutBgm(fadeMs) {
      clearTimeout(this.duckTimer);
      this.duckFactor = 1;
      this.setLowAltitudeAlert(false);
      this.stopAmbience(fadeMs || 420);
      this.currentTrack = null;
      if (this.bgmChannel) {
        this.bgmChannel.stop(fadeMs || 420);
      }
    }

    stopBgm() {
      this.fadeOutBgm(240);
    }

    playAmbience(fadeInMs) {
      this.ambienceWanted = true;
      if (!this.isBrowser || !this.ambienceChannel) return;
      const fadeMs = typeof fadeInMs === 'number' ? fadeInMs : 680;
      this.ambienceChannel.play(
        resolveAudioUrl(this.ambienceTrack),
        this.ambienceTargetVolume * this.duckFactor,
        fadeMs
      );
    }

    stopAmbience(fadeOutMs) {
      this.ambienceWanted = false;
      if (!this.ambienceChannel) return;
      this.ambienceChannel.stop(typeof fadeOutMs === 'number' ? fadeOutMs : 460);
    }

    setLowAltitudeAlert(active) {
      const next = !!active;
      if (next === this.lowAltActive) return;
      this.lowAltActive = next;
      if (!this.isBrowser || !this.lowAltChannel) return;
      if (next) {
        this.lowAltChannel.play(resolveAudioUrl(this.lowAltitudeTrack), this.lowAltTargetVolume, 320);
      } else {
        this.lowAltChannel.stop(90);
      }
    }

    // Distinct non-overlapping wrong/timeout cue so it never collides with low-altitude.mp3 beeps
    playWrongCue() {
      if (!this.isBrowser || this.muted || !this.engine) return;
      const ctx = this.engine.ensureContext();
      if (!ctx) return;
      try {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const now = ctx.currentTime;
        const dest = this.engine.masterGain || ctx.destination;

        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(98, now + 0.28);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(720, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + 0.28);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.32);
      } catch (_e) {}
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted || !this.engine) return;
      if (key === 'star' && Date.now() - this.lastDestinationAt < 3800) {
        return;
      }
      if (key === 'destination' || key === 'star') {
        this.lastDestinationAt = Date.now();
      }
      const duckMs = this.sfxDuckDurations[key];
      if (duckMs) {
        this.duckBedsForSfx(duckMs);
      }
      if (key === 'wrong' || key === 'timeout') {
        this.playWrongCue();
        return;
      }
      const track = this.sfxTracks[key];
      if (!track) return;
      this.engine.playSfx(resolveAudioUrl(track), {
        volume: this.sfxVolumes[key] || 0.78
      });
    }

    playExplosion() {
      if (!this.isBrowser || this.muted) return;
      const ctx = this.engine ? this.engine.ensureContext() : null;
      if (!ctx) return;
      try {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const now = ctx.currentTime;
        const dest = (this.engine && this.engine.masterGain) || ctx.destination;

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(105, now);
        osc.frequency.exponentialRampToValueAtTime(24, now + 0.72);
        const subGain = ctx.createGain();
        subGain.gain.setValueAtTime(0.42, now);
        subGain.gain.exponentialRampToValueAtTime(0.008, now + 0.8);
        osc.connect(subGain);
        subGain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.82);

        const dur = 1.5;
        const sampleLen = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, sampleLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          const t = i / ctx.sampleRate;
          const attack = Math.min(1, t / 0.02);
          const env = attack * (0.7 * Math.exp(-t / 0.35) + 0.3 * Math.exp(-t / 0.85));
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(75, now + dur);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.36, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + dur);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        noise.start(now);
      } catch (e) {}
    }
  }

  return JetSetGoAudioManager;
});
