/**
 * TrackSystem — definisi trek modular.
 *
 * Sebuah trek hanyalah daftar segmen { curve, y } (y = ketinggian absolut dunia)
 * plus daftar dekorasi pinggir jalan. RoadSystem yang mengubahnya jadi geometri
 * yang bisa diproyeksikan. Menambah trek baru = menambah satu fungsi builder.
 */

import { ROAD } from '../config/gameConfig.js';
import { easeIn, easeInOut, makeRandom } from '../utils/MathUtils.js';

const LENGTH = { NONE: 0, SHORT: 25, MEDIUM: 50, LONG: 100 };
const HILL = { NONE: 0, LOW: 20, MEDIUM: 40, HIGH: 60 };
const CURVE = { NONE: 0, EASY: 2, MEDIUM: 4, HARD: 6 };

const DECOR_TYPES = ['crystal', 'rock', 'pillar', 'palm', 'banner'];

export class TrackBuilder {
  constructor(segmentLength = ROAD.segmentLength) {
    this.segmentLength = segmentLength;
    this.segments = [];
    this.decor = [];
    this.checkpoints = [];
  }

  get lastY() {
    return this.segments.length === 0 ? 0 : this.segments[this.segments.length - 1].y;
  }

  addSegment(curve, y) {
    this.segments.push({ curve, y });
  }

  /** Tambah tikungan + tanjakan dengan easing masuk/keluar. */
  addRoad(enter, hold, leave, curve, heightDelta) {
    const startY = this.lastY;
    const endY = startY + heightDelta * this.segmentLength;
    const total = enter + hold + leave;

    for (let n = 0; n < enter; n += 1) {
      this.addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    }
    for (let n = 0; n < hold; n += 1) {
      this.addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    }
    for (let n = 0; n < leave; n += 1) {
      this.addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
    }
  }

  addStraight(num = LENGTH.MEDIUM) {
    this.addRoad(num, num, num, 0, 0);
  }

  addCurve(num = LENGTH.MEDIUM, curve = CURVE.MEDIUM, height = HILL.NONE) {
    this.addRoad(num, num, num, curve, height);
  }

  addHill(num = LENGTH.MEDIUM, height = HILL.MEDIUM) {
    this.addRoad(num, num, num, 0, height);
  }

  addSCurves() {
    this.addRoad(LENGTH.MEDIUM, LENGTH.MEDIUM, LENGTH.MEDIUM, -CURVE.EASY, HILL.NONE);
    this.addRoad(LENGTH.MEDIUM, LENGTH.MEDIUM, LENGTH.MEDIUM, CURVE.MEDIUM, HILL.MEDIUM);
    this.addRoad(LENGTH.MEDIUM, LENGTH.MEDIUM, LENGTH.MEDIUM, CURVE.EASY, -HILL.LOW);
    this.addRoad(LENGTH.MEDIUM, LENGTH.MEDIUM, LENGTH.MEDIUM, -CURVE.EASY, HILL.MEDIUM);
    this.addRoad(LENGTH.MEDIUM, LENGTH.MEDIUM, LENGTH.MEDIUM, -CURVE.MEDIUM, -HILL.MEDIUM);
  }

  addLowRollingHills(num = LENGTH.SHORT, height = HILL.LOW) {
    this.addRoad(num, num, num, 0, height / 2);
    this.addRoad(num, num, num, 0, -height);
    this.addRoad(num, num, num, 0, height);
    this.addRoad(num, num, num, 0, 0);
    this.addRoad(num, num, num, 0, height / 2);
    this.addRoad(num, num, num, 0, 0);
  }

  addBumps() {
    for (let i = 0; i < 8; i += 1) {
      this.addRoad(10, 10, 10, 0, i % 2 === 0 ? 5 : -4);
    }
  }

  addDownhillToEnd(num = 200) {
    this.addRoad(num, num, num, -CURVE.EASY, -this.lastY / this.segmentLength);
  }

