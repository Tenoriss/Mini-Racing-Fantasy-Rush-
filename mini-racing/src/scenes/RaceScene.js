/**
 * RaceScene — inti permainan: merender jalan pseudo-3D, menggerakkan mobil,
 * dan memperbarui HUD.
 *
 * Urutan satu frame:
 *   1. baca input, update fisika mobil
 *   2. update kamera (posisi, follow lateral, getaran)
 *   3. proyeksikan segmen jalan
 *   4. gambar jalan -> dekorasi -> mobil -> HUD
 */

import Phaser from 'phaser';
import { CAR_STATS, GAME, HORIZON_Y, PALETTE, ROAD, TRACK } from '../config/gameConfig.js';
import { buildTrack } from '../systems/TrackSystem.js';
import RoadSystem, { COLOR_BANDS } from '../systems/RoadSystem.js';
import CameraSystem from '../systems/CameraSystem.js';
import PlayerCar from '../entities/PlayerCar.js';
import InputManager from '../input/InputManager.js';
import HUD from '../ui/HUD.js';
import Speedometer from '../ui/Speedometer.js';
import { clamp, exponentialFog, lerp, mixColor } from '../utils/MathUtils.js';
import { getBestLap, setBestLap } from '../utils/StorageUtils.js';

const DECOR_WORLD_HEIGHT = 620;
const DECOR_POOL_SIZE = 72;
const SKY_LAYER_H = 336;
const TREE_LAYER_H = 240;

export default class RaceScene extends Phaser.Scene {
  constructor() {
    super('RaceScene');
  }

  create() {
    this.track = buildTrack(TRACK.id);
    this.road = new RoadSystem(this.track);
    this.camera = new CameraSystem(GAME.width, GAME.height);
    this.player = new PlayerCar(CAR_STATS.skyRider);
    this.inputManager = new InputManager(this);

    this.trackLength = this.road.trackLength;
    this.raceTime = 0;
    this.lapStart = 0;
    this.lap = 1;
    this.lastLap = null;
    this.bestLap = getBestLap(TRACK.id);
    this.started = false;
    this.finished = false;
    this.parallaxHill = 0;
    this.parallaxTree = 0;

    this._pts = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ];
    this.decorSizeCache = new Map();

    this.createBackground();
    this.createRoadLayer();
    this.createDecorPool();
    this.createPlayerSprite();
    this.createUi();

    this.restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

    this.player.reset(0, this.road.elevationAt(0));
    this.camera.reset(this.player, this.trackLength);

    this.events.once('shutdown', () => this.inputManager.destroy());

