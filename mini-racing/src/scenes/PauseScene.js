/**
 * PauseScene — overlay jeda di atas RaceScene.
 * RaceScene dijeda (scene.pause) sehingga fisika & waktu ikut berhenti.
 */

import Phaser from 'phaser';
import { GAME } from '../config/gameConfig.js';
import { drawPanel, drawRule, labelStyle, titleStyle } from '../ui/Theme.js';
import MenuList from '../ui/MenuList.js';

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  init(data) {
    this.raceData = data || {};
  }

  create() {
    const veil = this.add.rectangle(0, 0, GAME.width, GAME.height, 0x02040a, 0.72).setOrigin(0);
    veil.setDepth(0);

    const g = this.add.graphics().setDepth(1);
    drawPanel(g, 420, 120, 440, 430, { alpha: 0.92 });
    drawRule(g, 452, 206, 376, 0.2);

    this.add.text(GAME.width / 2, 168, 'JEDA', titleStyle(38)).setOrigin(0.5).setDepth(2);
    this.add
      .text(GAME.width / 2, 236, 'BALAPAN DIHENTIKAN SEMENTARA', labelStyle(12))
      .setOrigin(0.5)
      .setDepth(2);

    this.menu = new MenuList(this, {
      x: GAME.width / 2,
      y: 320,
      gap: 64,
      width: 320,
      items: [
        { label: 'LANJUTKAN', onClick: () => this.resumeGame() },
        { label: 'ULANGI', onClick: () => this.restartRace() },
        { label: 'MENU UTAMA', onClick: () => this.quitToMenu() },
      ],
    });

    this.add
      .text(GAME.width / 2, 500, 'ESC  LANJUTKAN', labelStyle(12))
      .setOrigin(0.5)
      .setDepth(2);

    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.cameras.main.fadeIn(140, 2, 4, 10);
    window.__MR_SCENE = 'PauseScene';
  }

  resumeGame() {
    this.scene.stop();
    this.scene.resume('RaceScene');
  }

  restartRace() {
    this.scene.stop('RaceScene');
    this.scene.start('RaceScene', {
      trackId: this.raceData.trackId,
      carId: this.raceData.carId,
    });
  }

  quitToMenu() {
    this.scene.stop('RaceScene');
    this.scene.start('MainMenuScene');
  }

  update() {
    this.menu.update();
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) this.resumeGame();
  }
}
