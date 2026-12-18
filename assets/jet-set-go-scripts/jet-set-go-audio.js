/**
 * Jet Set Go — Pooled Audio, Flight Ambience & Low-Altitude Alert Manager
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
      this.bgmMenuVolume = 0.24;
      this.bgmGameVolume = 0.16;
      this.bgmVolume = this.bgmMenuVolume;
      this.ambienceVolume = 0.15;
      this.lowAltVolume = 0.34;
      this.suspenseVolume = 0.56;
      this.sfxVolume = 0.78;
      this.ambienceWanted = false;
      this.lowAltActive = false;
      this.lastDestinationAt = 0;

      this.bgmTracks = {
        menu: 'assets/jet-set-go-assets/audio/game-bgm1.mp3',
        game: 'assets/jet-set-go-assets/audio/game-bgm1.mp3'
      };

      this.ambienceTrack = 'assets/jet-set-go-assets/audio/flight-ambience.mp3';
      this.lowAltitudeTrack = 'assets/jet-set-go-assets/audio/low-altitude.mp3';
      this.suspenseTrack = 'assets/jet-set-go-assets/audio/low-altitude.mp3';

      this.sfxTracks = {
        popup: 'assets/jet-set-go-assets/audio/question-answer-pop-up.mp3',
        correct: 'assets/jet-set-go-assets/audio/correct-answer.mp3',
        wrong: 'assets/jet-set-go-assets/audio/low-altitude-hit.mp3',
        timeout: 'assets/jet-set-go-assets/audio/low-altitude-hit.mp3',
        crash: 'assets/jet-set-go-assets/audio/mayday-mayday.mp3',
        destination: 'assets/jet-set-go-assets/audio/final-destination-reached.mp3',
        star: 'assets/jet-set-go-assets/audio/final-destination-reached.mp3'
      };

      this.sfxVolumes = {
        popup: 0.72,
        correct: 0.84,
        wrong: 0.78,
        timeout: 0.78,
        crash: 0.92,
        destination: 0.88,
        star: 0.88
      };

      this.ambienceAudio = null;
      this.lowAltitudeAudio = null;
      this.suspenseAudio = null;
      this.fadeRafs = new Map();
      this.sfxPool = {};
      if (this.isBrowser) {
        this.initPools();
        this.setupGestureUnlock();
      }
    }

    cancelFade(audioEl) {
      if (!audioEl || !this.fadeRafs) return;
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
      if (!durationMs || durationMs <= 0 || this.muted) {
        try { audioEl.volume = this.muted ? 0 : target; } catch (e) {}
        if (onDone) onDone();
        return;
      }
      const from = typeof audioEl.volume === 'number' ? audioEl.volume : 0;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / durationMs);
        const eased = p * (2 - p);
        try {
          audioEl.volume = this.muted ? 0 : (from + (target - from) * eased);
        } catch (e) {}
        if (p < 1 && !this.muted) {
          this.fadeRafs.set(audioEl, requestAnimationFrame(step));
        } else {
          this.fadeRafs.delete(audioEl);
          if (onDone) onDone();
        }
      };
      this.fadeRafs.set(audioEl, requestAnimationFrame(step));
    }

    initPools() {
      Object.keys(this.sfxTracks).forEach((key) => {
        const url = resolveAudioUrl(this.sfxTracks[key]);
        this.sfxPool[key] = [];
        const poolSize = key === 'destination' || key === 'star' || key === 'crash' ? 1 : 3;
        for (let i = 0; i < poolSize; i++) {
          try {
            const a = new Audio(url);
            a.preload = 'auto';
            this.sfxPool[key].push(a);
          } catch (e) {}
        }
      });
      try {
        const amb = new Audio(resolveAudioUrl(this.ambienceTrack));
        amb.preload = 'auto';
        amb.loop = true;
        this.ambienceAudio = amb;
      } catch (e) {}
      try {
        const low = new Audio(resolveAudioUrl(this.lowAltitudeTrack));
        low.preload = 'auto';
        low.loop = true;
        this.lowAltitudeAudio = low;
      } catch (e) {}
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
        if (this.ambienceWanted && this.ambienceAudio && !this.muted && this.ambienceAudio.paused) {
          this.ambienceAudio.volume = this.ambienceVolume;
          this.ambienceAudio.play().catch(() => {});
        }
        if (this.lowAltActive && this.lowAltitudeAudio && !this.muted && this.lowAltitudeAudio.paused) {
          this.lowAltitudeAudio.volume = this.lowAltVolume;
          this.lowAltitudeAudio.play().catch(() => {});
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
        this.cancelFade(this.currentBgm);
        this.currentBgm.volume = this.muted ? 0 : this.bgmVolume;
      }
      if (this.ambienceAudio) {
        this.cancelFade(this.ambienceAudio);
        this.ambienceAudio.volume = this.muted ? 0 : (this.ambienceWanted ? this.ambienceVolume : 0);
      }
      if (this.lowAltitudeAudio) {
        this.lowAltitudeAudio.volume = this.muted ? 0 : (this.lowAltActive ? this.lowAltVolume : 0);
      }
      if (this.suspenseAudio) {
        this.suspenseAudio.volume = this.muted ? 0 : this.suspenseVolume;
      }
      Object.keys(this.sfxPool).forEach((key) => {
        (this.sfxPool[key] || []).forEach((a) => {
          if (this.muted) {
            try { a.pause(); a.currentTime = 0; } catch (e) {}
          }
        });
      });
      return this.muted;
    }

    playBgm(trackName, fadeInMs) {
      if (!this.isBrowser) return;
      const trackPath = this.bgmTracks[trackName];
      if (!trackPath) return;
      this.bgmVolume = trackName === 'game' ? this.bgmGameVolume : this.bgmMenuVolume;

      if (this.currentBgm && this.currentTrack) {
        const prevPath = this.bgmTracks[this.currentTrack];
        if (prevPath === trackPath) {
          this.currentTrack = trackName;
          if (fadeInMs > 0 && !this.muted && this.currentBgm.paused) {
            this.currentBgm.volume = 0;
            this.currentBgm.play().catch(() => {});
            this.fadeVolume(this.currentBgm, this.bgmVolume, fadeInMs);
          } else {
            this.fadeVolume(this.currentBgm, this.bgmVolume, fadeInMs || 0);
            if (!this.muted && this.currentBgm.paused) {
              this.currentBgm.play().catch(() => {});
            }
          }
          return;
        }
      }

      this.stopBgm();
      this.currentTrack = trackName;
      try {
        const bgm = new Audio(resolveAudioUrl(trackPath));
        bgm.loop = true;
        bgm.volume = (this.muted || fadeInMs > 0) ? 0 : this.bgmVolume;
        this.currentBgm = bgm;
        if (!this.muted) {
          bgm.play().catch(() => {});
          if (fadeInMs > 0) {
            this.fadeVolume(bgm, this.bgmVolume, fadeInMs);
          }
        }
      } catch (e) {}
    }

    fadeOutBgm(fadeMs) {
      this.stopSuspense();
      this.setLowAltitudeAlert(false);
      this.stopAmbience();
      const bgm = this.currentBgm;
      if (!bgm) return;
      this.currentBgm = null;
      this.currentTrack = null;
      this.fadeVolume(bgm, 0, fadeMs || 380, () => {
        try { bgm.pause(); bgm.currentTime = 0; } catch (e) {}
      });
    }

    stopBgm() {
      this.stopSuspense();
      this.setLowAltitudeAlert(false);
      this.stopAmbience();
      if (this.currentBgm) {
        this.cancelFade(this.currentBgm);
        try {
          this.currentBgm.pause();
          this.currentBgm.currentTime = 0;
        } catch (e) {}
        this.currentBgm = null;
        this.currentTrack = null;
      }
    }

    playAmbience(fadeInMs) {
      this.ambienceWanted = true;
      if (!this.isBrowser || !this.ambienceAudio) return;
      try {
        if (fadeInMs > 0 && !this.muted) {
          this.ambienceAudio.volume = this.ambienceAudio.paused ? 0 : this.ambienceAudio.volume;
          if (this.ambienceAudio.paused) this.ambienceAudio.play().catch(() => {});
          this.fadeVolume(this.ambienceAudio, this.ambienceVolume, fadeInMs);
        } else {
          this.cancelFade(this.ambienceAudio);
          this.ambienceAudio.volume = this.muted ? 0 : this.ambienceVolume;
          if (!this.muted && this.ambienceAudio.paused) {
            this.ambienceAudio.play().catch(() => {});
          }
        }
      } catch (e) {}
    }

    stopAmbience() {
      this.ambienceWanted = false;
      if (!this.ambienceAudio) return;
      this.cancelFade(this.ambienceAudio);
      try {
        this.ambienceAudio.pause();
        this.ambienceAudio.currentTime = 0;
      } catch (e) {}
    }

    setLowAltitudeAlert(active) {
      const next = !!active;
      if (next === this.lowAltActive) return;
      this.lowAltActive = next;
      if (!this.isBrowser || !this.lowAltitudeAudio) return;
      if (next) {
        try {
          this.lowAltitudeAudio.currentTime = 0;
          this.lowAltitudeAudio.volume = this.muted ? 0 : this.lowAltVolume;
          if (!this.muted) {
            this.lowAltitudeAudio.play().catch(() => {});
          }
        } catch (e) {}
      } else {
        try {
          this.lowAltitudeAudio.pause();
          this.lowAltitudeAudio.currentTime = 0;
        } catch (e) {}
      }
    }

    playSuspense(volOverride) {
      if (!this.isBrowser || !this.suspenseAudio) return;
      this.setLowAltitudeAlert(false);
      const targetVol = typeof volOverride === 'number' ? Math.min(0.65, volOverride) : this.suspenseVolume;
      if (this.currentBgm && !this.muted) {
        this.currentBgm.volume = 0.07;
      }
      if (this.ambienceAudio && !this.muted) {
        this.ambienceAudio.volume = 0.07;
      }
      try {
        this.suspenseAudio.currentTime = 0;
        this.suspenseAudio.volume = this.muted ? 0 : targetVol;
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
      if (this.ambienceAudio && this.ambienceWanted) {
        this.ambienceAudio.volume = this.muted ? 0 : this.ambienceVolume;
      }
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted) return;
      if (key === 'star' && Date.now() - this.lastDestinationAt < 3800) {
        // Keep final-destination-reached.mp3 playing smoothly into Star Earned screen
        return;
      }
      if (key === 'destination' || key === 'star') {
        this.lastDestinationAt = Date.now();
      }
      const pool = this.sfxPool[key];
      if (!pool || pool.length === 0) return;
      let chosen = pool.find((a) => a.paused || a.ended);
      if (!chosen) chosen = pool[0];
      try {
        chosen.currentTime = 0;
        chosen.volume = this.sfxVolumes[key] || this.sfxVolume;
        chosen.play().catch(() => {});
      } catch (e) {}
    }

    playCountdownTick(stepNum) {
      if (stepNum === 0) {
        this.playSfx('popup');
      }
    }

    playExplosion() {
      if (!this.isBrowser || this.muted) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        if (!this.ctx) this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        const now = this.ctx.currentTime;

        // Subtle low-end ground thump layered underneath mayday-mayday.mp3
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(105, now);
        osc.frequency.exponentialRampToValueAtTime(24, now + 0.72);
        const subGain = this.ctx.createGain();
        subGain.gain.setValueAtTime(0.42, now);
        subGain.gain.exponentialRampToValueAtTime(0.008, now + 0.8);
        osc.connect(subGain);
        subGain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.82);

        const dur = 1.5;
        const sampleLen = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, sampleLen, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          const t = i / this.ctx.sampleRate;
          const attack = Math.min(1, t / 0.02);
          const env = attack * (0.7 * Math.exp(-t / 0.35) + 0.3 * Math.exp(-t / 0.85));
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(75, now + dur);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.36, now);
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
