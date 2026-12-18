/**
 * GarageScene — pilih mobil dari 20 kendaraan.
 *
 * Tampilan carousel: kartu kiri/kanan sebagai pratinjau, kartu tengah aktif.
 * Statistik benar-benar dipakai fisika (lihat PlayerCar & CollisionSystem).
 */

import Phaser from 'phaser';
import { CAR_STATS, GAME, TRACKS } from '../config/gameConfig.js';
import {
  THEME,
  bodyStyle,
  createBackdrop,
  drawPanel,
  drawRule,
  labelStyle,
  subtitleStyle,
  titleStyle,
} from '../ui/Theme.js';
import { CAR_IDS, loadProgress, saveProgress } from '../utils/Progress.js';

const CARD_W = 320;
const CARD_H = 296;
const CARD_Y = 292;
const SLOT_GAP = 300;
const CENTER_SPRITE_W = 232;
const SIDE_SPRITE_W = 132;

const STAT_ROWS = [
  { key: 'speed', label: 'KECEPATAN', max: 380, get: (c) => c.maxSpeedKmh },
  { key: 'accel', label: 'AKSELERASI', max: 1.3, get: (c) => c.accelerationMul },
  { key: 'brake', label: 'REM', max: 1.35, get: (c) => c.brakingMul },
  { key: 'steer', label: 'SETIR', max: 1.35, get: (c) => c.steeringMul },
  { key: 'grip', label: 'GRIP', max: 1.25, get: (c) => c.handling },
  { key: 'nitro', label: 'NITRO', max: 160, get: (c) => c.nitroCapacity },
];

export default class GarageScene extends Phaser.Scene {
  constructor() {
    super('GarageScene');
  }

  create() {
    const progress = loadProgress();
    this.track = TRACKS[progress.track];
    this.selectedIndex = Math.max(0, CAR_IDS.indexOf(progress.car));
    this.savedCarId = CAR_STATS[progress.car].id;

    this.backdrop = createBackdrop(this, this.track);

    this.add.text(GAME.width / 2, 54, 'GARASI', titleStyle(36)).setOrigin(0.5).setDepth(10);
    this.add
      .text(GAME.width / 2, 86, 'PILIH KENDARAAN — STATISTIK MEMENGARUHI HANDLING', subtitleStyle(12))
      .setOrigin(0.5)
      .setDepth(10);

    this.counter = this.add
      .text(GAME.width / 2, 118, '', { ...bodyStyle(14), color: THEME.muted })
      .setOrigin(0.5)
      .setDepth(10);

    this.slots = [
      this.buildSlot(-1),
      this.buildSlot(0),
      this.buildSlot(1),
    ];

    this.buildStats();
    this.buildFooter();

    const KeyCodes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: this.input.keyboard.addKey(KeyCodes.LEFT),
      leftAlt: this.input.keyboard.addKey(KeyCodes.A),
      right: this.input.keyboard.addKey(KeyCodes.RIGHT),
      rightAlt: this.input.keyboard.addKey(KeyCodes.D),
      confirm: this.input.keyboard.addKey(KeyCodes.ENTER),
      confirmAlt: this.input.keyboard.addKey(KeyCodes.SPACE),
      back: this.input.keyboard.addKey(KeyCodes.ESC),
    };

