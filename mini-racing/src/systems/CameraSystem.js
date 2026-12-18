/**
 * CameraSystem — kamera kejar (chase cam) di belakang mobil.
 *
 * Menyimpan parameter proyeksi (FOV, depth, jarak kamera ke mobil) sekaligus
 * menghaluskan gerak lateral kamera, getaran putaran mesin, dan parallax
 * vertikal saat melewati tanjakan. Bebas Phaser -> bisa diuji di Node.
 */

import { ROAD } from '../config/gameConfig.js';
import { clamp, damp, increase } from '../utils/MathUtils.js';

export default class CameraSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cameraHeight = ROAD.cameraHeight;
    this.cameraDepth = 1 / Math.tan((ROAD.fieldOfView / 2) * Math.PI / 180);
    this.playerZ = this.cameraHeight * this.cameraDepth;

    this.cameraX = 0;
    this.position = 0;
    this.bobTime = 0;
    this.bob = 0;
    this.verticalShift = 0;
    this.referenceY = 0;

    this._view = {
      position: 0,
      playerY: 0,
      cameraX: 0,
      cameraDepth: this.cameraDepth,
      cameraHeight: this.cameraHeight,
      playerZ: this.playerZ,
      width,
      height,
      drawDistance: ROAD.drawDistance,
    };
  }

  /** Posisikan kamera persis di belakang mobil (dipakai saat start / reset). */
  reset(player, trackLength) {
    this.cameraX = player.x * ROAD.roadWidth * ROAD.cameraFollow;
    this.position = increase(player.z - this.playerZ, 0, trackLength);
    this.playerZ = this.cameraHeight * this.cameraDepth;
    this.bob = 0;
    this.bobTime = 0;
    this.verticalShift = 0;
    this.referenceY = player.y;
  }

  update(dt, { player, playerY, trackLength, offRoad, shake = 0 }) {
    const targetX = player.x * ROAD.roadWidth * ROAD.cameraFollow;
    this.cameraX = damp(this.cameraX, targetX, 9, dt);

    const intensity = 0.5 + player.speedPercent * 1.8 + (offRoad ? 2.4 : 0) + shake;
    this.bobTime += dt * (7 + player.speedPercent * 22);
    this.bob = Math.sin(this.bobTime) * intensity;

    const targetShift = clamp(-(playerY - this.referenceY) * 0.0022, -70, 70);
    this.verticalShift = damp(this.verticalShift, targetShift, 5, dt);

    this.position = increase(player.z - this.playerZ, 0, trackLength);

    const view = this._view;
    view.position = this.position;
    view.playerY = playerY;
    view.cameraX = this.cameraX;
    view.playerZ = this.playerZ;
    return view;
  }
}
