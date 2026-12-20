'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const analysis = require('../app/analysis.js');
const limits = require('../app/limits.js');

function makeSolidRgba(width, height, r, g, b, a = 255) {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    buf[i * 4] = r;
    buf[i * 4 + 1] = g;
    buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = a;
  }
  return buf;
}

function makeHorizontalGradientRgba(width, height) {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = width > 1 ? Math.round((x / (width - 1)) * 255) : 0;
      const p = (y * width + x) * 4;
      buf[p] = v;
      buf[p + 1] = v;
      buf[p + 2] = v;
      buf[p + 3] = 255;
    }
  }
  return buf;
}

test('computeLuminance matches Rec.709 theoretical values for primary and solid colors', () => {
  const cases = [
    { name: 'black', rgb: [0, 0, 0], expected: 0.0 },
    { name: 'white', rgb: [255, 255, 255], expected: 1.0 },
    { name: 'pure red', rgb: [255, 0, 0], expected: 0.2126 },
    { name: 'pure green', rgb: [0, 255, 0], expected: 0.7152 },
    { name: 'pure blue', rgb: [0, 0, 255], expected: 0.0722 }
  ];

  for (const c of cases) {
    const rgba = makeSolidRgba(4, 4, c.rgb[0], c.rgb[1], c.rgb[2]);
    const lum = analysis.computeLuminance(rgba, 4, 4);
    assert.equal(lum.length, 16, `${c.name} length`);
    assert.ok(Math.abs(lum[0] - c.expected) < 1e-4, `${c.name}: got ${lum[0]}, expected ${c.expected}`);
  }
});

test('computeLuminance linear sRGB mode decodes mid-gray lower than encoded sRGB', () => {
  const rgba = makeSolidRgba(4, 4, 128, 128, 128);
  const srgb = analysis.computeLuminance(rgba, 4, 4, { linear: false })[0];
  const lin = analysis.computeLuminance(rgba, 4, 4, { linear: true })[0];
  assert.ok(srgb > 0.49 && srgb < 0.51);
  assert.ok(lin > 0.20 && lin < 0.23, `expected ~0.216 linear mid-gray, got ${lin}`);
});

test('horizontal gradient produces monotonic profile and ~10% glare area at 90% threshold', () => {
  const w = 200;
  const h = 40;
  const rgba = makeHorizontalGradientRgba(w, h);
  const res = analysis.analyzeFrame(rgba, w, h, {
    glareThresholdPct: 90,
    darkThresholdPct: 10,
    line: { mode: 'horizontal', pos: 0.5 },
    samples: 100
  });

  assert.equal(res.valid, true);
  assert.equal(res.profile.points.length, 100);
  for (let i = 1; i < res.profile.points.length; i++) {
    assert.ok(
      res.profile.points[i].lumPct >= res.profile.points[i - 1].lumPct,
      `profile should be monotonically non-decreasing at index ${i}`
    );
  }
  assert.ok(res.profile.points[0].lumPct <= 1, 'left edge near 0%');
  assert.ok(res.profile.points[99].lumPct >= 99, 'right edge near 100%');
  assert.ok(
    Math.abs(res.stats.glareAreaPct - 10) <= 1.2,
    `expected ~10% glare area, got ${res.stats.glareAreaPct}%`
  );
  assert.ok(
    Math.abs(res.stats.darkAreaPct - 10) <= 1.2,
    `expected ~10% dark area, got ${res.stats.darkAreaPct}%`
  );
  assert.ok(Number.isFinite(res.stats.contrastRatio) && res.stats.contrastRatio > 5);
});

test('all colormap LUTs have 256 valid RGB entries in [0, 255]', () => {
  for (const name of limits.LIMITS.PALETTES) {
    const lut = analysis.getLut(name);
    assert.equal(lut.length, 256, `LUT ${name} should have 256 entries`);
    for (let i = 0; i < 256; i++) {
      const entry = lut[i];
      assert.equal(entry.length, 3, `LUT ${name}[${i}] should be [r,g,b]`);
      for (let ch = 0; ch < 3; ch++) {
        assert.ok(
          Number.isInteger(entry[ch]) && entry[ch] >= 0 && entry[ch] <= 255,
          `LUT ${name}[${i}][${ch}] out of range: ${entry[ch]}`
        );
      }
    }
  }
});

