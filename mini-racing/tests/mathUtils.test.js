import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clamp,
  damp,
  easeInOut,
  exponentialFog,
  formatTime,
  increase,
  lerp,
  overlap,
  percentRemaining,
  projectPoint,
} from '../src/utils/MathUtils.js';

test('clamp membatasi nilai', () => {
  assert.equal(clamp(5, 0, 1), 1);
  assert.equal(clamp(-5, 0, 1), 0);
  assert.equal(clamp(0.5, 0, 1), 0.5);
});

test('lerp interpolasi linear', () => {
  assert.equal(lerp(0, 10, 0), 0);
  assert.equal(lerp(0, 10, 0.5), 5);
  assert.equal(lerp(0, 10, 1), 10);
});

test('easeInOut simetris di tengah', () => {
  assert.ok(Math.abs(easeInOut(0, 100, 0.5) - 50) < 1e-9);
  assert.equal(easeInOut(0, 100, 0), 0);
  assert.equal(easeInOut(0, 100, 1), 100);
});

test('increase melakukan loop', () => {
  assert.equal(increase(90, 20, 100), 10);
  assert.equal(increase(10, -20, 100), 90);
  assert.equal(increase(0, 0, 100), 0);
});

test('percentRemaining mengembalikan fraksi dalam segmen', () => {
  assert.equal(percentRemaining(150, 200), 0.75);
  assert.equal(percentRemaining(400, 200), 0);
});

test('exponentialFog menurun terhadap jarak', () => {
  const near = exponentialFog(0, 5);
  const far = exponentialFog(1, 5);
  assert.equal(near, 1);
  assert.ok(far < near);
});

test('overlap mendeteksi tumpang tindih', () => {
  assert.equal(overlap(0, 10, 0, 10), true);
  assert.equal(overlap(0, 2, 100, 2), false);
});

test('formatTime menghasilkan mm:ss.cc', () => {
  assert.equal(formatTime(0), '00:00.00');
  assert.equal(formatTime(65.42), '01:05.42');
  assert.equal(formatTime(-1), '--:--.--');
});

test('damp bergerak menuju target tanpa melewatinya', () => {
  const value = damp(0, 100, 10, 1 / 60);
  assert.ok(value > 0 && value < 100);
});

test('projectPoint memproyeksikan tepat di cakrawala untuk z tak hingga', () => {
  const point = { world: { x: 0, y: 0, z: 1e9 }, camera: {}, screen: {} };
  projectPoint(point, 0, 0, 0, 0.84, 1280, 720, 2000);
  assert.ok(Math.abs(point.screen.y - 360) < 1);
  assert.ok(Math.abs(point.screen.x - 640) < 1);
});

test('projectPoint menempatkan titik sedekat kamera lebih rendah di layar', () => {
  const near = { world: { x: 0, y: -1000, z: 500 }, camera: {}, screen: {} };
  const far = { world: { x: 0, y: -1000, z: 5000 }, camera: {}, screen: {} };
  projectPoint(near, 0, 0, 0, 0.84, 1280, 720, 2000);
  projectPoint(far, 0, 0, 0, 0.84, 1280, 720, 2000);
  assert.ok(near.screen.y > far.screen.y);
  assert.ok(near.screen.w > far.screen.w);
});
