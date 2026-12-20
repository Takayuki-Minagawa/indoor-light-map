'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const appMod = require('../app/app.js');

test('lifecycle controller stops camera, cancels loop, and releases wake lock on pagehide/visibilitychange', () => {
  let stopCalls = 0;
  let releaseCalls = 0;
  let cancelCalls = 0;
  const events = [];

  const ctrl = appMod.createLifecycleController({
    sensor: { stop: () => { stopCalls++; } },
    wakeLock: { release: () => { releaseCalls++; } },
    cancelLoop: () => { cancelCalls++; },
    onStateChange: (e) => { events.push(e); }
  });

  ctrl.enterLive();
  ctrl.setFrozenFrame({ width: 160, height: 120, rgba: new Uint8ClampedArray(160 * 120 * 4) });
  assert.equal(ctrl.getMode(), 'live');

  ctrl.handlePageHidden('visibilitychange');
  assert.equal(stopCalls, 1);
  assert.equal(releaseCalls, 1);
  assert.equal(cancelCalls, 1);
  assert.equal(ctrl.getMode(), 'hold', 'live frame transitions safely to hold when frozen frame exists');
  assert.equal(events[events.length - 1].info.pausedBy, 'visibilitychange');
});

test('lifecycle controller preserves HOLD and Photo modes across visibilitychange', () => {
  let stopCalls = 0;
  const frame = { width: 80, height: 60, rgba: new Uint8ClampedArray(80 * 60 * 4) };
  const ctrl = appMod.createLifecycleController({
    sensor: { stop: () => { stopCalls++; } },
    wakeLock: { release: () => {} },
    cancelLoop: () => {}
  });

  ctrl.enterPhoto(frame);
  assert.equal(ctrl.getMode(), 'photo');
  ctrl.handlePageHidden('pagehide');
  assert.equal(ctrl.getMode(), 'photo', 'photo mode must remain active after backgrounding');
  assert.equal(ctrl.getFrozenFrame(), frame);

  ctrl.enterDemo(frame);
  assert.equal(ctrl.getMode(), 'demo');
  ctrl.handlePageHidden('visibilitychange');
  assert.equal(ctrl.getMode(), 'demo', 'demo mode must remain active after backgrounding');
  assert.ok(stopCalls >= 2);
});

test('app I18N contains matching ja and en keys including Help modal manual', () => {
  const jaKeys = Object.keys(appMod.I18N.ja).sort();
  const enKeys = Object.keys(appMod.I18N.en).sort();
  assert.deepEqual(enKeys, jaKeys, 'ja and en I18N dictionaries must have identical key sets');
  assert.ok(appMod.I18N.ja.helpBodyHtml.includes('絶対照度'));
  assert.ok(appMod.I18N.en.helpBodyHtml.includes('Not an Absolute Photometer'));
});
