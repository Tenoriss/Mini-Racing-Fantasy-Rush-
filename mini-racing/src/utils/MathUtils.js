/**
 * Kumpulan helper matematika untuk renderer pseudo-3D.
 * Semua fungsi murni (tanpa Phaser) supaya bisa diuji lewat `node --test`.
 */

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const limit = clamp;
export const lerp = (a, b, t) => a + (b - a) * t;
export const interpolate = lerp;

export const easeIn = (a, b, t) => a + (b - a) * Math.pow(t, 2);
export const easeOut = (a, b, t) => a + (b - a) * (1 - Math.pow(1 - t, 2));
export const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);

/** Sisa jarak dalam satu segmen, sebagai fraksi 0..1. */
export const percentRemaining = (value, total) => (value % total) / total;

/** Peredaman kabut eksponensial (1 = jernih, 0 = hilang). */
export const exponentialFog = (distance, density) =>
  1 / Math.pow(Math.E, distance * distance * density);

/** Tambah nilai dan loop kembali ke 0 saat melewati max. */
export function increase(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}

/** Smoothing frame-rate independent. */
export const damp = (current, target, speed, dt) =>
  current + (target - current) * (1 - Math.exp(-speed * dt));

/**
 * Posisi X mobil di layar.
 *
 * `centerX` adalah titik tengah jalan di segmen mobil setelah diproyeksikan —
 * nilainya SUDAH memuat geseran kamera. Jadi mobil hanya perlu digeser sejauh
 * posisi lateralnya sendiri (`playerX`, -1..1 terhadap setengah lebar jalan).
 *
 * @param {number} centerX titik tengah jalan di layar (px)
 * @param {number} playerX posisi lateral mobil (-1..1 = tepi jalan)
 * @param {number} roadWidth setengah lebar jalan (satuan dunia)
 * @param {number} scale skala proyeksi (cameraDepth / playerZ)
 * @param {number} width lebar kanvas
 */
export const spriteScreenX = (centerX, playerX, roadWidth, scale, width) =>
  centerX + playerX * roadWidth * scale * (width / 2);

/**
 * Proyeksikan titik dunia ke koordinat layar.
 * Mutasi langsung ke `point` (camera & screen) untuk menghindari alokasi per frame.
 */
export function projectPoint(point, cameraX, cameraY, cameraZ, cameraDepth, width, height, roadWidth) {
  const cx = (point.world.x || 0) - cameraX;
  const cy = (point.world.y || 0) - cameraY;
  const cz = (point.world.z || 0) - cameraZ;

  point.camera.x = cx;
  point.camera.y = cy;
  point.camera.z = cz;

  const scale = cameraDepth / cz;
  point.screen.scale = scale;
  point.screen.x = width / 2 + (scale * cx * width) / 2;
  point.screen.y = height / 2 - (scale * cy * height) / 2;
  point.screen.w = (scale * roadWidth * width) / 2;
  return point;
}

/** Cek tumpang tindih dua interval bersumbu-X. */
export function overlap(x1, w1, x2, w2, percent = 1) {
  const half = percent / 2;
  const min1 = x1 - w1 * half;
  const max1 = x1 + w1 * half;
  const min2 = x2 - w2 * half;
  const max2 = x2 + w2 * half;
  return !(max1 < min2 || min1 > max2);
}

/** Ubah detik menjadi `mm:ss.cc`. */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--.--';
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds - minutes * 60);
  const centis = Math.floor((seconds - Math.floor(seconds)) * 100);
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
    centis,
  ).padStart(2, '0')}`;
}

/** Campur dua warna 0xRRGGBB. */
export function mixColor(from, to, amount) {
  const t = amount < 0 ? 0 : amount > 1 ? 1 : amount;
  const fr = (from >> 16) & 255;
  const fg = (from >> 8) & 255;
  const fb = from & 255;
  const tr = (to >> 16) & 255;
  const tg = (to >> 8) & 255;
  const tb = to & 255;
  return (
    (Math.round(fr + (tr - fr) * t) << 16) |
    (Math.round(fg + (tg - fg) * t) << 8) |
    Math.round(fb + (tb - fb) * t)
  );
}

/** PRNG deterministik (LCG) supaya layout trek selalu sama. */
export function makeRandom(seed = 1337) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
