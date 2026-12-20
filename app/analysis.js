(function (root) {
  'use strict';

  var limitsMod = (typeof module !== 'undefined' && module.exports)
    ? require('./limits.js')
    : (root.LumiLimits || {});
  var LIMITS = limitsMod.LIMITS || {
    DEFAULT_PALETTE: 'inferno',
    PALETTES: ['inferno', 'jet', 'glare'],
    DEFAULT_GLARE_THRESHOLD_PCT: 90,
    DEFAULT_DARK_THRESHOLD_PCT: 10,
    DEFAULT_BLEND_PCT: 80,
    HISTOGRAM_BINS: 32,
    PROFILE_SAMPLES: 100,
    CONTRAST_MIN_DENOMINATOR: 0.01,
    CONTRAST_MAX_CAP: 100.0,
    DEMO_WIDTH: 320,
    DEMO_HEIGHT: 240
  };

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function srgbToLinear(cNorm) {
    var c = clamp(cNorm, 0, 1);
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function interpolateStops(stops) {
    var lut = new Array(256);
    for (var i = 0; i < 256; i++) {
      var t = i / 255;
      var lo = stops[0];
      var hi = stops[stops.length - 1];
      for (var s = 0; s < stops.length - 1; s++) {
        if (t >= stops[s][0] && t <= stops[s + 1][0]) {
          lo = stops[s];
          hi = stops[s + 1];
          break;
        }
      }
      var span = hi[0] - lo[0];
      var f = span > 0 ? (t - lo[0]) / span : 0;
      lut[i] = [
        Math.round(clamp(lo[1] + (hi[1] - lo[1]) * f, 0, 255)),
        Math.round(clamp(lo[2] + (hi[2] - lo[2]) * f, 0, 255)),
        Math.round(clamp(lo[3] + (hi[3] - lo[3]) * f, 0, 255))
      ];
    }
    return lut;
  }

  var INFERNO_STOPS = [
    [0.00, 0, 0, 4],
    [0.13, 27, 12, 65],
    [0.25, 74, 12, 107],
    [0.38, 120, 28, 109],
    [0.50, 165, 44, 96],
    [0.63, 207, 68, 70],
    [0.75, 237, 105, 37],
    [0.88, 251, 155, 6],
    [1.00, 252, 255, 164]
  ];

  var JET_STOPS = [
    [0.00, 10, 20, 110],
    [0.18, 0, 90, 220],
    [0.36, 0, 200, 230],
    [0.54, 40, 220, 110],
    [0.72, 245, 225, 30],
    [0.88, 245, 95, 20],
    [1.00, 185, 10, 30]
  ];

  var GLARE_GRAY_STOPS = [
    [0.00, 12, 16, 22],
    [0.50, 128, 134, 142],
    [1.00, 240, 244, 248]
  ];

  var LUTS = {
    inferno: interpolateStops(INFERNO_STOPS),
    jet: interpolateStops(JET_STOPS),
    glare: interpolateStops(GLARE_GRAY_STOPS)
  };

  function getLut(paletteName) {
    if (paletteName && LUTS[paletteName]) {
      return LUTS[paletteName];
    }
    return LUTS.inferno;
  }

  function isValidRgbaBuffer(rgba, width, height) {
    var w = Math.floor(Number(width) || 0);
    var h = Math.floor(Number(height) || 0);
    if (w <= 0 || h <= 0) return false;
    if (!rgba || typeof rgba.length !== 'number') return false;
    return rgba.length >= w * h * 4;
  }

  function computeLuminance(rgba, width, height, options) {
    if (!isValidRgbaBuffer(rgba, width, height)) {
      return new Float32Array(0);
    }
    var w = Math.floor(width);
    var h = Math.floor(height);
    var count = w * h;
    var linear = Boolean(options && options.linear);
    var out = new Float32Array(count);

    if (linear) {
      for (var i = 0, p = 0; i < count; i++, p += 4) {
        var rL = srgbToLinear(rgba[p] / 255);
        var gL = srgbToLinear(rgba[p + 1] / 255);
        var bL = srgbToLinear(rgba[p + 2] / 255);
        out[i] = clamp(0.2126 * rL + 0.7152 * gL + 0.0722 * bL, 0, 1);
      }
    } else {
      var inv255 = 1 / 255;
      for (var j = 0, q = 0; j < count; j++, q += 4) {
        var y = (0.2126 * rgba[q] + 0.7152 * rgba[q + 1] + 0.0722 * rgba[q + 2]) * inv255;
        out[j] = clamp(y, 0, 1);
      }
    }
    return out;
  }

  function renderPseudocolor(rgba, width, height, luminanceMap, options) {
    if (!isValidRgbaBuffer(rgba, width, height) || !luminanceMap || luminanceMap.length < width * height) {
      return new Uint8ClampedArray(0);
    }
    var w = Math.floor(width);
    var h = Math.floor(height);
    var opts = options || {};
    var palette = opts.palette || LIMITS.DEFAULT_PALETTE;
    var lut = getLut(palette);
    var blend = typeof opts.blend === 'number'
      ? clamp(opts.blend, 0, 1)
      : clamp((typeof opts.blendPct === 'number' ? opts.blendPct : LIMITS.DEFAULT_BLEND_PCT) / 100, 0, 1);
    var glareThreshold = typeof opts.glareThreshold === 'number'
      ? clamp(opts.glareThreshold, 0.01, 1)
      : clamp((typeof opts.glareThresholdPct === 'number' ? opts.glareThresholdPct : LIMITS.DEFAULT_GLARE_THRESHOLD_PCT) / 100, 0.01, 1);
    var hatchGlare = opts.hatchGlare !== false;
    var invBlend = 1 - blend;

    var out = new Uint8ClampedArray(w * h * 4);
    var idx = 0;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var lum = luminanceMap[idx];
        var lutIdx = Math.round(clamp(lum, 0, 1) * 255);
        var color = lut[lutIdx];
        var cr = color[0];
        var cg = color[1];
        var cb = color[2];

        var isGlare = lum >= glareThreshold;
        var hatchStripe = ((x + y) % 6) < 2;

        if (palette === 'glare') {
          if (isGlare) {
            if (hatchGlare && hatchStripe) {
              cr = 255;
              cg = 230;
              cb = 80;
            } else {
              cr = 255;
              cg = 24;
              cb = 100;
            }
          }
        } else if (isGlare && hatchGlare && hatchStripe) {
          // Subtle high-contrast hatching for color-vision accessibility
          cr = 255;
          cg = 20;
          cb = 90;
        }

        var p = idx * 4;
        var effBlend = (palette === 'glare' && isGlare) ? Math.max(blend, 0.85) : blend;
        var effInv = 1 - effBlend;
        out[p] = Math.round(rgba[p] * effInv + cr * effBlend);
        out[p + 1] = Math.round(rgba[p + 1] * effInv + cg * effBlend);
        out[p + 2] = Math.round(rgba[p + 2] * effInv + cb * effBlend);
        out[p + 3] = 255;
        idx++;
      }
    }
    return out;
  }

  function computeHistogram(luminanceMap, binCount) {
    var bins = Math.max(2, Math.floor(Number(binCount) || LIMITS.HISTOGRAM_BINS));
    var counts = new Array(bins).fill(0);
    var ratios = new Array(bins).fill(0);
    var edges = new Array(bins + 1);
    for (var e = 0; e <= bins; e++) {
      edges[e] = Number(((e / bins) * 100).toFixed(2));
    }

    var n = luminanceMap && luminanceMap.length ? luminanceMap.length : 0;
    if (n === 0) {
      return { bins: bins, counts: counts, ratios: ratios, edges: edges };
    }

    for (var i = 0; i < n; i++) {
      var v = clamp(luminanceMap[i], 0, 1);
      var b = Math.min(bins - 1, Math.floor(v * bins));
      counts[b]++;
    }
    for (var k = 0; k < bins; k++) {
      ratios[k] = Number(((counts[k] / n) * 100).toFixed(2));
    }
    return { bins: bins, counts: counts, ratios: ratios, edges: edges };
  }

  function computePercentileFromFineHist(fineHist, total, quantile) {
    if (total <= 0) return 0;
    var target = quantile * total;
    var acc = 0;
    for (var i = 0; i < fineHist.length; i++) {
      acc += fineHist[i];
      if (acc >= target) {
        return i / (fineHist.length - 1);
      }
    }
    return 1;
  }

  function computeStats(luminanceMap, options) {
    var opts = options || {};
    var glareThresholdPct = typeof opts.glareThresholdPct === 'number'
      ? clamp(opts.glareThresholdPct, 1, 100)
      : (typeof opts.glareThreshold === 'number' ? clamp(opts.glareThreshold * 100, 1, 100) : LIMITS.DEFAULT_GLARE_THRESHOLD_PCT);
    var darkThresholdPct = typeof opts.darkThresholdPct === 'number'
      ? clamp(opts.darkThresholdPct, 0, 100)
      : (typeof opts.darkThreshold === 'number' ? clamp(opts.darkThreshold * 100, 0, 100) : LIMITS.DEFAULT_DARK_THRESHOLD_PCT);

    var glareThreshold = glareThresholdPct / 100;
    var darkThreshold = darkThresholdPct / 100;

    var n = luminanceMap && luminanceMap.length ? luminanceMap.length : 0;
    if (n === 0) {
      return {
        pixelCount: 0,
        meanPct: 0,
        minPct: 0,
        maxPct: 0,
        p05Pct: 0,
        p50Pct: 0,
        p95Pct: 0,
        stdPct: 0,
        contrastRatio: 1,
        glareAreaPct: 0,
        darkAreaPct: 0,
        glareThresholdPct: glareThresholdPct,
        darkThresholdPct: darkThresholdPct
      };
    }

    var sum = 0;
    var sumSq = 0;
    var min = 1;
    var max = 0;
    var glareCount = 0;
    var darkCount = 0;
    var fineBins = 1001;
    var fineHist = new Uint32Array(fineBins);

    for (var i = 0; i < n; i++) {
      var v = clamp(luminanceMap[i], 0, 1);
      sum += v;
      sumSq += v * v;
      if (v < min) min = v;
      if (v > max) max = v;
      if (v >= glareThreshold) glareCount++;
      if (v < darkThreshold) darkCount++;
      fineHist[Math.round(v * (fineBins - 1))]++;
    }

    var mean = sum / n;
    var variance = Math.max(0, sumSq / n - mean * mean);
    var std = Math.sqrt(variance);
    var p05 = computePercentileFromFineHist(fineHist, n, 0.05);
    var p50 = computePercentileFromFineHist(fineHist, n, 0.50);
    var p95 = computePercentileFromFineHist(fineHist, n, 0.95);

    var contrastRatio;
    if (p95 <= 0 || Math.abs(p95 - p05) < 1e-6) {
      contrastRatio = 1.0;
    } else {
      var denom = Math.max(p05, LIMITS.CONTRAST_MIN_DENOMINATOR);
      contrastRatio = clamp(p95 / denom, 1.0, LIMITS.CONTRAST_MAX_CAP);
    }

    return {
      pixelCount: n,
      meanPct: Number((mean * 100).toFixed(2)),
      minPct: Number((min * 100).toFixed(2)),
      maxPct: Number((max * 100).toFixed(2)),
      p05Pct: Number((p05 * 100).toFixed(2)),
      p50Pct: Number((p50 * 100).toFixed(2)),
      p95Pct: Number((p95 * 100).toFixed(2)),
      stdPct: Number((std * 100).toFixed(2)),
      contrastRatio: Number(contrastRatio.toFixed(2)),
      glareAreaPct: Number(((glareCount / n) * 100).toFixed(2)),
      darkAreaPct: Number(((darkCount / n) * 100).toFixed(2)),
      glareThresholdPct: glareThresholdPct,
      darkThresholdPct: darkThresholdPct
    };
  }

  function resolveLineCoords(lineSpec) {
    var spec = lineSpec || {};
    var mode = spec.mode || 'horizontal';
    if (mode === 'vertical') {
      var vx = clamp(typeof spec.pos === 'number' ? spec.pos : 0.5, 0, 1);
      return { mode: 'vertical', x0: vx, y0: 0, x1: vx, y1: 1, pos: vx };
    }
    if (mode === 'custom') {
      return {
        mode: 'custom',
        x0: clamp(typeof spec.x0 === 'number' ? spec.x0 : 0.1, 0, 1),
        y0: clamp(typeof spec.y0 === 'number' ? spec.y0 : 0.5, 0, 1),
        x1: clamp(typeof spec.x1 === 'number' ? spec.x1 : 0.9, 0, 1),
        y1: clamp(typeof spec.y1 === 'number' ? spec.y1 : 0.5, 0, 1),
        pos: 0.5
      };
    }
    var hy = clamp(typeof spec.pos === 'number' ? spec.pos : 0.5, 0, 1);
    return { mode: 'horizontal', x0: 0, y0: hy, x1: 1, y1: hy, pos: hy };
  }

  function extractProfile(luminanceMap, width, height, lineSpec, samplesCount, glareThresholdPct) {
    var w = Math.floor(Number(width) || 0);
    var h = Math.floor(Number(height) || 0);
    var coords = resolveLineCoords(lineSpec);
    var samples = Math.max(2, Math.floor(Number(samplesCount) || LIMITS.PROFILE_SAMPLES));
    var glarePct = typeof glareThresholdPct === 'number' ? glareThresholdPct : LIMITS.DEFAULT_GLARE_THRESHOLD_PCT;

    if (w <= 0 || h <= 0 || !luminanceMap || luminanceMap.length < w * h) {
      return {
        mode: coords.mode,
        x0: coords.x0,
        y0: coords.y0,
        x1: coords.x1,
        y1: coords.y1,
        pos: coords.pos,
        samples: 0,
        points: [],
        meanPct: 0,
        minPct: 0,
        maxPct: 0,
        glareCount: 0
      };
    }

    var points = new Array(samples);
    var sum = 0;
    var min = 100;
    var max = 0;
    var glareCount = 0;

    for (var i = 0; i < samples; i++) {
      var t = i / (samples - 1);
      var nx = coords.x0 + (coords.x1 - coords.x0) * t;
      var ny = coords.y0 + (coords.y1 - coords.y0) * t;
      var px = Math.min(w - 1, Math.max(0, Math.round(nx * (w - 1))));
      var py = Math.min(h - 1, Math.max(0, Math.round(ny * (h - 1))));
      var lumPct = Number((clamp(luminanceMap[py * w + px], 0, 1) * 100).toFixed(2));
      points[i] = {
        posPct: Number((t * 100).toFixed(2)),
        lumPct: lumPct,
        x: px,
        y: py
      };
      sum += lumPct;
      if (lumPct < min) min = lumPct;
      if (lumPct > max) max = lumPct;
      if (lumPct >= glarePct) glareCount++;
    }

    return {
      mode: coords.mode,
      x0: coords.x0,
      y0: coords.y0,
      x1: coords.x1,
      y1: coords.y1,
      pos: coords.pos,
      samples: samples,
      points: points,
      meanPct: Number((sum / samples).toFixed(2)),
      minPct: Number(min.toFixed(2)),
      maxPct: Number(max.toFixed(2)),
      glareCount: glareCount
    };
  }

  function analyzeFrame(rgba, width, height, options) {
    var opts = options || {};
    var w = Math.floor(Number(width) || 0);
    var h = Math.floor(Number(height) || 0);
    var valid = isValidRgbaBuffer(rgba, w, h);

    var palette = opts.palette || LIMITS.DEFAULT_PALETTE;
    var glareThresholdPct = typeof opts.glareThresholdPct === 'number'
      ? clamp(opts.glareThresholdPct, 1, 100)
      : LIMITS.DEFAULT_GLARE_THRESHOLD_PCT;
    var darkThresholdPct = typeof opts.darkThresholdPct === 'number'
      ? clamp(opts.darkThresholdPct, 0, 100)
      : LIMITS.DEFAULT_DARK_THRESHOLD_PCT;
    var blendPct = typeof opts.blendPct === 'number'
      ? clamp(opts.blendPct, 0, 100)
      : LIMITS.DEFAULT_BLEND_PCT;
    var linear = Boolean(opts.linear);
    var hatchGlare = opts.hatchGlare !== false;
    var lineSpec = opts.line || { mode: 'horizontal', pos: 0.5 };
    var bins = opts.bins || LIMITS.HISTOGRAM_BINS;
    var samples = opts.samples || LIMITS.PROFILE_SAMPLES;

    if (!valid) {
      var emptyLum = new Float32Array(0);
      return {
        valid: false,
        width: 0,
        height: 0,
        luminance: emptyLum,
        pseudocolor: new Uint8ClampedArray(0),
        stats: computeStats(emptyLum, { glareThresholdPct: glareThresholdPct, darkThresholdPct: darkThresholdPct }),
        histogram: computeHistogram(emptyLum, bins),
        profile: extractProfile(emptyLum, 0, 0, lineSpec, samples, glareThresholdPct),
        settings: {
          palette: palette,
          glareThresholdPct: glareThresholdPct,
          darkThresholdPct: darkThresholdPct,
          blendPct: blendPct,
          linear: linear,
          hatchGlare: hatchGlare,
          line: resolveLineCoords(lineSpec)
        }
      };
    }

    var luminance = computeLuminance(rgba, w, h, { linear: linear });
    var pseudocolor = renderPseudocolor(rgba, w, h, luminance, {
      palette: palette,
      blendPct: blendPct,
      glareThresholdPct: glareThresholdPct,
      hatchGlare: hatchGlare
    });
    var stats = computeStats(luminance, {
      glareThresholdPct: glareThresholdPct,
      darkThresholdPct: darkThresholdPct
    });
    var histogram = computeHistogram(luminance, bins);
    var profile = extractProfile(luminance, w, h, lineSpec, samples, glareThresholdPct);

    return {
      valid: true,
      width: w,
      height: h,
      luminance: luminance,
      pseudocolor: pseudocolor,
      stats: stats,
      histogram: histogram,
      profile: profile,
      settings: {
        palette: palette,
        glareThresholdPct: glareThresholdPct,
        darkThresholdPct: darkThresholdPct,
        blendPct: blendPct,
        linear: linear,
        hatchGlare: hatchGlare,
        line: resolveLineCoords(lineSpec)
      }
    };
  }

  /**
   * Generates a realistic synthetic architectural room RGBA image:
   * - Bright daylight window on the left with an intense sun-glare core (Y > 0.96)
   * - Mullion grid on the window for visual realism
   * - Daylight falloff across ceiling, back wall, and desk surface
   * - Ceiling downlight spot
   * - Deep shadowed interior corner on the far right (Y < 0.08)
   */
  function generateDemoRoomRgba(width, height) {
    var w = Math.max(16, Math.floor(Number(width) || LIMITS.DEMO_WIDTH));
    var h = Math.max(16, Math.floor(Number(height) || LIMITS.DEMO_HEIGHT));
    var rgba = new Uint8ClampedArray(w * h * 4);

    for (var y = 0; y < h; y++) {
      var ny = y / (h - 1);
      for (var x = 0; x < w; x++) {
        var nx = x / (w - 1);

        // Base room daylight decay from left window (nx=0) to dark interior right (nx=1)
        var daylight = Math.pow(1 - nx, 1.55) * 0.62 + 0.04;

        // Vertical ceiling/wall/floor shading
        var r, g, b;
        if (ny < 0.22) {
          // Ceiling
          var ceilBase = daylight * 0.88 + 0.04;
          r = ceilBase * 238;
          g = ceilBase * 242;
          b = ceilBase * 248;
        } else if (ny < 0.68) {
          // Back wall (warm off-white plaster)
          var wallBase = daylight * 0.92 + 0.03;
          r = wallBase * 242;
          g = wallBase * 236;
          b = wallBase * 224;
        } else {
          // Floor / Desk plane
          var floorBase = daylight * 0.72 + 0.03;
          r = floorBase * 210;
          g = floorBase * 182;
          b = floorBase * 150;
        }

        // Sunlit patch on floor/desk near window
        if (ny >= 0.68 && nx > 0.08 && nx < 0.48) {
          var patchDist = Math.hypot((nx - 0.26) / 0.20, (ny - 0.80) / 0.14);
          if (patchDist < 1) {
            var patchBoost = (1 - patchDist * patchDist) * 115;
            r += patchBoost;
            g += patchBoost * 0.96;
            b += patchBoost * 0.85;
          }
        }

        // Desk silhouette in lower-middle right
        if (ny > 0.62 && ny < 0.82 && nx > 0.42 && nx < 0.84) {
          r *= 0.76;
          g *= 0.72;
          b *= 0.66;
        }

        // Ceiling pendant / downlight spot around (0.64, 0.14)
        var lampDist = Math.hypot((nx - 0.64) / 0.085, (ny - 0.14) / 0.07);
        if (lampDist < 1.8) {
          var lampGlow = Math.exp(-lampDist * lampDist * 2.4) * 235;
          r += lampGlow;
          g += lampGlow * 0.92;
          b += lampGlow * 0.75;
        }

        // Bright daylight window on left: nx in [0.05, 0.34], ny in [0.16, 0.64]
        var inWindow = nx >= 0.05 && nx <= 0.34 && ny >= 0.16 && ny <= 0.64;
        if (inWindow) {
          // Mullion crossbars
          var isFrame =
            nx < 0.068 || nx > 0.322 || ny < 0.18 || ny > 0.62 ||
            Math.abs(nx - 0.195) < 0.01 || Math.abs(ny - 0.40) < 0.012;
          if (isFrame) {
            r = 72;
            g = 78;
            b = 86;
          } else {
            // Bright sky gradient inside window
            var sky = 0.82 + (1 - (ny - 0.16) / 0.48) * 0.16;
            r = sky * 248;
            g = sky * 252;
            b = 255;

            // Intense direct sun glare spot in upper window pane
            var sunDist = Math.hypot((nx - 0.14) / 0.11, (ny - 0.28) / 0.12);
            if (sunDist < 1.2) {
              var sunBoost = Math.exp(-sunDist * sunDist * 2.1) * 90;
              r += sunBoost;
              g += sunBoost;
              b += sunBoost;
            }
          }
        }

        // Deep dark shadow in far-right back corner
        if (nx > 0.78) {
          var shadowFactor = 1 - clamp((nx - 0.78) / 0.22, 0, 1) * 0.62;
          r *= shadowFactor;
          g *= shadowFactor;
          b *= shadowFactor;
        }

        var idx = (y * w + x) * 4;
        rgba[idx] = Math.round(clamp(r, 0, 255));
        rgba[idx + 1] = Math.round(clamp(g, 0, 255));
        rgba[idx + 2] = Math.round(clamp(b, 0, 255));
        rgba[idx + 3] = 255;
      }
    }

    return { rgba: rgba, width: w, height: h };
  }

  var api = {
    LUTS: LUTS,
    getLut: getLut,
    srgbToLinear: srgbToLinear,
    computeLuminance: computeLuminance,
    renderPseudocolor: renderPseudocolor,
    computeHistogram: computeHistogram,
    computeStats: computeStats,
    resolveLineCoords: resolveLineCoords,
    extractProfile: extractProfile,
    analyzeFrame: analyzeFrame,
    generateDemoRoomRgba: generateDemoRoomRgba
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiAnalysis = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
