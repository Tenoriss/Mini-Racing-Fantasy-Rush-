/**
 * Speedometer — busur kecepatan bergaya arcade, digambar langsung di kanvas.
 * Statis (piringan + angka) digambar sekali; jarum & busur aktif tiap frame.
 */

import { FONTS } from '../config/gameConfig.js';
import { clamp, damp } from '../utils/MathUtils.js';

const START_DEG = 140;
const SWEEP_DEG = 260;

const toRad = (deg) => (deg * Math.PI) / 180;

export default class Speedometer {
  constructor(scene, x, y, { radius = 112, maxKmh = 320, redlineStart = 320 } = {}) {
    this.scene = scene;
    this.radius = radius;
    this.maxKmh = maxKmh;
    this.redlineStart = redlineStart;
    this.displayKmh = 0;
    this.angle = START_DEG;

    this.container = scene.add.container(x, y).setDepth(120);

    this.base = scene.add.graphics();
    this.dynamic = scene.add.graphics();
    this.needle = scene.add.graphics();

    this.valueText = scene.add
      .text(0, radius * 0.46, '0', {
        fontFamily: `"${FONTS.display}", sans-serif`,
        fontSize: '40px',
        fontStyle: '700',
        color: '#eaf7ff',
      })
      .setOrigin(0.5);

    this.unitText = scene.add
      .text(0, radius * 0.75, 'KM/JAM', {
        fontFamily: `"${FONTS.body}", sans-serif`,
        fontSize: '13px',
        fontStyle: '600',
        color: 'rgba(141,178,199,0.9)',
      })
      .setOrigin(0.5);

    this.container.add([this.base, this.dynamic, this.needle, this.valueText, this.unitText]);

    this.drawBase();
    this.drawNeedle();
  }

  drawBase() {
    const g = this.base;
    const r = this.radius;
    g.clear();

    g.fillStyle(0x05070f, 0.55);
    g.fillCircle(0, 0, r + 10);

    g.lineStyle(1.5, 0x35e3ff, 0.28);
    g.strokeCircle(0, 0, r + 10);

    g.lineStyle(2, 0x8fb6c9, 0.18);
    g.beginPath();
    g.arc(0, 0, r - 26, toRad(START_DEG), toRad(START_DEG + SWEEP_DEG), false);
    g.strokePath();

    // Zona redline (di atas kecepatan normal tanpa nitro)
    const redlineRatio = Math.min(1, this.redlineStart / this.maxKmh);
    if (redlineRatio < 1) {
      g.lineStyle(3, 0xff3f96, 0.55);
      g.beginPath();
      g.arc(
        0,
        0,
        r - 26,
        toRad(START_DEG + SWEEP_DEG * redlineRatio),
        toRad(START_DEG + SWEEP_DEG),
        false,
      );
      g.strokePath();
    }

    const steps = Math.round(this.maxKmh / 20);
    const majorEvery = 5;
    for (let i = 0; i <= steps; i += 1) {
      const ratio = i / steps;
      const deg = START_DEG + SWEEP_DEG * ratio;
      const rad = toRad(deg);
      const major = i % majorEvery === 0;
      const inner = major ? r - 30 : r - 18;
      const outer = r - 4;

      g.lineStyle(major ? 3 : 1.5, major ? 0xd8e9ff : 0x7fa6bb, major ? 0.9 : 0.45);
      g.beginPath();
      g.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      g.lineTo(Math.cos(rad) * outer, Math.sin(rad) * outer);
      g.strokePath();

      if (major && i !== 0 && i !== steps) {
        const labelRadius = r - 50;
        this.container.add(
          this.scene.add
            .text(Math.cos(rad) * labelRadius, Math.sin(rad) * labelRadius, String(i * (this.maxKmh / steps)), {
              fontFamily: `"${FONTS.body}", sans-serif`,
              fontSize: '13px',
              fontStyle: '600',
              color: 'rgba(160,196,214,0.85)',
            })
            .setOrigin(0.5),
        );
      }
    }
  }

  drawNeedle() {
    const g = this.needle;
    const r = this.radius;
    g.clear();
    g.fillStyle(0xff3f96, 0.95);
    g.fillCircle(0, 0, 7);
    g.lineStyle(4, 0xff3f96, 0.95);
    g.beginPath();
    g.moveTo(-14, 0);
    g.lineTo(r - 34, 0);
    g.strokePath();
    g.fillStyle(0xeaf7ff, 1);
    g.fillCircle(0, 0, 3.5);
  }

  /** @param {number} kmh kecepatan aktual @param {number} dt detik */
  update(kmh, dt) {
    this.displayKmh = damp(this.displayKmh, kmh, 14, dt);
    const ratio = clamp(this.displayKmh / this.maxKmh, 0, 1);
    const angle = START_DEG + SWEEP_DEG * ratio;

    this.angle = damp(this.angle, angle, 18, dt);
    this.needle.setRotation(toRad(this.angle));

    const g = this.dynamic;
    g.clear();
    // busur terisi sesuai kecepatan
    g.lineStyle(7, ratio > 0.82 ? 0xff3f96 : 0x35e3ff, 0.75);
    g.beginPath();
    g.arc(0, 0, this.radius - 14, toRad(START_DEG), toRad(this.angle), false);
    g.strokePath();

    const shown = Math.round(this.displayKmh);
    if (shown !== this._shown) {
      this._shown = shown;
      this.valueText.setText(String(shown));
    }
  }
}
