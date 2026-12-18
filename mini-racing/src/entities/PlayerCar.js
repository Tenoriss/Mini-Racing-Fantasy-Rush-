/**
 * PlayerCar — state & fisika mobil pemain.
 *
 * Tidak menyentuh Phaser sama sekali: hanya angka posisi/kecepatan.
 * Scene yang membaca state ini untuk menggambar sprite-nya.
 */

import { PHYSICS, ROAD } from '../config/gameConfig.js';
import { clamp, damp, increase, overlap } from '../utils/MathUtils.js';

const DECOR_WIDTH = 0.4; // lebar tabrakan dekorasi dalam satuan offset jalan

export default class PlayerCar {
  constructor(stats) {
    this.stats = stats;
    this.maxSpeed = ROAD.baseSpeed;
    this.playerWidth = ROAD.carWorldWidth / ROAD.roadWidth;

    this.events = { offRoad: false, hit: false, lapComplete: false };

    this.reset(0, 0);
  }

  reset(z = 0, y = 0) {
    this.x = 0;
    this.z = z;
    this.y = y;
    this.speed = 0;
    this.steer = 0;
    this.steerInput = 0;
    this.offRoad = false;
    this.events.offRoad = false;
    this.events.hit = false;
    this.events.lapComplete = false;
  }

  get speedPercent() {
    return clamp(this.speed / this.maxSpeed, 0, 1);
  }

  get kmh() {
    return Math.round(this.speedPercent * this.stats.maxSpeedKmh);
  }

  get frameKey() {
    if (this.steerInput < -0.1 || this.steer < -0.12) return 'player_left';
    if (this.steerInput > 0.1 || this.steer > 0.12) return 'player_right';
    return 'player_straight';
  }

  /**
   * @param {number} dt detik
   * @param {{throttle:boolean,brake:boolean,steer:number}} input
   * @param {object} segment segmen jalan tempat mobil berada
   * @param {number} trackLength panjang total trek
   */
  update(dt, input, segment, trackLength) {
    const events = this.events;
    events.offRoad = false;
    events.hit = false;
    events.lapComplete = false;

    this.steerInput = input.steer;
    this.steer = damp(this.steer, input.steer, 12, dt);

    const speedPercent = this.speedPercent;
    const steerStep = dt * PHYSICS.steerRate * this.stats.steeringMul * speedPercent;

    // Belok
    this.x += input.steer * steerStep;
    // Gaya sentrifugal: terdorong keluar tikungan
    this.x -= steerStep * speedPercent * segment.curve * ROAD.centrifugal;

    // Gas / rem / melambat alami
    if (input.throttle) {
      this.speed += this.maxSpeed * PHYSICS.acceleration * this.stats.accelerationMul * dt;
    } else if (input.brake) {
      this.speed -= this.maxSpeed * PHYSICS.braking * dt;
    } else {
      this.speed -= this.maxSpeed * PHYSICS.coastDecel * dt;
    }

    // Keluar aspal
    this.offRoad = Math.abs(this.x) > 1;
    if (this.offRoad) {
      if (this.speed > this.maxSpeed * PHYSICS.offRoadLimit) {
        this.speed -= this.maxSpeed * PHYSICS.offRoadDecel * dt;
      }

      for (const sprite of segment.sprites) {
        if (overlap(this.x, this.playerWidth, sprite.offset, DECOR_WIDTH, 0.8)) {
          this.speed = this.maxSpeed * PHYSICS.offRoadBounce;
          this.x += sprite.offset > 0 ? -0.06 : 0.06;
          events.hit = true;
          break;
        }
      }
      events.offRoad = true;
    }

    this.x = clamp(this.x, -2.4, 2.4);
    this.speed = clamp(this.speed, 0, this.maxSpeed);

    const previousZ = this.z;
    this.z = increase(this.z, dt * this.speed, trackLength);
    if (this.z < previousZ) events.lapComplete = true;

    return events;
  }
}
