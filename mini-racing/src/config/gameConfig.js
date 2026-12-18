/**
 * Konfigurasi global MINI RACING: Fantasy Rush.
 * Semua angka tuning ada di sini supaya gampang diubah tanpa menyentuh engine.
 */

export const GAME = {
  width: 1280,
  height: 720,
  backgroundColor: '#05030f',
  targetFps: 60,
};

/** Garis cakrawala (vanishing point) ada di tengah layar. */
export const HORIZON_Y = GAME.height / 2;

/**
 * Parameter jalan pseudo-3D.
 * Satuan dunia bersifat abstrak; yang penting rasio antar nilai.
 */
export const ROAD = {
  segmentLength: 200, // panjang 1 segmen (satuan dunia)
  rumbleLength: 3, // tiap 3 segmen warna jalan/rumbel berganti
  roadWidth: 2000, // setengah lebar jalan
  lanes: 3,
  cameraHeight: 1000, // tinggi kamera di atas permukaan jalan
  fieldOfView: 100, // derajat
  drawDistance: 128, // jumlah segmen yang diproyeksikan
  fogDensity: 5,
  centrifugal: 0.32, // dorongan keluar saat menikung
  cameraFollow: 0.88, // <1 => mobil sedikit bergeser di layar saat menikung
  carWorldWidth: 470, // lebar mobil dalam satuan dunia
  baseSpeed: 12000, // satuan dunia per detik pada kecepatan maksimum
};

/** Fisika kendaraan (fraksi dari kecepatan maksimum per detik). */
export const PHYSICS = {
  acceleration: 0.34,
  braking: 0.95,
  coastDecel: 0.14,
  offRoadDecel: 0.55,
  offRoadLimit: 0.24, // di bawah ini tidak melambat lagi walau keluar aspal
  steerRate: 2.0, // lintang penuh kiri-kanan per detik pada kecepatan maks
  offRoadBounce: 0.35,
  driftSteerBonus: 0.6, // setir lebih responsif saat drift
  driftDrag: 0.18, // kecepatan turun sedikit saat drift
  driftCentrifugal: 0.72, // gaya keluar tikungan berkurang saat drift
};

/** Sistem nitro (NOS). */
export const NITRO = {
  capacity: 100,
  drainPerSecond: 33, // penuh -> habis dalam ~3 detik
  regenPerSecond: 4.5, // isi ulang lambat saat tidak dipakai
  driftRegenPerSecond: 17, // mengisi lebih cepat saat drift
  minToResume: 12, // setelah habis, harus terisi dulu sebelum bisa dipakai lagi
  boostMultiplier: 1.38, // batas kecepatan saat nitro
  boostAccel: 2.0, // akselerasi dilipatgandakan
  startAmount: 100,
};

/** Drift. */
export const DRIFT = {
  minSpeedPercent: 0.3, // minimal 30% kecepatan maksimum
  minSteer: 0.15,
};

/** Gerbang checkpoint. */
export const CHECKPOINT = {
  refill: 22, // nitro yang didapat setiap melewati gerbang
};

export const TRACK = {
  id: 'sky-island',
  name: 'SKY ISLAND',
  laps: 3,
};

/**
 * Statistik mobil. maxSpeedKmh hanya untuk tampilan; fisika memakai fraksi.
 * nitroCapacity & handling dipakai di fase Nitro/Drift.
 */
export const CAR_STATS = {
  skyRider: {
    id: 'sky-rider',
    name: 'SKY RIDER',
    maxSpeedKmh: 320, // tanpa nitro; dengan nitro bisa mencapai ~440
    accelerationMul: 1.0,
    brakingMul: 1.0,
    steeringMul: 1.0,
    handling: 1.0,
    nitroCapacity: 100,
  },
};

export const CONTROLS = {
  throttle: ['W', 'UP'],
  brake: ['S', 'DOWN'],
  steerLeft: ['A', 'LEFT'],
  steerRight: ['D', 'RIGHT'],
  nitro: ['SPACE'],
  drift: ['SHIFT'],
};

/** Palet warna (angka hex untuk Phaser Graphics). */
export const PALETTE = {
  grassLight: 0x14403c,
  grassDark: 0x0f3331,
  roadLight: 0x2b3050,
  roadDark: 0x242942,
  rumbleLight: 0x35e3ff,
  rumbleDark: 0xff3f96,
  lane: 0xd8e4ff,
  fog: 0x2a2344,
  accent: 0x35e3ff,
  accentAlt: 0xff3f96,
  text: 0xeaf7ff,
};

/** Teks UI. */
export const FONTS = {
  display: 'Orbitron',
  body: 'Rajdhani',
};
