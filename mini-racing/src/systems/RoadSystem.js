/**
 * RoadSystem — geometri jalan pseudo-3D.
 *
 * Trek dibangun sekali (array segmen), lalu setiap frame segmen-segmen yang
 * terlihat diproyeksikan ke layar. Teknik klasik "OutRun": setiap segmen punya
 * curve, dan offset horizontal diakumulasikan dari kamera ke kejauhan sehingga
 * tikungan terlihat melengkung.
 *
 * Modul ini sengaja bebas dari Phaser agar bisa diuji di Node.
 */

import { ROAD, PALETTE } from '../config/gameConfig.js';
import { percentRemaining, projectPoint } from '../utils/MathUtils.js';

export default class RoadSystem {
  constructor(track) {
    const palette = track.palette || PALETTE;
    this.laneColor = palette.lane ?? PALETTE.lane;
    this.colors = [
      { road: palette.roadLight, grass: palette.grassLight, rumble: palette.rumbleLight },
      { road: palette.roadDark, grass: palette.grassDark, rumble: palette.rumbleDark },
    ];

    this.segmentLength = track.segmentLength || ROAD.segmentLength;
    this.trackLength = track.length;
    this.rumbleLength = ROAD.rumbleLength;

    this.segments = track.segments.map((source, index) => ({
      index,
      curve: source.curve,
      bandIndex: Math.floor(index / this.rumbleLength) % 2,
      color: this.colors[Math.floor(index / this.rumbleLength) % 2],
      sprites: [],
      clip: 0,
      looped: false,
      p1: {
        world: { x: 0, y: index === 0 ? 0 : track.segments[index - 1].y, z: index * this.segmentLength },
        camera: { x: 0, y: 0, z: 0 },
        screen: { x: 0, y: 0, w: 0, scale: 0 },
      },
      p2: {
        world: { x: 0, y: source.y, z: (index + 1) * this.segmentLength },
        camera: { x: 0, y: 0, z: 0 },
        screen: { x: 0, y: 0, w: 0, scale: 0 },
      },
    }));

    for (const item of track.decor || []) {
      const segment = this.segments[item.index];
      if (segment) segment.sprites.push({ key: item.key, offset: item.offset });
    }

    this.checkpoints = (track.checkpoints || [])
      .map((index) => this.segments[index])
      .filter(Boolean);

    this.visible = [];
    this.visibleCount = 0;
    this.spriteSegments = [];
    this.spriteCount = 0;
    this.playerSegment = this.segments[0];
    this.playerPercent = 0;

    // Objek hasil proyeksi dipakai ulang tiap frame (tanpa alokasi baru).
    this._result = {
      segments: this.visible,
      spriteSegments: this.spriteSegments,
      spriteCount: 0,
      count: 0,
      playerSegment: this.playerSegment,
      playerPercent: 0,
      playerY: 0,
      baseIndex: 0,
    };
  }

  findSegment(z) {
    const index = Math.floor(z / this.segmentLength) % this.segments.length;
    return this.segments[index < 0 ? index + this.segments.length : index];
  }

  /** Ketinggian permukaan jalan pada posisi z (interpolasi antar segmen). */
  elevationAt(z) {
    const segment = this.findSegment(z);
    const t = percentRemaining(z, this.segmentLength);
    return segment.p1.world.y + (segment.p2.world.y - segment.p1.world.y) * t;
  }

  /**
   * Proyeksikan semua segmen yang terlihat.
   * @param {object} view parameter kamera untuk frame ini
   */
  project(view) {
    const {
      position,
      playerY,
      cameraX,
      cameraDepth,
      cameraHeight,
      width,
      height,
      drawDistance,
      playerZ,
    } = view;
    const segments = this.segments;
    const count = segments.length;
    const segmentLength = this.segmentLength;

    const baseIndex = Math.floor(position / segmentLength) % count;
    const baseSegment = segments[baseIndex];
    const basePercent = percentRemaining(position, segmentLength);

    const playerIndex = Math.floor((position + playerZ) / segmentLength) % count;
    this.playerSegment = segments[playerIndex];
    this.playerPercent = percentRemaining(position + playerZ, segmentLength);

    let x = 0;
    let dx = -(baseSegment.curve * basePercent);
    let maxy = height;
    let visibleCount = 0;
    let spriteCount = 0;

    for (let n = 0; n < drawDistance; n += 1) {
      const segment = segments[(baseIndex + n) % count];
      const looped = segment.index < baseIndex;
      const cameraZ = position - (looped ? this.trackLength : 0);
      segment.looped = looped;
      segment.clip = maxy;

      projectPoint(
        segment.p1,
        cameraX - x,
        playerY + cameraHeight,
        cameraZ,
        cameraDepth,
        width,
        height,
        ROAD.roadWidth,
      );
      projectPoint(
        segment.p2,
        cameraX - x - dx,
        playerY + cameraHeight,
        cameraZ,
        cameraDepth,
        width,
        height,
        ROAD.roadWidth,
      );

      x += dx;
      dx += segment.curve;

      // Dekorasi tetap dikumpulkan walau segmennya terhalang bukit, supaya bisa
      // memudar perlahan (bukan hilang mendadak) di balik puncak.
      if (segment.sprites.length > 0 && segment.p1.camera.z > cameraDepth) {
        this.spriteSegments[spriteCount] = segment;
        spriteCount += 1;
      }

      // Di belakang kamera / menghadap ke atas / tertutup bukit yang lebih dekat.
      if (segment.p1.camera.z <= cameraDepth) continue;
      if (segment.p2.screen.y >= segment.p1.screen.y) continue;
      if (segment.p2.screen.y >= maxy) continue;

      this.visible[visibleCount] = segment;
      visibleCount += 1;
      maxy = segment.p1.screen.y;
    }

    this.visible.length = visibleCount;
    this.visibleCount = visibleCount;
    this.spriteSegments.length = spriteCount;
    this.spriteCount = spriteCount;

    const result = this._result;
    result.count = visibleCount;
    result.spriteCount = spriteCount;
    result.playerSegment = this.playerSegment;
    result.playerPercent = this.playerPercent;
    result.playerY =
      this.playerSegment.p1.world.y +
      (this.playerSegment.p2.world.y - this.playerSegment.p1.world.y) * this.playerPercent;
    result.baseIndex = baseIndex;
    return result;
  }
}
