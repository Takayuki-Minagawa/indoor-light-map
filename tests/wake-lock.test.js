'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const wakeLockMod = require('../app/wake-lock.js');

function createMockSentinel() {
  const listeners = {};
  return {
    released: false,
    releaseCalls: 0,
    addEventListener(type, fn) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    async release() {
      this.releaseCalls++;
      if (!this.released) {
        this.released = true;
        (listeners.release || []).forEach((fn) => fn());
      }
    }
  };
}

function createMockDocument(initialState = 'visible') {
  const listeners = {};
  return {
    visibilityState: initialState,
    addEventListener(type, fn) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      listeners[type] = (listeners[type] || []).filter((f) => f !== fn);
    },
    dispatchVisibility(nextState) {
      this.visibilityState = nextState;
      (listeners.visibilitychange || []).forEach((fn) => fn());
    }
  };
}

test('wake lock acquires, releases on hidden, and re-acquires when tab becomes visible', async () => {
  const sentinels = [];
  const doc = createMockDocument('visible');
  const nav = {
    wakeLock: {
      request: async () => {
        const s = createMockSentinel();
        sentinels.push(s);
        return s;
      }
    }
  };

  const wl = wakeLockMod.createWakeLockManager({ navigator: nav, document: doc });
  wl.attach();

  assert.equal(await wl.acquire(), true);
  assert.equal(wl.isActive(), true);
  assert.equal(sentinels.length, 1);

  doc.dispatchVisibility('hidden');
  assert.equal(sentinels[0].released, true);
  assert.equal(wl.isActive(), false);
  assert.equal(wl.isDesired(), true);

  doc.dispatchVisibility('visible');
  await new Promise((r) => setImmediate(r));
  assert.equal(sentinels.length, 2);
  assert.equal(wl.isActive(), true);

  await wl.release();
  assert.equal(wl.isActive(), false);
  assert.equal(wl.isDesired(), false);
  assert.equal(sentinels[1].released, true);
  wl.detach();
});

test('wake lock handles async race when release() happens before request() resolves', async () => {
  let resolveReq;
  const staleSentinel = createMockSentinel();
  const doc = createMockDocument('visible');
  const nav = {
    wakeLock: {
      request: () => new Promise((r) => { resolveReq = r; })
    }
  };

  const wl = wakeLockMod.createWakeLockManager({ navigator: nav, document: doc });
  const pendingAcquire = wl.acquire();
  await wl.release();
  resolveReq(staleSentinel);

  const acquired = await pendingAcquire;
  assert.equal(acquired, false);
  assert.equal(staleSentinel.released, true, 'stale lock must be immediately released');
  assert.equal(wl.isActive(), false);
});
