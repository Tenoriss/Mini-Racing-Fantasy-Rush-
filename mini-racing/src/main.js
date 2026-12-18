/**
 * MINI RACING: Fantasy Rush — entry point.
 * Phaser 3 + Vite, modul ES.
 */

import Phaser from 'phaser';
import { GAME } from './config/gameConfig.js';
import BootScene from './scenes/BootScene.js';
import RaceScene from './scenes/RaceScene.js';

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
  scene: [BootScene, RaceScene],
  banner: false,
};

const game = new Phaser.Game(config);

window.addEventListener('beforeunload', () => game.destroy(true));

export default game;
