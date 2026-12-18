/**
 * MainMenuScene — layar utama.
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
import MenuList from '../ui/MenuList.js';
import { loadProgress } from '../utils/Progress.js';
import { getBestLap } from '../utils/StorageUtils.js';
import { formatTime } from '../utils/MathUtils.js';

export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }

  create() {
    this.progress = loadProgress();
    this.track = TRACKS[this.progress.track];
    this.car = CAR_STATS[this.progress.car];

    this.backdrop = createBackdrop(this, this.track);
    this.buildTitle();
    this.buildMenu();
    this.buildFooter();

    const overlay = document.getElementById('boot-overlay');
    if (overlay) overlay.classList.add('hidden');
    window.__MR_READY = true;
    window.__MR_SCENE = 'MainMenuScene';
  }

  buildTitle() {
    const title = this.add
      .text(GAME.width / 2, 132, 'MINI RACING', titleStyle(64))
      .setOrigin(0.5)
      .setDepth(10);

    const sub = this.add
      .text(GAME.width / 2, 186, 'FANTASY RUSH', subtitleStyle(20))
      .setOrigin(0.5)
      .setDepth(10);

    this.tweens.add({
      targets: [title],
      y: 126,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    void sub;
  }

  buildMenu() {
    this.menu = new MenuList(this, {
      x: GAME.width / 2,
      y: 300,
      gap: 62,
      width: 340,
      items: [
        {
          label: 'MULAI BALAPAN',
          onClick: () => this.startRace(),
        },
        {
          label: 'GARASI',
          onClick: () => this.scene.start('GarageScene'),
        },
        {
          label: 'PILIH TREK',
          onClick: () => this.scene.start('TrackSelectionScene'),
        },
      ],
    });
  }

  buildFooter() {
    const g = this.add.graphics().setDepth(9);
    drawPanel(g, 300, 508, 680, 118, { alpha: 0.74 });
    drawRule(g, 324, 552, 632);

    const best = getBestLap(this.track.id);

    this.add
      .text(324, 526, 'TREK', labelStyle(11))
      .setDepth(10)
      .setOrigin(0, 0.5);
    this.add
      .text(376, 526, this.track.name, { ...bodyStyle(15), color: '#35e3ff' })
      .setDepth(10)
      .setOrigin(0, 0.5);

    this.add
      .text(640, 526, 'MOBIL', labelStyle(11))
      .setDepth(10)
      .setOrigin(0, 0.5);
    this.add
      .text(700, 526, this.car.name, { ...bodyStyle(15), color: '#ff8ac4' })
      .setDepth(10)
      .setOrigin(0, 0.5);

    this.add
      .text(324, 578, 'REKOR LAP', labelStyle(11))
      .setDepth(10)
      .setOrigin(0, 0.5);
    this.add
      .text(414, 578, best === null ? 'BELUM ADA' : formatTime(best), {
        ...bodyStyle(best === null ? 14 : 20),
        color: best === null ? THEME.dim : THEME.gold,
      })
      .setDepth(10)
      .setOrigin(0, 0.5);

    this.add
      .text(640, 578, '↑ ↓  PILIH     ENTER  KONFIRMASI', labelStyle(12))
      .setDepth(10)
      .setOrigin(0, 0.5);
  }

  startRace() {
    this.scene.start('RaceScene', {
      trackId: this.progress.track,
      carId: this.progress.car,
    });
  }

  update(time, delta) {
    this.backdrop.update(Math.min(delta, 50) / 1000);
    this.menu.update();
  }
}
