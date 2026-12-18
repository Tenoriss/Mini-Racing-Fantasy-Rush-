/**
 * import-cars.mjs — mengolah set sprite mobil (64x64, isometrik) menjadi aset game.
 *
 * Apa yang dilakukan:
 *  1. Pangkas area transparan (bbox) + beri padding 2 px.
 *  2. Perbesar 4x dengan nearest-neighbour supaya tetap tajam ala voxel/pixel art.
 *  3. Simpan ke public/assets/cars/car_<slug>.png
 *
 * Pakai: node tools/import-cars.mjs <folder-sumber>
 * (Gambar sumber TIDAK disimpan di repo; skrip ini hanya perlu dijalankan sekali.)
 */

import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = process.argv[2] || '/tmp/arena-coding-uploads';
const OUT_DIR = path.resolve('public/assets/cars');
const SCALE = 4;
const PAD = 2;

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = fs
  .readdirSync(SRC_DIR)
  .filter((name) => name.endsWith('.png'))
  .sort();

const report = [];

for (const file of files) {
  const image = await loadImage(path.join(SRC_DIR, file));
  const flat = createCanvas(image.width, image.height);
  const fctx = flat.getContext('2d');
  fctx.drawImage(image, 0, 0);
  const { data } = fctx.getImageData(0, 0, image.width, image.height);

  let minX = image.width;
  let minY = image.height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      if (data[(y * image.width + x) * 4 + 3] < 24) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const outW = (cw + PAD * 2) * SCALE;
  const outH = (ch + PAD * 2) * SCALE;

  const canvas = createCanvas(outW, outH);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, minX, minY, cw, ch, PAD * SCALE, PAD * SCALE, cw * SCALE, ch * SCALE);

  const slug = file.replace(/\.png$/, '');
  const outFile = path.join(OUT_DIR, `car_${slug}.png`);
  fs.writeFileSync(outFile, canvas.toBuffer('image/png'));
  report.push({ slug, size: `${outW}x${outH}`, bytes: fs.statSync(outFile).size });
}

console.log(`Selesai: ${report.length} sprite mobil`);
for (const item of report) console.log(`  - car_${item.slug}.png  ${item.size}  ${(item.bytes / 1024).toFixed(1)} KB`);