test('renderPseudocolor respects blend=0 (original) and glare-highlight mode', () => {
  const rgba = makeSolidRgba(8, 8, 250, 250, 250);
  const lum = analysis.computeLuminance(rgba, 8, 8);

  const originalOnly = analysis.renderPseudocolor(rgba, 8, 8, lum, {
    palette: 'inferno',
    blendPct: 0,
    hatchGlare: false
  });
  assert.equal(originalOnly[0], 250);
  assert.equal(originalOnly[1], 250);
  assert.equal(originalOnly[2], 250);

  const glareMap = analysis.renderPseudocolor(rgba, 8, 8, lum, {
    palette: 'glare',
    blendPct: 100,
    glareThresholdPct: 90,
    hatchGlare: false
  });
  assert.equal(glareMap[0], 255);
  assert.equal(glareMap[1], 24);
  assert.equal(glareMap[2], 100);
});

test('edge cases: pure black, pure white, 0x0, and malformed buffers never throw or produce NaN/Infinity', () => {
  const blackRes = analysis.analyzeFrame(makeSolidRgba(10, 10, 0, 0, 0), 10, 10);
  assert.equal(blackRes.valid, true);
  assert.equal(blackRes.stats.meanPct, 0);
  assert.equal(blackRes.stats.contrastRatio, 1);
  assert.ok(Number.isFinite(blackRes.stats.contrastRatio));

  const whiteRes = analysis.analyzeFrame(makeSolidRgba(10, 10, 255, 255, 255), 10, 10);
  assert.equal(whiteRes.valid, true);
  assert.equal(whiteRes.stats.meanPct, 100);
  assert.equal(whiteRes.stats.glareAreaPct, 100);
  assert.equal(whiteRes.stats.contrastRatio, 1);

  const zeroRes = analysis.analyzeFrame(new Uint8ClampedArray(0), 0, 0);
  assert.equal(zeroRes.valid, false);
  assert.equal(zeroRes.stats.pixelCount, 0);
  assert.equal(zeroRes.stats.contrastRatio, 1);

  const shortBufRes = analysis.analyzeFrame(new Uint8ClampedArray(12), 10, 10);
  assert.equal(shortBufRes.valid, false);
  assert.equal(shortBufRes.pseudocolor.length, 0);

  const nullRes = analysis.analyzeFrame(null, 10, 10);
  assert.equal(nullRes.valid, false);
});

test('generateDemoRoomRgba produces realistic contrast with both glare and dark areas', () => {
  const demo = analysis.generateDemoRoomRgba(160, 120);
  assert.equal(demo.width, 160);
  assert.equal(demo.height, 120);
  assert.equal(demo.rgba.length, 160 * 120 * 4);

  const res = analysis.analyzeFrame(demo.rgba, demo.width, demo.height, {
    glareThresholdPct: 90,
    darkThresholdPct: 10
  });
  assert.equal(res.valid, true);
  assert.ok(res.stats.glareAreaPct > 0.5, `demo room should contain glare spot, got ${res.stats.glareAreaPct}%`);
  assert.ok(res.stats.darkAreaPct > 2.0, `demo room should contain dark interior area, got ${res.stats.darkAreaPct}%`);
  assert.ok(res.stats.contrastRatio > 5, `demo room should have strong contrast ratio, got ${res.stats.contrastRatio}`);
});

test('clampDimensions respects maxSide and MAX_BUFFER_PIXELS', () => {
  const scaled = limits.clampDimensions(1920, 1080, 320);
  assert.equal(scaled.width, 320);
  assert.equal(scaled.height, 180);

  const zero = limits.clampDimensions(0, 100, 320);
  assert.deepEqual(zero, { width: 0, height: 0 });
});
