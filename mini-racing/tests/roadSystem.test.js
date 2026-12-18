import test from 'node:test';
import assert from 'node:assert/strict';

import RoadSystem from '../src/systems/RoadSystem.js';
import CameraSystem from '../src/systems/CameraSystem.js';
import PlayerCar from '../src/entities/PlayerCar.js';
import { buildTrack } from '../src/systems/TrackSystem.js';
import { CAR_STATS, GAME, ROAD } from '../src/config/gameConfig.js';

const makeRoad = () => new RoadSystem(buildTrack('sky-island'));

const makeView = (camera, player, playerY) => ({
  position: (player.z - camera.playerZ + 1e7) % 1e7,
  playerY,
  cameraX: player.x * ROAD.roadWidth * ROAD.cameraFollow,
  cameraDepth: camera.cameraDepth,
  cameraHeight: camera.cameraHeight,
  playerZ: camera.playerZ,
  width: GAME.width,
  height: GAME.height,
  drawDistance: ROAD.drawDistance,
});

test('trek sky-island punya segmen dan panjang yang konsisten', () => {
  const track = buildTrack('sky-island');
  assert.ok(track.segments.length > 500, 'trek harus cukup panjang');
  assert.equal(track.length, track.segments.length * ROAD.segmentLength);
  assert.ok(track.decor.length > 20, 'harus ada dekorasi pinggir jalan');
});

test('trek kembali ke ketinggian awal supaya loop tidak melompat', () => {
  const track = buildTrack('sky-island');
  const last = track.segments[track.segments.length - 1];
  assert.ok(Math.abs(last.y) < ROAD.segmentLength, 'elevasi akhir harus dekat nol');
});

test('findSegment membungkus posisi melewati akhir trek', () => {
  const road = makeRoad();
  const first = road.findSegment(0);
  const wrapped = road.findSegment(road.trackLength);
  assert.equal(first.index, wrapped.index);
  assert.equal(road.findSegment(-1).index, road.segments.length - 1, 'z negatif membungkus ke segmen terakhir');
});

test('elevationAt menginterpolasi ketinggian', () => {
  const road = makeRoad();
  assert.equal(road.elevationAt(0), road.segments[0].p1.world.y);
  const middle = road.elevationAt(ROAD.segmentLength / 2);
  const segment = road.segments[0];
  assert.ok(middle >= Math.min(segment.p1.world.y, segment.p2.world.y));
  assert.ok(middle <= Math.max(segment.p1.world.y, segment.p2.world.y));
});

test('proyeksi menghasilkan segmen terlihat yang valid', () => {
  const road = makeRoad();
  const camera = new CameraSystem(GAME.width, GAME.height);
  const player = new PlayerCar(CAR_STATS.skyRider);
  player.z = 4000;

  const view = makeView(camera, player, 0);
  const result = road.project(view);

  assert.ok(result.count > 100, `harus ada banyak segmen terlihat, dapat ${result.count}`);
  assert.equal(result.segments.length, result.count);

  for (let i = 0; i < result.count; i += 1) {
    const segment = result.segments[i];
    assert.ok(segment.p1.screen.y > segment.p2.screen.y, 'p1 harus lebih dekat (y lebih besar)');
    assert.ok(segment.p2.screen.y >= 0, 'tidak boleh di atas layar');
    assert.ok(Number.isFinite(segment.p1.screen.x), 'x harus berhingga');
    assert.ok(Number.isFinite(segment.p1.screen.w), 'lebar harus berhingga');
  }

  assert.ok(result.playerSegment, 'segmen pemain harus terdefinisi');
  assert.ok(result.playerPercent >= 0 && result.playerPercent < 1);
});

test('mobil melaju saat gas ditahan dan berhenti total tanpa gas', () => {
  const road = makeRoad();
  const player = new PlayerCar(CAR_STATS.skyRider);
  const segment = road.findSegment(player.z);

  for (let i = 0; i < 60; i += 1) {
    player.update(1 / 60, { throttle: true, brake: false, steer: 0 }, segment, road.trackLength);
  }
  assert.ok(player.speed > 0, 'kecepatan harus naik');
  const afterGas = player.speed;

  for (let i = 0; i < 600; i += 1) {
    player.update(1 / 60, { throttle: false, brake: true, steer: 0 }, segment, road.trackLength);
  }
  assert.ok(player.speed < afterGas, 'rem harus memperlambat');
  assert.ok(player.speed >= 0, 'kecepatan tidak boleh negatif');
});

test('setir menggeser mobil dan dibatasi lebar jalan', () => {
  const road = makeRoad();
  const player = new PlayerCar(CAR_STATS.skyRider);
  const segment = road.findSegment(player.z);

  for (let i = 0; i < 120; i += 1) {
    player.update(1 / 60, { throttle: true, brake: false, steer: 1 }, segment, road.trackLength);
  }
  assert.ok(player.x > 0, 'harus bergeser ke kanan');
  assert.ok(player.x <= 2.4, 'posisi lateral dibatasi');
});

test('kecepatan maksimum tidak pernah terlampaui', () => {
  const road = makeRoad();
  const player = new PlayerCar(CAR_STATS.skyRider);
  const segment = road.findSegment(player.z);

  for (let i = 0; i < 2000; i += 1) {
    player.update(1 / 60, { throttle: true, brake: false, steer: 0 }, segment, road.trackLength);
  }
  assert.ok(player.speed <= ROAD.baseSpeed);
  assert.equal(player.kmh, CAR_STATS.skyRider.maxSpeedKmh);
});
