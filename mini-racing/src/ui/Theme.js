/**
 * Tema visual untuk layar menu (judul, panel, tombol).
 * Dipusatkan di sini supaya semua scene terlihat satu keluarga.
 */

import { FONTS, GAME, HORIZON_Y } from '../config/gameConfig.js';

export const THEME = {
  panel: 0x070b16,
  line: 0x35e3ff,
  accent: 0xff3f96,
  gold: 0xffd166,
  text: '#eaf7ff',
  muted: 'rgba(151,183,201,0.92)',
  dim: 'rgba(151,183,201,0.55)',
};

export function drawPanel(g, x, y, w, h, options = {}) {
  const {
    alpha = 0.55,
    radius = 14,
    stroke = THEME.line,
    strokeAlpha = 0.25,
    fill = THEME.panel,
  } = options;
  g.fillStyle(fill, alpha);
  g.fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(1, stroke, strokeAlpha);
  g.strokeRoundedRect(x, y, w, h, radius);
}

export const titleStyle = (size = 56) => ({
  fontFamily: `"${FONTS.display}", sans-serif`,
  fontSize: `${size}px`,
  fontStyle: '700',
  color: THEME.text,
});

export const subtitleStyle = (size = 14) => ({
  fontFamily: `"${FONTS.display}", sans-serif`,
  fontSize: `${size}px`,
  fontStyle: '700',
  color: '#ff3f96',
});

export const labelStyle = (size = 12) => ({
  fontFamily: `"${FONTS.body}", sans-serif`,
  fontSize: `${size}px`,
  fontStyle: '600',
  color: THEME.muted,
});

export const bodyStyle = (size = 15) => ({
  fontFamily: `"${FONTS.body}", sans-serif`,
  fontSize: `${size}px`,
  fontStyle: '600',
  color: THEME.text,
});

/** Garis pemisah tipis. */
export function drawRule(g, x, y, w, alpha = 0.18) {
  g.lineStyle(1, THEME.line, alpha);
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w, y);
  g.strokePath();
}

/** Latar langit + parallax untuk layar menu. */
export function createBackdrop(scene, track) {
  const width = GAME.width;
  const sky = scene.add.image(0, 0, track.sky).setOrigin(0, 0).setDepth(0);
  sky.setDisplaySize(width, GAME.height);

  const layer = (key, y, height, depth) => {
    const back = scene.add.image(0, y, key).setOrigin(0, 1).setDepth(depth);
    const front = scene.add.image(width, y, key).setOrigin(0, 1).setDepth(depth);
    back.setDisplaySize(width, height);
    front.setDisplaySize(width, height);
    if (track.treesTint && depth === 2) {
      back.setTint(track.treesTint);
      front.setTint(track.treesTint);
    }
    return { back, front, baseY: y };
  };

  const hills = layer(track.hills, HORIZON_Y + 2, 336, 1);
  const trees = layer(track.trees, HORIZON_Y + 6, 240, 2);

  // Bidang tanah: gradasi gelap supaya teks menu tetap terbaca di atas langit.
  const ground = scene.add.graphics().setDepth(3);
  const span = GAME.height - HORIZON_Y;
  ground.fillGradientStyle(0x05030f, 0x05030f, 0x05030f, 0x05030f, 0.5, 0.5, 0.96, 0.96);
  ground.fillRect(0, HORIZON_Y, GAME.width, span);
  ground.fillStyle(track.palette?.rumbleLight ?? 0x35e3ff, 0.22);
  ground.fillRect(0, HORIZON_Y - 1, GAME.width, 2);

  const apply = (target, offset) => {
    const shift = ((offset % width) + width) % width;
    target.back.x = -shift;
    target.front.x = width - shift;
  };

  return {
    update(dt, speed = 26) {
      this.offset = (this.offset || 0) + speed * dt;
      apply(hills, this.offset * 0.35);
      apply(trees, this.offset);
    },
  };
}
