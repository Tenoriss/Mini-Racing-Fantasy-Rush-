/**
 * Tes FASE 3: registri trek/mobil, trek kedua, dan progres pemain.
 * Semua modul di bawah ini bebas Phaser sehingga bisa dijalankan di Node.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CAR_STATS,
  DEFAULT_CAR,
  DEFAULT_TRACK,
  TRACKS,
} from '../src/config/gameConfig.js';
import {
  buildCrystalCanyon,
  buildTrack,
  TRACK_IDS as BUILDER_IDS,
} from '../src/systems/TrackSystem.js';
import RoadSystem from '../src/systems/RoadSystem.js';

/* ---------------------------- registri ---------------------------- */

test('ada dua trek dan konfigurasinya lengkap', () => {
  const ids = Object.keys(TRACKS);
  assert.deepEqual(ids.sort(), ['crystal-canyon', 'sky-island']);
  assert.ok(TRACKS[DEFAULT_TRACK], 'DEFAULT_TRACK harus ada di TRACKS');

  for (const track of Object.values(TRACKS)) {
    assert.equal(track.id.length > 0, true);
    for (const key of ['name', 'subtitle', 'sky', 'hills', 'trees']) {
      assert.equal(typeof track[key], 'string', `${track.id}.${key} harus string`);
    }
    assert.ok(track.laps >= 1 && track.laps <= 5);
    assert.ok(track.difficulty >= 1 && track.difficulty <= 3);

    const p = track.palette;
    for (const key of [
      'roadLight',
      'roadDark',
      'grassLight',
      'grassDark',
      'rumbleLight',
      'rumbleDark',
      'lane',
      'fog',
    ]) {
      assert.equal(typeof p[key], 'number', `${track.id}.palette.${key} harus angka warna`);
    }
  }
});

test('ada 20 mobil dengan statistik valid', () => {
  const ids = Object.keys(CAR_STATS);
  assert.equal(ids.length, 20);
  assert.ok(CAR_STATS[DEFAULT_CAR], 'DEFAULT_CAR harus ada di CAR_STATS');

  for (const car of Object.values(CAR_STATS)) {
    assert.ok(car.id.length > 0);
    assert.ok(car.name.length > 0);
    assert.ok(car.maxSpeedKmh > 200 && car.maxSpeedKmh < 500);
    for (const key of [
      'accelerationMul',
      'brakingMul',
      'steeringMul',
      'handling',
    ]) {
      assert.ok(car[key] > 0.3 && car[key] < 2, `${car.id}.${key} di luar rentang wajar`);
    }
    assert.ok(car.nitroCapacity >= 60 && car.nitroCapacity <= 200);
  }

  // Setiap mobil punya paket statistik yang unik (bukan salinan).
  const signature = (c) =>
    [c.maxSpeedKmh, c.accelerationMul, c.brakingMul, c.steeringMul, c.handling, c.nitroCapacity].join('|');
  assert.equal(new Set(Object.values(CAR_STATS).map(signature)).size, 20);

  // Setiap mobil punya sprite sendiri + kelas.
  const textures = new Set(Object.values(CAR_STATS).map((c) => c.texture));
  assert.equal(textures.size, 20);
  for (const car of Object.values(CAR_STATS)) {
    assert.equal(car.texture, `car_${car.id}`);
    assert.ok(car.klass && car.klass.length > 0);
  }
});

/* ----------------------------- trek ------------------------------- */

test('pembangun trek terdaftar dan menghasilkan geometri konsisten', () => {
  assert.deepEqual([...BUILDER_IDS].sort(), ['crystal-canyon', 'sky-island']);

  for (const id of Object.keys(TRACKS)) {
    const layout = buildTrack(id);
    assert.ok(layout.segments.length >= 1200, `${id} terlalu pendek`);
    assert.equal(layout.length, layout.segments.length * layout.segmentLength);
    assert.equal(layout.checkpoints.length, 3, `${id} harus punya 3 checkpoint`);
    assert.ok(layout.checkpoints.every((i) => i > 0 && i < layout.segments.length));
    assert.ok(layout.decor.length > 20, `${id} butuh dekor`);
  }
});

test('crystal canyon lebih menantang dari sky island', () => {
  const sky = buildTrack('sky-island');
  const canyon = buildCrystalCanyon();

  const spread = (layout) => {
    const curves = layout.segments.map((s) => s.curve);
    const total = curves.length;
    return {
      max: Math.max(...curves.map(Math.abs)),
      density: curves.filter((c) => c !== 0).length / total,
    };
  };

  const a = spread(sky);
  const b = spread(canyon);

  assert.ok(b.max > a.max, 'tikungan canyon harus lebih tajam');
  assert.ok(b.density > a.density, 'canyon harus lebih padat tikungan');

  // Canyon punya turunan panjang: penurunan per segmen lebih ekstrem.
  const maxDrop = (layout) =>
    Math.abs(
      Math.min(
        ...layout.segments.map((s, i) => (i ? s.y - layout.segments[i - 1].y : 0)),
      ),
    );

  assert.ok(maxDrop(canyon) > maxDrop(sky), 'canyon harus punya turunan lebih dalam');
});

/* --------------------------- palet jalan -------------------------- */

test('RoadSystem memakai palet trek, bukan warna tetap', () => {
  const sky = new RoadSystem({ ...buildTrack('sky-island'), palette: TRACKS['sky-island'].palette });
  const canyon = new RoadSystem({
    ...buildCrystalCanyon(),
    palette: TRACKS['crystal-canyon'].palette,
  });

  assert.notDeepEqual(sky.colors, canyon.colors);
  assert.equal(sky.laneColor, TRACKS['sky-island'].palette.lane);
  assert.equal(canyon.laneColor, TRACKS['crystal-canyon'].palette.lane);

  const band = canyon.segments[0];
  assert.equal(band.color, canyon.colors[0]);
  assert.equal(band.color.road, TRACKS['crystal-canyon'].palette.roadLight);
  // Band bergantian tiap blok rumble.
  const alt = canyon.segments[sky.rumbleLength];
  assert.equal(alt.color, canyon.colors[1]);
});

test('RoadSystem tetap jalan tanpa palet (fallback aman)', () => {
  const road = new RoadSystem(buildTrack('sky-island'));
  assert.equal(road.colors.length, 2);
  assert.ok(road.colors[0].road > 0);
  assert.ok(road.colors[0].rumble > 0);
});

/* --------------------- posisi mobil di layar ---------------------- */

test('spriteScreenX: mobil ikut bergeser searah dengan posisinya di jalan', async () => {
  const { spriteScreenX } = await import('../src/utils/MathUtils.js');
  const roadWidth = 2000;
  const scale = 0.001; // kira-kira skala proyeksi di belakang mobil
  const width = 1280;
  const center = 640;

  // Di tengah jalan -> tepat di titik tengah.
  assert.equal(spriteScreenX(center, 0, roadWidth, scale, width), center);

  // Ke kanan -> bertambah, ke kiri -> berkurang (regresi: dulu terbalik).
  const right = spriteScreenX(center, 0.6, roadWidth, scale, width);
  const left = spriteScreenX(center, -0.6, roadWidth, scale, width);
  assert.ok(right > center, 'mobil di kanan harus tampil di kanan titik tengah');
  assert.ok(left < center, 'mobil di kiri harus tampil di kiri titik tengah');
  assert.equal(Math.round(right - center), Math.round(0.6 * roadWidth * scale * (width / 2)));
  assert.equal(Math.round(center - left), Math.round(0.6 * roadWidth * scale * (width / 2)));
});