    this.hideBootOverlay();
    this.exposeDebug();
  }

  /* ---------------------------------------------------------------- */
  /* Pembuatan objek                                                  */
  /* ---------------------------------------------------------------- */

  createBackground() {
    this.sky = this.add.image(0, 0, 'sky').setOrigin(0, 0).setDepth(0);
    this.sky.setDisplaySize(GAME.width, GAME.height);

    this.hills = this.createParallaxLayer('hills', HORIZON_Y + 2, SKY_LAYER_H, 1);
    this.trees = this.createParallaxLayer('trees', HORIZON_Y + 6, TREE_LAYER_H, 2);
  }

  /** Dua gambar berdampingan dipakai sebagai pengganti tile (bebas tekstur NPOT). */
  createParallaxLayer(key, y, height, depth) {
    const back = this.add.image(0, y, key).setOrigin(0, 1).setDepth(depth);
    const front = this.add.image(GAME.width, y, key).setOrigin(0, 1).setDepth(depth);
    back.setDisplaySize(GAME.width, height);
    front.setDisplaySize(GAME.width, height);
    return { back, front, baseY: y };
  }

  applyParallax(layer, offset, verticalShift) {
    const tileW = GAME.width;
    const shift = ((offset % tileW) + tileW) % tileW;
    const y = layer.baseY + verticalShift;
    layer.back.setPosition(-shift, y);
    layer.front.setPosition(tileW - shift, y);
  }

  createRoadLayer() {
    this.roadGfx = this.add.graphics().setDepth(30);
    this.buildFogTable();
  }

  /**
   * Tabel warna kabut per jarak: segmen jauh memudar ke warna cakrawala.
   * Dihitung sekali saja, jadi tidak ada biaya per frame.
   */
  buildFogTable() {
    const count = ROAD.drawDistance;
    const fog = PALETTE.fog;
    this.fogTable = [];

    for (let n = 0; n < count; n += 1) {
      const distance = n / (count - 1);
      const amount = clamp(1 - exponentialFog(distance, 3.0), 0, 1) * 0.92;
      this.fogTable.push(
        COLOR_BANDS.map((band) => ({
          road: mixColor(band.road, fog, amount),
          grass: mixColor(band.grass, fog, amount),
          rumble: mixColor(band.rumble, fog, amount),
        })),
      );
    }
  }

  createDecorPool() {
    this.decorPool = [];
    for (let i = 0; i < DECOR_POOL_SIZE; i += 1) {
      const image = this.add
        .image(0, 0, 'decor_crystal')
        .setOrigin(0.5, 1)
        .setDepth(50)
        .setVisible(false);
      this.decorPool.push(image);
    }
  }

  createPlayerSprite() {
    const scale = this.camera.cameraDepth / this.camera.playerZ;
    const width = ROAD.carWorldWidth * scale * (GAME.width / 2);
    const source = this.textures.get('player_straight').getSourceImage();
    const height = width * (source.height / source.width);

    this.playerSprite = this.add
      .image(GAME.width / 2, GAME.height, 'player_straight')
      .setOrigin(0.5, 1)
      .setDepth(60);
    this.playerSprite.setDisplaySize(width, height);
  }

  createUi() {
    this.hud = new HUD(this);
    this.speedo = new Speedometer(this, GAME.width - 128, GAME.height - 118, {
      radius: 104,
      maxKmh: CAR_STATS.skyRider.maxSpeedKmh,
    });
  }

  hideBootOverlay() {
    const overlay = document.getElementById('boot-overlay');
    if (overlay) overlay.classList.add('hidden');
    window.__MR_READY = true;
  }

  exposeDebug() {
    window.__MR = {
      scene: this,
      stats: () => ({
        fps: Math.round(this.game.loop.actualFps),
        kmh: this.player.kmh,
        x: Number(this.player.x.toFixed(3)),
        z: Math.round(this.player.z),
        lap: this.lap,
        time: Number(this.raceTime.toFixed(2)),
        visibleSegments: this.road.visibleCount,
        decorDrawn: this.decorPool.reduce((total, d) => total + (d.visible ? 1 : 0), 0),
        finished: this.finished,
        started: this.started,
      }),
    };
  }

  /* ---------------------------------------------------------------- */
  /* Loop utama                                                       */
  /* ---------------------------------------------------------------- */

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;

    if (this.finished && Phaser.Input.Keyboard.JustDown(this.restartKey)) {
      this.restartRace();
      return;
    }

    const rawInput = this.inputManager.getState();
    const input = this.finished
      ? { throttle: false, brake: false, steer: rawInput.steer }
      : rawInput;

    if (rawInput.throttle) this.hud.hideHint();

    const segment = this.road.findSegment(this.player.z);
    const events = this.player.update(dt, input, segment, this.trackLength);

    if (!this.started && this.player.speed > 0) this.started = true;
    if (this.started && !this.finished) this.raceTime += dt;

    if (events.lapComplete && this.started && !this.finished) this.handleLapComplete();

    const playerY = this.road.elevationAt(this.player.z);
    this.player.y = playerY;

    const view = this.camera.update(dt, {
      player: this.player,
      playerY,
      trackLength: this.trackLength,
      offRoad: this.player.offRoad,
    });

    const result = this.road.project(view);

    this.renderRoad(result);
    this.renderDecor(result);
    this.renderPlayer(result, view);
    this.updateParallax(dt, segment);

    this.hud.update({
      lap: this.lap,
      laps: TRACK.laps,
      time: this.raceTime,
      lastLap: this.lastLap,
      bestLap: this.bestLap,
    });
    this.speedo.update(this.player.kmh, dt);
  }

  restartRace() {
    this.hud.hideFinish();
    this.scene.restart();
  }

  handleLapComplete() {
    const lapTime = this.raceTime - this.lapStart;
    this.lastLap = lapTime;
    const isRecord = setBestLap(TRACK.id, lapTime);
    this.bestLap = getBestLap(TRACK.id);
    this.lapStart = this.raceTime;

    this.hud.flashLap(this.lap, lapTime, isRecord);

    if (this.lap >= TRACK.laps) {
      this.finished = true;
      this.hud.showFinish({ totalTime: this.raceTime, bestLap: this.bestLap });
    } else {
      this.lap += 1;
    }
  }

  /* ---------------------------------------------------------------- */
  /* Rendering                                                        */
  /* ---------------------------------------------------------------- */

  fillQuad(g, ax, ay, bx, by, cx, cy, dx, dy) {
    const pts = this._pts;
    pts[0].x = ax;
    pts[0].y = ay;
    pts[1].x = bx;
    pts[1].y = by;
    pts[2].x = cx;
    pts[2].y = cy;
    pts[3].x = dx;
    pts[3].y = dy;
    g.fillPoints(pts, true, true);
  }

  renderRoad(result) {
    const g = this.roadGfx;
    const W = GAME.width;
    const H = GAME.height;
    const segments = result.segments;

    g.clear();

    // Dasar tanah: seluruh area di bawah cakrawala diisi warna tanah terjauh
    // (sudah bercampur kabut). Ini menutup celah yang muncul saat segmen
    // terhalang bukit, dan celah antara cakrawala dan ujung jalan terjauh.
    g.fillStyle(this.fogTable[this.fogTable.length - 1][0].grass, 1);
    g.fillRect(0, HORIZON_Y - 2, W, H - HORIZON_Y + 2);

    for (let i = 0; i < result.count; i += 1) {
      const segment = segments[i];
      const p1 = segment.p1.screen;
      const p2 = segment.p2.screen;
      if (p2.y >= H) continue;

      let x1 = p1.x;
      let w1 = p1.w;
      let y1 = p1.y;
      const x2 = p2.x;
      const w2 = p2.w;
      const y2 = p2.y;

      if (y1 > H) {
        const t = (y1 - H) / (y1 - y2);
        x1 += (x2 - x1) * t;
        w1 += (w2 - w1) * t;
        y1 = H;
      }

      const bandHeight = y1 - y2;
      if (bandHeight <= 0.5) continue;

      const color = this.fogTable[i] ? this.fogTable[i][segment.bandIndex] : segment.color;

      // Hamparan rumput
      g.fillStyle(color.grass, 1);
      g.fillRect(0, y2, W, bandHeight);

      const r1 = w1 / 6;
      const r2 = w2 / 6;

      // Rumbel (bahu jalan bercahaya)
      g.fillStyle(color.rumble, 0.95);
      this.fillQuad(g, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2);
      this.fillQuad(g, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2);

      // Badan jalan
      g.fillStyle(color.road, 1);
      this.fillQuad(g, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2);

      // Marka jalur (hanya kalau cukup lebar)
      if (w1 > 22) {
        g.fillStyle(PALETTE.lane, 0.22);
        const laneW1 = (w1 * 2) / ROAD.lanes;
        const laneW2 = (w2 * 2) / ROAD.lanes;
        const lw1 = w1 / 110;
        const lw2 = w2 / 110;
        let lx1 = x1 - w1 + laneW1;
        let lx2 = x2 - w2 + laneW2;
        for (let lane = 1; lane < ROAD.lanes; lane += 1) {
          this.fillQuad(g, lx1 - lw1, y1, lx1 + lw1, y1, lx2 + lw2, y2, lx2 - lw2, y2);
          lx1 += laneW1;
          lx2 += laneW2;
        }
      }
    }
  }

  decorSize(key) {
    let size = this.decorSizeCache.get(key);
    if (!size) {
      const source = this.textures.get(key).getSourceImage();
      size = { w: source.width, h: source.height };
      this.decorSizeCache.set(key, size);
    }
    return size;
  }

  renderDecor(result) {
    let slot = 0;
    const segments = result.segments;
    const halfW = GAME.width / 2;
    const maxCount = result.count;

    for (let i = maxCount - 1; i >= 0; i -= 1) {
      const segment = segments[i];
      if (segment.sprites.length === 0) continue;

      const screen = segment.p1.screen;
      const alpha = clamp(1 - (1 - exponentialFog(i / Math.max(1, maxCount - 1), 3.0)) * 0.95, 0, 1);

      for (const sprite of segment.sprites) {
        if (slot >= this.decorPool.length) break;

        const height = DECOR_WORLD_HEIGHT * screen.scale * halfW;
        if (height < 3) continue;

        const size = this.decorSize(sprite.key);
        const width = height * (size.w / size.h);
        const x = screen.x + (screen.scale * sprite.offset * ROAD.roadWidth * GAME.width) / 2;

        const image = this.decorPool[slot];
        image.setTexture(sprite.key);
        image.setDisplaySize(width, height);
        image.setPosition(x, screen.y);
        image.setAlpha(alpha);
        image.setVisible(true);
        slot += 1;
      }
    }

    for (let i = slot; i < this.decorPool.length; i += 1) {
      if (this.decorPool[i].visible) this.decorPool[i].setVisible(false);
    }
  }

  renderPlayer(result, view) {
    const segment = result.playerSegment;
    const frac = result.playerPercent;
    const centerX = lerp(segment.p1.screen.x, segment.p2.screen.x, frac);
    const groundY = lerp(segment.p1.screen.y, segment.p2.screen.y, frac);

    const scale = this.camera.cameraDepth / this.camera.playerZ;
    const residual = this.player.x * ROAD.roadWidth - view.cameraX;
    const x = centerX + residual * scale * (GAME.width / 2);
    const y = groundY + 6 + this.camera.bob * 0.7;

    this.playerSprite.setTexture(this.player.frameKey);
    this.playerSprite.setPosition(x, y);
    this.playerSprite.setRotation(this.player.steer * 0.03);
  }

  updateParallax(dt, segment) {
    const travelled = (this.player.speed * dt) / ROAD.segmentLength;
    this.parallaxHill += segment.curve * travelled * 0.9;
    this.parallaxTree += segment.curve * travelled * 2.2;

    const shift = this.camera.verticalShift;
    this.applyParallax(this.hills, this.parallaxHill, shift * 0.5);
    this.applyParallax(this.trees, this.parallaxTree, shift);
  }
}
