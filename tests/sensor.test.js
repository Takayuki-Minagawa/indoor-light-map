'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sensorMod = require('../app/sensor.js');

test('createCameraSensor starts rear camera and cleanly releases tracks on stop', async () => {
  let stopped = 0;
  let capturedConstraints = null;
  const fakeTrack = {
    getSettings: () => ({ width: 1280, height: 720, facingMode: 'environment' }),
    stop: () => { stopped++; }
  };
  const fakeStream = {
    getTracks: () => [fakeTrack],
    getVideoTracks: () => [fakeTrack]
  };
  const fakeVideo = {
    muted: false,
    playsInline: false,
    srcObject: null,
    paused: false,
    play: async () => {},
    pause() { this.paused = true; }
  };

  const sensor = sensorMod.createCameraSensor({
    navigator: {
      mediaDevices: {
        getUserMedia: async (c) => {
          capturedConstraints = c;
          return fakeStream;
        }
      }
    }
  });

  assert.equal(sensor.isSupported(), true);
  const res = await sensor.start(fakeVideo);
  assert.equal(res.ok, true);
  assert.equal(sensor.isRunning(), true);
  assert.equal(capturedConstraints.video.facingMode.ideal, 'environment');
  assert.equal(fakeVideo.srcObject, fakeStream);

  const count = sensor.stop();
  assert.equal(count, 1);
  assert.equal(stopped, 1);
  assert.equal(sensor.getState(), 'idle');
  assert.equal(fakeVideo.srcObject, null);
});

test('createCameraSensor cancels stream if stop() is called while getUserMedia is pending', async () => {
  let resolveGUM;
  let stopped = 0;
  const fakeTrack = { stop: () => { stopped++; }, getSettings: () => ({}) };
  const fakeStream = { getTracks: () => [fakeTrack], getVideoTracks: () => [fakeTrack] };

  const sensor = sensorMod.createCameraSensor({
    navigator: {
      mediaDevices: {
        getUserMedia: () => new Promise((r) => { resolveGUM = r; })
      }
    }
  });

  const pendingStart = sensor.start(null);
  sensor.stop();
  resolveGUM(fakeStream);

  const res = await pendingStart;
  assert.equal(res.ok, false);
  assert.equal(res.cancelled, true);
  assert.equal(stopped, 1, 'late-arriving stream must be stopped immediately');
  assert.equal(sensor.getState(), 'idle');
});

test('createCameraSensor handles errors and unsupported environments safely', async () => {
  const unsupported = sensorMod.createCameraSensor({ navigator: {} });
  assert.equal(unsupported.isSupported(), false);
  const res1 = await unsupported.start(null);
  assert.equal(res1.ok, false);
  assert.equal(res1.error.code, 'unsupported');

  const denied = sensorMod.createCameraSensor({
    navigator: {
      mediaDevices: {
        getUserMedia: async () => {
          const e = new Error('Busy');
          e.name = 'NotReadableError';
          throw e;
        }
      }
    }
  });
  const res2 = await denied.start(null);
  assert.equal(res2.ok, false);
  assert.equal(res2.error.code, 'in_use');
  assert.equal(denied.getState(), 'error');
});
