/**
 * BootScene — memuat semua aset dan menunggu font siap sebelum balapan.
 *
 * Nama file di sini adalah kontrak dengan folder `public/assets/`.
 * Mengganti aset final cukup menimpa file PNG dengan nama yang sama.
 */

import Phaser from 'phaser';
import { CAR_STATS, FONTS, REAR_CAR_IDS } from '../config/gameConfig.js';

const IMAGES = {
  sky_sky_island: 'assets/environment/sky_sky_island.png',
  hills_sky_island: 'assets/environment/hills_sky_island.png',
  sky_crystal_canyon: 'assets/environment/sky_crystal_canyon.png',
  hills_crystal_canyon: 'assets/environment/hills_crystal_canyon.png',
  trees_sky_island: 'assets/environment/trees_sky_island.png',
  car_race: 'assets/cars/car_race.png',
  'car_race-future': 'assets/cars/car_race-future.png',
  'car_sedan-sports': 'assets/cars/car_sedan-sports.png',
  'car_hatchback-sports': 'assets/cars/car_hatchback-sports.png',
  car_police: 'assets/cars/car_police.png',
  car_ambulance: 'assets/cars/car_ambulance.png',
  car_taxi: 'assets/cars/car_taxi.png',
  car_sedan: 'assets/cars/car_sedan.png',
  'car_suv-luxury': 'assets/cars/car_suv-luxury.png',
  car_suv: 'assets/cars/car_suv.png',
  car_van: 'assets/cars/car_van.png',
  car_delivery: 'assets/cars/car_delivery.png',
  'car_delivery-flat': 'assets/cars/car_delivery-flat.png',
  car_firetruck: 'assets/cars/car_firetruck.png',
  car_truck: 'assets/cars/car_truck.png',
  'car_truck-flat': 'assets/cars/car_truck-flat.png',
  'car_garbage-truck': 'assets/cars/car_garbage-truck.png',
  car_tractor: 'assets/cars/car_tractor.png',
  'car_tractor-shovel': 'assets/cars/car_tractor-shovel.png',
  'car_tractor-police': 'assets/cars/car_tractor-police.png',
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

const CAR_TEXTURES = Object.values(CAR_STATS).map((car) => car.texture);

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

    // Sprite tampak belakang khusus untuk balapan (lihat REAR_CAR_IDS).
    for (const id of REAR_CAR_IDS) {
      this.load.image(`car_${id}_rear`, `assets/cars/rear/car_${id}_rear.png`);
    }

    this.load.on('progress', (value) => this.setProgress(value));
    this.load.on('loaderror', (file) => {
      console.error(`[Boot] gagal memuat aset: ${file.key} (${file.src})`);
      this.setStatus(`GAGAL MEMUAT ${String(file.key).toUpperCase()}`);
    });
  }

  create() {
    this.setStatus('MENYIAPKAN MESIN...');

    // Sprite mobil itu pixel art 64x64 yang diperbesar — pakai filter NEAREST
    // supaya tetap tajam (bukan blur) saat digambar besar di layar.
    for (const key of CAR_TEXTURES) {
      const texture = this.textures.get(key);
      if (texture && texture.setFilter) texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }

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
