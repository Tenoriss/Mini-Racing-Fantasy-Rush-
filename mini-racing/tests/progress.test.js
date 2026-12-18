/**
 * Tes progres pemain (mobil & trek tersimpan) — pakai localStorage tiruan.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// localStorage tiruan harus ada sebelum StorageUtils dipakai.
const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  },
};

const { CAR_IDS, TRACK_IDS, loadProgress, saveProgress } = await import(
  '../src/utils/Progress.js'
);
const { getBestLap, setBestLap } = await import('../src/utils/StorageUtils.js');
const { DEFAULT_CAR, DEFAULT_TRACK } = await import('../src/config/gameConfig.js');

test('ID mobil & trek yang diekspor cocok dengan konfigurasi', () => {
  assert.equal(CAR_IDS.length, 20);
  assert.ok(CAR_IDS.includes(DEFAULT_CAR));
  assert.deepEqual(TRACK_IDS.sort(), ['crystal-canyon', 'sky-island']);
});

test('tanpa data tersimpan, progres memakai default', () => {
  store.clear();
  assert.deepEqual(loadProgress(), { car: DEFAULT_CAR, track: DEFAULT_TRACK });
});

test('saveProgress menyimpan dan menggabungkan (patch parsial)', () => {
  store.clear();
  saveProgress({ car: 'van' });
  assert.deepEqual(loadProgress(), { car: 'van', track: DEFAULT_TRACK });

  saveProgress({ track: 'crystal-canyon' });
  assert.deepEqual(loadProgress(), { car: 'van', track: 'crystal-canyon' });
});

test('id tidak dikenal diabaikan, bukan merusak progres', () => {
  store.clear();
  saveProgress({ car: 'van', track: 'crystal-canyon' });
  // Tulis langsung data rusak ke storage.
  window.localStorage.setItem(
    'miniracing.fantasyrush.v1',
    JSON.stringify({ progress: { car: 'mobil-hantu', track: 'trek-hantu' } }),
  );
  assert.deepEqual(loadProgress(), { car: DEFAULT_CAR, track: DEFAULT_TRACK });
});

test('rekor lap disimpan per trek', () => {
  store.clear();
  assert.equal(getBestLap('sky-island'), null);

  assert.equal(setBestLap('sky-island', 62.5), true);
  assert.equal(getBestLap('sky-island'), 62.5);
  assert.equal(getBestLap('crystal-canyon'), null);

  // Waktu lebih lambat tidak menimpa rekor.
  assert.equal(setBestLap('sky-island', 70.1), false);
  assert.equal(getBestLap('sky-island'), 62.5);

  // Waktu lebih cepat menimpa.
  assert.equal(setBestLap('sky-island', 58.2), true);
  assert.equal(getBestLap('sky-island'), 58.2);
});
