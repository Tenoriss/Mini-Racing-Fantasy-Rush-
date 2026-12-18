/**
 * CollisionSystem — interaksi mobil dengan lingkungan:
 *  - keluar aspal (rumput) -> melambat
 *  - menabrak dekorasi pinggir jalan -> kecepatan jatuh + mobil terpental
 *
 * Hasil tiap frame dikembalikan sebagai objek event (dipakai RaceScene untuk
 * efek kamera/percikan). Bebas Phaser -> bisa diuji di Node.
 */

import { PHYSICS } from '../config/gameConfig.js';
import { clamp, overlap } from '../utils/MathUtils.js';

const DECOR_WIDTH = 0.4; // lebar tabrakan dekorasi (satuan offset jalan)
const GATE_KEY = 'checkpoint_gate';

export default class CollisionSystem {
  constructor() {
    this.events = { offRoad: false, hit: false, hitStrength: 0 };
  }

  reset() {
    this.events.offRoad = false;
    this.events.hit = false;
    this.events.hitStrength = 0;
  }

  /**
   * @param {number} dt detik
   * @param {import('../entities/PlayerCar.js').default} player
   * @param {object} segment segmen tempat mobil berada
   */
  resolve(dt, player, segment) {
    const events = this.events;
    events.offRoad = false;
    events.hit = false;
    events.hitStrength = 0;

    const offRoad = Math.abs(player.x) > 1;
    player.offRoad = offRoad;
    if (!offRoad) return events;

    events.offRoad = true;

    if (player.speed > player.maxSpeed * PHYSICS.offRoadLimit) {
      player.speed -= player.maxSpeed * PHYSICS.offRoadDecel * dt;
    }

    for (const sprite of segment.sprites) {
      if (sprite.key === GATE_KEY) continue; // gerbang tidak menabrak
      if (overlap(player.x, player.playerWidth, sprite.offset, DECOR_WIDTH, 0.8)) {
        events.hit = true;
        events.hitStrength = clamp(player.speed / player.maxSpeed, 0, 1);
        player.speed = player.maxSpeed * PHYSICS.offRoadBounce;
        player.x += sprite.offset > 0 ? -0.08 : 0.08;
        break;
      }
    }

    return events;
  }
}
