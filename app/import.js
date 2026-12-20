(function (root) {
  'use strict';

  var limitsMod = (typeof module !== 'undefined' && module.exports)
    ? require('./limits.js')
    : (root.LumiLimits || {});
  var LIMITS = limitsMod.LIMITS || {
    SCHEMA_VERSION: 'room-luminance-map/v1',
    DEFAULT_ANALYSIS_SIDE: 320,
    MAX_IMAGE_FILE_BYTES: 20 * 1024 * 1024,
    MAX_JSON_FILE_BYTES: 5 * 1024 * 1024,
    ALLOWED_IMAGE_MIMES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif']
  };
  var clampDimensions = limitsMod.clampDimensions || function (w, h, cap) {
    var m = Math.max(w, h);
    if (!m) return { width: 0, height: 0 };
    var s = m > cap ? cap / m : 1;
    return { width: Math.round(w * s), height: Math.round(h * s) };
  };

  function validateImageFile(file) {
    if (!file) {
      return { ok: false, code: 'no_file' };
    }
    var size = Number(file.size) || 0;
    if (size <= 0) {
      return { ok: false, code: 'empty_file' };
    }
    if (size > LIMITS.MAX_IMAGE_FILE_BYTES) {
      return { ok: false, code: 'file_too_large', maxBytes: LIMITS.MAX_IMAGE_FILE_BYTES };
    }
    var mime = String(file.type || '').toLowerCase();
    var name = String(file.name || '').toLowerCase();
    var mimeAllowed = mime ? LIMITS.ALLOWED_IMAGE_MIMES.indexOf(mime) !== -1 : false;
    var extAllowed = /\.(jpe?g|png|webp|gif|bmp|avif)$/.test(name);
    if (!mimeAllowed && !extAllowed) {
      return { ok: false, code: 'unsupported_type', mime: mime };
    }
    return { ok: true };
  }

  function loadImageFileToRgba(file, maxSide) {
    var check = validateImageFile(file);
    if (!check.ok) {
      return Promise.reject(new Error('Invalid image file: ' + check.code));
    }
    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      return Promise.reject(new Error('DOM environment required for image decoding'));
    }

    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var origW = img.naturalWidth || img.width;
          var origH = img.naturalHeight || img.height;
          var dims = clampDimensions(origW, origH, maxSide || LIMITS.DEFAULT_ANALYSIS_SIDE);
          if (dims.width <= 0 || dims.height <= 0) {
            throw new Error('Invalid image dimensions');
          }
          var canvas = document.createElement('canvas');
          canvas.width = dims.width;
          canvas.height = dims.height;
          var ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, dims.width, dims.height);
          var imgData = ctx.getImageData(0, 0, dims.width, dims.height);
          resolve({
            rgba: imgData.data,
            width: dims.width,
            height: dims.height,
            originalWidth: origW,
            originalHeight: origH,
            fileName: file.name || 'photo'
          });
        } catch (err) {
          reject(err);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to decode image file'));
      };
      img.src = url;
    });
  }

  function parseSummaryJson(jsonInput) {
    var parsed;
    if (typeof jsonInput === 'string') {
      if (jsonInput.length > LIMITS.MAX_JSON_FILE_BYTES) {
        return { ok: false, code: 'file_too_large' };
      }
      try {
        parsed = JSON.parse(jsonInput);
      } catch (_err) {
        return { ok: false, code: 'invalid_json' };
      }
    } else if (jsonInput && typeof jsonInput === 'object') {
      parsed = jsonInput;
    } else {
      return { ok: false, code: 'invalid_input' };
    }

    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, code: 'invalid_structure' };
    }
    if (parsed.schema !== LIMITS.SCHEMA_VERSION) {
      return { ok: false, code: 'unsupported_schema', schema: parsed.schema || null };
    }
    if (!parsed.stats || typeof parsed.stats.meanPct !== 'number') {
      return { ok: false, code: 'missing_stats' };
    }
    if (!parsed.profile || !Array.isArray(parsed.profile.points)) {
      return { ok: false, code: 'missing_profile' };
    }
    if (!parsed.histogram || !Array.isArray(parsed.histogram.counts)) {
      return { ok: false, code: 'missing_histogram' };
    }

    return {
      ok: true,
      data: parsed
    };
  }

  var api = {
    validateImageFile: validateImageFile,
    loadImageFileToRgba: loadImageFileToRgba,
    parseSummaryJson: parseSummaryJson
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiImport = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
