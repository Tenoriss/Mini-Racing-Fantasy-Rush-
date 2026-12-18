/**
 * EffectsSystem — semua efek visual yang menempel pada mobil:
 * semburan nitro (glow), garis kecepatan, asap drift, dan percikan tabrakan.
 *
 * Semua objek memakai pool: tidak ada pembuatan GameObject saat bermain.
 */

import Phaser from 'phaser';
import { damp } from '../utils/MathUtils.js';

const PARTICLE_COUNT = 28;
// Sprite mobil isometrik: buritan ada di kanan-atas, bukan di tengah-bawah.
// Nilai di bawah adalah fraksi lebar/tinggi sprite terhadap titik tumpunya.
const THRUSTER_X = 0.24;
const THRUSTER_Y = 0.4;

export default class EffectsSystem {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;
    this.boostVis = 0;
    this.emitTimer = 0;
    this.dustTimer = 0;

    const add = Phaser.BlendModes.ADD;

    this.glowLeft = scene.add
      .image(0, 0, 'fx_glow')
      .setBlendMode(add)
      .setDepth(62)
      .setVisible(false);
    this.glowRight = scene.add
      .image(0, 0, 'fx_glow')
      .setBlendMode(add)
      .setDepth(62)
      .setVisible(false);

    this.speedlines = scene.add
      .image(640, 360, 'fx_speedlines')
      .setBlendMode(add)
      .setDepth(86)
      .setAlpha(0);

    this.particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const image = scene.add
        .image(0, 0, 'fx_particle')
        .setDepth(61)
        .setVisible(false)
        .setBlendMode(add);
      this.particles.push({
        image,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
        life: 0,
        maxLife: 1,
        scale: 1,
        baseAlpha: 1,
      });
    }
  }

  reset() {
    this.boostVis = 0;
    this.speedlines.setAlpha(0);
    this.glowLeft.setVisible(false);
    this.glowRight.setVisible(false);
    for (const particle of this.particles) {
      particle.active = false;
      particle.image.setVisible(false);
    }
  }

  /**
   * @param {number} dt
   * @param {object} ctx { carX, carY, carW, carH, boosting, drifting, offRoad, speedPercent }
   */
  update(dt, ctx) {
    this.time += dt;
    this.boostVis = damp(this.boostVis, ctx.boosting ? 1 : 0, 9, dt);

    this.updateThrusters(ctx);
    this.updateSpeedlines();
    this.updateEmitters(dt, ctx);
    this.updateParticles(dt);
  }

  updateThrusters({ carX, carY, carW, carH, speedPercent }) {
    const baseSize = carW * 0.22;
    const intensity = 0.25 + speedPercent * 0.4 + this.boostVis * 0.9;
    const flicker = 0.85 + Math.sin(this.time * 42) * 0.15;
    const scale = (baseSize / 128) * (1 + this.boostVis * 0.45) * flicker;

    const x = carX + THRUSTER_X * carW;
    const y = carY - THRUSTER_Y * carH;

    this.glowLeft.setVisible(true);
    this.glowLeft.setPosition(x, y);
    this.glowLeft.setScale(scale);
    this.glowLeft.setAlpha(Math.min(1, intensity * flicker));
    this.glowLeft.setTint(this.boostVis > 0.4 ? 0xff8ad0 : 0x9ff4ff);

    // Sprite isometrik hanya punya satu knalpot yang terlihat.
    this.glowRight.setVisible(false);
  }

  updateSpeedlines() {
    const alpha = this.boostVis * 0.55;
    this.speedlines.setAlpha(alpha);
    // Jangan render quad layar penuh saat tidak boosting (hemat fill-rate)
    this.speedlines.setVisible(alpha > 0.02);
    this.speedlines.setScale(1 + this.boostVis * 0.06);
  }

  updateEmitters(dt, ctx) {
    const { carX, carY, carW, carH, drifting, offRoad } = ctx;
    const rearY = carY - carH * 0.06;

    if (drifting || offRoad) {
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = drifting ? 0.035 : 0.06;
        const color = offRoad ? 0x8fd8c8 : 0xc9b7ff;
        this.emit(carX - carW * 0.2, rearY, 1, color, 90, 190, 0.45);
        this.emit(carX + carW * 0.2, rearY, 1, color, 90, 190, 0.45);
      }
    } else {
      this.dustTimer = 0;
    }

    if (this.boostVis > 0.5) {
      this.emitTimer -= dt;
      if (this.emitTimer <= 0) {
        this.emitTimer = 0.05;
        this.emit(carX, rearY, 1, 0x8ff0ff, 60, 130, 0.3);
      }
    } else {
      this.emitTimer = 0;
    }
  }

  /** Pancaran percikan (dipakai saat menabrak dekorasi). */
  burst(x, y, count = 10, color = 0xffcf8a) {
    this.emit(x, y, count, color, 220, 460, 0.5);
  }

  emit(x, y, count, color, minSpeed, maxSpeed, life) {
    for (let i = 0; i < count; i += 1) {
      const particle = this.particles.find((p) => !p.active);
      if (!particle) return;

      const angle = Math.random() * Math.PI - Math.PI / 2;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);

      particle.active = true;
      particle.x = x + (Math.random() - 0.5) * 40;
      particle.y = y + (Math.random() - 0.5) * 16;
      particle.vx = Math.cos(angle) * speed * (Math.random() < 0.5 ? -1 : 1);
      particle.vy = Math.abs(Math.sin(angle)) * speed + 40;
      particle.gravity = 120;
      particle.maxLife = life * (0.7 + Math.random() * 0.6);
      particle.life = particle.maxLife;
      particle.scale = 0.35 + Math.random() * 0.5;
      particle.baseAlpha = 0.5 + Math.random() * 0.4;

      particle.image.setVisible(true);
      particle.image.setTint(color);
      particle.image.setPosition(particle.x, particle.y);
    }
  }

  updateParticles(dt) {
    for (const particle of this.particles) {
      if (!particle.active) continue;

      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        particle.image.setVisible(false);
        continue;
      }

      particle.vy += particle.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;

      const t = particle.life / particle.maxLife;
      particle.image.setPosition(particle.x, particle.y);
      particle.image.setAlpha(particle.baseAlpha * t);
      particle.image.setScale(particle.scale * (0.5 + t * 0.9));
    }
  }
}
