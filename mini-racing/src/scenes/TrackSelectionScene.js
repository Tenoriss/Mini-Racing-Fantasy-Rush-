/**
 * TrackSelectionScene — pilih trek, lalu langsung mulai balapan.
 */

import Phaser from 'phaser';
import { GAME, TRACKS } from '../config/gameConfig.js';
import {
  THEME,
  bodyStyle,
  createBackdrop,
  drawPanel,
  labelStyle,
  subtitleStyle,
  titleStyle,
} from '../ui/Theme.js';
import { TRACK_IDS, loadProgress, saveProgress } from '../utils/Progress.js';
import { getBestLap } from '../utils/StorageUtils.js';
import { formatTime } from '../utils/MathUtils.js';

const CARD_W = 340;
const CARD_H = 300;
const CARD_Y = 330;

export default class TrackSelectionScene extends Phaser.Scene {
  constructor() {
    super('TrackSelectionScene');
  }

  create() {
    const progress = loadProgress();
    this.selectedIndex = Math.max(0, TRACK_IDS.indexOf(progress.track));
    this.backdrop = createBackdrop(this, TRACKS[progress.track]);

    this.add.text(GAME.width / 2, 58, 'PILIH TREK', titleStyle(40)).setOrigin(0.5).setDepth(10);
    this.add
      .text(GAME.width / 2, 94, 'SETIAP TREK PUNYA REKOR LAP SENDIRI', subtitleStyle(13))
      .setOrigin(0.5)
      .setDepth(10);

    this.cards = TRACK_IDS.map((id, index) => this.buildCard(TRACKS[id], index));

    const info = this.add.graphics().setDepth(9);
    drawPanel(info, 380, 500, 520, 78, { alpha: 0.72 });

    this.infoText = this.add
      .text(GAME.width / 2, 524, '', { ...bodyStyle(15), color: THEME.text })
      .setOrigin(0.5)
      .setDepth(10);
    this.infoSub = this.add
      .text(GAME.width / 2, 552, '', labelStyle(12))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(GAME.width / 2, 624, '← →  GANTI TREK     ENTER  MULAI BALAPAN     ESC  KEMBALI', labelStyle(12))
      .setOrigin(0.5)
      .setDepth(10);

    const KeyCodes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: this.input.keyboard.addKey(KeyCodes.LEFT),
      leftAlt: this.input.keyboard.addKey(KeyCodes.A),
      right: this.input.keyboard.addKey(KeyCodes.RIGHT),
      rightAlt: this.input.keyboard.addKey(KeyCodes.D),
      confirm: this.input.keyboard.addKey(KeyCodes.ENTER),
      back: this.input.keyboard.addKey(KeyCodes.ESC),
    };

    this.applySelection();
    window.__MR_SCENE = 'TrackSelectionScene';
  }

  buildCard(track, index) {
    const x = GAME.width / 2 + (index - (TRACK_IDS.length - 1) / 2) * (CARD_W + 60);
    const container = this.add.container(x, CARD_Y).setDepth(10);

    const bg = this.add.graphics();

    // Pratinjau palet: langit, rumput, jalan, rumbel
    const preview = this.add.graphics();
    const p = track.palette;
    const px = -CARD_W / 2 + 20;
    const py = -CARD_H / 2 + 18;
    const pw = CARD_W - 40;
    const stripH = 84;
    preview.fillStyle(p.grassLight, 1);
    preview.fillRoundedRect(px, py, pw, stripH, 8);
    preview.fillStyle(p.roadLight, 1);
    preview.fillRect(px, py + 26, pw, stripH - 26);
    preview.fillStyle(p.roadDark, 1);
    for (let i = 0; i < 5; i += 1) preview.fillRect(px, py + 26 + i * 12, pw, 6);
    preview.fillStyle(p.rumbleLight, 1);
    preview.fillRect(px, py + 26, pw, 4);
    preview.fillStyle(p.rumbleDark, 1);
    preview.fillRect(px, py + stripH - 4, pw, 4);
    preview.fillStyle(p.lane ?? 0xd8e4ff, 0.85);
    for (let i = 0; i < 5; i += 1) preview.fillRect(px + 18 + i * 60, py + 26 + (stripH - 30) / 2, 30, 3);
    preview.fillStyle(p.fog, 0.92);
    preview.fillRoundedRect(px, py, pw, 26, { tl: 8, tr: 8, bl: 0, br: 0 });

    const name = this.add
      .text(0, -20, track.name, {
        fontFamily: '"Orbitron", sans-serif',
        fontSize: '20px',
        fontStyle: '700',
        color: THEME.text,
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(0, 8, track.subtitle, { ...labelStyle(12), color: THEME.dim })
      .setOrigin(0.5);

    const best = getBestLap(track.id);
    const bestLabel = this.add
      .text(0, 46, 'REKOR LAP', labelStyle(11))
      .setOrigin(0.5);
    const bestValue = this.add
      .text(0, 70, best === null ? 'BELUM ADA' : formatTime(best), {
        ...bodyStyle(best === null ? 15 : 22),
        color: best === null ? THEME.dim : THEME.gold,
      })
      .setOrigin(0.5);

    const diff = this.add
      .text(0, 108, `KESULITAN  ${'●'.repeat(track.difficulty)}${'○'.repeat(3 - track.difficulty)}`, {
        ...labelStyle(12),
        color: '#ff8ac4',
      })
      .setOrigin(0.5);

    const zone = this.add
      .zone(0, 0, CARD_W, CARD_H)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      if (this.selectedIndex === index) this.startRace();
      else this.select(index);
    });

    container.add([bg, preview, name, subtitle, bestLabel, bestValue, diff, zone]);
    return { container, bg, x };
  }

  applySelection() {
    this.cards.forEach((card, i) => {
      const active = i === this.selectedIndex;
      const g = card.bg;
      g.clear();
      g.fillStyle(active ? 0x0d2233 : THEME.panel, active ? 0.9 : 0.45);
      g.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);
      g.lineStyle(active ? 2 : 1, THEME.line, active ? 0.9 : 0.18);
      g.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);
      card.container.setScale(active ? 1.03 : 0.96);
      card.container.setAlpha(active ? 1 : 0.62);
    });

    const chosen = TRACKS[TRACK_IDS[this.selectedIndex]];
    if (this.infoText) {
      this.infoText.setText(
        `${chosen.name}   ·   ${chosen.laps} LAP   ·   KESULITAN ${chosen.difficulty}/3`,
      );
      this.infoSub.setText('ENTER UNTUK MULAI BALAPAN DI TREK INI');
    }
  }

  select(index) {
    this.selectedIndex = (index + TRACK_IDS.length) % TRACK_IDS.length;
    this.applySelection();
  }

  startRace() {
    const trackId = TRACK_IDS[this.selectedIndex];
    saveProgress({ track: trackId });
    const { car } = loadProgress();
    this.scene.start('RaceScene', { trackId, carId: car });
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
    if (Phaser.Input.Keyboard.JustDown(confirm)) this.startRace();
    if (Phaser.Input.Keyboard.JustDown(back)) this.scene.start('MainMenuScene');
  }
}
