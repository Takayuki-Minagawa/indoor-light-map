(function (root) {
  'use strict';

  var LIMITS = {
    APP_VERSION: '0.1.0',
    SCHEMA_VERSION: 'room-luminance-map/v1',

    // Analysis canvas resolution caps (prevents OOM / frame drops)
    DEFAULT_ANALYSIS_SIDE: 320,
    HIGH_ANALYSIS_SIDE: 480,
    MAX_ANALYSIS_SIDE: 640,
    MAX_BUFFER_PIXELS: 640 * 640,

    // Target render loop throttle (ms) ~12fps
    FRAME_INTERVAL_MS: 80,

    // Photo import limits
    MAX_IMAGE_FILE_BYTES: 20 * 1024 * 1024, // 20 MB
    ALLOWED_IMAGE_MIMES: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/bmp',
      'image/avif'
    ],
    MAX_JSON_FILE_BYTES: 5 * 1024 * 1024, // 5 MB

    // Analysis defaults
    DEFAULT_PALETTE: 'inferno',
    PALETTES: ['inferno', 'jet', 'glare'],
    DEFAULT_GLARE_THRESHOLD_PCT: 90,
    MIN_GLARE_THRESHOLD_PCT: 50,
    MAX_GLARE_THRESHOLD_PCT: 99,
    DEFAULT_DARK_THRESHOLD_PCT: 10,
    DEFAULT_BLEND_PCT: 80,
    HISTOGRAM_BINS: 32,
    PROFILE_SAMPLES: 100,

    // Contrast ratio numeric safety
    CONTRAST_MIN_DENOMINATOR: 0.01,
    CONTRAST_MAX_CAP: 100.0,

    // Demo room default size
    DEMO_WIDTH: 320,
    DEMO_HEIGHT: 240,

    // Storage keys
    STORAGE_KEYS: {
      PROFILE: 'lumimap_profile',
      THEME: 'lumimap_theme',
      LANG: 'lumimap_lang',
      CONSENT: 'lumimap_consent_v1'
    }
  };

  function clampDimensions(width, height, maxSide) {
    var w = Math.max(0, Math.floor(Number(width) || 0));
    var h = Math.max(0, Math.floor(Number(height) || 0));
    if (w === 0 || h === 0) {
      return { width: 0, height: 0 };
    }
    var cap = Math.min(
      Math.max(16, Math.floor(Number(maxSide) || LIMITS.DEFAULT_ANALYSIS_SIDE)),
      LIMITS.MAX_ANALYSIS_SIDE
    );
    var scale = 1;
    var longest = Math.max(w, h);
    if (longest > cap) {
      scale = cap / longest;
    }
    var outW = Math.max(1, Math.round(w * scale));
    var outH = Math.max(1, Math.round(h * scale));
    if (outW * outH > LIMITS.MAX_BUFFER_PIXELS) {
      var pixelScale = Math.sqrt(LIMITS.MAX_BUFFER_PIXELS / (outW * outH));
      outW = Math.max(1, Math.floor(outW * pixelScale));
      outH = Math.max(1, Math.floor(outH * pixelScale));
    }
    return { width: outW, height: outH };
  }

  var api = {
    LIMITS: LIMITS,
    clampDimensions: clampDimensions
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiLimits = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
