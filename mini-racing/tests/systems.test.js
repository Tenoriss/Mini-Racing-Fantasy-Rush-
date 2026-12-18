import test from 'node:test';
import assert from 'node:assert/strict';

import NitroSystem from '../src/systems/NitroSystem.js';
import CollisionSystem from '../src/systems/CollisionSystem.js';
import PlayerCar from '../src/entities/PlayerCar.js';
import RoadSystem from '../src/systems/RoadSystem.js';
import { buildTrack } from '../src/systems/TrackSystem.js';
import { CAR_STATS, NITRO, ROAD } from '../src/config/gameConfig.js';

const makeRoad = () => new RoadSystem(buildTrack('sky-island'));
const STEP = 1 / 60;

test('trek punya 3 checkpoint dan gerbangnya valid', () => {
  const track = buildTrack('sky-island');
  assert.equal(track.checkpoints.length, 3);
  for (const index of track.checkpoints) {
    assert.ok(index > 0 && index < track.segments.length);
  }
  const road = makeRoad();
  assert.equal(road.checkpoints.length, 3);
});

test('nitro terkuras saat dipakai dan berhenti saat habis', () => {
  const nitro = new NitroSystem();
  const start = nitro.amount;

  for (let i = 0; i < 30; i += 1) {
    nitro.update(STEP, { wantsNitro: true, moving: true });
  }
  assert.ok(nitro.active, 'nitro harus aktif');
  assert.ok(nitro.amount < start, 'tangki harus berkurang');

  // pakai terus sampai habis
  let guard = 0;
  while (!nitro.depleted && guard < 1000) {
    nitro.update(STEP, { wantsNitro: true, moving: true });
    guard += 1;
  }
  assert.equal(nitro.active, false, 'nitro mati saat tangki habis');
  assert.equal(nitro.depleted, true);
  assert.ok(nitro.amount < 1, `tangki harus kosong, sisa ${nitro.amount}`);
});

test('nitro tidak bisa dipakai lagi sebelum terisi minimum', () => {
  const nitro = new NitroSystem();
  for (let i = 0; i < 600; i += 1) nitro.update(STEP, { wantsNitro: true, moving: true });
  assert.equal(nitro.depleted, true);

  // coba pakai lagi -> tetap mati
  for (let i = 0; i < 10; i += 1) nitro.update(STEP, { wantsNitro: true, moving: true });
  assert.equal(nitro.active, false);

  // isi dengan checkpoint sampai melewati ambang
  nitro.add(NITRO.minToResume + 1);
  nitro.update(STEP, { wantsNitro: true, moving: true });
  assert.equal(nitro.active, true);
});

test('nitro terisi saat tidak dipakai, dan lebih cepat saat drift', () => {
  const idle = new NitroSystem();
  const drift = new NitroSystem();
  idle.amount = 10;
  drift.amount = 10;

  for (let i = 0; i < 60; i += 1) {
    idle.update(STEP, { wantsNitro: false, drifting: false });
    drift.update(STEP, { wantsNitro: false, drifting: true });
  }

  assert.ok(idle.amount > 10, 'harus terisi');
  assert.ok(drift.amount > idle.amount, 'drift mengisi lebih cepat');
  assert.ok(drift.amount <= NITRO.capacity, 'tidak melebihi kapasitas');
});

test('boost menaikkan batas kecepatan mobil', () => {
  const road = makeRoad();
  const plain = new PlayerCar(CAR_STATS.skyRider);
  const boosted = new PlayerCar(CAR_STATS.skyRider);
  const segment = road.findSegment(0);

  for (let i = 0; i < 900; i += 1) {
    plain.update(STEP, { throttle: true, brake: false, steer: 0 }, segment, road.trackLength, {
      boost: 1,
    });
    boosted.update(
      STEP,
      { throttle: true, brake: false, steer: 0 },
      segment,
      road.trackLength,
      { boost: NITRO.boostMultiplier },
    );
  }

  assert.ok(boosted.speed > plain.speed, 'mobil dengan nitro lebih cepat');
  assert.ok(Math.abs(plain.speed - ROAD.baseSpeed) < 1, 'tanpa nitro mentok di batas normal');
  assert.ok(boosted.kmh > CAR_STATS.skyRider.maxSpeedKmh, 'km/jam melewati nilai normal');
});

test('drift butuh kecepatan + setir, dan membuat belokan lebih tajam', () => {
  const road = makeRoad();
  const segment = road.findSegment(0);

  const makeCar = () => {
    const car = new PlayerCar(CAR_STATS.skyRider);
    car.speed = ROAD.baseSpeed * 0.65;
    return car;
  };

  const normal = makeCar();
  const drifted = makeCar();
  const slow = new PlayerCar(CAR_STATS.skyRider);
  slow.speed = ROAD.baseSpeed * 0.1;

  for (let i = 0; i < 40; i += 1) {
    normal.update(STEP, { throttle: true, brake: false, steer: 1, drift: false }, segment, road.trackLength);
    drifted.update(STEP, { throttle: true, brake: false, steer: 1, drift: true }, segment, road.trackLength);
    // tanpa gas supaya tetap pelan
    slow.speed = ROAD.baseSpeed * 0.1;
    slow.update(STEP, { throttle: false, brake: false, steer: 1, drift: true }, segment, road.trackLength);
  }

  assert.equal(drifted.drifting, true, 'drift aktif saat tombol ditahan');
  assert.equal(normal.drifting, false);
  assert.equal(slow.drifting, false, 'terlalu pelan untuk drift');
  assert.ok(drifted.x > normal.x, 'drift membelok lebih tajam');
  assert.ok(drifted.driftAmount > 0.5);
});

test('CollisionSystem: keluar aspal memperlambat mobil', () => {
  const road = makeRoad();
  const player = new PlayerCar(CAR_STATS.skyRider);
  const collisions = new CollisionSystem();
  const segment = road.findSegment(0);

  player.x = 0;
  player.speed = ROAD.baseSpeed * 0.8;
  const onRoad = collisions.resolve(STEP, player, segment);
  assert.equal(onRoad.offRoad, false);

  player.x = 1.6;
  const before = player.speed;
  const offRoad = collisions.resolve(STEP, player, segment);
  assert.equal(offRoad.offRoad, true);
  assert.ok(player.speed < before, 'harus melambat di rumput');
});

test('CollisionSystem: menabrak dekorasi memotong kecepatan', () => {
  const road = makeRoad();
  const player = new PlayerCar(CAR_STATS.skyRider);
  const collisions = new CollisionSystem();

  // segmen dengan dekorasi di sisi kanan
  const segment = road.segments.find((s) => s.sprites.some((sp) => sp.offset > 1));
  assert.ok(segment, 'harus ada segmen berdekorasi');

  const sprite = segment.sprites.find((sp) => sp.offset > 1);
  player.x = sprite.offset;
  player.speed = ROAD.baseSpeed * 0.9;

  const events = collisions.resolve(STEP, player, segment);
  assert.equal(events.hit, true);
  assert.ok(events.hitStrength > 0);
  assert.ok(player.speed <= ROAD.baseSpeed * 0.4, 'kecepatan jatuh setelah tabrakan');
});
