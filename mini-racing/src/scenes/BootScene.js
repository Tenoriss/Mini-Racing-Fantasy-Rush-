/**
 * BootScene — memuat semua aset dan menunggu font siap sebelum balapan.
 *
 * Nama file di sini adalah kontrak dengan folder `public/assets/`.
 * Mengganti aset final cukup menimpa file PNG dengan nama yang sama.
 */

import Phaser from 'phaser';
import { FONTS } from '../config/gameConfig.js';

const IMAGES = {
  sky_sky_island: 'assets/environment/sky_sky_island.png',
  hills_sky_island: 'assets/environment/hills_sky_island.png',
  sky_crystal_canyon: 'assets/environment/sky_crystal_canyon.png',
  hills_crystal_canyon: 'assets/environment/hills_crystal_canyon.png',
  trees_sky_island: 'assets/environment/trees_sky_island.png',
  player_straight: 'assets/cars/player_straight.png',
  player_left: 'assets/cars/player_left.png',
  player_right: 'assets/cars/player_right.png',
  decor_crystal: 'assets/environment/decor_crystal.png',
  decor_rock: 'assets/environment/decor_rock.png',
  decor_pillar: 'assets/environment/decor_pillar.png',
  decor_palm: 'assets/environment/decor_palm.png',
  decor_banner: 'assets/environment/decor_banner.png',
  checkpoint_gate: 'assets/environment/checkpoint_gate.png',
  fx_glow: 'assets/cars/fx_glow.png',
  fx_particle: 'assets/cars/fx_particle.png',
  fx_speedlines: 'assets/environment/fx_speedlines.png',
};

const FONT_PROBES = [
  `700 32px "${FONTS.display}"`,
  `900 32px "${FONTS.display}"`,
  `500 32px "${FONTS.body}"`,
  `600 32px "${FONTS.body}"`,
];

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    this.setProgress(0);
    this.setStatus('MEMUAT ASET...');

    for (const [key, path] of Object.entries(IMAGES)) {
      this.load.image(key, path);
    }

    this.load.on('progress', (value) => this.setProgress(value));
    this.load.on('loaderror', (file) => {
      console.error(`[Boot] gagal memuat aset: ${file.key} (${file.src})`);
      this.setStatus(`GAGAL MEMUAT ${String(file.key).toUpperCase()}`);
    });
  }

  create() {
    this.setStatus('MENYIAPKAN MESIN...');
    this.whenFontsReady(3000).then(() => {
      this.setProgress(1);
      this.scene.start('MainMenuScene');
    });
  }

  /** Tunggu font web siap, tapi jangan pernah menggantung lebih dari `timeout` ms. */
  whenFontsReady(timeout = 3000) {
    if (!document.fonts) return Promise.resolve();

    const loads = Promise.all(
      FONT_PROBES.map((font) => document.fonts.load(font).catch(() => null)),
    )
      .then(() => document.fonts.ready)
      .catch(() => null);

    const guard = new Promise((resolve) => {
      setTimeout(resolve, timeout);
    });

    return Promise.race([loads, guard]);
  }

  setProgress(value) {
    const fill = document.getElementById('boot-fill');
    if (fill) fill.style.right = `${Math.round((1 - value) * 100)}%`;
  }

  setStatus(text) {
    const status = document.querySelector('.boot-status');
    if (status) status.textContent = text;
  }
}
