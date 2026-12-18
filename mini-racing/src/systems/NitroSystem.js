/**
 * NitroSystem — mengelola tangki nitro (NOS).
 *
 * Aturan:
 *  - Tahan SPACE untuk memakai; tangki terkuras selama dipakai.
 *  - Mengisi ulang lambat saat diam, lebih cepat saat drift.
 *  - Setelah habis harus terisi sampai `minToResume` sebelum bisa dipakai lagi
 *    (mencegah on/off yang menggelitik saat tangki kritis).
 *
 * Bebas Phaser -> bisa diuji di Node.
 */

import { NITRO } from '../config/gameConfig.js';
import { clamp } from '../utils/MathUtils.js';

export default class NitroSystem {
  constructor(config = NITRO) {
    this.config = config;
    this.capacity = config.capacity;
    this.amount = config.startAmount ?? config.capacity;
    this.active = false;
    this.depleted = false;
    this.usedThisFrame = 0;
  }

  reset() {
    this.amount = this.config.startAmount ?? this.config.capacity;
    this.active = false;
    this.depleted = false;
    this.usedThisFrame = 0;
  }

  get ratio() {
    return clamp(this.amount / this.capacity, 0, 1);
  }

  get boostMultiplier() {
    return this.active ? this.config.boostMultiplier : 1;
  }

  get canUse() {
    return !this.depleted && this.amount > 0.001;
  }

  /** Tambah nitro (dipakai checkpoint). */
  add(value) {
    this.amount = clamp(this.amount + value, 0, this.capacity);
    if (this.depleted && this.amount >= this.config.minToResume) this.depleted = false;
    return this.amount;
  }

  /**
   * @param {number} dt detik
   * @param {{wantsNitro:boolean, drifting:boolean, moving:boolean}} ctx
   * @returns {{active:boolean, ratio:number}}
   */
  update(dt, { wantsNitro = false, drifting = false, moving = true } = {}) {
    const wasActive = this.active;
    const wanted = wantsNitro && moving && this.canUse;

    if (wanted) {
      this.active = true;
      this.amount -= this.config.drainPerSecond * dt;
      this.usedThisFrame = this.config.drainPerSecond * dt;
      if (this.amount <= 0) {
        this.amount = 0;
        this.active = false;
        this.depleted = true;
      }
    } else {
      this.active = false;
      this.usedThisFrame = 0;
      const regen = drifting ? this.config.driftRegenPerSecond : this.config.regenPerSecond;
      this.amount = clamp(this.amount + regen * dt, 0, this.capacity);
      if (this.depleted && this.amount >= this.config.minToResume) this.depleted = false;
    }

    this.justActivated = this.active && !wasActive;
    return { active: this.active, ratio: this.ratio };
  }
}
