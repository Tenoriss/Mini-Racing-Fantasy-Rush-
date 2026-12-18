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

/**
 * Daftar trek. Layout sirkuit ada di TrackSystem, tampilan & palet ada di sini.
 * Menambah trek = tambah entri di sini + satu builder di TrackSystem.
 */
export const TRACKS = {
  'sky-island': {
    id: 'sky-island',
    name: 'SKY ISLAND',
    subtitle: 'Pulau melayang saat senja',
    difficulty: 1,
    laps: 3,
    sky: 'sky_sky_island',
    hills: 'hills_sky_island',
    trees: 'trees_sky_island',
    treesTint: 0xffffff,
    palette: {
      roadLight: 0x2b3050,
      roadDark: 0x242942,
      grassLight: 0x14403c,
      grassDark: 0x0f3331,
      rumbleLight: 0x35e3ff,
      rumbleDark: 0xff3f96,
      lane: 0xd8e4ff,
      fog: 0x2a2344,
    },
  },
  'crystal-canyon': {
    id: 'crystal-canyon',
    name: 'CRYSTAL CANYON',
    subtitle: 'Ngarai kristal tengah malam',
    difficulty: 2,
    laps: 3,
    sky: 'sky_crystal_canyon',
    hills: 'hills_crystal_canyon',
    trees: 'trees_sky_island',
    treesTint: 0x9fb0ff,
    palette: {
      roadLight: 0x3a2a44,
      roadDark: 0x2f2238,
      grassLight: 0x3a1f3a,
      grassDark: 0x2c1830,
      rumbleLight: 0xffc247,
      rumbleDark: 0x9b5cff,
      lane: 0xffe9c7,
      fog: 0x301f3a,
    },
  },
};

export const DEFAULT_TRACK = 'sky-island';

/**
 * Statistik mobil. maxSpeedKmh hanya untuk tampilan; fisika memakai fraksi.
 * nitroCapacity & handling dipakai di fase Nitro/Drift.
 */
/**
 * Daftar mobil.
 *
 * Kolom: id (juga nama file `assets/cars/car_<id>.png`), nama, kelas,
 * tagline, kecepatan maksimum (km/jam), pengali akselerasi, rem, setir,
 * grip (handling), dan kapasitas nitro.
 *
 * Semua senjata di atas hanya pengali terhadap PHYSICS — jadi menambah mobil
 * cukup menambah satu baris di tabel ini, tidak perlu menyentuh kode lain.
 */
const CAR_TABLE = [
  ['race', 'RACE', 'Purwarupa', 'Balap murni, nol kompromi', 360, 0.96, 0.86, 0.86, 0.9, 90],
  ['race-future', 'RACE FUTURE', 'Konsep', 'Listrik, licin, ngacir', 356, 0.99, 0.88, 0.9, 0.92, 96],
  ['sedan-sports', 'SEDAN SPORT', 'Sport', 'Torsi besar, rem tipis', 342, 1.0, 0.94, 0.95, 0.95, 100],
  ['hatchback-sports', 'HATCH SPORT', 'Sport ringkas', 'Ringan, lincah di tikungan', 332, 0.99, 0.96, 1.02, 0.97, 100],
  ['police', 'POLISI', 'Interceptor', 'Ngejar terus, nggak lelah', 338, 1.04, 1.02, 0.99, 1.02, 110],
  ['ambulance', 'AMBULANS', 'Medis', 'Gaspol sambil nyalain sirine', 316, 1.06, 1.08, 0.98, 1.05, 118],
  ['taxi', 'TAKSI', 'Kota', 'Harian, tapi tetap ngebut', 300, 1.0, 1.0, 1.0, 1.0, 104],
  ['sedan', 'SEDAN', 'Harian', 'Paling gampang dikendalikan', 296, 1.0, 1.02, 1.01, 1.0, 106],
  ['suv-luxury', 'SUV LUXURY', 'Premium', 'Berat, tapi anteng', 290, 1.02, 1.04, 0.99, 1.04, 110],
  ['suv', 'SUV', 'Petualang', 'Siap medan kasar', 278, 1.05, 1.08, 1.0, 1.06, 116],
  ['van', 'VAN', 'Angkutan', 'Besar, adem, lambat', 264, 1.08, 1.12, 0.97, 1.07, 124],
  ['delivery', 'DELIVERY', 'Box', 'Barang sampai, rekor juga', 282, 1.09, 1.13, 0.96, 1.06, 126],
  ['delivery-flat', 'DELIVERY FLAT', 'Bak terbuka', 'Lebih ringan dari box', 288, 1.07, 1.11, 0.98, 1.05, 122],
  ['firetruck', 'DAMKAR', 'Pemadam', 'Berat, tapi berani nyeruduk', 270, 1.14, 1.18, 0.93, 1.09, 140],
  ['truck', 'TRUK', 'Kargo', 'Tarik beban, bukan tikungan', 260, 1.13, 1.17, 0.92, 1.08, 136],
  ['truck-flat', 'TRUK BAK', 'Kargo ringan', 'Bak kosong, lumayan ngebut', 268, 1.11, 1.15, 0.94, 1.07, 132],
  ['garbage-truck', 'TRUK SAMPAH', 'Berat', 'Bising, lambat, tak terhentikan', 252, 1.18, 1.22, 0.9, 1.1, 146],
  ['tractor', 'TRAKTOR', 'Pertanian', 'Sawah dulu, aspal belakangan', 216, 1.24, 1.3, 1.0, 1.18, 150],
  ['tractor-shovel', 'TRAKTOR SEROK', 'Alat berat', 'Ada blade, siap nyeruduk', 208, 1.26, 1.32, 0.98, 1.2, 156],
  ['tractor-police', 'TRAKTOR POLISI', 'Aneh', 'Yang paling tidak perlu ada', 214, 1.25, 1.3, 1.0, 1.19, 152],
];

/**
 * Mobil yang sudah punya sprite tampak BELAKANG (`assets/cars/rear/`).
 * Dipakai saat balapan karena kamera ada di belakang mobil; di garasi/menu
 * tetap memakai sprite isometrik dari depan.
 */
export const REAR_CAR_IDS = new Set([
  'sedan',
  'sedan-sports',
  'hatchback-sports',
  'race',
  'race-future',
  'taxi',
  'police',
  'ambulance',
  'firetruck',
  'truck',
]);

export const CAR_STATS = Object.fromEntries(
  CAR_TABLE.map((row) => {
    const [
      id,
      name,
      klass,
      tagline,
      maxSpeedKmh,
      accelerationMul,
      brakingMul,
      steeringMul,
      handling,
      nitroCapacity,
    ] = row;
    return [
      id,
      {
        id,
        name,
        klass,
        tagline,
        texture: `car_${id}`,
        rearTexture: REAR_CAR_IDS.has(id) ? `car_${id}_rear` : null,
        maxSpeedKmh,
        accelerationMul,
        brakingMul,
        steeringMul,
        handling,
        nitroCapacity,
      },
    ];
  }),
);

export const DEFAULT_CAR = 'sedan';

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
