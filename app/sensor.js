(function (root) {
  'use strict';

  var limitsMod = (typeof module !== 'undefined' && module.exports)
    ? require('./limits.js')
    : (root.LumiLimits || {});
  var clampDimensions = limitsMod.clampDimensions || function (w, h, cap) {
    var m = Math.max(w, h);
    if (!m) return { width: 0, height: 0 };
    var s = m > cap ? cap / m : 1;
    return { width: Math.round(w * s), height: Math.round(h * s) };
  };
  var LIMITS = limitsMod.LIMITS || { DEFAULT_ANALYSIS_SIDE: 320 };

  var DEFAULT_CONSTRAINTS = {
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1280 },
      height: { ideal: 720 }
    },
    audio: false
  };

  function classifyError(err) {
    var name = err && err.name ? String(err.name) : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      return { code: 'denied', name: name };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
      return { code: 'not_found', name: name };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
      return { code: 'in_use', name: name };
    }
    return { code: 'unknown', name: name || 'Error' };
  }

  function createCameraSensor(deps) {
    var env = deps || {};
    var nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : null);

    var stream = null;
    var videoEl = null;
    var state = 'idle'; // 'idle' | 'starting' | 'running' | 'error'
    var lastError = null;
    var activeSettings = null;
    var startToken = 0;

    function isSupported() {
      return Boolean(nav && nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function');
    }

    function stopTracks(s) {
      if (!s || typeof s.getTracks !== 'function') return 0;
      var tracks = s.getTracks();
      var stopped = 0;
      for (var i = 0; i < tracks.length; i++) {
        if (tracks[i] && typeof tracks[i].stop === 'function') {
          tracks[i].stop();
          stopped++;
        }
      }
      return stopped;
    }

    function stop() {
      startToken++;
      var prevStream = stream;
      stream = null;
      activeSettings = null;
      var stoppedCount = stopTracks(prevStream);
      if (videoEl) {
        try {
          if (typeof videoEl.pause === 'function') videoEl.pause();
          videoEl.srcObject = null;
        } catch (_e) {
          // ignore cleanup errors
        }
      }
      state = 'idle';
      return stoppedCount;
    }

    async function start(targetVideoEl, customConstraints) {
      stop();
      if (!isSupported()) {
        state = 'error';
        lastError = { code: 'unsupported', name: 'UnsupportedError' };
        return { ok: false, error: lastError };
      }

      var myToken = ++startToken;
      state = 'starting';
      lastError = null;
      videoEl = targetVideoEl || null;

      var constraints = customConstraints || DEFAULT_CONSTRAINTS;
      try {
        var mediaStream = await nav.mediaDevices.getUserMedia(constraints);

        // If stop() or another start() happened while awaiting permission, immediately release
        if (myToken !== startToken) {
          stopTracks(mediaStream);
          return { ok: false, cancelled: true };
        }

        stream = mediaStream;
        var track = typeof mediaStream.getVideoTracks === 'function' ? mediaStream.getVideoTracks()[0] : null;
        activeSettings = track && typeof track.getSettings === 'function' ? track.getSettings() : {};

        if (videoEl) {
          videoEl.muted = true;
          videoEl.playsInline = true;
          videoEl.srcObject = mediaStream;
          if (typeof videoEl.play === 'function') {
            try {
              await videoEl.play();
            } catch (_playErr) {
              // Some browsers resolve play after metadata; do not fail stream acquisition
            }
          }
        }

        state = 'running';
        return {
          ok: true,
          stream: mediaStream,
          settings: activeSettings
        };
      } catch (err) {
        if (myToken !== startToken) {
          return { ok: false, cancelled: true };
        }
        state = 'error';
        lastError = classifyError(err);
        return { ok: false, error: lastError };
      }
    }

    function captureFrame(offscreenCanvas, maxSide) {
      if (state !== 'running' || !videoEl || !offscreenCanvas) {
        return null;
      }
      var vw = Number(videoEl.videoWidth) || 0;
      var vh = Number(videoEl.videoHeight) || 0;
      if (vw <= 0 || vh <= 0) {
        return null;
      }
      var dims = clampDimensions(vw, vh, maxSide || LIMITS.DEFAULT_ANALYSIS_SIDE);
      if (dims.width <= 0 || dims.height <= 0) {
        return null;
      }
      if (offscreenCanvas.width !== dims.width) offscreenCanvas.width = dims.width;
      if (offscreenCanvas.height !== dims.height) offscreenCanvas.height = dims.height;

      var ctx = offscreenCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(videoEl, 0, 0, dims.width, dims.height);
      var imgData = ctx.getImageData(0, 0, dims.width, dims.height);
      return {
        rgba: imgData.data,
        width: dims.width,
        height: dims.height,
        sourceWidth: vw,
        sourceHeight: vh
      };
    }

    return {
      isSupported: isSupported,
      start: start,
      stop: stop,
      captureFrame: captureFrame,
      getState: function () { return state; },
      getLastError: function () { return lastError; },
      getActiveSettings: function () { return activeSettings; },
      isRunning: function () { return state === 'running'; }
    };
  }

  var api = {
    DEFAULT_CONSTRAINTS: DEFAULT_CONSTRAINTS,
    classifyError: classifyError,
    createCameraSensor: createCameraSensor
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiSensor = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
