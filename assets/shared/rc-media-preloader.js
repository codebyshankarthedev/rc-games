/**
 * RC Games — Shared Zero-Lag Media Preloader & Web Audio Engine
 * Preloads audio (fetch -> ArrayBuffer -> decoded AudioBuffer + Blob fallback),
 * video (fetch -> Blob URL -> <video>.load()), images (Image.decode()),
 * and animations (.gif / animated .webp Blob + Image warm-up) before launch.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = api;
  }
  root.RCMedia = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const IS_BROWSER = typeof window !== 'undefined' && typeof document !== 'undefined';

  function resolveAssetUrl(rawUrl, fallbackBase) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    if (
      rawUrl.startsWith('http://') ||
      rawUrl.startsWith('https://') ||
      rawUrl.startsWith('data:') ||
      rawUrl.startsWith('blob:') ||
      rawUrl.startsWith('/') ||
      rawUrl.startsWith('../')
    ) {
      return rawUrl;
    }
    if (rawUrl.startsWith('assets/')) {
      return '../../' + rawUrl;
    }
    if (fallbackBase) {
      const base = fallbackBase.endsWith('/') ? fallbackBase : fallbackBase + '/';
      return base + rawUrl;
    }
    return rawUrl;
  }

  function canonicalKey(url) {
    if (!url) return '';
    if (!IS_BROWSER || !window.location) return url;
    try {
      return new URL(url, window.location.href).href;
    } catch (_e) {
      return url;
    }
  }

  function inferKind(url, explicitKind) {
    if (explicitKind) return explicitKind;
    const clean = (url || '').split('?')[0].split('#')[0].toLowerCase();
    if (/\.(mp3|wav|ogg|m4a|aac|flac)$/.test(clean)) return 'audio';
    if (/\.(webm|mp4|mov|m4v)$/.test(clean)) return 'video';
    if (/\.(gif)$/.test(clean)) return 'animation';
    return 'image';
  }

  function isCanDecodeWithCtx(ctx) {
    return !!(ctx && typeof ctx.decodeAudioData === 'function');
  }

  // Decode wrapper supporting both Promise and callback signatures (old iOS Safari)
  function decodeAudioCompat(ctx, arrayBuffer) {
    return new Promise((resolve) => {
      if (!isCanDecodeWithCtx(ctx) || !arrayBuffer) {
        resolve(null);
        return;
      }
      try {
        const copy = arrayBuffer.slice(0);
        let settled = false;
        const finish = (buf) => {
          if (!settled) {
            settled = true;
            resolve(buf || null);
          }
        };
        const p = ctx.decodeAudioData(copy, finish, () => finish(null));
        if (p && typeof p.then === 'function') {
          p.then(finish, () => finish(null));
        }
      } catch (_e) {
        resolve(null);
      }
    });
  }

  /**
   * Zero-lag Web Audio + Blob HTML5 fallback engine for one game instance.
   */
  class ZeroLagAudioEngine {
    constructor(options) {
      const opts = options || {};
      this.isBrowser = IS_BROWSER && (typeof Audio !== 'undefined' || typeof window.AudioContext !== 'undefined' || typeof window.webkitAudioContext !== 'undefined');
      this.ctx = null;
      this.offlineCtx = null;
      this.masterGain = null;
      this.muted = !!opts.muted;
      this.unlocked = false;

      this.rawBuffers = new Map();
      this.decodedBuffers = new Map();
      this.blobUrls = new Map();
      this.fetchPromises = new Map();
      this.decodePromises = new Map();
      this.fallbackPool = new Map();
      this.activeSfxHandles = new Set();
      this.channels = [];
      this._unlockCallbacks = [];
      this._unlockAttached = false;

      if (this.isBrowser) {
        this._configureAudioSession();
        this._attachUnlockListeners();
        this._attachLifecycleListeners();
      }
    }

    _configureAudioSession() {
      try {
        if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (_e) {}
    }

    ensureContext() {
      if (!this.isBrowser) return null;
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      } catch (_e) {
        try {
          this.ctx = new AudioCtx();
        } catch (_e2) {
          this.ctx = null;
        }
      }
      if (this.ctx) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);
        this.ctx.onstatechange = () => {
          if (!this.ctx) return;
          if (this.ctx.state === 'running') {
            this.channels.forEach((ch) => ch._onUnlocked());
          } else if (this.unlocked && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
            if (typeof this.ctx.resume === 'function') {
              this.ctx.resume().catch(() => {});
            }
          }
        };
      }
      return this.ctx;
    }

    _getDecodeContext() {
      if (this.ctx && this.ctx.state === 'running') return this.ctx;
      if (this.offlineCtx) return this.offlineCtx;
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (OfflineCtx) {
        try {
          this.offlineCtx = new OfflineCtx(1, 44100, 44100);
          return this.offlineCtx;
        } catch (_e) {
          this.offlineCtx = null;
        }
      }
      return this.ensureContext();
    }

    _attachLifecycleListeners() {
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && this.unlocked) {
            this.unlock();
          }
        });
      }
      window.addEventListener('pageshow', () => {
        if (this.unlocked) this.unlock();
      });
    }

    onUnlock(fn) {
      if (typeof fn !== 'function') return;
      if (this.unlocked && (!this.ctx || this.ctx.state === 'running')) {
        fn();
        return;
      }
      this._unlockCallbacks.push(fn);
    }

    _attachUnlockListeners() {
      if (this._unlockAttached) return;
      this._unlockAttached = true;
      const events = ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'keydown', 'click'];
      const handler = () => {
        this.unlock();
      };
      events.forEach((evt) => {
        window.addEventListener(evt, handler, { capture: true, passive: true });
      });
    }

    unlock() {
      if (!this.isBrowser) return;
      this._configureAudioSession();
      const ctx = this.ensureContext();
      this.unlocked = true;

      if (ctx) {
        if (ctx.state !== 'running' && typeof ctx.resume === 'function') {
          ctx.resume().then(() => {
            this.channels.forEach((ch) => ch._onUnlocked());
          }).catch(() => {});
        }
        // Play a 1-sample silent frame to wake mobile WebKit/Chromium audio session synchronously
        try {
          const silentBuf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silentBuf;
          src.connect(ctx.destination);
          src.start(0);
        } catch (_e) {}

        // Immediately decode any raw ArrayBuffers already fetched into RAM
        this.rawBuffers.forEach((arr, key) => {
          if (!this.decodedBuffers.has(key)) {
            this._decodeKey(key, arr);
          }
        });
      }

      this.channels.forEach((ch) => ch._onUnlocked());

      const cbs = this._unlockCallbacks.splice(0, this._unlockCallbacks.length);
      cbs.forEach((fn) => {
        try { fn(); } catch (_e) {}
      });
    }

    _decodeKey(key, arr) {
      if (this.decodedBuffers.has(key)) return Promise.resolve(this.decodedBuffers.get(key));
      if (this.decodePromises.has(key)) return this.decodePromises.get(key);
      const decodeCtx = this._getDecodeContext();
      if (!arr) return Promise.resolve(null);

      const p = (decodeCtx ? decodeAudioCompat(decodeCtx, arr) : Promise.resolve(null))
        .then((buf) => {
          if (buf) return buf;
          const mainCtx = this.ensureContext();
          if (mainCtx && mainCtx !== decodeCtx) {
            return decodeAudioCompat(mainCtx, arr);
          }
          return null;
        })
        .then((buf) => {
          this.decodePromises.delete(key);
          if (buf) {
            this.decodedBuffers.set(key, buf);
          }
          return buf;
        });
      this.decodePromises.set(key, p);
      return p;
    }

    _warmFallbackPool(key, srcUrl, count) {
      if (!this.isBrowser || typeof Audio === 'undefined') return;
      if (this.fallbackPool.has(key)) return;
      const pool = [];
      const n = Math.max(1, count || 3);
      for (let i = 0; i < n; i++) {
        try {
          const a = new Audio(srcUrl);
          a.preload = 'auto';
          pool.push(a);
        } catch (_e) {}
      }
      this.fallbackPool.set(key, pool);
    }

    preloadUrl(rawUrl, options) {
      if (!this.isBrowser || !rawUrl) return Promise.resolve({ ok: false, url: rawUrl });
      const resolved = resolveAssetUrl(rawUrl);
      const key = canonicalKey(resolved);
      if (this.decodedBuffers.has(key)) {
        return Promise.resolve({ ok: true, url: resolved, key, decoded: true });
      }
      if (this.fetchPromises.has(key)) {
        return this.fetchPromises.get(key);
      }

      const opts = options || {};
      const poolSize = opts.poolSize || 3;
      const timeoutMs = opts.timeoutMs || 15000;

      const task = new Promise((resolve) => {
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve({ ok: !!ok, url: resolved, key });
        };
        const timer = setTimeout(() => finish(false), timeoutMs);

        if (typeof fetch !== 'function') {
          this._warmFallbackPool(key, resolved, poolSize);
          finish(true);
          return;
        }

        fetch(resolved, { credentials: 'same-origin' })
          .then((res) => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.arrayBuffer();
          })
          .then((arr) => {
            this.rawBuffers.set(key, arr);
            let blobUrl = null;
            try {
              const ext = resolved.split('?')[0].toLowerCase().endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav';
              blobUrl = URL.createObjectURL(new Blob([arr], { type: ext }));
              this.blobUrls.set(key, blobUrl);
            } catch (_e) {}
            return this._decodeKey(key, arr).then((buf) => {
              // Only open HTML5 <audio> fallback elements if Web Audio decoding failed (avoids iOS WebKit pipeline limits)
              if (!buf) {
                this._warmFallbackPool(key, blobUrl || resolved, poolSize);
              }
              finish(true);
            });
          })
          .catch(() => {
            this._warmFallbackPool(key, resolved, poolSize);
            finish(false);
          });
      });

      this.fetchPromises.set(key, task);
      return task;
    }

    preloadUrls(urls, onEachSettled, opts) {
      if (!Array.isArray(urls) || urls.length === 0) return Promise.resolve([]);
      const seen = new Set();
      const tasks = [];
      urls.forEach((raw) => {
        if (!raw) return;
        const key = canonicalKey(resolveAssetUrl(raw));
        if (seen.has(key)) return;
        seen.add(key);
        tasks.push(
          this.preloadUrl(raw, opts).then((res) => {
            if (typeof onEachSettled === 'function') onEachSettled(res);
            return res;
          })
        );
      });
      return Promise.all(tasks);
    }

    setMuted(muted, fadeMs) {
      this.muted = !!muted;
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        const ramp = Math.max(0.015, (fadeMs || 45) / 1000);
        try {
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
          this.masterGain.gain.linearRampToValueAtTime(this.muted ? 0 : 1, now + ramp);
        } catch (_e) {
          this.masterGain.gain.value = this.muted ? 0 : 1;
        }
      }
      this.channels.forEach((ch) => ch._syncMute());
      if (this.muted) {
        this.stopAllSfx();
      }
      return this.muted;
    }

    stopAllSfx() {
      this.activeSfxHandles.forEach((h) => {
        try { h.stop(0); } catch (_e) {}
      });
      this.activeSfxHandles.clear();
      this.fallbackPool.forEach((pool) => {
        pool.forEach((a) => {
          try {
            a.pause();
            a.currentTime = 0;
          } catch (_e) {}
        });
      });
    }

    playSfx(rawUrl, options) {
      if (!this.isBrowser || this.muted || !rawUrl) return null;
      const opts = options || {};
      const resolved = resolveAssetUrl(rawUrl);
      const key = canonicalKey(resolved);
      const vol = typeof opts.volume === 'number' ? Math.max(0, Math.min(1, opts.volume)) : 0.7;

      const ctx = this.ensureContext();
      const decoded = this.decodedBuffers.get(key);

      const fireWebAudio = (buf) => {
        if (!ctx || !buf || this.muted) return null;
        try {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const gain = ctx.createGain();
          const now = ctx.currentTime;
          gain.gain.setValueAtTime(vol, now);

          if (typeof opts.maxDurationMs === 'number' && opts.maxDurationMs > 60) {
            const fadeDur = Math.max(0.05, (opts.fadeDurationMs || 100) / 1000);
            const stopAt = now + opts.maxDurationMs / 1000;
            const fadeStart = Math.max(now, stopAt - fadeDur);
            gain.gain.setValueAtTime(vol, fadeStart);
            gain.gain.linearRampToValueAtTime(0.0001, stopAt);
            src.connect(gain);
            gain.connect(this.masterGain || ctx.destination);
            src.start(now);
            src.stop(stopAt + 0.02);
          } else {
            src.connect(gain);
            gain.connect(this.masterGain || ctx.destination);
            src.start(now);
          }

          const handle = {
            stop: (ms) => {
              try {
                const t = ctx.currentTime;
                const d = (ms || 0) / 1000;
                if (d > 0) {
                  gain.gain.cancelScheduledValues(t);
                  gain.gain.setValueAtTime(gain.gain.value, t);
                  gain.gain.linearRampToValueAtTime(0.0001, t + d);
                  src.stop(t + d + 0.02);
                } else {
                  src.stop(t);
                }
              } catch (_e) {}
              this.activeSfxHandles.delete(handle);
            }
          };
          src.onended = () => {
            this.activeSfxHandles.delete(handle);
            try { src.disconnect(); gain.disconnect(); } catch (_e) {}
          };
          this.activeSfxHandles.add(handle);
          return handle;
        } catch (_e) {
          return null;
        }
      };

      if (ctx && decoded) {
        if (ctx.state === 'running') {
          const handle = fireWebAudio(decoded);
          if (handle) return handle;
        } else if (typeof ctx.resume === 'function') {
          // On iOS Safari ('suspended' or 'interrupted'), resume before starting node so playback never stalls
          let canceled = false;
          let innerHandle = null;
          ctx.resume().then(() => {
            if (!canceled && !this.muted && ctx.state === 'running') {
              innerHandle = fireWebAudio(decoded);
            }
          }).catch(() => {});
          return {
            stop: (ms) => {
              canceled = true;
              if (innerHandle) innerHandle.stop(ms);
            }
          };
        }
      }

      // If raw ArrayBuffer is already in RAM but still decoding, decode & trigger via Web Audio directly
      if (ctx && !decoded && this.rawBuffers.has(key)) {
        let canceled = false;
        let innerHandle = null;
        const decodeAndFire = this._decodeKey(key, this.rawBuffers.get(key));
        const resumeP = ctx.state !== 'running' && typeof ctx.resume === 'function' ? ctx.resume().catch(() => {}) : Promise.resolve();
        Promise.all([decodeAndFire, resumeP]).then(([buf]) => {
          if (!canceled && !this.muted && buf && ctx.state === 'running') {
            innerHandle = fireWebAudio(buf);
          }
        });
        return {
          stop: (ms) => {
            canceled = true;
            if (innerHandle) innerHandle.stop(ms);
          }
        };
      }
      if (!this.fetchPromises.has(key)) {
        this.preloadUrl(resolved);
      }

      // Preloaded Blob-backed <audio> fallback (zero network latency)
      let pool = this.fallbackPool.get(key);
      if (!pool || pool.length === 0) {
        this._warmFallbackPool(key, this.blobUrls.get(key) || resolved, 3);
        pool = this.fallbackPool.get(key);
      }
      if (!pool || pool.length === 0) return null;

      const el = pool.find((a) => a.paused || a.ended) || pool[0];
      let fadeTimer = 0;
      let clipTimer = 0;
      try {
        el.currentTime = 0;
        el.volume = vol;
        el.play().catch(() => {});
        if (typeof opts.maxDurationMs === 'number' && opts.maxDurationMs > 120) {
          fadeTimer = setTimeout(() => {
            try { el.volume = vol * 0.35; } catch (_e) {}
          }, opts.maxDurationMs - 100);
          clipTimer = setTimeout(() => {
            try { el.pause(); el.currentTime = 0; } catch (_e) {}
          }, opts.maxDurationMs);
        }
      } catch (_e) {}

      const fbHandle = {
        stop: () => {
          clearTimeout(fadeTimer);
          clearTimeout(clipTimer);
          try { el.pause(); el.currentTime = 0; } catch (_e) {}
          this.activeSfxHandles.delete(fbHandle);
        }
      };
      this.activeSfxHandles.add(fbHandle);
      return fbHandle;
    }

    createLoopChannel(opts) {
      const ch = new ZeroLagLoopChannel(this, opts);
      this.channels.push(ch);
      return ch;
    }
  }

  class ZeroLagLoopChannel {
    constructor(engine, opts) {
      this.engine = engine;
      const o = opts || {};
      this.targetVolume = typeof o.volume === 'number' ? o.volume : 0.35;
      this.activeKey = null;
      this.activeUrl = null;
      this.playing = false;
      this.wanted = false;
      this.token = 0;

      // Web Audio state
      this.waSource = null;
      this.waGain = null;

      // HTML5 fallback state
      this.htmlAudio = null;
      this.fadeRaf = 0;
      this._fadingNodes = new Set();
    }

    _cancelHtmlFade() {
      if (this.fadeRaf) {
        cancelAnimationFrame(this.fadeRaf);
        this.fadeRaf = 0;
      }
    }

    _fadeHtml(audioEl, toVol, fadeMs, onDone) {
      this._cancelHtmlFade();
      const target = Math.max(0, Math.min(1, toVol));
      if (!audioEl || !fadeMs || fadeMs <= 0) {
        if (audioEl) try { audioEl.volume = target; } catch (_e) {}
        if (onDone) onDone();
        return;
      }
      const from = typeof audioEl.volume === 'number' ? audioEl.volume : 0;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / fadeMs);
        const eased = p * (2 - p);
        try { audioEl.volume = Math.max(0, Math.min(1, from + (target - from) * eased)); } catch (_e) {}
        if (p < 1) {
          this.fadeRaf = requestAnimationFrame(step);
        } else {
          this.fadeRaf = 0;
          if (onDone) onDone();
        }
      };
      this.fadeRaf = requestAnimationFrame(step);
    }

    _stopCurrentImmediate() {
      this._cancelHtmlFade();
      this._fadingNodes.forEach((node) => {
        if (node.waSource) {
          try { node.waSource.stop(0); } catch (_e) {}
          try { node.waSource.disconnect(); } catch (_e) {}
        }
        if (node.waGain) {
          try { node.waGain.disconnect(); } catch (_e) {}
        }
        if (node.htmlAudio) {
          try { node.htmlAudio.pause(); node.htmlAudio.currentTime = 0; } catch (_e) {}
        }
      });
      this._fadingNodes.clear();
      if (this.waSource) {
        try { this.waSource.stop(0); } catch (_e) {}
        try { this.waSource.disconnect(); } catch (_e) {}
        this.waSource = null;
      }
      if (this.waGain) {
        try { this.waGain.disconnect(); } catch (_e) {}
        this.waGain = null;
      }
      if (this.htmlAudio) {
        try {
          this.htmlAudio.pause();
          this.htmlAudio.currentTime = 0;
        } catch (_e) {}
        this.htmlAudio = null;
      }
      this.playing = false;
    }

    _startWebAudio(buf, vol, fadeMs) {
      const ctx = this.engine.ensureContext();
      if (!ctx || !buf) return false;
      this._stopCurrentImmediate();
      try {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        const target = this.engine.muted ? 0 : Math.max(0.0001, vol);
        if (fadeMs > 0) {
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(target, now + fadeMs / 1000);
        } else {
          gain.gain.setValueAtTime(target, now);
        }
        src.connect(gain);
        gain.connect(this.engine.masterGain || ctx.destination);
        src.start(now);
        this.waSource = src;
        this.waGain = gain;
        this.playing = true;
        return true;
      } catch (_e) {
        return false;
      }
    }

    _startHtmlAudio(srcUrl, vol, fadeMs) {
      if (typeof Audio === 'undefined') return false;
      this._stopCurrentImmediate();
      try {
        const audio = new Audio(srcUrl);
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = 0;
        this.htmlAudio = audio;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.htmlAudio === audio && this.wanted) {
              this.playing = true;
              this._fadeHtml(audio, this.engine.muted ? 0 : vol, fadeMs || 0);
            }
          }).catch(() => {});
        } else {
          this.playing = true;
          this._fadeHtml(audio, this.engine.muted ? 0 : vol, fadeMs || 0);
        }
        return true;
      } catch (_e) {
        return false;
      }
    }

    _onUnlocked() {
      if (!this.wanted || !this.activeUrl) return;
      const ctx = this.engine.ensureContext();
      if (this.waSource && ctx && ctx.state === 'running') {
        this.playing = true;
        return;
      }
      if (!this.playing) {
        const key = this.activeKey;
        const url = this.activeUrl;
        const vol = this.targetVolume;
        const buf = this.engine.decodedBuffers.get(key);
        if (ctx && buf) {
          this._stopCurrentImmediate();
          this._startWebAudio(buf, vol, 320);
        } else if (this.htmlAudio && this.htmlAudio.paused) {
          this.htmlAudio.play().then(() => {
            this.playing = true;
            this._fadeHtml(this.htmlAudio, this.engine.muted ? 0 : vol, 320);
          }).catch(() => {});
        } else {
          this.play(url, vol, 320);
        }
      }
    }

    _syncMute() {
      if (!this.playing) return;
      const vol = this.engine.muted ? 0 : this.targetVolume;
      if (this.waGain && this.engine.ctx) {
        const now = this.engine.ctx.currentTime;
        try {
          this.waGain.gain.cancelScheduledValues(now);
          this.waGain.gain.setValueAtTime(this.waGain.gain.value, now);
          this.waGain.gain.linearRampToValueAtTime(Math.max(0.0001, vol), now + 0.08);
        } catch (_e) {
          this.waGain.gain.value = vol;
        }
      }
      if (this.htmlAudio) {
        this._fadeHtml(this.htmlAudio, vol, 90);
      }
    }

    play(rawUrl, targetVol, fadeInMs) {
      if (!this.engine.isBrowser || !rawUrl) return;
      const resolved = resolveAssetUrl(rawUrl);
      const key = canonicalKey(resolved);
      const vol = typeof targetVol === 'number' ? Math.max(0, Math.min(1, targetVol)) : this.targetVolume;
      const fadeMs = typeof fadeInMs === 'number' ? fadeInMs : 420;
      this.targetVolume = vol;
      this.wanted = true;

      if (this.activeKey === key && (this.waSource || (this.htmlAudio && !this.htmlAudio.paused) || this.wanted)) {
        if (this.waSource || (this.htmlAudio && !this.htmlAudio.paused)) {
          this.fadeTo(vol, fadeMs);
          return;
        }
      }

      const token = ++this.token;
      this.activeKey = key;
      this.activeUrl = resolved;

      // Crossfade out previous loop gracefully
      const prevWaSource = this.waSource;
      const prevWaGain = this.waGain;
      const prevHtml = this.htmlAudio;
      this.waSource = null;
      this.waGain = null;
      this.htmlAudio = null;
      this.playing = false;

      if (prevWaSource && prevWaGain && this.engine.ctx) {
        const ctx = this.engine.ctx;
        const now = ctx.currentTime;
        const outSec = Math.max(0.05, Math.min(0.45, fadeMs / 1000));
        const fadeEntry = { waSource: prevWaSource, waGain: prevWaGain };
        this._fadingNodes.add(fadeEntry);
        prevWaSource.onended = () => {
          this._fadingNodes.delete(fadeEntry);
          try { prevWaSource.disconnect(); prevWaGain.disconnect(); } catch (_e) {}
        };
        try {
          prevWaGain.gain.cancelScheduledValues(now);
          prevWaGain.gain.setValueAtTime(prevWaGain.gain.value, now);
          prevWaGain.gain.linearRampToValueAtTime(0.0001, now + outSec);
          prevWaSource.stop(now + outSec + 0.02);
        } catch (_e) {}
      }
      if (prevHtml) {
        const fadeHtmlEntry = { htmlAudio: prevHtml };
        this._fadingNodes.add(fadeHtmlEntry);
        this._fadeHtml(prevHtml, 0, Math.min(350, fadeMs), () => {
          this._fadingNodes.delete(fadeHtmlEntry);
          try { prevHtml.pause(); prevHtml.currentTime = 0; } catch (_e) {}
        });
      }

      const ctx = this.engine.ensureContext();
      const decoded = this.engine.decodedBuffers.get(key);
      if (ctx && decoded) {
        if (ctx.state === 'running') {
          this._startWebAudio(decoded, vol, fadeMs);
          return;
        }
        if (typeof ctx.resume === 'function') {
          ctx.resume().then(() => {
            if (token === this.token && this.wanted && !this.waSource && ctx.state === 'running') {
              this._stopCurrentImmediate();
              this._startWebAudio(decoded, this.targetVolume, fadeMs);
            }
          }).catch(() => {});
          return;
        }
      }

      if (ctx && !decoded) {
        const readyPromise = this.engine.rawBuffers.has(key)
          ? this.engine._decodeKey(key, this.engine.rawBuffers.get(key))
          : this.engine.preloadUrl(resolved);
        readyPromise.then(() => {
          if (token !== this.token || !this.wanted || this.waSource) return;
          const readyBuf = this.engine.decodedBuffers.get(key);
          const curCtx = this.engine.ensureContext();
          if (readyBuf && curCtx) {
            if (curCtx.state === 'running') {
              this._stopCurrentImmediate();
              this._startWebAudio(readyBuf, this.targetVolume, fadeMs);
            } else if (typeof curCtx.resume === 'function') {
              curCtx.resume().then(() => {
                if (token === this.token && this.wanted && !this.waSource && curCtx.state === 'running') {
                  this._stopCurrentImmediate();
                  this._startWebAudio(readyBuf, this.targetVolume, fadeMs);
                }
              }).catch(() => {});
            }
          } else if (!this.htmlAudio) {
            this._startHtmlAudio(this.engine.blobUrls.get(key) || resolved, this.targetVolume, fadeMs);
          }
        });
        return;
      }

      const blobOrResolved = this.engine.blobUrls.get(key) || resolved;
      this._startHtmlAudio(blobOrResolved, vol, fadeMs);
    }

    fadeTo(targetVol, fadeMs, onDone) {
      this.targetVolume = Math.max(0, Math.min(1, targetVol));
      const effective = this.engine.muted ? 0 : this.targetVolume;
      if (this.waGain && this.engine.ctx) {
        const ctx = this.engine.ctx;
        const now = ctx.currentTime;
        const dur = Math.max(0.02, (fadeMs || 0) / 1000);
        try {
          this.waGain.gain.cancelScheduledValues(now);
          this.waGain.gain.setValueAtTime(this.waGain.gain.value, now);
          this.waGain.gain.linearRampToValueAtTime(Math.max(0.0001, effective), now + dur);
        } catch (_e) {
          this.waGain.gain.value = effective;
        }
        if (onDone) setTimeout(onDone, fadeMs || 0);
        return;
      }
      if (this.htmlAudio) {
        this._fadeHtml(this.htmlAudio, effective, fadeMs, onDone);
      } else if (onDone) {
        onDone();
      }
    }

    stop(fadeOutMs) {
      this.wanted = false;
      const token = ++this.token;
      const fadeMs = typeof fadeOutMs === 'number' ? fadeOutMs : 300;
      const waSource = this.waSource;
      const waGain = this.waGain;
      const htmlAudio = this.htmlAudio;
      this.waSource = null;
      this.waGain = null;
      this.htmlAudio = null;
      this.playing = false;
      this.activeKey = null;

      if (waSource && waGain && this.engine.ctx) {
        const now = this.engine.ctx.currentTime;
        const dur = Math.max(0.03, fadeMs / 1000);
        const fadeEntry = { waSource, waGain };
        this._fadingNodes.add(fadeEntry);
        waSource.onended = () => {
          this._fadingNodes.delete(fadeEntry);
          try { waSource.disconnect(); waGain.disconnect(); } catch (_e) {}
        };
        try {
          waGain.gain.cancelScheduledValues(now);
          waGain.gain.setValueAtTime(waGain.gain.value, now);
          waGain.gain.linearRampToValueAtTime(0.0001, now + dur);
          waSource.stop(now + dur + 0.02);
        } catch (_e) {}
      }
      if (htmlAudio) {
        const fadeHtmlEntry = { htmlAudio };
        this._fadingNodes.add(fadeHtmlEntry);
        this._fadeHtml(htmlAudio, 0, fadeMs, () => {
          this._fadingNodes.delete(fadeHtmlEntry);
          try { htmlAudio.pause(); htmlAudio.currentTime = 0; } catch (_e) {}
        });
      }
    }
  }

  /**
   * Preloads an image or animated GIF/WebP (keeps Image + Blob URL in RAM).
   */
  function preloadVisualAsset(rawUrl, kind, timeoutMs) {
    const resolved = resolveAssetUrl(rawUrl);
    if (!IS_BROWSER || typeof Image === 'undefined') {
      return Promise.resolve({ ok: true, kind, rawSrc: rawUrl, url: resolved, image: null, blobUrl: null });
    }
    const ms = timeoutMs || 4500;
    const isGif = resolved.split('?')[0].toLowerCase().endsWith('.gif');
    const isAnim = kind === 'animation' || isGif;

    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      let settled = false;
      let blobUrl = null;

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ ok: !!ok, kind: isAnim ? 'animation' : 'image', rawSrc: rawUrl, url: resolved, image: img, blobUrl });
      };
      const timer = setTimeout(() => finish(false), ms);

      // For animations (.gif / animated .webp), fetch full byte stream into Blob so frames never tear or re-fetch
      const blobTask = isAnim && typeof fetch === 'function'
        ? fetch(resolved, { credentials: 'same-origin' })
            .then((r) => (r.ok ? r.blob() : null))
            .then((b) => { if (b) blobUrl = URL.createObjectURL(b); })
            .catch(() => {})
        : Promise.resolve();

      img.onload = () => {
        const finalize = () => blobTask.then(() => finish(true));
        if (!isGif && typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(finalize);
        } else {
          finalize();
        }
      };
      img.onerror = () => blobTask.then(() => finish(false));
      img.src = resolved;
    });
  }

  /**
   * Preloads a video as a full RAM Blob and primes matching <video> elements.
   */
  function preloadVideoAsset(rawUrl, videoEls, timeoutMs) {
    const resolved = resolveAssetUrl(rawUrl);
    if (!IS_BROWSER) {
      return Promise.resolve({ ok: true, kind: 'video', rawSrc: rawUrl, url: resolved, blobUrl: null });
    }
    const ms = timeoutMs || 9000;
    const matchingEls = (Array.isArray(videoEls) ? videoEls : []).filter(Boolean);

    return new Promise((resolve) => {
      let settled = false;
      let blobUrl = null;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ ok: !!ok, kind: 'video', rawSrc: rawUrl, url: resolved, blobUrl });
      };
      const timer = setTimeout(() => finish(false), ms);

      const bindToVideoEls = (srcToUse) => {
        if (matchingEls.length === 0) {
          finish(true);
          return;
        }
        let pending = matchingEls.length;
        const oneReady = () => {
          pending -= 1;
          if (pending <= 0) finish(true);
        };
        matchingEls.forEach((v) => {
          try {
            if (srcToUse && v.getAttribute('src') !== srcToUse && v.src !== srcToUse) {
              v.src = srcToUse;
            }
            v.preload = 'auto';
            if (v.readyState >= 3) {
              oneReady();
              return;
            }
            v.addEventListener('canplaythrough', oneReady, { once: true });
            v.addEventListener('loadeddata', oneReady, { once: true });
            v.addEventListener('error', oneReady, { once: true });
            v.load();
          } catch (_e) {
            oneReady();
          }
        });
      };

      if (typeof fetch === 'function') {
        fetch(resolved, { credentials: 'same-origin' })
          .then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.blob();
          })
          .then((blob) => {
            blobUrl = URL.createObjectURL(blob);
            bindToVideoEls(blobUrl);
          })
          .catch(() => bindToVideoEls(resolved));
      } else {
        bindToVideoEls(resolved);
      }
    });
  }

  /**
   * Unified Preloader orchestrator for all 4 media types:
   * audio, video, images, and animations.
   */
  function preloadAll(config) {
    const cfg = config || {};
    const audioEngine = cfg.audioEngine || (cfg.audioMgr && cfg.audioMgr.engine) || new ZeroLagAudioEngine();
    const manifest = cfg.manifest || {};
    const audioMgr = cfg.audioMgr || null;

    // Collect audio from manifest + active AudioManager tracks
    const audioList = [];
    if (Array.isArray(manifest.audio)) audioList.push(...manifest.audio);
    if (Array.isArray(cfg.audio)) audioList.push(...cfg.audio);
    if (audioMgr) {
      if (audioMgr.bgmTracks) audioList.push(...Object.values(audioMgr.bgmTracks));
      if (audioMgr.sfxTracks) audioList.push(...Object.values(audioMgr.sfxTracks));
      if (audioMgr.sfxPaths) audioList.push(...Object.values(audioMgr.sfxPaths));
      if (audioMgr.ambienceTrack) audioList.push(audioMgr.ambienceTrack);
      if (audioMgr.lowAltitudeTrack) audioList.push(audioMgr.lowAltitudeTrack);
    }

    const items = [];
    const seenKeys = new Set();

    const addItem = (raw, explicitKind) => {
      if (!raw || typeof raw !== 'string') return;
      const resolved = resolveAssetUrl(raw, cfg.baseUrl);
      const key = canonicalKey(resolved);
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      items.push({
        rawSrc: raw,
        url: resolved,
        key,
        kind: inferKind(raw, explicitKind)
      });
    };

    (manifest.images || []).forEach((u) => addItem(u));
    (cfg.images || []).forEach((u) => addItem(u));
    (manifest.animations || []).forEach((u) => addItem(u, 'animation'));
    (cfg.animations || []).forEach((u) => addItem(u, 'animation'));
    (manifest.videos || []).forEach((u) => addItem(u, 'video'));
    (cfg.videos || []).forEach((u) => addItem(u, 'video'));
    audioList.forEach((u) => addItem(u, 'audio'));

    const total = items.length;
    if (total === 0) {
      const donePayload = { done: 0, total: 0, pct: 100, results: [] };
      if (typeof cfg.onProgress === 'function') cfg.onProgress(donePayload);
      if (typeof cfg.onComplete === 'function') cfg.onComplete(donePayload);
      return Promise.resolve(donePayload);
    }

    let done = 0;
    const results = [];
    const step = (item, res) => {
      done += 1;
      results.push(res);
      const pct = Math.min(100, Math.round((done / total) * 100));
      if (typeof cfg.onItem === 'function') {
        try { cfg.onItem(item, res); } catch (_e) {}
      }
      if (typeof cfg.onProgress === 'function') {
        try { cfg.onProgress({ done, total, pct, item, res }); } catch (_e) {}
      }
    };

    // Prioritize small/fast SFX & BGM first, then visuals/animations, then ambience & video cleanly under bounded concurrency
    const priorityScore = (item) => {
      if (item.kind === 'audio') {
        return /ambience|bgm/i.test(item.rawSrc) ? 3 : 0;
      }
      if (item.kind === 'image' || item.kind === 'animation') return 1;
      return 4;
    };
    const ordered = items.slice().sort((a, b) => priorityScore(a) - priorityScore(b));

    let cursor = 0;
    const concurrency = Math.max(1, Math.min(ordered.length, cfg.concurrency || 6));
    const runItem = (item) => {
      if (item.kind === 'audio') {
        return audioEngine.preloadUrl(item.url, { timeoutMs: cfg.audioTimeoutMs || 15000 }).then((res) => {
          step(item, Object.assign({ kind: 'audio', rawSrc: item.rawSrc }, res));
          return res;
        });
      }
      if (item.kind === 'video') {
        const videoEls = typeof cfg.getVideoEls === 'function' ? cfg.getVideoEls(item) : cfg.videoEls;
        return preloadVideoAsset(item.url, videoEls, cfg.videoTimeoutMs || 15000).then((res) => {
          step(item, Object.assign(res, { rawSrc: item.rawSrc }));
          return res;
        });
      }
      return preloadVisualAsset(item.url, item.kind, cfg.imageTimeoutMs || 8000).then((res) => {
        step(item, Object.assign(res, { rawSrc: item.rawSrc }));
        return res;
      });
    };

    const workers = Array.from({ length: concurrency }, () => {
      const next = () => {
        if (cursor >= ordered.length) return Promise.resolve();
        const item = ordered[cursor++];
        return runItem(item).then(next);
      };
      return next();
    });

    return Promise.all(workers).then(() => {
      const finalPayload = { done: total, total, pct: 100, results };
      if (typeof cfg.onComplete === 'function') {
        try { cfg.onComplete(finalPayload); } catch (_e) {}
      }
      return finalPayload;
    });
  }

  /**
   * Factory creating a standard Zero-Lag Game AudioManager class parameterized
   * by track manifests and per-game volume/solo behavior.
   */
  function createAudioManagerClass(spec) {
    const cfg = spec || {};
    return class StandardZeroLagAudioManager {
      constructor() {
        this.isBrowser = IS_BROWSER && (typeof Audio !== 'undefined' || typeof window.AudioContext !== 'undefined' || typeof window.webkitAudioContext !== 'undefined');
        this.muted = false;
        this.unlocked = false;
        this.currentTrack = null;
        this.currentTrackName = null;
        this.currentBgm = null;
        this.bgmVolume = typeof cfg.bgmVolume === 'number' ? cfg.bgmVolume : 0.35;
        this.sfxVolume = typeof cfg.sfxVolume === 'number' ? cfg.sfxVolume : 0.70;
        this.defaultBgm = cfg.defaultBgm || null;
        this.soloSfx = !!cfg.soloSfx;
        this.baseUrl = cfg.baseUrl || '';

        this.bgmTracks = Object.assign({}, cfg.bgmTracks || {});
        this.sfxTracks = Object.assign({}, cfg.sfxTracks || {});
        this.sfxPaths = Object.assign({}, cfg.sfxPaths || cfg.sfxTracks || {});
        this.sfxVolumes = Object.assign({}, cfg.sfxVolumes || {});
        this.sfxPool = {};

        this.engine = this.isBrowser ? new ZeroLagAudioEngine({ muted: this.muted }) : null;
        this.bgmChannel = this.engine ? this.engine.createLoopChannel({ volume: this.bgmVolume }) : null;

        if (this.engine) {
          this.engine.onUnlock(() => {
            this.unlocked = true;
          });
        }
      }

      getAllUrls() {
        const urls = [
          ...Object.values(this.bgmTracks),
          ...Object.values(this.sfxTracks),
          ...Object.values(this.sfxPaths)
        ].filter(Boolean);
        return Array.from(new Set(urls.map((u) => resolveAssetUrl(u, this.baseUrl))));
      }

      preload(onEach) {
        if (!this.engine) return Promise.resolve([]);
        return this.engine.preloadUrls(this.getAllUrls(), onEach);
      }

      setMuted(muted) {
        this.muted = !!muted;
        if (this.engine) this.engine.setMuted(this.muted, 70);
        return this.muted;
      }

      toggleMute() {
        return this.setMuted(!this.muted);
      }

      isMuted() {
        return this.muted;
      }

      stopAll() {
        if (this.engine) this.engine.stopAllSfx();
      }

      playBgm(name, fadeInMs) {
        if (!this.engine || !this.bgmChannel) return;
        const key = name || this.defaultBgm;
        const raw = (key && this.bgmTracks[key]) || (this.defaultBgm && this.bgmTracks[this.defaultBgm]);
        if (!raw) return;
        this.currentTrack = key;
        this.currentTrackName = key;
        const url = resolveAssetUrl(raw, this.baseUrl);
        this.bgmChannel.play(url, this.bgmVolume, typeof fadeInMs === 'number' ? fadeInMs : 360);
      }

      stopBgm(fadeOutMs) {
        this.currentTrack = null;
        this.currentTrackName = null;
        if (this.bgmChannel) this.bgmChannel.stop(typeof fadeOutMs === 'number' ? fadeOutMs : 280);
      }

      playSfx(key, maxDurationMs) {
        if (!this.engine || this.muted) return;
        const raw = this.sfxTracks[key] || this.sfxPaths[key];
        if (!raw) return;
        if (this.soloSfx) {
          this.engine.stopAllSfx();
        }
        const url = resolveAssetUrl(raw, this.baseUrl);
        const vol = typeof this.sfxVolumes[key] === 'number' ? this.sfxVolumes[key] : this.sfxVolume;
        this.engine.playSfx(url, {
          volume: vol,
          maxDurationMs: typeof maxDurationMs === 'number' ? maxDurationMs : undefined
        });
      }
    };
  }

  return {
    ZeroLagAudioEngine,
    ZeroLagLoopChannel,
    createAudioManagerClass,
    resolveAssetUrl,
    canonicalKey,
    inferKind,
    preloadVisualAsset,
    preloadVideoAsset,
    preloadAll
  };
});
