/**
 * RaceScene — inti permainan: merender jalan pseudo-3D, menggerakkan mobil,
 * dan memperbarui HUD.
 *
 * Urutan satu frame:
 *   1. baca input -> update NitroSystem
 *   2. update fisika mobil (PlayerCar)
 *   3. CollisionSystem (aspal licin, tabrakan dekorasi)
 *   4. update kamera (posisi, follow lateral, getaran)
 *   5. proyeksikan segmen jalan
 *   6. gambar jalan -> gerbang -> dekorasi -> mobil -> efek -> HUD
 */

import Phaser from 'phaser';
import {
  CAR_STATS,
  CHECKPOINT,
  DEFAULT_CAR,
  DEFAULT_TRACK,
  GAME,
  HORIZON_Y,
  NITRO,
  PALETTE,
  ROAD,
  TRACKS,
} from '../config/gameConfig.js';
import { buildTrack } from '../systems/TrackSystem.js';
import RoadSystem from '../systems/RoadSystem.js';
import CameraSystem from '../systems/CameraSystem.js';
import NitroSystem from '../systems/NitroSystem.js';
import CollisionSystem from '../systems/CollisionSystem.js';
import EffectsSystem from '../systems/EffectsSystem.js';
import PlayerCar from '../entities/PlayerCar.js';
import InputManager from '../input/InputManager.js';
import HUD from '../ui/HUD.js';
import Speedometer from '../ui/Speedometer.js';
import NitroBar from '../ui/NitroBar.js';
import { clamp, exponentialFog, lerp, mixColor, spriteScreenX } from '../utils/MathUtils.js';
import { getBestLap, setBestLap } from '../utils/StorageUtils.js';

const DECOR_WORLD_HEIGHT = 620;
// Sprite isometrik mencakup seluruh panjang mobil, jadi digambar sedikit
// lebih kecil dari lebar mobil "belakang" supaya proporsinya enak dilihat.
const CAR_SPRITE_SCALE = 0.82;
// Sprite belakang punya bayangan menyatu + sedikit ruang kosong di tepi,
// jadi skala tampilnya dibesarkan sedikit.
const CAR_REAR_SCALE = 1.0;

const DECOR_POOL_SIZE = 72;
const GATE_POOL_SIZE = 3;
const SKY_LAYER_H = 336;
const TREE_LAYER_H = 240;

export default class RaceScene extends Phaser.Scene {
  constructor() {
    super('RaceScene');
  }

  init(data) {
    this.trackId = data?.trackId && TRACKS[data.trackId] ? data.trackId : DEFAULT_TRACK;
    this.carId = data?.carId && CAR_STATS[data.carId] ? data.carId : DEFAULT_CAR;
  }

