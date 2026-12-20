'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('app/index.html loads Chart.js v4.5.1 and JSZip v3.10.1 with verified SRI and security attributes', () => {
  const html = readText('app/index.html');

  assert.ok(
    html.includes('https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js'),
    'Chart.js v4.5.1 CDN URL missing'
  );
  assert.ok(
    html.includes('integrity="sha384-jb8JQMbMoBUzgWatfe6COACi2ljcDdZQ2OxczGA3bGNeWe+6DChMTBJemed7ZnvJ"'),
    'Chart.js SRI hash mismatch or missing'
  );
  assert.ok(
    html.includes('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'),
    'JSZip v3.10.1 CDN URL missing'
  );
  assert.ok(
    html.includes('integrity="sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG"'),
    'JSZip SRI hash mismatch or missing'
  );
  assert.ok(html.includes('crossorigin="anonymous"'));
  assert.ok(html.includes('referrerpolicy="no-referrer"'));
});

test('app/index.html includes required interactive, KPI, accessibility, and Help modal elements', () => {
  const html = readText('app/index.html');
  const requiredIds = [
    'appShell',
    'langToggle',
    'themeToggle',
    'helpOpenBtn',
    'helpModal',
    'helpModalTitle',
    'helpModalBody',
    'heatmapCanvas',
    'cameraToggleBtn',
    'holdBtn',
    'photoLoadBtn',
    'demoBtn',
    'linePosSlider',
    'glareSlider',
    'blendSlider',
    'profileChart',
    'histogramChart',
    'exportPngBtn',
    'exportCsvBtn',
    'exportJsonBtn',
    'exportZipBtn'
  ];

  for (const id of requiredIds) {
    assert.ok(html.includes(`id="${id}"`), `Missing element id="${id}" in app/index.html`);
  }
  assert.ok(html.includes('role="status"'), 'Missing aria status region');
  assert.ok(html.includes('aria-live="polite"'), 'Missing aria-live="polite"');
  assert.ok(html.includes('role="dialog"') && html.includes('aria-modal="true"'), 'Missing accessible Help modal');
});

test('index.html links legal documents and has consent + diagnostics controls', () => {
  const html = readText('index.html');
  assert.ok(html.includes('href="legal/terms.html"'), 'Missing terms link');
  assert.ok(html.includes('href="legal/privacy.html"'), 'Missing privacy link');
  assert.ok(html.includes('id="consentCheckbox"'), 'Missing consent checkbox');
  assert.ok(html.includes('id="startDiagBtn"'), 'Missing start diagnostics button');
  assert.ok(html.includes('href="app/index.html?mode=photo"'), 'Missing photo mode fallback link');
  assert.ok(html.includes('href="app/index.html?mode=demo"'), 'Missing demo mode link');
  assert.ok(fs.existsSync(path.join(ROOT, 'legal/terms.html')));
  assert.ok(fs.existsSync(path.join(ROOT, 'legal/privacy.html')));
});

test('CSS files define dark/light theme variables and mobile-first 480px container', () => {
  for (const cssFile of ['diagnostics.css', 'app/style.css']) {
    const css = readText(cssFile);
    assert.ok(css.includes('--bg: #0f1923'), `${cssFile}: missing --bg`);
    assert.ok(css.includes('--surface: #1a2733'), `${cssFile}: missing --surface`);
    assert.ok(css.includes('--accent: #00b4d8'), `${cssFile}: missing --accent`);
    assert.ok(css.includes('--success: #147568'), `${cssFile}: missing --success`);
    assert.ok(css.includes('--danger: #b4232f'), `${cssFile}: missing --danger`);
    assert.ok(css.includes('--warn: #e9c46a'), `${cssFile}: missing --warn`);
    assert.ok(css.includes('[data-theme="light"]'), `${cssFile}: missing light theme selector`);
    assert.ok(css.includes('max-width: 480px'), `${cssFile}: missing 480px mobile container`);
  }
});

test('package.json has zero dependencies, Node >=22 engine, and check/test scripts', () => {
  const pkg = JSON.parse(readText('package.json'));
  assert.equal(pkg.engines && pkg.engines.node, '>=22');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.ok(pkg.scripts && pkg.scripts.check && pkg.scripts.check.includes('node --check'));
  assert.ok(pkg.scripts && pkg.scripts.test && pkg.scripts.test.includes('node --test'));
});

test('repository contains no personal local paths in app/source files', () => {
  const filesToScan = [
    'index.html',
    'diagnostics.css',
    'diagnostics.js',
    'README.md',
    'legal/terms.html',
    'legal/privacy.html',
    'app/index.html',
    'app/style.css',
    'app/limits.js',
    'app/wake-lock.js',
    'app/sensor.js',
    'app/analysis.js',
    'app/export.js',
    'app/import.js',
    'app/app.js'
  ];
  for (const rel of filesToScan) {
    const content = readText(rel);
    assert.ok(!content.includes('/Users/'), `${rel} must not contain local /Users/ path`);
    assert.ok(!content.includes('C:\\'), `${rel} must not contain local Windows path`);
  }
});
