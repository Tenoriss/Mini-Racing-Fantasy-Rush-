/**
 * InputManager — menggabungkan semua sumber kontrol.
 *
 * Saat ini hanya keyboard, tetapi antarmukanya sudah siap untuk controller
 * smartphone (Phase 6): controller apa pun cukup punya `connected` dan
 * `read()` yang mengembalikan { throttle, brake, steer }.
 */

import KeyboardController from './KeyboardController.js';

export default class InputManager {
  constructor(scene) {
    this.controllers = [new KeyboardController(scene)];
    this.state = { throttle: false, brake: false, steer: 0 };
  }

  addController(controller) {
    this.controllers.push(controller);
    return controller;
  }

  getState() {
    const merged = this.state;
    merged.throttle = false;
    merged.brake = false;
    let steer = 0;

    for (const controller of this.controllers) {
      if (!controller.connected) continue;
      const raw = controller.read();
      merged.throttle = merged.throttle || raw.throttle;
      merged.brake = merged.brake || raw.brake;
      steer += raw.steer;
    }

    merged.steer = Math.max(-1, Math.min(1, steer));
    return merged;
  }

  destroy() {
    for (const controller of this.controllers) controller.destroy();
    this.controllers.length = 0;
  }
}