  create() {
    this.trackConfig = TRACKS[this.trackId];
    this.carConfig = CAR_STATS[this.carId];
    this.gaugeMax =
      Math.round((this.carConfig.maxSpeedKmh * NITRO.boostMultiplier) / 20) * 20;

    const layout = buildTrack(this.trackId);
    this.track = layout;
    this.road = new RoadSystem({ ...layout, palette: this.trackConfig.palette });
    this.camera = new CameraSystem(GAME.width, GAME.height);
    this.player = new PlayerCar(this.carConfig);
    this.nitro = new NitroSystem({
      ...NITRO,
      capacity: this.carConfig.nitroCapacity,
      startAmount: this.carConfig.nitroCapacity,
    });
    this.collisions = new CollisionSystem();
    this.inputManager = new InputManager(this);
    this.effects = new EffectsSystem(this);

    this.trackLength = this.road.trackLength;
    this.raceTime = 0;
    this.lapStart = 0;
    this.lap = 1;
    this.lastLap = null;
    this.bestLap = getBestLap(this.trackId);
    this.started = false;
    this.finished = false;
    this.parallaxHill = 0;
    this.parallaxTree = 0;
    this.checkpointDone = this.road.checkpoints.map(() => false);
    this.lapTimes = [];
    this.raceBestLap = null;
    this.isRecord = false;
    this.finishTimer = 0;
    this.lastNoticeAt = -999;
    this.raceData = { trackId: this.trackId, carId: this.carId };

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
    this.createGatePool();
    this.createPlayerSprite();
    this.createUi();

    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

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
    this.sky = this.add.image(0, 0, this.trackConfig.sky).setOrigin(0, 0).setDepth(0);
    this.sky.setDisplaySize(GAME.width, GAME.height);

    this.hills = this.createParallaxLayer(this.trackConfig.hills, HORIZON_Y + 2, SKY_LAYER_H, 1);
    this.trees = this.createParallaxLayer(this.trackConfig.trees, HORIZON_Y + 6, TREE_LAYER_H, 2);
    if (this.trackConfig.treesTint) {
      const tint = this.trackConfig.treesTint;
      this.trees.back.setTint(tint);
      this.trees.front.setTint(tint);
    }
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
    const fog = this.trackConfig.palette.fog ?? PALETTE.fog;
    this.fogTable = [];

    for (let n = 0; n < count; n += 1) {
      const distance = n / (count - 1);
      const amount = clamp(1 - exponentialFog(distance, 3.0), 0, 1) * 0.92;
      this.fogTable.push(
        this.road.colors.map((band) => ({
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

  createGatePool() {
    this.gatePool = [];
    for (let i = 0; i < GATE_POOL_SIZE; i += 1) {
      const image = this.add
        .image(0, 0, 'checkpoint_gate')
        .setOrigin(0.5, 1)
        .setDepth(52)
        .setVisible(false);
      this.gatePool.push(image);
    }
  }

  createPlayerSprite() {
    // Di balapan pakai sprite tampak BELAKANG (kamera ada di belakang mobil).
    // Kalau mobilnya belum punya, jatuh balik ke sprite isometrik depan.
    this.playerTexture = this.carConfig.rearTexture || this.carConfig.texture;
    this.hasBakedShadow = Boolean(this.carConfig.rearTexture);

    const scale = this.camera.cameraDepth / this.camera.playerZ;
    const spriteScale = this.hasBakedShadow ? CAR_REAR_SCALE : CAR_SPRITE_SCALE;
    const width = ROAD.carWorldWidth * scale * (GAME.width / 2) * spriteScale;
    const source = this.textures.get(this.playerTexture).getSourceImage();
    const height = width * (source.height / source.width);

    this.playerSprite = this.add
      .image(GAME.width / 2, GAME.height, this.playerTexture)
      .setOrigin(0.5, 1)
      .setDepth(60);
    this.playerSprite.setDisplaySize(width, height);

    // Bayangan elips di bawah mobil. Sprite belakang sudah punya bayangan
    // sendiri (menyatu dengan gambarnya), jadi tidak digambar dua kali.
    this.carShadow = this.add.graphics().setDepth(59);
  }

  createUi() {
    this.hud = new HUD(this, { trackName: this.trackConfig.name });
    this.speedo = new Speedometer(this, GAME.width - 140, GAME.height - 134, {
      radius: 104,
      maxKmh: this.gaugeMax,
      redlineStart: this.carConfig.maxSpeedKmh,
    });
    this.nitroBar = new NitroBar(this, 954, 496, 30, 180);
  }

  hideBootOverlay() {
    const overlay = document.getElementById('boot-overlay');
    if (overlay) overlay.classList.add('hidden');
    window.__MR_READY = true;
    this.events.off('resume', this.onResume, this);
    this.events.on('resume', this.onResume, this);

    window.__MR_SCENE = 'RaceScene';
    window.__MR_TRACK = this.trackId;
    window.__MR_CAR = this.carId;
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
        nitro: Number(this.nitro.amount.toFixed(1)),
        nitroActive: this.nitro.active,
        drifting: this.player.drifting,
        offRoad: this.player.offRoad,
        speed: Math.round(this.player.speed),
        visibleSegments: this.road.visibleCount,
        decorDrawn: this.decorPool.reduce((total, d) => total + (d.visible ? 1 : 0), 0),
        checkpoints: this.checkpointDone.filter(Boolean).length,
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

    if (this.finished) {
      this.finishTimer -= dt;
      if (this.finishTimer <= 0) {
        this.goToResults();
        return;
      }
    } else if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.pauseGame();
      return;
    }

    const rawInput = this.inputManager.getState();
    const input = this.finished
      ? { throttle: false, brake: false, steer: rawInput.steer, nitro: false, drift: rawInput.drift }
      : rawInput;

    if (rawInput.throttle || rawInput.nitro) this.hud.hideHint();

    const segment = this.road.findSegment(this.player.z);

    // --- Nitro ---
    this.nitro.update(dt, {
      wantsNitro: Boolean(input.nitro),
      drifting: this.player.drifting,
      moving: this.player.speed > this.player.maxSpeed * 0.1,
    });

    // --- Fisika ---
    this.player.update(dt, input, segment, this.trackLength, {
      boost: this.nitro.boostMultiplier,
    });

    // --- Tabrakan & aspal licin ---
    const collisions = this.collisions.resolve(
      dt,
      this.player,
      this.road.findSegment(this.player.z),
    );

    if (collisions.hit) {
      this.onCrash(collisions.hitStrength);
    }

    // --- Waktu, checkpoint, lap ---
    if (!this.started && this.player.speed > 0) this.started = true;
    if (this.started && !this.finished) this.raceTime += dt;

    this.checkCheckpoints(this.player.previousZ, this.player.z);

    if (this.player.lapComplete && this.started && !this.finished) this.handleLapComplete();

    // --- Kamera & render ---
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
    this.renderCheckpoints(result);
    this.renderDecor(result);
    this.renderPlayer(result);
    this.updateParallax(dt, segment);

    this.effects.update(dt, {
      carX: this.playerSprite.x,
      carY: this.playerSprite.y,
      carW: this.playerSprite.displayWidth,
      carH: this.playerSprite.displayHeight,
      boosting: this.nitro.active,
      drifting: this.player.drifting,
      offRoad: this.player.offRoad,
      speedPercent: this.player.speedPercent,
    });

    this.hud.update({
      lap: this.lap,
      laps: this.trackConfig.laps,
      time: this.raceTime,
      lastLap: this.lastLap,
      bestLap: this.bestLap,
    });
    this.speedo.update(this.player.kmh, dt);
    this.nitroBar.update(this.nitro.ratio, this.nitro.active, this.nitro.depleted);
  }

  onCrash(strength) {
    if (this.raceTime - this.lastNoticeAt < 0.6) return;
    this.lastNoticeAt = this.raceTime;
    this.hud.flashNotice('TABRAKAN!', '#ff3f96');
    this.cameras.main.shake(160, 0.004 + strength * 0.012);
    this.effects.burst(
      this.playerSprite.x,
      this.playerSprite.y - this.playerSprite.displayHeight * 0.35,
      12,
      0xffc46b,
    );
  }

  checkCheckpoints(from, to) {
    const list = this.road.checkpoints;
    for (let i = 0; i < list.length; i += 1) {
      if (this.checkpointDone[i]) continue;
      const z = list[i].index * this.road.segmentLength;
      const crossed = to >= from ? z > from && z <= to : z > from || z <= to;
      if (!crossed) continue;

      this.checkpointDone[i] = true;
      this.nitro.add(CHECKPOINT.refill);
      this.hud.flashNotice(
        `CHECKPOINT ${i + 1}/${list.length}   +${CHECKPOINT.refill} NITRO`,
        '#35e3ff',
      );
    }
  }

  onResume() {
    window.__MR_SCENE = 'RaceScene';
  }

  pauseGame() {
    this.scene.launch('PauseScene', this.raceData);
    this.scene.pause();
  }

  goToResults() {
    this.scene.start('ResultScene', {
      ...this.raceData,
      totalTime: this.raceTime,
      lapTimes: this.lapTimes,
      bestLap: this.raceBestLap,
      isRecord: this.isRecord,
    });
  }

  handleLapComplete() {
    const lapTime = this.raceTime - this.lapStart;
    this.lastLap = lapTime;
    this.lapTimes.push(lapTime);
    this.raceBestLap = this.raceBestLap === null ? lapTime : Math.min(this.raceBestLap, lapTime);

    const isRecord = setBestLap(this.trackId, lapTime);
    this.isRecord = this.isRecord || isRecord;
    this.bestLap = getBestLap(this.trackId);
    this.lapStart = this.raceTime;
    this.checkpointDone.fill(false);

    this.hud.flashLap(this.lap, lapTime, isRecord);

    if (this.lap >= this.trackConfig.laps) {
      this.finished = true;
      this.finishTimer = 1.6;
      this.hud.flashNotice('BALAPAN SELESAI', '#ffd166');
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
        g.fillStyle(this.road.laneColor, 0.22);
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

  /** Gerbang checkpoint: lebarnya mengikuti lebar jalan di layar. */
  renderCheckpoints(result) {
    let slot = 0;
    const list = this.road.checkpoints;
    const total = this.road.segments.length;

    for (const checkpoint of list) {
      if (slot >= this.gatePool.length) break;

      const delta = (checkpoint.index - result.baseIndex + total) % total;
      if (delta >= ROAD.drawDistance) continue;

      const screen = checkpoint.p1.screen;
      if (!(screen.scale > 0) || !(screen.w > 0)) continue;

      const width = screen.w * 2 * 1.04;
      if (width < 12) continue;

      const height = width * (420 / 1200);
      const alpha = clamp(1 - (1 - exponentialFog(delta / ROAD.drawDistance, 3)) * 0.9, 0, 1);

      const image = this.gatePool[slot];
      image.setVisible(true);
      image.setPosition(screen.x, screen.y);
      image.setDisplaySize(width, height);
      image.setAlpha(alpha);
      slot += 1;
    }

    for (let i = slot; i < this.gatePool.length; i += 1) {
      if (this.gatePool[i].visible) this.gatePool[i].setVisible(false);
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
    const segments = result.spriteSegments || result.segments;
    const maxCount = result.spriteCount ?? result.count;
    const halfW = GAME.width / 2;

    for (let i = maxCount - 1; i >= 0; i -= 1) {
      const segment = segments[i];
      if (segment.sprites.length === 0) continue;

      const screen = segment.p1.screen;
      if (!(screen.scale > 0)) continue;

      // Memudar bila dasar dekorasi tertutup bukit di depannya.
      const belowClip = screen.y - segment.clip;
      const clipFade = clamp(1 - belowClip / 120, 0, 1);
      if (clipFade <= 0) continue;

      const fogFade = 1 - (1 - exponentialFog(i / Math.max(1, maxCount - 1), 3)) * 0.95;
      const alpha = clamp(fogFade * clipFade, 0, 1);

      for (const sprite of segment.sprites) {
        if (slot >= this.decorPool.length) break;
        if (sprite.key === 'checkpoint_gate') continue;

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

  renderPlayer(result) {
    const segment = result.playerSegment;
    const frac = result.playerPercent;
    const centerX = lerp(segment.p1.screen.x, segment.p2.screen.x, frac);
    const groundY = lerp(segment.p1.screen.y, segment.p2.screen.y, frac);

    const scale = this.camera.cameraDepth / this.camera.playerZ;
    // `centerX` sudah memuat geseran kamera (cameraX) dari proyeksi segmen.
    // Jadi mobil cukup digeser sebesar posisi lateralnya SENDIRI di jalan —
    // kalau cameraX ikut dikurangkan lagi, mobil bergeser dua kali dan
    // arahnya jadi terbalik (mobil di kanan tampil di kiri layar).
    const x = spriteScreenX(centerX, this.player.x, ROAD.roadWidth, scale, GAME.width);
    // Titik tumpu mobil ditaruh ~10 px di atas tepi bawah supaya roda & bayangan
    // tidak terpotong bingkai (dulu mobil "tenggelam" di dasar layar).
    const y = Math.min(groundY - 10 + this.camera.bob * 0.7, GAME.height - 12);

    this.playerSprite.setPosition(x, y);
    this.playerSprite.setRotation(this.player.visualTilt);

    const shadowW = this.playerSprite.displayWidth;
    const shadowY = this.hasBakedShadow ? y - 6 : y - 14;
    this.carShadow.clear();
    this.carShadow.fillStyle(0x04060c, 0.18);
    this.carShadow.fillEllipse(x, shadowY, shadowW * 1.06, shadowW * 0.34);
    this.carShadow.fillStyle(0x04060c, 0.22);
    this.carShadow.fillEllipse(x, shadowY, shadowW * 0.78, shadowW * 0.24);
    this.carShadow.fillStyle(0x04060c, 0.26);
    this.carShadow.fillEllipse(x, shadowY, shadowW * 0.52, shadowW * 0.16);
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
