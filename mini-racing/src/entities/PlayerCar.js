/**
 * PlayerCar — state & fisika mobil pemain.
 *
 * Tidak menyentuh Phaser sama sekali: hanya angka posisi/kecepatan.
 * Tabrakan & aspal licin ditangani CollisionSystem, nitro oleh NitroSystem.
 */

import { DRIFT, NITRO, PHYSICS, ROAD } from '../config/gameConfig.js';
import { clamp, damp, increase } from '../utils/MathUtils.js';

export default class PlayerCar {
  constructor(stats) {
    this.stats = stats;
    this.maxSpeed = ROAD.baseSpeed;
    this.playerWidth = ROAD.carWorldWidth / ROAD.roadWidth;

    this.reset(0, 0);
  }

  reset(z = 0, y = 0) {
    this.x = 0;
    this.z = z;
    this.previousZ = z;
    this.y = y;
    this.speed = 0;
    this.steer = 0;
    this.steerInput = 0;
    this.offRoad = false;
    this.drifting = false;
    this.driftAmount = 0;
    this.boost = 1;
    this.lapComplete = false;
  }

  /** Persentase kecepatan terhadap batas normal (bisa >1 saat nitro). */
  get speedPercent() {
    return clamp(this.speed / this.maxSpeed, 0, 1.4);
  }

  get kmh() {
    return Math.round((this.speed / this.maxSpeed) * this.stats.maxSpeedKmh);
  }

  get frameKey() {
    if (this.steerInput < -0.1 || this.steer < -0.12) return 'player_left';
    if (this.steerInput > 0.1 || this.steer > 0.12) return 'player_right';
    return 'player_straight';
  }

  /** Rotasi visual mobil (lebih dramatis saat drift). */
  get visualTilt() {
    return this.steer * (0.03 + this.driftAmount * 0.11);
  }

  /**
   * @param {number} dt detik
   * @param {{throttle:boolean,brake:boolean,steer:number,drift:boolean}} input
   * @param {object} segment segmen jalan tempat mobil berada
   * @param {number} trackLength panjang total trek
   * @param {{boost:number}} modifiers boost = pengali kecepatan dari nitro
   */
  update(dt, input, segment, trackLength, modifiers = {}) {
    this.boost = modifiers.boost ?? 1;
    const speedLimit = this.maxSpeed * this.boost;

    // --- Drift ---
    const wantsDrift =
      Boolean(input.drift) &&
      Math.abs(input.steer) >= DRIFT.minSteer &&
      this.speed > this.maxSpeed * DRIFT.minSpeedPercent &&
      !this.offRoad;

    this.drifting = wantsDrift;
    this.driftAmount = damp(this.driftAmount, this.drifting ? 1 : 0, this.drifting ? 9 : 5, dt);

    // --- Kemudi ---
    this.steerInput = input.steer;
    this.steer = damp(this.steer, input.steer, 12, dt);

    const speedPercent = clamp(this.speed / speedLimit, 0, 1);
    const grip = 1 + this.driftAmount * PHYSICS.driftSteerBonus;
    const steerStep = dt * PHYSICS.steerRate * this.stats.steeringMul * speedPercent * grip;

    this.x += input.steer * steerStep;
    // Gaya sentrifugal terdorong keluar tikungan (berkurang saat drift)
    this.x -=
      steerStep *
      speedPercent *
      segment.curve *
      (ROAD.centrifugal / (this.stats.handling || 1)) *
      (1 - this.driftAmount * PHYSICS.driftCentrifugal);

    // --- Gas / rem / melambat alami ---
    if (input.throttle) {
      const accel =
        speedLimit *
        PHYSICS.acceleration *
        this.stats.accelerationMul *
        (this.boost > 1 ? NITRO.boostAccel : 1);
      this.speed += accel * dt;
    } else if (input.brake) {
      this.speed -= speedLimit * PHYSICS.braking * this.stats.brakingMul * dt;
    } else {
      this.speed -= speedLimit * PHYSICS.coastDecel * dt;
    }

    // Gesekan tambahan saat drift
    if (this.drifting) this.speed -= speedLimit * PHYSICS.driftDrag * dt;

    this.x = clamp(this.x, -2.4, 2.4);
    this.speed = clamp(this.speed, 0, speedLimit);

    // --- Maju ---
    this.previousZ = this.z;
    this.z = increase(this.z, dt * this.speed, trackLength);
    this.lapComplete = this.z < this.previousZ;

    return this.lapComplete;
  }
}
