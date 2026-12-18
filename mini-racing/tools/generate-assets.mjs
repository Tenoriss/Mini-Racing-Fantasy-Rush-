/**
 * Generator aset placeholder MINI RACING: Fantasy Rush.
 *
 * Semua gambar dibuat prosedural lewat canvas supaya repo tetap ringan dan
 * tidak bergantung pada file biner eksternal. Struktur nama file mengikuti
 * folder `public/assets/...`, jadi aset final nanti cukup menimpa file yang
 * sama (nama & ukuran kanvas dijaga) tanpa mengubah kode game.
 *
 * Jalankan: npm run assets
 */

import { createCanvas } from '@napi-rs/canvas';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = join(ROOT, 'public', 'assets');

const written = [];

function save(canvas, relativePath) {
  const target = join(ASSET_DIR, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  const buffer = canvas.toBuffer('image/png');
  writeFileSync(target, buffer);
  written.push(`${relativePath}  (${(buffer.length / 1024).toFixed(1)} KB)`);
}

function makeCanvas(width, height) {
  const canvas = createCanvas(width, height);
  return { canvas, ctx: canvas.getContext('2d') };
}

/** Path persegi panjang membulat (tidak bergantung pada ctx.roundRect). */
function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* LANGIT                                                              */
/* ------------------------------------------------------------------ */

function drawSky(variant = 'sky') {
  const W = 1280;
  const H = 720;
  const { canvas, ctx } = makeCanvas(W, H);
  const random = seededRandom(77);

  const isCanyon = variant === 'canyon';
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (isCanyon) {
    sky.addColorStop(0, '#03040f');
    sky.addColorStop(0.22, '#0b0a2a');
    sky.addColorStop(0.42, '#1d1150');
    sky.addColorStop(0.6, '#3d1f6b');
    sky.addColorStop(0.76, '#7a2f74');
    sky.addColorStop(0.9, '#c2587a');
    sky.addColorStop(1, '#ff9f6e');
  } else {
    sky.addColorStop(0, '#06031a');
    sky.addColorStop(0.22, '#150b36');
    sky.addColorStop(0.42, '#331a5c');
    sky.addColorStop(0.6, '#6a2f74');
    sky.addColorStop(0.76, '#b85a7f');
    sky.addColorStop(0.9, '#f19a72');
    sky.addColorStop(1, '#ffc890');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Bintang di bagian atas
  for (let i = 0; i < 220; i += 1) {
    const x = random() * W;
    const y = random() * H * 0.5;
    const radius = random() * 1.7 + 0.3;
    const alpha = 0.25 + random() * 0.6 * (1 - y / (H * 0.55));
    ctx.fillStyle = `rgba(220,235,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Matahari / planet yang tenggelam
  const sunX = 905;
  const sunY = 372;
  void sunY;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 300);
  glow.addColorStop(0, isCanyon ? 'rgba(210,225,255,0.9)' : 'rgba(255,240,200,0.95)');
  glow.addColorStop(0.18, isCanyon ? 'rgba(170,170,255,0.5)' : 'rgba(255,198,140,0.55)');
  glow.addColorStop(0.5, isCanyon ? 'rgba(140,120,255,0.18)' : 'rgba(255,140,130,0.18)');
  glow.addColorStop(1, isCanyon ? 'rgba(120,100,255,0)' : 'rgba(255,120,140,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 300, 0, Math.PI * 2);
  ctx.fill();

  const sunBody = ctx.createRadialGradient(sunX - 14, sunY - 16, 6, sunX, sunY, 64);
  sunBody.addColorStop(0, isCanyon ? 'rgba(240,245,255,0.98)' : 'rgba(255,252,235,0.98)');
  sunBody.addColorStop(0.65, isCanyon ? 'rgba(200,205,255,0.95)' : 'rgba(255,225,180,0.95)');
  sunBody.addColorStop(1, isCanyon ? 'rgba(150,150,235,0.9)' : 'rgba(255,186,150,0.9)');
  ctx.fillStyle = sunBody;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();

  // Awan tipis
  for (let i = 0; i < 22; i += 1) {
    const x = random() * W;
    const y = 110 + random() * 210;
    const w = 220 + random() * 340;
    const h = 26 + random() * 40;
    const warm = y > 250;
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    cloud.addColorStop(0, warm ? 'rgba(255,196,196,0.13)' : 'rgba(186,168,255,0.11)');
    cloud.addColorStop(0.55, warm ? 'rgba(255,196,196,0.06)' : 'rgba(170,150,250,0.05)');
    cloud.addColorStop(1, 'rgba(150,130,220,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, h / w);
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pulau melayang jauh (hindari area matahari)
  for (let i = 0; i < 6; i += 1) {
    const x = 100 + random() * (W - 200);
    if (Math.abs(x - sunX) < 200) continue;
    const y = 196 + random() * 120;
    const scale = 0.35 + random() * 0.5;
    drawFloatingIsland(ctx, x, y, scale, 'rgba(52,28,80,0.9)');
  }

  // Kabut hangat di dekat cakrawala (gradasi lembut, tanpa garis keras)
  const haze = ctx.createLinearGradient(0, H * 0.28, 0, H);
  haze.addColorStop(0, 'rgba(255,186,166,0)');
  haze.addColorStop(0.36, 'rgba(255,190,175,0.16)');
  haze.addColorStop(0.5, 'rgba(214,206,240,0.42)');
  haze.addColorStop(0.62, 'rgba(150,196,255,0.28)');
  haze.addColorStop(0.8, 'rgba(120,170,240,0.06)');
  haze.addColorStop(1, 'rgba(110,160,230,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, H * 0.28, W, H * 0.72);

  save(canvas, variant === 'canyon' ? 'environment/sky_crystal_canyon.png' : 'environment/sky_sky_island.png');
}

function drawFloatingIsland(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  // badan bawah (kerucut terbalik, bergerigi)
  polygon(ctx, [
    [-58, 0],
    [58, 0],
    [44, 34],
    [26, 62],
    [12, 92],
    [2, 74],
    [-8, 104],
    [-20, 70],
    [-34, 56],
    [-46, 30],
  ]);
  ctx.fill();
  // permukaan atas (sedikit lebih terang)
  ctx.fillStyle = 'rgba(120,235,255,0.10)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,240,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 52, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  // serpihan kecil
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-38, 46, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(44, 32, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* LAPISAN PARALLAX                                                    */
/* ------------------------------------------------------------------ */

function drawHills(variant = 'sky') {
  const W = 1600;
  const H = 420;
  const { canvas, ctx } = makeCanvas(W, H);
  const canyon = variant === 'canyon';

  const ridge = (x, base, parts) =>
    base -
    parts.reduce((sum, [amp, cycles, phase]) => sum + amp * Math.sin((x / W) * cycles * Math.PI * 2 + phase), 0);

  // Ridge jauh
  const farParts = [
    [58, 2, 0.6],
    [30, 5, 2.1],
    [16, 9, 4.4],
  ];
  ctx.fillStyle = canyon ? '#241145' : '#2b1c53';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 4) ctx.lineTo(x, ridge(x, H * 0.52, farParts));
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Ridge dekat
  const nearParts = [
    [46, 3, 1.2],
    [24, 6, 3.6],
    [12, 11, 0.3],
  ];
  const nearGradient = ctx.createLinearGradient(0, H * 0.45, 0, H);
  nearGradient.addColorStop(0, canyon ? '#1a0f38' : '#1b1240');
  nearGradient.addColorStop(1, canyon ? '#0a0718' : '#0d0a24');
  ctx.fillStyle = nearGradient;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 4) ctx.lineTo(x, ridge(x, H * 0.66, nearParts));
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Rim light cyan di puncak ridge dekat
  ctx.strokeStyle = canyon ? 'rgba(255,200,120,0.18)' : 'rgba(120,240,255,0.20)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 4) {
    const y = ridge(x, H * 0.66, nearParts);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Siluet pulau kecil di kejauhan
  for (let i = 0; i < 5; i += 1) {
    const x = 140 + i * 320;
    drawFloatingIsland(ctx, x, ridge(x, H * 0.52, farParts) - 24, 0.5, 'rgba(30,18,58,0.9)');
  }

  save(
    canvas,
    canyon ? 'environment/hills_crystal_canyon.png' : 'environment/hills_sky_island.png',
  );
}

function drawTrees() {
  const W = 1600;
  const H = 300;
  const { canvas, ctx } = makeCanvas(W, H);
  const random = seededRandom(4242);

  // Bukit dasar
  const base = ctx.createLinearGradient(0, H * 0.55, 0, H);
  base.addColorStop(0, '#0b2426');
  base.addColorStop(0.6, '#0c1a26');
  base.addColorStop(1, '#151d31');
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) {
    ctx.lineTo(x, H * 0.74 - Math.sin((x / W) * Math.PI * 4) * 14);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Pepohonan / kristal
  for (let i = 0; i < 46; i += 1) {
    const x = random() * W;
    const height = 60 + random() * 120;
    const width = height * (0.34 + random() * 0.2);
    const y = H * 0.8 + random() * 20;
    for (const offset of [-W, 0, W]) {
      if (x + offset < -width || x + offset > W + width) continue;
      drawPine(ctx, x + offset, y, width, height, random() > 0.55);
    }
  }

  save(canvas, 'environment/trees_sky_island.png');
}

function drawPine(ctx, x, baseY, width, height, glowing) {
  const gradient = ctx.createLinearGradient(0, baseY - height, 0, baseY);
  gradient.addColorStop(0, glowing ? '#124b4e' : '#0d3a3a');
  gradient.addColorStop(1, '#0b1220');

  ctx.fillStyle = gradient;
  polygon(ctx, [
    [x, baseY - height],
    [x + width / 2, baseY],
    [x - width / 2, baseY],
  ]);
  ctx.fill();

  if (glowing) {
    ctx.strokeStyle = 'rgba(90,230,240,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, baseY - height);
    ctx.lineTo(x + width / 2, baseY);
    ctx.stroke();
  }
}

/* ------------------------------------------------------------------ */
/* MOBIL                                                               */
/* ------------------------------------------------------------------ */

function drawCar(variant) {
  const W = 360;
  const H = 240;
  const { canvas, ctx } = makeCanvas(W, H);

  const tilt = variant === 'left' ? -0.055 : variant === 'right' ? 0.055 : 0;
  const shift = variant === 'left' ? -7 : variant === 'right' ? 7 : 0;

  // Bayangan
  const shadow = ctx.createRadialGradient(W / 2, 226, 10, W / 2, 226, 130);
  shadow.addColorStop(0, 'rgba(0,0,0,0.55)');
  shadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.translate(W / 2, 226);
  ctx.scale(1, 0.16);
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Roda belakang
  for (const side of [-1, 1]) {
    const wx = W / 2 + side * 132 + shift * 0.4;
    const wheelGradient = ctx.createLinearGradient(0, 168, 0, 224);
    wheelGradient.addColorStop(0, '#1a2233');
    wheelGradient.addColorStop(1, '#05070d');
    ctx.fillStyle = wheelGradient;
    roundedRect(ctx, wx - 27, 162, 54, 62, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,235,255,0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(W / 2 + shift, 232);
  ctx.rotate(tilt);
  ctx.translate(-W / 2, -232);

  // Sayap belakang
  ctx.fillStyle = '#151d31';
  ctx.strokeStyle = 'rgba(255,63,150,0.9)';
  ctx.lineWidth = 2;
  roundedRect(ctx, 66, 56, 228, 16, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1d2740';
  roundedRect(ctx, 112, 70, 14, 34, 4);
  ctx.fill();
  roundedRect(ctx, 234, 70, 14, 34, 4);
  ctx.fill();

  // Bodi
  const bodyGradient = ctx.createLinearGradient(0, 96, 0, 222);
  bodyGradient.addColorStop(0, '#3a4869');
  bodyGradient.addColorStop(0.55, '#222c45');
  bodyGradient.addColorStop(1, '#0f1524');
  ctx.beginPath();
  ctx.moveTo(56, 220);
  ctx.lineTo(72, 128);
  ctx.quadraticCurveTo(78, 106, 106, 100);
  ctx.lineTo(254, 100);
  ctx.quadraticCurveTo(282, 106, 288, 128);
  ctx.lineTo(304, 220);
  ctx.closePath();
  ctx.fillStyle = bodyGradient;
  ctx.fill();

  ctx.save();
  ctx.shadowColor = 'rgba(53,227,255,0.55)';
  ctx.shadowBlur = 8;
  ctx.strokeStyle = 'rgba(53,227,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Kaca / kanopi
  const glass = ctx.createLinearGradient(0, 100, 0, 142);
  glass.addColorStop(0, '#2b4c78');
  glass.addColorStop(1, '#080f1e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(116, 104);
  ctx.quadraticCurveTo(180, 84, 244, 104);
  ctx.lineTo(250, 140);
  ctx.quadraticCurveTo(180, 152, 110, 140);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,240,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Lampu belakang
  for (const side of [-1, 1]) {
    const lx = W / 2 + side * 74;
    ctx.save();
    ctx.shadowColor = 'rgba(255,45,85,0.95)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ff2d55';
    roundedRect(ctx, lx - 34, 158, 68, 10, 5);
    ctx.fill();
    ctx.restore();
  }

  // Thruster
  for (const side of [-1, 1]) {
    const tx = W / 2 + side * 46;
    const thruster = ctx.createRadialGradient(tx, 205, 2, tx, 205, 26);
    thruster.addColorStop(0, '#d9feff');
    thruster.addColorStop(0.35, '#4fe6f7');
    thruster.addColorStop(0.75, 'rgba(30,120,170,0.9)');
    thruster.addColorStop(1, 'rgba(10,30,50,0.9)');
    ctx.fillStyle = thruster;
    ctx.beginPath();
    ctx.arc(tx, 205, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,250,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Aksen garis tengah
  ctx.strokeStyle = 'rgba(53,227,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, 150);
  ctx.lineTo(180, 196);
  ctx.stroke();

  ctx.restore();

  save(canvas, `cars/player_${variant}.png`);
}

/* ------------------------------------------------------------------ */
/* DEKORASI PINGGIR JALAN                                              */
/* ------------------------------------------------------------------ */

function drawDecorCrystal() {
  const W = 200;
  const H = 300;
  const { canvas, ctx } = makeCanvas(W, H);

  const crystals = [
    { x: 100, y: 290, w: 46, h: 190, hue: '#5ce8ff' },
    { x: 62, y: 292, w: 34, h: 120, hue: '#8f7bff' },
    { x: 140, y: 294, w: 30, h: 96, hue: '#ff5fae' },
  ];

  for (const crystal of crystals) {
    const gradient = ctx.createLinearGradient(0, crystal.y - crystal.h, 0, crystal.y);
    gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
    gradient.addColorStop(0.35, crystal.hue);
    gradient.addColorStop(1, 'rgba(12,20,44,0.95)');
    polygon(ctx, [
      [crystal.x, crystal.y - crystal.h],
      [crystal.x + crystal.w / 2, crystal.y - crystal.h * 0.55],
      [crystal.x + crystal.w / 2, crystal.y],
      [crystal.x - crystal.w / 2, crystal.y],
      [crystal.x - crystal.w / 2, crystal.y - crystal.h * 0.5],
    ]);
    ctx.fillStyle = gradient;
    ctx.save();
    ctx.shadowColor = crystal.hue;
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.restore();
  }

  // dasar batu
  ctx.fillStyle = '#101a2e';
  ctx.beginPath();
  ctx.ellipse(100, 294, 66, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  save(canvas, 'environment/decor_crystal.png');
}

function drawDecorRock() {
  const W = 200;
  const H = 260;
  const { canvas, ctx } = makeCanvas(W, H);
  const random = seededRandom(9);

  ctx.fillStyle = '#16203a';
  polygon(ctx, [
    [26, 252],
    [40, 176],
    [78, 138],
    [128, 146],
    [166, 186],
    [176, 252],
  ]);
  ctx.fill();

  ctx.fillStyle = '#1f2c4d';
  polygon(ctx, [
    [30, 250],
    [46, 184],
    [82, 150],
    [126, 158],
    [160, 192],
    [170, 250],
  ]);
  ctx.fill();

  // retak + glow
  ctx.strokeStyle = 'rgba(90,230,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 160);
  ctx.lineTo(96, 198);
  ctx.lineTo(84, 232);
  ctx.stroke();

  // tanaman kecil
  for (let i = 0; i < 4; i += 1) {
    const x = 46 + random() * 110;
    ctx.strokeStyle = 'rgba(80,200,190,0.6)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, 250);
    ctx.quadraticCurveTo(x + 10, 226, x + 2, 208);
    ctx.stroke();
  }

  save(canvas, 'environment/decor_rock.png');
}

function drawDecorPillar() {
  const W = 140;
  const H = 320;
  const { canvas, ctx } = makeCanvas(W, H);

  const gradient = ctx.createLinearGradient(0, 20, 0, 310);
  gradient.addColorStop(0, '#2a3352');
  gradient.addColorStop(1, '#0c1120');
  ctx.fillStyle = gradient;
  polygon(ctx, [
    [46, 300],
    [54, 40],
    [86, 40],
    [94, 300],
  ]);
  ctx.fill();

  ctx.strokeStyle = 'rgba(53,227,255,0.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(70, 44);
  ctx.lineTo(70, 290);
  ctx.stroke();

  // puncak menyala
  ctx.save();
  ctx.shadowColor = 'rgba(53,227,255,0.95)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#9df6ff';
  polygon(ctx, [
    [70, 4],
    [88, 34],
    [70, 54],
    [52, 34],
  ]);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#131c30';
  ctx.beginPath();
  ctx.ellipse(70, 302, 40, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  save(canvas, 'environment/decor_pillar.png');
}

function drawDecorPalm() {
  const W = 200;
  const H = 320;
  const { canvas, ctx } = makeCanvas(W, H);

  ctx.strokeStyle = '#17313a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(96, 312);
  ctx.quadraticCurveTo(86, 220, 104, 150);
  ctx.stroke();

  const leaves = [-2.6, -2.0, -1.35, -0.7, -0.15, 0.45];
  for (const angle of leaves) {
    ctx.strokeStyle = 'rgba(38,110,104,0.95)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(104, 150);
    ctx.quadraticCurveTo(
      104 + Math.cos(angle) * 34,
      150 + Math.sin(angle) * 26,
      104 + Math.cos(angle) * 70,
      150 + Math.sin(angle) * 52,
    );
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(120,240,220,0.85)';
  ctx.beginPath();
  ctx.arc(104, 146, 9, 0, Math.PI * 2);
  ctx.fill();

  save(canvas, 'environment/decor_palm.png');
}

function drawDecorBanner() {
  const W = 160;
  const H = 320;
  const { canvas, ctx } = makeCanvas(W, H);

  ctx.fillStyle = '#1b2440';
  ctx.fillRect(72, 30, 12, 280);

  ctx.save();
  ctx.shadowColor = 'rgba(255,63,150,0.85)';
  ctx.shadowBlur = 16;
  const flag = ctx.createLinearGradient(0, 40, 0, 150);
  flag.addColorStop(0, '#ff3f96');
  flag.addColorStop(1, '#8b1f5e');
  ctx.fillStyle = flag;
  polygon(ctx, [
    [84, 40],
    [152, 58],
    [140, 96],
    [152, 134],
    [84, 148],
  ]);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(53,227,255,0.9)';
  ctx.beginPath();
  ctx.arc(78, 26, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#131c30';
  ctx.beginPath();
  ctx.ellipse(78, 310, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  save(canvas, 'environment/decor_banner.png');
}

/* ------------------------------------------------------------------ */

drawSky('sky');
drawSky('canyon');
drawHills('sky');
drawHills('canyon');
drawTrees();

for (const variant of ['straight', 'left', 'right']) drawCar(variant);

drawDecorCrystal();
drawDecorRock();
drawDecorPillar();
drawDecorPalm();
drawDecorBanner();


/* ------------------------------------------------------------------ */
/* EFEK & GERBANG                                                      */
/* ------------------------------------------------------------------ */

function drawCheckpointGate() {
  const W = 1200;
  const H = 420;
  const { canvas, ctx } = makeCanvas(W, H);

  const postGradient = ctx.createLinearGradient(0, 60, 0, H);
  postGradient.addColorStop(0, '#2b3a63');
  postGradient.addColorStop(1, '#0a1020');

  for (const side of [0, 1]) {
    const x = side === 0 ? 34 : W - 34 - 76;
    ctx.fillStyle = postGradient;
    roundedRect(ctx, x, 70, 76, H - 70, 10);
    ctx.fill();

    ctx.save();
    ctx.shadowColor = 'rgba(53,227,255,0.9)';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = 'rgba(90,240,255,0.95)';
    ctx.lineWidth = 3;
    roundedRect(ctx, x + 6, 76, 64, H - 82, 8);
    ctx.stroke();
    ctx.restore();

    // pijakan
    ctx.fillStyle = '#111a2c';
    ctx.beginPath();
    ctx.ellipse(x + 38, H - 8, 58, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // balok atas
  const beam = ctx.createLinearGradient(0, 20, 0, 100);
  beam.addColorStop(0, '#3a2050');
  beam.addColorStop(0.5, '#5a1f4a');
  beam.addColorStop(1, '#1a1024');
  ctx.fillStyle = beam;
  polygon(ctx, [
    [20, 96],
    [W - 20, 96],
    [W - 60, 34],
    [60, 34],
  ]);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = 'rgba(255,63,150,0.9)';
  ctx.shadowBlur = 26;
  ctx.strokeStyle = 'rgba(255,80,166,0.95)';
  ctx.lineWidth = 4;
  polygon(ctx, [
    [20, 96],
    [W - 20, 96],
    [W - 60, 34],
    [60, 34],
  ]);
  ctx.stroke();
  ctx.restore();

  // lampu sorot di palang
  for (let i = 0; i < 9; i += 1) {
    const x = 140 + i * 115;
    ctx.save();
    ctx.shadowColor = 'rgba(120,245,255,0.95)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#d6fbff';
    roundedRect(ctx, x, 58, 42, 10, 5);
    ctx.fill();
    ctx.restore();
  }

  // chevron penanda di pilar
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(53,227,255,0.85)' : 'rgba(255,63,150,0.75)';
    ctx.fillRect(46, 130 + i * 46, 10, 24);
    ctx.fillRect(W - 56, 130 + i * 46, 10, 24);
  }

  save(canvas, 'environment/checkpoint_gate.png');
}

function drawFxGlow() {
  const S = 128;
  const { canvas, ctx } = makeCanvas(S, S);
  const gradient = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.28, 'rgba(190,250,255,0.85)');
  gradient.addColorStop(0.6, 'rgba(90,210,255,0.32)');
  gradient.addColorStop(1, 'rgba(60,140,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, S, S);
  save(canvas, 'cars/fx_glow.png');
}

function drawFxParticle() {
  const S = 64;
  const { canvas, ctx } = makeCanvas(S, S);
  const gradient = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, S, S);
  save(canvas, 'cars/fx_particle.png');
}

function drawFxSpeedlines() {
  const W = 1280;
  const H = 720;
  const { canvas, ctx } = makeCanvas(W, H);
  const cx = W / 2;
  const cy = H / 2 - 40;
  const random = seededRandom(555);

  ctx.lineCap = 'round';
  for (let i = 0; i < 150; i += 1) {
    const angle = random() * Math.PI * 2;
    const start = 250 + random() * 380;
    const length = 90 + random() * 240;
    const alpha = 0.05 + random() * 0.22;
    const width = 0.8 + random() * 2.2;

    const gradient = ctx.createLinearGradient(
      cx + Math.cos(angle) * start,
      cy + Math.sin(angle) * start,
      cx + Math.cos(angle) * (start + length),
      cy + Math.sin(angle) * (start + length),
    );
    gradient.addColorStop(0, `rgba(200,240,255,0)`);
    gradient.addColorStop(0.4, `rgba(210,245,255,${alpha.toFixed(3)})`);
    gradient.addColorStop(1, `rgba(190,230,255,0)`);

    ctx.strokeStyle = gradient;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * start, cy + Math.sin(angle) * start);
    ctx.lineTo(cx + Math.cos(angle) * (start + length), cy + Math.sin(angle) * (start + length));
    ctx.stroke();
  }

  save(canvas, 'environment/fx_speedlines.png');
}

drawCheckpointGate();
drawFxGlow();
drawFxParticle();
drawFxSpeedlines();

console.log(`Selesai: ${written.length} aset ditulis ke public/assets/`);
for (const line of written) console.log(`  - ${line}`);
