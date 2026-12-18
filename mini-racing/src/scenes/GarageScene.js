/**
 * GarageScene — pilih mobil. Statistik benar-benar memengaruhi fisika.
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

const CARD_W = 300;
const CARD_H = 268;
const CARD_Y = 300;

const STAT_ROWS = [
  { key: 'speed', label: 'KECEPATAN', max: 360, get: (c) => c.maxSpeedKmh },
  { key: 'accel', label: 'AKSELERASI', max: 1.3, get: (c) => c.accelerationMul },
  { key: 'brake', label: 'REM', max: 1.35, get: (c) => c.brakingMul },
  { key: 'steer', label: 'SETIR', max: 1.25, get: (c) => c.steeringMul },
  { key: 'grip', label: 'GRIP', max: 1.3, get: (c) => c.handling },
  { key: 'nitro', label: 'NITRO', max: 140, get: (c) => c.nitroCapacity },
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

    this.add.text(GAME.width / 2, 58, 'GARASI', titleStyle(40)).setOrigin(0.5).setDepth(10);
    this.add
      .text(GAME.width / 2, 94, 'PILIH MOBIL — STATISTIK MEMENGARUHI HANDLING', subtitleStyle(13))
      .setOrigin(0.5)
      .setDepth(10);

    this.cards = CAR_IDS.map((id, index) => this.buildCard(CAR_STATS[id], index));

    this.buildStats();
    this.buildFooter();

    const KeyCodes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: this.input.keyboard.addKey(KeyCodes.LEFT),
      leftAlt: this.input.keyboard.addKey(KeyCodes.A),
      right: this.input.keyboard.addKey(KeyCodes.RIGHT),
      rightAlt: this.input.keyboard.addKey(KeyCodes.D),
      confirm: this.input.keyboard.addKey(KeyCodes.ENTER),
      back: this.input.keyboard.addKey(KeyCodes.ESC),
    };

    this.refresh();
    window.__MR_SCENE = 'GarageScene';
  }

  buildCard(car, index) {
    const x = GAME.width / 2 + (index - (CAR_IDS.length - 1) / 2) * (CARD_W + 34);
    const container = this.add.container(x, CARD_Y).setDepth(10);

    const bg = this.add.graphics();
    const glow = this.add.image(0, 64, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setScale(2.1);
    glow.setTint(0x35e3ff);
    glow.setAlpha(0.22);

    const carImage = this.add.image(0, 96, 'player_straight').setOrigin(0.5, 1);
    carImage.setDisplaySize(230, 153);
    carImage.setTint(car.tint);

    const name = this.add
      .text(0, -86, car.name, {
        fontFamily: '"Orbitron", sans-serif',
        fontSize: '19px',
        fontStyle: '700',
        color: THEME.text,
      })
      .setOrigin(0.5);

    const tagline = this.add
      .text(0, -58, car.tagline, { ...labelStyle(11), color: THEME.dim })
      .setOrigin(0.5);

    const zone = this.add
      .zone(0, 0, CARD_W, CARD_H)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      if (this.selectedIndex === index) this.confirm();
      else this.select(index);
    });

    container.add([bg, glow, carImage, name, tagline, zone]);
    return { container, bg, carImage, glow, name, tagline, x };
  }

  buildStats() {
    const g = this.add.graphics().setDepth(9);
    drawPanel(g, 200, 452, 880, 170, { alpha: 0.55 });

    this.statGraphics = this.add.graphics().setDepth(10);
    this.statLabels = STAT_ROWS.map((row, i) => {
      const col = i % 2;
      const line = Math.floor(i / 2);
      const x = 228 + col * 440;
      const y = 482 + line * 46;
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
    this.statsX = 228;
    this.statsY = 482;
    drawRule(g, 228, 470, 824, 0.14);
  }

  buildFooter() {
    this.footer = this.add
      .text(GAME.width / 2, 656, '', { ...bodyStyle(15), color: THEME.muted })
      .setOrigin(0.5)
      .setDepth(10);

    const hint = this.add
      .text(
        GAME.width / 2,
        692,
        '← →  GANTI MOBIL     ENTER  PILIH     ESC  KEMBALI',
        labelStyle(12),
      )
      .setOrigin(0.5)
      .setDepth(10);
    void hint;
  }

  select(index) {
    this.selectedIndex = (index + CAR_IDS.length) % CAR_IDS.length;
    this.refresh();
  }

  refresh() {
    this.cards.forEach((card, i) => {
      const active = i === this.selectedIndex;
      const g = card.bg;
      g.clear();
      g.fillStyle(active ? 0x0d2233 : THEME.panel, active ? 0.9 : 0.45);
      g.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);
      g.lineStyle(active ? 2 : 1, active ? THEME.line : 0x35e3ff, active ? 0.9 : 0.18);
      g.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);

      card.container.setScale(active ? 1.04 : 0.96);
      card.container.setAlpha(active ? 1 : 0.62);
      card.glow.setVisible(active);
      card.name.setColor(active ? THEME.text : THEME.muted);
    });

    const car = CAR_STATS[CAR_IDS[this.selectedIndex]];
    this.drawStats(car);

    const isCurrent = car.id === this.savedCarId;
    this.footer.setText(isCurrent ? 'MOBIL TERPASANG SEKARANG' : 'ENTER UNTUK MEMASANG MOBIL INI');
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
    saveProgress({ car: CAR_IDS[this.selectedIndex] });
    this.refresh();
    this.scene.start('MainMenuScene');
  }

  update(time, delta) {
    this.backdrop.update(Math.min(delta, 50) / 1000, 18);
    const { left, leftAlt, right, rightAlt, confirm, back } = this.keys;

    if (Phaser.Input.Keyboard.JustDown(left) || Phaser.Input.Keyboard.JustDown(leftAlt)) {
      this.select(this.selectedIndex - 1);
    }
    if (Phaser.Input.Keyboard.JustDown(right) || Phaser.Input.Keyboard.JustDown(rightAlt)) {
      this.select(this.selectedIndex + 1);
    }
    if (Phaser.Input.Keyboard.JustDown(confirm)) this.confirm();
    if (Phaser.Input.Keyboard.JustDown(back)) this.scene.start('MainMenuScene');
  }
}
