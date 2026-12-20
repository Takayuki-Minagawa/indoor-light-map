(function (root) {
  'use strict';

  var limitsMod = (typeof module !== 'undefined' && module.exports)
    ? require('./limits.js')
    : (root.LumiLimits || {});
  var LIMITS = limitsMod.LIMITS || {
    APP_VERSION: '0.1.0',
    SCHEMA_VERSION: 'room-luminance-map/v1'
  };

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatTimestampForFile(date) {
    var d = date instanceof Date ? date : new Date();
    return (
      d.getFullYear() +
      pad2(d.getMonth() + 1) +
      pad2(d.getDate()) + '_' +
      pad2(d.getHours()) +
      pad2(d.getMinutes()) +
      pad2(d.getSeconds())
    );
  }

  function escapeCsvCell(val) {
    var s = String(val == null ? '' : val);
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function buildProfileCsv(analysis, meta) {
    var m = meta || {};
    var a = analysis || {};
    var stats = a.stats || {};
    var settings = a.settings || {};
    var profile = a.profile || { points: [] };
    var lines = [];

    lines.push('# Room Luminance Map — Cross-Section Luminance Profile (Relative Luminance)');
    lines.push('# AppVersion,' + escapeCsvCell(LIMITS.APP_VERSION));
    lines.push('# Timestamp,' + escapeCsvCell(m.timestamp || new Date().toISOString()));
    lines.push('# Source,' + escapeCsvCell(m.source || 'unknown'));
    lines.push('# Resolution,' + escapeCsvCell((a.width || 0) + 'x' + (a.height || 0)));
    lines.push('# Palette,' + escapeCsvCell(settings.palette || 'inferno'));
    lines.push('# LinearGamma,' + escapeCsvCell(Boolean(settings.linear)));
    lines.push('# GlareThresholdPct,' + escapeCsvCell(stats.glareThresholdPct != null ? stats.glareThresholdPct : 90));
    lines.push('# MeanLuminancePct,' + escapeCsvCell(stats.meanPct != null ? stats.meanPct : 0));
    lines.push('# ContrastRatio_P95_P05,' + escapeCsvCell(stats.contrastRatio != null ? stats.contrastRatio : 1));
    lines.push('# GlareAreaPct,' + escapeCsvCell(stats.glareAreaPct != null ? stats.glareAreaPct : 0));
    lines.push('# DarkAreaPct,' + escapeCsvCell(stats.darkAreaPct != null ? stats.darkAreaPct : 0));
    lines.push('# LineMode,' + escapeCsvCell(profile.mode || 'horizontal'));
    if (m.memo) {
      lines.push('# Memo,' + escapeCsvCell(m.memo));
    }
    lines.push('index,position_pct,relative_luminance_pct,pixel_x,pixel_y');

    var pts = Array.isArray(profile.points) ? profile.points : [];
    for (var i = 0; i < pts.length; i++) {
      var pt = pts[i];
      lines.push([i, pt.posPct, pt.lumPct, pt.x, pt.y].join(','));
    }

    return lines.join('\n') + '\n';
  }

  function buildHistogramCsv(analysis, meta) {
    var m = meta || {};
    var a = analysis || {};
    var hist = a.histogram || { bins: 0, counts: [], ratios: [], edges: [] };
    var lines = [];

    lines.push('# Room Luminance Map — Relative Luminance Histogram');
    lines.push('# Timestamp,' + escapeCsvCell(m.timestamp || new Date().toISOString()));
    lines.push('# Source,' + escapeCsvCell(m.source || 'unknown'));
    lines.push('bin_index,range_start_pct,range_end_pct,pixel_count,area_ratio_pct');

    for (var i = 0; i < hist.bins; i++) {
      lines.push([
        i,
        hist.edges[i],
        hist.edges[i + 1],
        hist.counts[i],
        hist.ratios[i]
      ].join(','));
    }

    return lines.join('\n') + '\n';
  }

  function buildSummaryJson(analysis, meta) {
    var m = meta || {};
    var a = analysis || {};
    return {
      schema: LIMITS.SCHEMA_VERSION,
      appVersion: LIMITS.APP_VERSION,
      exportedAt: m.timestamp || new Date().toISOString(),
      disclaimer: 'Relative luminance analysis from browser camera/photo (AE/AWB active). Not an absolute lux or cd/m2 photometer.',
      source: {
        mode: m.source || 'unknown',
        fileName: m.fileName || null,
        width: a.width || 0,
        height: a.height || 0,
        memo: m.memo || ''
      },
      settings: a.settings || {},
      stats: a.stats || {},
      histogram: a.histogram || { bins: 0, counts: [], ratios: [], edges: [] },
      profile: a.profile || { mode: 'horizontal', samples: 0, points: [] },
      baseline: m.baseline || null
    };
  }

  function renderExportCanvas(sourceCanvas, analysis, options) {
    if (typeof document === 'undefined' || !sourceCanvas) {
      return null;
    }
    var opts = options || {};
    var a = analysis || {};
    var stats = a.stats || {};
    var settings = a.settings || {};
    var srcW = sourceCanvas.width || 320;
    var srcH = sourceCanvas.height || 240;

    var scale = srcW < 640 ? Math.ceil(640 / srcW) : 1;
    var imgW = srcW * scale;
    var imgH = srcH * scale;
    var headerH = 74;
    var footerH = 44;

    var canvas = document.createElement('canvas');
    canvas.width = imgW;
    canvas.height = headerH + imgH + footerH;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Background
    ctx.fillStyle = '#0f1923';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header KPI bar
    ctx.fillStyle = '#1a2733';
    ctx.fillRect(0, 0, canvas.width, headerH);
    ctx.fillStyle = '#eef4f8';
    ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    var titleText = opts.title || 'Room Luminance Map — Relative Luminance';
    ctx.fillText(titleText, 14, 24);

    ctx.fillStyle = '#9db2c4';
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    var stamp = opts.timestamp || new Date().toISOString().replace('T', ' ').slice(0, 19);
    var memoStr = opts.memo ? '  |  ' + opts.memo : '';
    ctx.fillText(stamp + memoStr, 14, 42);

    ctx.fillStyle = '#00b4d8';
    ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    var kpiLine =
      'Mean: ' + (stats.meanPct != null ? stats.meanPct.toFixed(1) : '0.0') + '%   ' +
      'Contrast(P95/P05): ' + (stats.contrastRatio != null ? stats.contrastRatio.toFixed(1) : '1.0') + ':1   ' +
      'Glare(>=' + (stats.glareThresholdPct || 90) + '%): ' + (stats.glareAreaPct != null ? stats.glareAreaPct.toFixed(1) : '0.0') + '%   ' +
      'Dark(<10%): ' + (stats.darkAreaPct != null ? stats.darkAreaPct.toFixed(1) : '0.0') + '%';
    ctx.fillText(kpiLine, 14, 62);

    // Heatmap image
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sourceCanvas, 0, headerH, imgW, imgH);

    // Footer color legend bar
    var barX = 14;
    var barY = headerH + imgH + 10;
    var barW = Math.max(120, imgW - 28);
    var barH = 12;
    var grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    var palette = settings.palette || 'inferno';
    if (palette === 'jet') {
      grad.addColorStop(0.0, '#0a146e');
      grad.addColorStop(0.25, '#0078e6');
      grad.addColorStop(0.5, '#28dc6e');
      grad.addColorStop(0.75, '#f5e11e');
      grad.addColorStop(1.0, '#b90a1e');
    } else if (palette === 'glare') {
      grad.addColorStop(0.0, '#0c1016');
      grad.addColorStop(0.85, '#e2e8f0');
      grad.addColorStop(0.90, '#ff1864');
      grad.addColorStop(1.0, '#ffe650');
    } else {
      grad.addColorStop(0.0, '#000004');
      grad.addColorStop(0.25, '#4a0c6b');
      grad.addColorStop(0.50, '#a52c60');
      grad.addColorStop(0.75, '#ed6925');
      grad.addColorStop(1.0, '#fcffa4');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, barW, barH);

    ctx.fillStyle = '#9db2c4';
    ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('0% (Dark)', barX, barY + 25);
    ctx.fillText('50%', barX + barW / 2 - 12, barY + 25);
    ctx.fillText('100% (Rel. Bright / Non-calibrated)', barX + barW - 185, barY + 25);

    return canvas;
  }

  async function createZipBlob(filesMap, JSZipCtor) {
    var Zip = JSZipCtor || (typeof root.JSZip !== 'undefined' ? root.JSZip : null);
    if (!Zip) {
      throw new Error('JSZip is not loaded');
    }
    var zip = new Zip();
    var names = Object.keys(filesMap || {});
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      if (filesMap[name] != null) {
        zip.file(name, filesMap[name]);
      }
    }
    return zip.generateAsync({ type: 'blob' });
  }

  function downloadBlob(blob, filename) {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return false;
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    return true;
  }

  async function shareFile(blob, filename, title) {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof File === 'undefined') {
      return { ok: false, reason: 'unsupported' };
    }
    var file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
      return { ok: false, reason: 'cannot_share_files' };
    }
    try {
      await navigator.share({
        title: title || 'Room Luminance Map',
        files: [file]
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err && err.name === 'AbortError' ? 'aborted' : 'failed' };
    }
  }

  var api = {
    formatTimestampForFile: formatTimestampForFile,
    escapeCsvCell: escapeCsvCell,
    buildProfileCsv: buildProfileCsv,
    buildHistogramCsv: buildHistogramCsv,
    buildSummaryJson: buildSummaryJson,
    renderExportCanvas: renderExportCanvas,
    createZipBlob: createZipBlob,
    downloadBlob: downloadBlob,
    shareFile: shareFile
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiExport = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
