/**
 * Jet Set Go — Smooth Audio Transitions, Ducking, Ambience & Pooled SFX Manager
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

      this.bgmMenuVolume = 0.24;
      this.bgmGameVolume = 0.16;
      this.ambienceTargetVolume = 0.15;
      this.lowAltTargetVolume = 0.30;

      this.bgmVolume = this.bgmMenuVolume;
      this.duckFactor = 1;
      this.duckTimer = 0;

      this.currentBgm = null;
      this.currentTrack = null;
      this.ambienceWanted = false;
      this.lowAltActive = false;
      this.lastDestinationAt = 0;

      this.ambienceToken = 0;
      this.lowAltToken = 0;
      this.bgmToken = 0;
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
        wrong: 'assets/jet-set-go-assets/audio/low-altitude-hit.mp3',
        timeout: 'assets/jet-set-go-assets/audio/low-altitude-hit.mp3',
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

      this.ambienceAudio = null;
      this.lowAltitudeAudio = null;
      this.sfxPool = {};

      if (this.isBrowser) {
        this.initPools();
        this.setupGestureUnlock();
      }
    }

    initPools() {
      Object.keys(this.sfxTracks).forEach((key) => {
        const url = resolveAudioUrl(this.sfxTracks[key]);
        const poolSize = (key === 'destination' || key === 'star' || key === 'crash') ? 1 : 3;
        this.sfxPool[key] = [];
        for (let i = 0; i < poolSize; i++) {
          try {
            const a = new Audio(url);
            a.preload = 'auto';
            this.sfxPool[key].push(a);
          } catch (e) {}
        }
      });

      this.ambienceAudio = this.createLoopAudio(this.ambienceTrack);
      this.lowAltitudeAudio = this.createLoopAudio(this.lowAltitudeTrack);
    }

    createLoopAudio(relPath) {
      try {
        const audio = new Audio(resolveAudioUrl(relPath));
        audio.preload = 'auto';
        audio.loop = true;
        audio.volume = 0;
        return audio;
      } catch (e) {
        return null;
      }
    }

    setupGestureUnlock() {
      const unlock = () => {
        if (this.unlocked) return;
        this.unlocked = true;
        if (!this.muted) {
          if (this.currentBgm && this.currentBgm.paused) {
            this.currentBgm.play().catch(() => {});
            this.fadeVolume(this.currentBgm, this.bgmVolume * this.duckFactor, 450);
          }
          if (this.ambienceWanted && this.ambienceAudio && this.ambienceAudio.paused) {
            this.ambienceAudio.play().catch(() => {});
            this.fadeVolume(this.ambienceAudio, this.ambienceTargetVolume * this.duckFactor, 650);
          }
          if (this.lowAltActive && this.lowAltitudeAudio && this.lowAltitudeAudio.paused) {
            this.lowAltitudeAudio.play().catch(() => {});
            this.fadeVolume(this.lowAltitudeAudio, this.lowAltTargetVolume, 320);
          }
        }
        ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
          window.removeEventListener(evt, unlock, { capture: true });
        });
      };
      ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
        window.addEventListener(evt, unlock, { capture: true, once: true });
      });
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
      const targetBgm = this.muted ? 0 : this.bgmVolume * this.duckFactor;
      const targetAmb = (this.muted || !this.ambienceWanted) ? 0 : this.ambienceTargetVolume * this.duckFactor;
      if (this.currentBgm) {
        this.fadeVolume(this.currentBgm, targetBgm, fadeMs);
      }
      if (this.ambienceAudio && this.ambienceWanted) {
        this.fadeVolume(this.ambienceAudio, targetAmb, fadeMs);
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
      if (this.muted) {
        this.fadeVolume(this.currentBgm, 0, 90);
        this.fadeVolume(this.ambienceAudio, 0, 90);
        this.fadeVolume(this.lowAltitudeAudio, 0, 90);
        Object.keys(this.sfxPool).forEach((key) => {
          (this.sfxPool[key] || []).forEach((a) => {
            this.fadeVolume(a, 0, 80, () => {
              try { a.pause(); a.currentTime = 0; } catch (e) {}
            });
          });
        });
      } else {
        if (this.currentBgm && this.currentBgm.paused) {
          this.currentBgm.play().catch(() => {});
        }
        if (this.ambienceWanted && this.ambienceAudio && this.ambienceAudio.paused) {
          this.ambienceAudio.play().catch(() => {});
        }
        if (this.lowAltActive && this.lowAltitudeAudio) {
          if (this.lowAltitudeAudio.paused) this.lowAltitudeAudio.play().catch(() => {});
          this.fadeVolume(this.lowAltitudeAudio, this.lowAltTargetVolume, 320);
        }
        this.applyBedVolumes(360);
      }
      return this.muted;
    }

    playBgm(trackName, fadeInMs) {
      if (!this.isBrowser) return;
      const trackPath = this.bgmTracks[trackName];
      if (!trackPath) return;

      const fadeMs = typeof fadeInMs === 'number' ? fadeInMs : 520;
      this.bgmVolume = trackName === 'game' ? this.bgmGameVolume : this.bgmMenuVolume;

      if (this.currentBgm && this.currentTrack) {
        const prevPath = this.bgmTracks[this.currentTrack];
        if (prevPath === trackPath) {
          this.bgmToken += 1;
          this.currentTrack = trackName;
          if (!this.muted) {
            if (this.currentBgm.paused) this.currentBgm.play().catch(() => {});
            this.fadeVolume(this.currentBgm, this.bgmVolume * this.duckFactor, fadeMs);
          }
          return;
        }
      }

      this.fadeOutBgm(320);
      const token = ++this.bgmToken;
      this.currentTrack = trackName;
      try {
        const bgm = new Audio(resolveAudioUrl(trackPath));
        bgm.loop = true;
        bgm.volume = 0;
        this.currentBgm = bgm;
        if (!this.muted) {
          bgm.play().catch(() => {});
          if (token === this.bgmToken) {
            this.fadeVolume(bgm, this.bgmVolume * this.duckFactor, fadeMs);
          }
        }
      } catch (e) {}
    }

    fadeOutBgm(fadeMs) {
      this.bgmToken += 1;
      clearTimeout(this.duckTimer);
      this.duckFactor = 1;
      this.setLowAltitudeAlert(false);
      this.stopAmbience(fadeMs || 420);
      const bgm = this.currentBgm;
      if (!bgm) return;
      this.currentBgm = null;
      this.currentTrack = null;
      this.fadeVolume(bgm, 0, fadeMs || 420, () => {
        try { bgm.pause(); bgm.currentTime = 0; } catch (e) {}
      });
    }

    stopBgm() {
      this.fadeOutBgm(240);
    }

    playAmbience(fadeInMs) {
      this.ambienceWanted = true;
      if (!this.isBrowser || !this.ambienceAudio) return;
      const token = ++this.ambienceToken;
      const fadeMs = typeof fadeInMs === 'number' ? fadeInMs : 680;
      try {
        if (!this.muted) {
          if (this.ambienceAudio.paused) {
            this.ambienceAudio.volume = 0;
            this.ambienceAudio.play().catch(() => {});
          }
          if (token === this.ambienceToken) {
            this.fadeVolume(this.ambienceAudio, this.ambienceTargetVolume * this.duckFactor, fadeMs);
          }
        }
      } catch (e) {}
    }

    stopAmbience(fadeOutMs) {
      this.ambienceWanted = false;
      if (!this.ambienceAudio) return;
      const token = ++this.ambienceToken;
      const fadeMs = typeof fadeOutMs === 'number' ? fadeOutMs : 460;
      if (this.ambienceAudio.paused) {
        this.cancelFade(this.ambienceAudio);
        this.ambienceAudio.volume = 0;
        return;
      }
      this.fadeVolume(this.ambienceAudio, 0, fadeMs, () => {
        if (token !== this.ambienceToken || this.ambienceWanted) return;
        try {
          this.ambienceAudio.pause();
          this.ambienceAudio.currentTime = 0;
        } catch (e) {}
      });
    }

    setLowAltitudeAlert(active) {
      const next = !!active;
      if (next === this.lowAltActive) return;
      this.lowAltActive = next;
      if (!this.isBrowser || !this.lowAltitudeAudio) return;
      const token = ++this.lowAltToken;

      if (next) {
        try {
          if (this.lowAltitudeAudio.paused) {
            this.lowAltitudeAudio.currentTime = 0;
            this.lowAltitudeAudio.volume = 0;
            if (!this.muted) this.lowAltitudeAudio.play().catch(() => {});
          }
          if (!this.muted && token === this.lowAltToken) {
            this.fadeVolume(this.lowAltitudeAudio, this.lowAltTargetVolume, 320);
          }
        } catch (e) {}
      } else {
        if (this.lowAltitudeAudio.paused) {
          this.cancelFade(this.lowAltitudeAudio);
          this.lowAltitudeAudio.volume = 0;
          return;
        }
        this.fadeVolume(this.lowAltitudeAudio, 0, 280, () => {
          if (token !== this.lowAltToken || this.lowAltActive) return;
          try {
            this.lowAltitudeAudio.pause();
            this.lowAltitudeAudio.currentTime = 0;
          } catch (e) {}
        });
      }
    }

    playSfx(key) {
      if (!this.isBrowser || this.muted) return;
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
      const pool = this.sfxPool[key];
      if (!pool || pool.length === 0) return;
      let chosen = pool.find((a) => a.paused || a.ended);
      if (!chosen) chosen = pool[0];
      try {
        this.cancelFade(chosen);
        chosen.currentTime = 0;
        chosen.volume = this.sfxVolumes[key] || 0.78;
        chosen.play().catch(() => {});
      } catch (e) {}
    }

    playExplosion() {
      if (!this.isBrowser || this.muted) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        if (!this.ctx) this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        const now = this.ctx.currentTime;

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
