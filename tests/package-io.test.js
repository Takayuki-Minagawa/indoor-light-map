'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const analysisMod = require('../app/analysis.js');
const exportMod = require('../app/export.js');
const importMod = require('../app/import.js');
const limitsMod = require('../app/limits.js');

test('export buildProfileCsv and buildHistogramCsv produce valid CSV formats', () => {
  const demo = analysisMod.generateDemoRoomRgba(80, 60);
  const res = analysisMod.analyzeFrame(demo.rgba, demo.width, demo.height, {
    samples: 20,
    bins: 16
  });

  const profileCsv = exportMod.buildProfileCsv(res, {
    source: 'demo',
    memo: 'South window, "open"'
  });
  const pLines = profileCsv.trim().split('\n');
  assert.ok(pLines.some((l) => l.startsWith('# Resolution,80x60')));
  assert.ok(pLines.some((l) => l.includes('"South window, ""open"""')));
  assert.ok(pLines.includes('index,position_pct,relative_luminance_pct,pixel_x,pixel_y'));
  const dataLines = pLines.filter((l) => /^\d+,/.test(l));
  assert.equal(dataLines.length, 20);

  const histCsv = exportMod.buildHistogramCsv(res, { source: 'demo' });
  const hLines = histCsv.trim().split('\n');
  assert.ok(hLines.includes('bin_index,range_start_pct,range_end_pct,pixel_count,area_ratio_pct'));
  const hData = hLines.filter((l) => /^\d+,/.test(l));
  assert.equal(hData.length, 16);
});

test('export buildSummaryJson and import parseSummaryJson round-trip cleanly', () => {
  const demo = analysisMod.generateDemoRoomRgba(64, 48);
  const res = analysisMod.analyzeFrame(demo.rgba, demo.width, demo.height);
  const summary = exportMod.buildSummaryJson(res, {
    source: 'demo',
    fileName: 'demo_room',
    memo: 'Desk test'
  });

  assert.equal(summary.schema, limitsMod.LIMITS.SCHEMA_VERSION);
  assert.equal(summary.source.width, 64);
  assert.equal(summary.source.height, 48);

  const serialized = JSON.stringify(summary);
  const parsed = importMod.parseSummaryJson(serialized);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.stats.meanPct, res.stats.meanPct);
  assert.equal(parsed.data.profile.points.length, res.profile.points.length);
  assert.equal(parsed.data.histogram.counts.length, res.histogram.counts.length);
});

test('import validators reject oversized files, unsupported MIME types, and invalid JSON schemas', () => {
  assert.equal(importMod.validateImageFile({ size: 1024, type: 'image/jpeg', name: 'room.jpg' }).ok, true);
  assert.equal(importMod.validateImageFile({ size: 0, type: 'image/png', name: 'empty.png' }).code, 'empty_file');
  assert.equal(
    importMod.validateImageFile({ size: limitsMod.LIMITS.MAX_IMAGE_FILE_BYTES + 1, type: 'image/png', name: 'big.png' }).code,
    'file_too_large'
  );
  assert.equal(importMod.validateImageFile({ size: 512, type: 'application/pdf', name: 'doc.pdf' }).code, 'unsupported_type');

  assert.equal(importMod.parseSummaryJson('{bad json').code, 'invalid_json');
  assert.equal(importMod.parseSummaryJson(JSON.stringify({ schema: 'other/v1' })).code, 'unsupported_schema');
  assert.equal(
    importMod.parseSummaryJson(JSON.stringify({ schema: limitsMod.LIMITS.SCHEMA_VERSION })).code,
    'missing_stats'
  );
});

test('createZipBlob packages all provided files using injected JSZip constructor', async () => {
  const added = {};
  class MockJSZip {
    file(name, content) { added[name] = content; }
    async generateAsync(opts) { return { type: opts.type, files: Object.keys(added) }; }
  }
  const out = await exportMod.createZipBlob(
    { 'a.csv': '1,2', 'b.json': '{}' },
    MockJSZip
  );
  assert.deepEqual(out.files, ['a.csv', 'b.json']);
  assert.equal(added['a.csv'], '1,2');
});
