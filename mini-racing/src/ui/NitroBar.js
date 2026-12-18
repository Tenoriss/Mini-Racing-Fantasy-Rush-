/**
 * NitroBar — tangki NOS bergaya segmen, digambar di kanvas.
 * Hanya digambar ulang saat nilainya berubah.
 */

import { FONTS } from '../config/gameConfig.js';
import { clamp } from '../utils/MathUtils.js';

const SEGMENTS = 10;

export default class NitroBar {
  constructor(scene, x, y, width, height) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.lastRatio = -1;
    this.lastState = '';

    this.frame = scene.add.graphics().setDepth(120);
    this.fill = scene.add.graphics().setDepth(121);

    this.label = scene.add
      .text(x + width / 2, y - 14, 'NITRO', {
        fontFamily: `"${FONTS.body}", sans-serif`,
        fontSize: '12px',
        fontStyle: '600',
        color: 'rgba(139,176,197,0.95)',
      })
      .setOrigin(0.5)
      .setDepth(121);

    this.drawFrame();
    this.update(1, false, false);
  }

  drawFrame() {
    const g = this.frame;
    const { x, y, width, height } = this;
    g.clear();
    g.fillStyle(0x04060f, 0.55);
    g.fillRoundedRect(x - 6, y - 6, width + 12, height + 12, 10);
    g.lineStyle(1, 0x35e3ff, 0.25);
    g.strokeRoundedRect(x - 6, y - 6, width + 12, height + 12, 10);

    const gap = 3;
    const segHeight = (height - gap * (SEGMENTS - 1)) / SEGMENTS;
    for (let i = 0; i < SEGMENTS; i += 1) {
      const segY = y + i * (segHeight + gap);
      g.fillStyle(0x1b2337, 0.9);
      g.fillRoundedRect(x, segY, width, segHeight, 2);
    }
  }

  update(ratio, active, depleted) {
    const clamped = clamp(ratio, 0, 1);
    const state = active ? 'active' : depleted ? 'depleted' : 'idle';
    if (Math.abs(clamped - this.lastRatio) < 0.004 && state === this.lastState) return;

    this.lastRatio = clamped;
    this.lastState = state;

    const g = this.fill;
    const { x, y, width, height } = this;
    const gap = 3;
    const segHeight = (height - gap * (SEGMENTS - 1)) / SEGMENTS;
    const color = active ? 0xff3f96 : depleted ? 0x6b5b7d : 0x35e3ff;

    g.clear();
    const filled = clamped * SEGMENTS;

    for (let i = 0; i < SEGMENTS; i += 1) {
      const amount = clamp(filled - i, 0, 1);
      if (amount <= 0) break;
      const segY = y + i * (segHeight + gap) + segHeight * (1 - amount);
      const h = segHeight * amount;
      g.fillStyle(color, active ? 1 : 0.92);
      g.fillRoundedRect(x, segY, width, h, 2);
    }

    if (active) {
      g.fillStyle(0xffffff, 0.5);
      g.fillRoundedRect(x, y + segHeight * SEGMENTS - 4, width, 3, 1);
    }

    this.label.setColor(
      active ? '#ff8ac4' : depleted ? 'rgba(139,176,197,0.55)' : 'rgba(139,176,197,0.95)',
    );
  }
}