  /**
   * Sebar dekorasi di pinggir trek (deterministik lewat seed).
   * Offset positif = kanan, negatif = kiri (dalam satuan setengah lebar jalan).
   */
  scatterDecor({ start = 0, step = 9, seed = 2024 } = {}) {
    const random = makeRandom(seed);
    let side = 1;
    for (let index = start; index < this.segments.length - 4; index += step) {
      const count = random() < 0.35 ? 2 : 1;
      for (let c = 0; c < count; c += 1) {
        const offset = side * (1.22 + random() * 1.6);
        const type = DECOR_TYPES[Math.floor(random() * DECOR_TYPES.length)];
        this.decor.push({ index, key: `decor_${type}`, offset });
        side *= -1;
      }
    }
  }

  /** Tandai segmen sebagai gerbang checkpoint (fraksi 0..1 dari panjang trek). */
  addCheckpoints(fractions) {
    const total = this.segments.length;
    this.checkpoints = fractions.map((fraction) => Math.floor(total * fraction));
  }

  build() {
    return {
      segments: this.segments,
      decor: this.decor,
      checkpoints: this.checkpoints,
      length: this.segments.length * this.segmentLength,
      segmentLength: this.segmentLength,
    };
  }
}

/** Trek pertama: SKY ISLAND — pulau melayang, banyak tanjakan & tikungan lebar. */
export function buildSkyIsland() {
  const track = new TrackBuilder();

  track.addStraight(LENGTH.SHORT);
  track.addLowRollingHills();
  track.addSCurves();
  track.addCurve(LENGTH.MEDIUM, CURVE.MEDIUM, HILL.NONE);
  track.addBumps();
  track.addLowRollingHills();
  track.addCurve(LENGTH.LONG * 2, CURVE.MEDIUM, HILL.MEDIUM);
  track.addStraight(LENGTH.MEDIUM);
  track.addHill(LENGTH.MEDIUM, HILL.HIGH);
  track.addSCurves();
  track.addCurve(LENGTH.LONG, -CURVE.MEDIUM, HILL.NONE);
  track.addHill(LENGTH.LONG, HILL.HIGH);
  track.addCurve(LENGTH.LONG, CURVE.MEDIUM, -HILL.MEDIUM);
  track.addBumps();
  track.addHill(LENGTH.LONG, -HILL.MEDIUM);
  track.addStraight(LENGTH.MEDIUM);
  track.addSCurves();
  track.addDownhillToEnd();

  track.addCheckpoints([0.25, 0.5, 0.75]);
  track.scatterDecor({ seed: 20241216 });
  return track.build();
}

/** Trek kedua: CRYSTAL CANYON — tikungan lebih tajam, turunan panjang. */
export function buildCrystalCanyon() {
  const track = new TrackBuilder();

  track.addStraight(LENGTH.SHORT);
  track.addCurve(LENGTH.SHORT, CURVE.HARD, HILL.LOW);
  track.addCurve(LENGTH.SHORT, -CURVE.HARD, HILL.LOW);
  track.addHill(LENGTH.MEDIUM, HILL.HIGH);
  track.addSCurves();
  track.addCurve(LENGTH.MEDIUM, CURVE.MEDIUM, -HILL.MEDIUM);
  track.addBumps();
  track.addCurve(LENGTH.LONG, -CURVE.HARD, HILL.NONE);
  track.addStraight(LENGTH.SHORT);
  track.addHill(LENGTH.MEDIUM, -HILL.HIGH);
  track.addSCurves();
  track.addCurve(LENGTH.MEDIUM, CURVE.HARD, HILL.MEDIUM);
  track.addBumps();
  track.addStraight(LENGTH.MEDIUM);
  track.addCurve(LENGTH.LONG, CURVE.MEDIUM, HILL.NONE);
  track.addDownhillToEnd();

  track.addCheckpoints([0.25, 0.5, 0.75]);
  track.scatterDecor({ seed: 778899 });
  return track.build();
}

const TRACK_BUILDERS = {
  'sky-island': buildSkyIsland,
  'crystal-canyon': buildCrystalCanyon,
};

export function buildTrack(id) {
  const builder = TRACK_BUILDERS[id];
  if (!builder) throw new Error(`Trek tidak dikenal: ${id}`);
  return builder();
}

export const TRACK_IDS = Object.keys(TRACK_BUILDERS);
