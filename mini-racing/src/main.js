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
    // Jangan biarkan Phaser menulis ukuran ke elemen induk: kalau panel
    // preview berubah ukuran belakangan, kita hitung ulang sendiri di bawah.
    expandParent: false,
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

/**
 * Penjaga ukuran kanvas ("hard fit").
 *
 * Kenapa tidak pasrah ke Scale.FIT saja: di panel preview, Phaser sempat
 * mengukur wadah sebelum panel selesai di-layout, lalu kanvasnya ketinggalan
 * besar → bagian bawah gambar terpotong.
 *
 * Di sini kita ukur sendiri wadahnya tiap beberapa frame dan PAKSA ukuran CSS
 * kanvas jadi 16:9 yang pas di wadah (pakai !important, jadi tidak bisa ditimpa
 * Phaser). Karena kotak kanvas selalu 16:9, pemetaan klik mouse tetap akurat.
 */
const BASE_W = GAME.width;
const BASE_H = GAME.height;
let fittedW = 0;
let fittedH = 0;
let frameTick = 0;

function fitCanvas() {
  const canvas = game.canvas;
  const root = document.getElementById('game-root');
  if (!canvas || !root) return;

  // Ambil yang paling kecil: ukuran wadah DAN ukuran jendela. Kalau wadah
  // sempat kebaca kegedean (sisa layout lama), kanvas tetap tidak melebihi
  // jendela — jadi tidak mungkin terpotong.
  const availW = Math.min(root.clientWidth || window.innerWidth, window.innerWidth);
  const availH = Math.min(root.clientHeight || window.innerHeight, window.innerHeight);
  if (!availW || !availH) return;

  const scale = Math.min(availW / BASE_W, availH / BASE_H);
  const width = Math.max(1, Math.round(BASE_W * scale));
  const height = Math.max(1, Math.round(BASE_H * scale));
  if (width === fittedW && height === fittedH) return;

  fittedW = width;
  fittedH = height;
  window.__MR_LAYOUT = () => ({
    window: [window.innerWidth, window.innerHeight],
    root: [root.clientWidth, root.clientHeight],
    canvas: [width, height],
    scale: Number(scale.toFixed(4)),
  });
  canvas.style.setProperty('width', `${width}px`, 'important');
  canvas.style.setProperty('height', `${height}px`, 'important');
  canvas.style.setProperty('margin', '0', 'important');
}

/* ------------------------------------------------------------------ */
/* DIAGNOSA SEMENTARA: sudut kanvas + angka ukuran (selalu tampil)       */
/* ------------------------------------------------------------------ */

const layoutOverlay = document.createElement('div');
layoutOverlay.id = 'layout-debug';
layoutOverlay.style.cssText =
  'position:fixed;left:0;top:0;z-index:999;padding:4px 7px;' +
  'font:11px/1.35 ui-monospace,monospace;color:#8fe9ff;background:rgba(2,6,16,.82);' +
  'border:1px solid rgba(53,227,255,.35);white-space:pre;pointer-events:none';
document.body.appendChild(layoutOverlay);

// Empat penanda sudut: kalau semuanya kelihatan, kanvas TIDAK terpotong.
const cornerStyle =
  'position:fixed;z-index:998;width:26px;height:26px;pointer-events:none;' +
  'border:0 solid #ff3f96;opacity:.9';
const corners = [0, 1, 2, 3].map((i) => {
  const el = document.createElement('div');
  el.style.cssText = cornerStyle;
  const [top, bottom] = [i < 2, i >= 2];
  const [left, right] = [i % 2 === 0, i % 2 === 1];
  el.style[top ? 'borderTopWidth' : 'borderBottomWidth'] = '3px';
  el.style[left ? 'borderLeftWidth' : 'borderRightWidth'] = '3px';
  document.body.appendChild(el);
  return { el, top, left };
});

function updateOverlay() {
  const canvas = game.canvas;
  const root = document.getElementById('game-root');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const winW = window.innerWidth;
  const winH = window.innerHeight;

  layoutOverlay.textContent = [
    `win ${winW}x${winH}  root ${root ? root.clientWidth : 0}x${root ? root.clientHeight : 0}`,
    `canvas css ${Math.round(rect.width)}x${Math.round(rect.height)} @${Math.round(rect.left)},${Math.round(rect.top)}`,
    `canvas px  ${canvas.width}x${canvas.height}  dpr ${window.devicePixelRatio || 1}`,
    `rasio ${rect.height ? (rect.width / rect.height).toFixed(3) : '-'}  fitted ${fittedW}x${fittedH}`,
    rect.bottom > winH + 1 || rect.right > winW + 1 ? 'KANVAS MELEBIHI JENDELA!' : 'muat di jendela',
  ].join('\n');

  for (const c of corners) {
    c.el.style.top = `${c.top ? rect.top + 2 : rect.bottom - 28}px`;
    c.el.style.left = `${c.left ? rect.left + 2 : rect.right - 28}px`;
  }
}

function watchCanvasSize() {
  fitCanvas();
  updateOverlay();
  frameTick += 1;
  // Cek tiap ~6 frame: cukup responsif untuk panel yang berubah ukuran,
  // tapi tetap ringan (hanya baca ukuran + tulis kalau berubah).
  if (frameTick % 6 === 0) fitCanvas();
  requestAnimationFrame(watchCanvasSize);
}

window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', () => setTimeout(fitCanvas, 250));
document.addEventListener('visibilitychange', fitCanvas);

const rootEl = document.getElementById('game-root');
if (rootEl && window.ResizeObserver) {
  new ResizeObserver(fitCanvas).observe(rootEl);
}

game.events.once('ready', () => {
  [0, 120, 400, 900, 1800, 3000].forEach((delay) => setTimeout(fitCanvas, delay));
  requestAnimationFrame(watchCanvasSize);
});

window.addEventListener('beforeunload', () => game.destroy(true));

export default game;
