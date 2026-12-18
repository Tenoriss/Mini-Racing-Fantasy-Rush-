/**
 * MINI RACING: Fantasy Rush — entry point.
 * Phaser 3 + Vite, modul ES.
 */

import Phaser from 'phaser';
import { GAME } from './config/gameConfig.js';
import BootScene from './scenes/BootScene.js';
import MainMenuScene from './scenes/MainMenuScene.js';
import GarageScene from './scenes/GarageScene.js';
import TrackSelectionScene from './scenes/TrackSelectionScene.js';
import RaceScene from './scenes/RaceScene.js';
import PauseScene from './scenes/PauseScene.js';
import ResultScene from './scenes/ResultScene.js';

import '@fontsource/orbitron/latin-700.css';
import '@fontsource/orbitron/latin-900.css';
import '@fontsource/rajdhani/latin-500.css';
import '@fontsource/rajdhani/latin-600.css';
import './style.css';

const config = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: GAME.width,
  height: GAME.height,
  backgroundColor: GAME.backgroundColor,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME.width,
    height: GAME.height,
  },
  render: {
    // Sprite mobil voxel 64x64 diperbesar; NEAREST dipasang per-tekstur di
    // BootScene supaya tajam, sementara aset lain tetap halus.
    antialias: true,
    powerPreference: 'high-performance',
    roundPixels: false,
  },
  fps: {
    target: GAME.targetFps,
    min: 30,
  },
  input: {
    activePointers: 1,
  },
  scene: [
    BootScene,
    MainMenuScene,
    GarageScene,
    TrackSelectionScene,
    RaceScene,
    PauseScene,
    ResultScene,
  ],
  banner: false,
};

const game = new Phaser.Game(config);

// Handle debug untuk pengujian otomatis di browser.
window.__MR_GAME = game;

window.addEventListener('beforeunload', () => game.destroy(true));

export default game;
