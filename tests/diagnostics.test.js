'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const diag = require('../diagnostics.js');

function createMockStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); }
  };
}

test('checkSecureContext validates HTTPS, localhost, and rejects plain HTTP', () => {
  assert.equal(diag.checkSecureContext({ protocol: 'https:', hostname: 'example.com' }, false).ok, true);
  assert.equal(diag.checkSecureContext({ protocol: 'http:', hostname: 'localhost' }, false).ok, true);
  assert.equal(diag.checkSecureContext({ protocol: 'http:', hostname: '127.0.0.1' }, false).ok, true);
  assert.equal(diag.checkSecureContext({ protocol: 'http:', hostname: '192.168.1.5' }, false).ok, false);
  assert.equal(diag.checkSecureContext({ protocol: 'http:', hostname: 'example.com' }, true).ok, true);
});

test('classifyCameraError maps standard DOMException names', () => {
  assert.equal(diag.classifyCameraError({ name: 'NotAllowedError' }).code, 'denied');
  assert.equal(diag.classifyCameraError({ name: 'NotFoundError' }).code, 'not_found');
  assert.equal(diag.classifyCameraError({ name: 'NotReadableError' }).code, 'in_use');
  assert.equal(diag.classifyCameraError({ name: 'SomethingElse' }).code, 'unknown');
});

test('buildProfile, saveProfile, and loadProfile round-trip via sessionStorage', () => {
  const storage = createMockStorage();
  const profile = diag.buildProfile({
    secureContext: true,
    cameraSupported: true,
    cameraReady: true,
    width: 1280,
    height: 720,
    facingMode: 'environment'
  });

  assert.equal(profile.aspectRatio, 1.778);
  assert.equal(profile.recommendedMode, 'camera');
  assert.equal(diag.saveProfile(profile, storage), true);

  const loaded = diag.loadProfile(storage);
  assert.deepEqual(loaded, profile);
});

test('runCameraDiagnostics succeeds, probes dimensions, saves profile, and immediately stops tracks', async () => {
  const storage = createMockStorage();
  let stopped = 0;
  const fakeTrack = {
    label: 'Back Camera',
    getSettings: () => ({ width: 1280, height: 720, facingMode: 'environment' }),
    stop: () => { stopped++; }
  };
  const fakeStream = {
    getTracks: () => [fakeTrack],
    getVideoTracks: () => [fakeTrack]
  };

  const result = await diag.runCameraDiagnostics({
    location: { protocol: 'https:', hostname: 'example.github.io' },
    isSecureContext: true,
    sessionStorage: storage,
    navigator: {
      mediaDevices: {
        getUserMedia: async () => fakeStream
      }
    }
  });

  assert.equal(result.https.ok, true);
  assert.equal(result.api.ok, true);
  assert.equal(result.camera.ok, true);
  assert.equal(result.profile.width, 1280);
  assert.equal(result.profile.height, 720);
  assert.equal(stopped, 1, 'camera track must be released immediately after diagnostic');
  assert.equal(diag.loadProfile(storage).cameraReady, true);
});

test('runCameraDiagnostics falls back cleanly to photo mode on permission denial', async () => {
  const storage = createMockStorage();
  const result = await diag.runCameraDiagnostics({
    location: { protocol: 'https:', hostname: 'example.github.io' },
    isSecureContext: true,
    sessionStorage: storage,
    navigator: {
      mediaDevices: {
        getUserMedia: async () => {
          const err = new Error('denied');
          err.name = 'NotAllowedError';
          throw err;
        }
      }
    }
  });

  assert.equal(result.camera.ok, false);
  assert.equal(result.camera.errorCode, 'denied');
  assert.equal(result.profile.recommendedMode, 'photo');
  assert.equal(diag.loadProfile(storage).recommendedMode, 'photo');
});
