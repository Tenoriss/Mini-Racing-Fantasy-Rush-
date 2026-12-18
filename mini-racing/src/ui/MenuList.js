/**
 * MenuList — daftar tombol yang bisa dipakai keyboard & mouse.
 *
 * Tidak ada tombol hiasan: setiap entri punya callback yang benar-benar jalan.
 */

import Phaser from 'phaser';
import { FONTS } from '../config/gameConfig.js';
import { THEME } from './Theme.js';

class MenuButton {
  constructor(scene, x, y, label, width, height, { onActivate, onHover }) {
    this.scene = scene;
    this.width = width;
    this.height = height;
    this.selected = false;

    this.container = scene.add.container(x, y).setDepth(10);
    this.bg = scene.add.graphics();
    this.text = scene.add
      .text(0, 0, label, {
        fontFamily: `"${FONTS.display}", sans-serif`,
        fontSize: '19px',
        fontStyle: '700',
        color: THEME.muted,
      })
      .setOrigin(0.5);

    this.zone = scene.add
      .zone(0, 0, width, height)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.zone.on('pointerover', () => onHover());
    this.zone.on('pointerdown', () => onActivate());

    this.container.add([this.bg, this.text, this.zone]);
    this.draw();
  }

  setSelected(value) {
    if (this.selected === value) return;
    this.selected = value;
    this.draw();
  }

  draw() {
    const g = this.bg;
    const w = this.width;
    const h = this.height;
    g.clear();

    if (this.selected) {
      g.fillStyle(0x0d1f2e, 0.85);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
      g.lineStyle(1.5, THEME.line, 0.85);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
      g.fillStyle(THEME.line, 0.9);
      g.fillRect(-w / 2, -h / 2 + 8, 3, h - 16);
      this.text.setColor(THEME.text);
      this.text.setScale(1.02);
    } else {
      g.fillStyle(THEME.panel, 0.4);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
      g.lineStyle(1, THEME.line, 0.16);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
      this.text.setColor(THEME.muted);
      this.text.setScale(1);
    }
  }
}

export default class MenuList {
  constructor(scene, { x, y, gap = 62, width = 320, height = 52, items = [] }) {
    this.scene = scene;
    this.index = 0;
    this.enabled = true;

    this.buttons = items.map((item, i) => {
      const button = new MenuButton(scene, x, y + i * gap, item.label, width, height, {
        onActivate: () => {
          if (!this.enabled) return;
          this.select(i);
          item.onClick();
        },
        onHover: () => {
          if (this.enabled) this.select(i);
        },
      });
      return button;
    });

    const KeyCodes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: [KeyCodes.UP, KeyCodes.W],
      down: [KeyCodes.DOWN, KeyCodes.S],
      confirm: [KeyCodes.ENTER, KeyCodes.SPACE],
    };
    this.keyObjects = Object.fromEntries(
      Object.entries(this.keys).map(([name, codes]) => [
        name,
        codes.map((code) => scene.input.keyboard.addKey(code)),
      ]),
    );

    this.select(0);
  }

  static pressed(list) {
    return list.some((key) => Phaser.Input.Keyboard.JustDown(key));
  }

  select(index) {
    const count = this.buttons.length;
    if (count === 0) return;
    this.index = (index + count) % count;
    this.buttons.forEach((button, i) => button.setSelected(i === this.index));
  }

  /** Aktifkan item terpilih (dipanggil tombol Enter). */
  activate() {
    this.buttons[this.index]?.zone.emit('pointerdown');
  }

  update() {
    if (!this.enabled) return;
    if (MenuList.pressed(this.keyObjects.up)) this.select(this.index - 1);
    if (MenuList.pressed(this.keyObjects.down)) this.select(this.index + 1);
    if (MenuList.pressed(this.keyObjects.confirm)) this.activate();
  }

  setEnabled(value) {
    this.enabled = value;
  }
}
