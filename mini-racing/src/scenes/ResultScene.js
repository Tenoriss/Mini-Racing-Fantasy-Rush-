/**
 * ResultScene — ringkasan setelah balapan selesai.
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
import { formatTime } from '../utils/MathUtils.js';

export default class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  init(data) {
    this.result = {
      trackId: data.trackId || 'sky-island',
      carId: data.carId || 'skyRider',
      totalTime: data.totalTime || 0,
      lapTimes: data.lapTimes || [],
      bestLap: data.bestLap ?? null,
      isRecord: Boolean(data.isRecord),
    };
  }

  create() {
    window.__MR_RESULT = this.result;
    const track = TRACKS[this.result.trackId] || TRACKS['sky-island'];
    const car = CAR_STATS[this.result.carId] || CAR_STATS.skyRider;

    this.backdrop = createBackdrop(this, track);

    const lapRows = Math.max(1, this.result.lapTimes.length);
    const panelH = 276 + lapRows * 34;
    const g = this.add.graphics().setDepth(9);
    drawPanel(g, 340, 96, 600, panelH, { alpha: 0.93 });
    drawRule(g, 368, 196, 544, 0.2);

    this.add
      .text(GAME.width / 2, 138, 'RACE SELESAI', titleStyle(32))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(GAME.width / 2, 176, `${track.name}   ·   ${car.name}`, subtitleStyle(13))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(GAME.width / 2, 236, 'TOTAL WAKTU', labelStyle(12))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(GAME.width / 2, 276, formatTime(this.result.totalTime), {
        fontFamily: '"Orbitron", sans-serif',
        fontSize: '42px',
        fontStyle: '700',
        color: '#35e3ff',
      })
      .setOrigin(0.5)
      .setDepth(10);

    if (this.result.isRecord) {
      this.add
        .text(GAME.width / 2, 322, '★ REKOR LAP BARU', {
          fontFamily: '"Rajdhani", sans-serif',
          fontSize: '15px',
          fontStyle: '700',
          color: THEME.gold,
        })
        .setOrigin(0.5)
        .setDepth(10);
    }

    this.buildLapRows();
    this.buildMenu();
    window.__MR_SCENE = 'ResultScene';
  }

  buildLapRows() {
    const startY = 360;
    const laps = this.result.lapTimes;

    if (laps.length === 0) {
      this.add
        .text(GAME.width / 2, startY, 'TIDAK ADA DATA LAP', labelStyle(13))
        .setOrigin(0.5)
        .setDepth(10);
      return;
    }

    const fastest = Math.min(...laps);
    const rowHeight = Math.min(34, 120 / laps.length);

    laps.forEach((time, index) => {
      const y = startY + index * rowHeight;
      const isFastest = time === fastest && laps.length > 1;

      this.add
        .text(392, y, `LAP ${index + 1}`, labelStyle(13))
        .setDepth(10)
        .setOrigin(0, 0.5);

      this.add
        .text(
          888,
          y,
          formatTime(time),
          {
            ...bodyStyle(17),
            color: isFastest ? THEME.gold : THEME.text,
            fontFamily: '"Orbitron", sans-serif',
          },
        )
        .setDepth(10)
        .setOrigin(1, 0.5);
    });
  }

  buildMenu() {
    this.menu = new MenuList(this, {
      x: GAME.width / 2,
      y: 546,
      gap: 54,
      width: 340,
      items: [
        {
          label: 'ULANGI BALAPAN',
          onClick: () =>
            this.scene.start('RaceScene', {
              trackId: this.result.trackId,
              carId: this.result.carId,
            }),
        },
        {
          label: 'GANTI TREK',
          onClick: () => this.scene.start('TrackSelectionScene'),
        },
        {
          label: 'MENU UTAMA',
          onClick: () => this.scene.start('MainMenuScene'),
        },
      ],
    });
  }

  update(time, delta) {
    this.backdrop.update(Math.min(delta, 50) / 1000, 12);
    this.menu.update();
  }
}
