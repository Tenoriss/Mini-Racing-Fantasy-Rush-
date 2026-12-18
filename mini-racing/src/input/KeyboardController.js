/**
 * KeyboardController — sumber input keyboard (WASD / panah).
 * Mengimplementasikan antarmuka yang sama dengan controller smartphone nanti:
 * `read()` -> { throttle, brake, steer }.
 */

import Phaser from 'phaser';
import { CONTROLS } from '../config/gameConfig.js';

export default class KeyboardController {
  constructor(scene) {
    this.id = 'keyboard';
    this.connected = true;
    this.state = { throttle: false, brake: false, steer: 0, nitro: false, drift: false };

    const keyboard = scene.input.keyboard;
    const KeyCodes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {};

    for (const [action, codes] of Object.entries(CONTROLS)) {
      this.keys[action] = codes.map((code) => keyboard.addKey(KeyCodes[code]));
    }
  }

  isDown(action) {
    return this.keys[action].some((key) => key.isDown);
  }

  read() {
    const state = this.state;
    state.throttle = this.isDown('throttle');
    state.brake = this.isDown('brake');
    state.steer = (this.isDown('steerRight') ? 1 : 0) - (this.isDown('steerLeft') ? 1 : 0);
    state.nitro = this.isDown('nitro');
    state.drift = this.isDown('drift');
    return state;
  }

  destroy() {
    this.connected = false;
  }
}