    this.refresh();
    window.__MR_SCENE = 'GarageScene';
  }

  buildSlot(offset) {
    const x = GAME.width / 2 + offset * SLOT_GAP;
    const container = this.add.container(x, CARD_Y).setDepth(offset === 0 ? 12 : 9);

    const bg = this.add.graphics();
    const glow = this.add
      .image(0, 6, 'fx_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.4)
      .setAlpha(0.2)
      .setTint(0x35e3ff);

    const image = this.add.image(0, 4, 'car_sedan').setOrigin(0.5, 0.5);

    const name = this.add
      .text(0, -108, '', {
        fontFamily: '"Orbitron", sans-serif',
        fontSize: '20px',
        fontStyle: '700',
        color: THEME.text,
      })
      .setOrigin(0.5);

    const klass = this.add.text(0, -80, '', subtitleStyle(11)).setOrigin(0.5);

    const tagline = this.add
      .text(0, 108, '', { ...labelStyle(11), color: THEME.dim })
      .setOrigin(0.5);

    const zone = this.add
      .zone(0, 0, CARD_W, CARD_H)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      const index = (this.selectedIndex + offset + CAR_IDS.length) % CAR_IDS.length;
      if (offset === 0) this.confirm();
      else this.select(index);
    });

    container.add([bg, glow, image, name, klass, tagline, zone]);
    return { offset, container, bg, glow, image, name, klass, tagline };
  }

  buildStats() {
    const g = this.add.graphics().setDepth(9);
    drawPanel(g, 200, 442, 880, 158, { alpha: 0.62 });

    this.statGraphics = this.add.graphics().setDepth(10);
    this.statLabels = STAT_ROWS.map((row, i) => {
      const col = i % 2;
      const line = Math.floor(i / 2);
      const x = 228 + col * 440;
      const y = 476 + line * 42;
      this.add.text(x, y, row.label, labelStyle(11)).setDepth(10).setOrigin(0, 0.5);
      return { row, x, y };
    });

    this.statValues = this.statLabels.map(({ x, y }) =>
      this.add
        .text(x + 372, y, '', { ...bodyStyle(13), color: THEME.text })
        .setDepth(10)
        .setOrigin(1, 0.5),
    );

    this.statBarRange = { offset: 116, width: 214, height: 8 };
    drawRule(g, 228, 456, 824, 0.14);
  }

  buildFooter() {
    this.footer = this.add
      .text(GAME.width / 2, 622, '', { ...bodyStyle(15), color: THEME.muted })
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(
        GAME.width / 2,
        654,
        '← →  GANTI MOBIL     ENTER  PILIH     ESC  KEMBALI',
        labelStyle(12),
      )
      .setOrigin(0.5)
      .setDepth(10);
  }

  select(index) {
    const total = CAR_IDS.length;
    this.selectedIndex = ((index % total) + total) % total;
    this.refresh();
  }

  refresh() {
    const total = CAR_IDS.length;

    this.slots.forEach((slot) => {
      const index = (this.selectedIndex + slot.offset + total) % total;
      const car = CAR_STATS[CAR_IDS[index]];
      const active = slot.offset === 0;

      const g = slot.bg;
      g.clear();
      g.fillStyle(active ? 0x0d2233 : THEME.panel, active ? 0.92 : 0.5);
      g.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);
      g.lineStyle(active ? 2 : 1, THEME.line, active ? 0.9 : 0.16);
      g.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);

      slot.container.setAlpha(active ? 1 : 0.55);
      slot.glow.setVisible(active);

      const source = this.textures.get(car.texture).getSourceImage();
      const width = active ? CENTER_SPRITE_W : SIDE_SPRITE_W;
      slot.image.setTexture(car.texture);
      slot.image.setDisplaySize(width, width * (source.height / source.width));
      slot.image.setY(active ? 4 : 26);

      slot.name.setText(car.name);
      slot.name.setColor(active ? THEME.text : THEME.muted);
      slot.name.setFontSize(active ? 20 : 15);
      slot.klass.setText(active ? car.klass.toUpperCase() : '');
      slot.tagline.setText(active ? `“${car.tagline}”` : '');
    });

    const car = CAR_STATS[CAR_IDS[this.selectedIndex]];
    this.counter.setText(`MOBIL ${this.selectedIndex + 1} DARI ${total}`);
    this.drawStats(car);

    const isCurrent = car.id === this.savedCarId;
    this.footer.setText(
      isCurrent
        ? 'MOBIL TERPASANG SEKARANG'
        : `ENTER UNTUK MEMASANG ${car.name}`,
    );
    this.footer.setColor(isCurrent ? THEME.muted : '#35e3ff');
  }

  drawStats(car) {
    const g = this.statGraphics;
    g.clear();

    this.statLabels.forEach(({ row, x, y }, i) => {
      const value = row.get(car);
      const ratio = Math.max(0.06, Math.min(1, value / row.max));
      const barX = x + this.statBarRange.offset;
      const barW = this.statBarRange.width;

      g.fillStyle(0x1b2337, 0.95);
      g.fillRoundedRect(barX, y - 4, barW, 8, 4);
      g.fillStyle(ratio > 0.82 ? THEME.accent : 0x35e3ff, 0.95);
      g.fillRoundedRect(barX, y - 4, barW * ratio, 8, 4);

      const shown =
        row.key === 'speed'
          ? `${Math.round(value)} km/j`
          : row.key === 'nitro'
            ? `${Math.round(value)}`
            : `${Math.round(ratio * 100)}`;
      this.statValues[i].setText(shown);
    });
  }

  confirm() {
    const car = CAR_STATS[CAR_IDS[this.selectedIndex]];
    this.savedCarId = car.id;
    saveProgress({ car: car.id });
    this.refresh();
    this.scene.start('MainMenuScene');
  }

  update(time, delta) {
    this.backdrop.update(Math.min(delta, 50) / 1000, 18);
    const { left, leftAlt, right, rightAlt, confirm, confirmAlt, back } = this.keys;

    if (Phaser.Input.Keyboard.JustDown(left) || Phaser.Input.Keyboard.JustDown(leftAlt)) {
      this.select(this.selectedIndex - 1);
    }
    if (Phaser.Input.Keyboard.JustDown(right) || Phaser.Input.Keyboard.JustDown(rightAlt)) {
      this.select(this.selectedIndex + 1);
    }
    if (
      Phaser.Input.Keyboard.JustDown(confirm) ||
      Phaser.Input.Keyboard.JustDown(confirmAlt)
    ) {
      this.confirm();
    }
    if (Phaser.Input.Keyboard.JustDown(back)) this.scene.start('MainMenuScene');
  }
}
