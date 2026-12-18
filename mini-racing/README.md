# MINI RACING: Fantasy Rush

Game balapan arcade **pseudo-3D** (gaya OutRun) untuk browser, dibangun dengan **Phaser 3 + Vite + JavaScript ES Modules**.
Kamera chase dari belakang mobil, dua trek: **SKY ISLAND** (senja, tikungan lebar) dan **CRYSTAL CANYON** (malam, tikungan tajam).

---

## Menjalankan

Butuh **Node.js 20.19+ atau 22.12+** (Vite 8).

```bash
cd mini-racing
npm install
npm run dev
```

Buka URL yang muncul (default `http://localhost:5173`). Dev server bind ke `0.0.0.0`
supaya bisa dibuka dari perangkat lain di jaringan yang sama.

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Jalankan dev server (hot reload) |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Lihat hasil build |
| `npm test` | Unit test (Node test runner, 39 tes) |
| `npm run assets` | Regenerasi aset lingkungan (langit, bukit, dekor, fx) |
| `npm run cars <folder>` | Olah sprite mobil mentah (64×64) → `public/assets/cars/` |

---

## Kontrol

**Menu (Main Menu / Garasi / Pilih Trek / Jeda / Hasil)**

| Tombol | Aksi |
| --- | --- |
| `↑` `↓` / `W` `S` | Pindah pilihan |
| `ENTER` / `SPASI` | Konfirmasi |
| `←` `→` / `A` `D` | Ganti trek / ganti mobil |
| `ESC` | Kembali (dan jeda saat balapan) |

Mouse juga bisa: klik kartu mobil/trek, klik item menu.

**Saat balapan**

| Tombol | Aksi |
| --- | --- |
| `W` / `↑` | Gas |
| `S` / `↓` | Rem |
| `A` `D` / `←` `→` | Belok |
| `SPASI` | Nitro (NOS) |
| `SHIFT` | Drift (tahan sambil belok) |
| `ESC` | Jeda (Lanjutkan / Ulangi / Menu Utama) |

Waktu mulai berjalan saat mobil pertama kali bergerak. Setelah lap terakhir, layar
**HASIL** menampilkan total waktu, waktu tiap lap, dan penanda rekor baru.
Lap terbaik disimpan per trek di `localStorage`.

### Mekanik

- **Nitro** — tahan `SPASI`. Kecepatan maksimum naik 1.38×, akselerasi 2×.
  Tangki penuh habis dalam ~3 detik (kapasitas beda per mobil). Terisi lambat saat diam,
  **lebih cepat saat drift**, dan **+22 instan di setiap gerbang checkpoint**.
  Setelah habis, tunggu sampai terisi 12% sebelum bisa dipakai lagi.
- **Drift** — tahan `SHIFT` sambil belok pada kecepatan > 30%. Setir jadi lebih
  tajam, gaya sentrifugal berkurang, kecepatan turun sedikit, dan nitro terisi.
  Mobil ikut miring + mengeluarkan asap.
- **Checkpoint** — 3 gerbang neon per lap (25%, 50%, 75% trek).
- **Tabrakan** — keluar aspal membuat mobil melambat; menabrak dekorasi
  memotong kecepatan ke 35% + kamera bergetar + percikan.
- **Progres** — mobil & trek terakhir yang dipilih disimpan di `localStorage`
  (kunci `progress`), jadi menu langsung menampilkan pilihan terakhirmu.

### Trek

| ID | Nama | Laps | Kesulitan | Karakter |
| --- | --- | --- | --- | --- |
| `sky-island` | SKY ISLAND | 3 | 1/3 | Tanjakan landai, tikungan lebar, palet cyan–magenta |
| `crystal-canyon` | CRYSTAL CANYON | 3 | 2/3 | Tikungan tajam, turunan panjang, palet amber–violet |

### Mobil

Ada **20 kendaraan**, semuanya memakai sprite voxel isometrik sendiri
(`public/assets/cars/car_<id>.png`). Statistik hanya pengali terhadap `PHYSICS`,
jadi menambah mobil = menambah satu baris di `CAR_TABLE` (`gameConfig.js`).

| Kelas | Mobil | Max (km/j) | Nitro |
| --- | --- | --- | --- |
| Purwarupa / konsep | RACE, RACE FUTURE | 360 / 356 | 90 / 96 |
| Sport | SEDAN SPORT, HATCH SPORT | 342 / 332 | 100 / 100 |
| Dinas | POLISI, AMBULANS | 338 / 316 | 110 / 118 |
| Harian | TAKSI, SEDAN | 300 / 296 | 104 / 106 |
| SUV | SUV LUXURY, SUV | 290 / 278 | 110 / 116 |
| Angkutan | VAN, DELIVERY, DELIVERY FLAT | 264 / 282 / 288 | 124 / 126 / 122 |
| Berat | DAMKAR, TRUK, TRUK BAK, TRUK SAMPAH | 270 / 260 / 268 / 252 | 140 / 136 / 132 / 146 |
| Traktor | TRAKTOR, TRAKTOR SEROK, TRAKTOR POLISI | 216 / 208 / 214 | 150 / 156 / 152 |

Makin cepat makin licin: mobil balap grip-nya ~0.90, traktor ~1.20
(grip lebih tinggi = gaya sentrifugal lebih kecil). Traktor memang lambat,
tapi paling stabil dan tangki nitronya paling besar.

Semua angka ada di `src/config/gameConfig.js` (`CAR_STATS`, `TRACKS`, `NITRO`, `DRIFT`, `PHYSICS`).

---

## Struktur

```
mini-racing/
├── index.html
├── vite.config.js
├── public/assets/            # semua gambar (bisa ditukar)
│   ├── cars/
│   └── environment/
├── src/
│   ├── main.js               # bootstrap Phaser + daftar scene
│   ├── style.css             # kerangka halaman + splash
│   ├── config/gameConfig.js  # semua angka tuning (fisika, jalan, warna, mobil, trek)
│   ├── scenes/
│   │   ├── BootScene.js          # memuat aset + menunggu font
│   │   ├── MainMenuScene.js      # menu utama + ringkasan progres
│   │   ├── GarageScene.js        # carousel 20 mobil, 6 bar statistik, pasang mobil
│   │   ├── TrackSelectionScene.js# 2 kartu trek + pratinjau palet
│   │   ├── RaceScene.js          # loop balapan, rendering jalan
│   │   ├── PauseScene.js         # overlay jeda (lanjut / ulang / menu)
│   │   └── ResultScene.js        # hasil: total waktu, per lap, rekor
│   ├── systems/
│   │   ├── TrackSystem.js    # definisi trek + checkpoint (modular)
│   │   ├── RoadSystem.js     # geometri + proyeksi pseudo-3D + palet per trek
│   │   ├── CameraSystem.js   # chase cam, follow lateral, getaran
│   │   ├── NitroSystem.js    # tangki NOS: drain, regen, boost
│   │   ├── CollisionSystem.js# aspal licin + tabrakan dekorasi
│   │   └── EffectsSystem.js  # semburan nitro, speedlines, asap, percikan
│   ├── entities/PlayerCar.js # state & fisika mobil
│   ├── input/
│   │   ├── InputManager.js   # gabung semua sumber kontrol
│   │   └── KeyboardController.js
│   ├── ui/
│   │   ├── HUD.js            # lap, waktu, notifikasi
│   │   ├── Speedometer.js    # busur kecepatan + zona redline
│   │   ├── NitroBar.js       # tangki NOS bersegmen
│   │   ├── Theme.js          # warna panel, tipografi, latar parallax menu
│   │   └── MenuList.js       # daftar menu (keyboard + mouse)
│   └── utils/
│       ├── MathUtils.js
│       ├── Progress.js       # mobil/trek terpilih
│       └── StorageUtils.js   # localStorage aman
├── tests/                    # unit test (tanpa browser)
└── tools/
    ├── generate-assets.mjs   # generator aset lingkungan
    └── import-cars.mjs       # pengolah sprite mobil voxel
```

`systems/`, `entities/`, dan `utils/` **tidak mengimpor Phaser**, jadi bisa diuji di Node
dan dipakai ulang kalau nanti ditambah mode lain.

---

## Cara kerja singkat (pseudo-3D)

1. Trek = daftar segmen (`curve`, `y`). Setiap segmen punya 2 titik ujung (p1, p2).
2. Setiap frame, kamera diproyeksikan: `scale = cameraDepth / jarakZ`, lalu
   `x = lebar/2 + scale × cameraX × lebar/2`.
3. Offset horizontal (`x`) diakumulasikan sepanjang segmen → tikungan terlihat melengkung.
4. Segmen digambar dari dekat ke jauh sebagai trapesium; yang tertutup bukit dilewati.
5. Kabut jarak = warna segmen dicampur ke warna cakrawala (tabel precomputed, bukan overlay).
6. Gerak memakai **delta time** (`dt` dari Phaser, dibatasi 50 ms) → kecepatan konsisten
   di 60 FPS maupun saat frame drop.

---

## Mengganti aset

Cukup timpa file di `public/assets/` dengan **nama yang sama** — kode tidak perlu diubah.
Semua koordinat memakai acuan *bottom-center*, jadi pertahankan komposisi gambar.

| File | Ukuran | Catatan |
| --- | --- | --- |
| `environment/sky_sky_island.png` | 1280×720 | Latar langit penuh layar (senja) |
| `environment/sky_crystal_canyon.png` | 1280×720 | Latar langit penuh layar (malam) |
| `environment/hills_sky_island.png` | 1600×420 | **Tileable horizontal**, bagian bawah gelap |
| `environment/hills_crystal_canyon.png` | 1600×420 | **Tileable horizontal** |
| `environment/trees_sky_island.png` | 1600×300 | **Tileable horizontal**; dipakai kedua trek (di-tint) |
| `cars/car_<id>.png` | ±170–230 px | 20 sprite mobil voxel isometrik, transparan, titik tumpu di bawah-tengah |
| `environment/decor_*.png` | ±200×300 | `crystal`, `rock`, `pillar`, `palm`, `banner` |
| `environment/checkpoint_gate.png` | 1200×420 | Gerbang checkpoint, tengah transparan |
| `cars/fx_glow.png` | 128×128 | Glow nitro (blend additive) |
| `cars/fx_particle.png` | 64×64 | Partikel asap/percikan |
| `environment/fx_speedlines.png` | 1280×720 | Garis kecepatan saat nitro |

### Menambah / mengganti mobil

1. Simpan sprite mentah (64×64, latar transparan, tampak isometrik) di satu folder.
2. Jalankan `npm run cars -- /path/folder` → file `car_<nama>.png` dibuat (dipangkas,
   diperbesar 4× dengan nearest supaya tajam).
3. Tambah satu baris di `CAR_TABLE` (`src/config/gameConfig.js`) dan satu entri di
   `IMAGES` milik `BootScene.js`. Selesai — garasi, menu, dan balapan ikut otomatis.

Sprite diberi filter `NEAREST` per-tekstur di `BootScene`, jadi tetap tajam
walau digambar lebih besar.

Tinggi dekorasi di dunia = 620 satuan (lihat `DECOR_WORLD_HEIGHT` di `RaceScene`),
lebar mengikuti rasio gambar. Mau dekor lebih besar/kecil? Ubah angka itu saja.

---

## Status pengembangan

| Fase | Isi | Status |
| --- | --- | --- |
| 1 | Fondasi proyek, jalan pseudo-3D, mobil, kontrol, speedometer, HUD | ✅ selesai |
| 2 | Nitro, drift, tabrakan lengkap, checkpoint | ✅ selesai |
| 3 | Menu utama, garasi, pemilihan trek, jeda, hasil, trek kedua | ✅ selesai |
| 4 | Time Attack penuh (ghost), AI lawan | ⏳ berikutnya |
| 5 | Trek tambahan (modular) | ⏳ |
| 6 | Kontrol smartphone (Socket.IO + QR) | ⏳ |
| 7 | Multiplayer | ⏳ |

Catatan teknis:

- `handling` di `CAR_STATS` dipakai untuk meredam gaya sentrifugal; `brakingMul`
  dan `steeringMul` mengalikan `PHYSICS` di `PlayerCar`.
- Nitro memakai `NITRO.capacity` sebagai default, tapi tiap mobil menimpanya
  lewat `nitroCapacity`.
- Trek kedua belum punya aset pohon sendiri: memakai `trees_sky_island` + tint biru.
- Sprite mobil hanya satu sudut (isometrik 3/4 dari depan), jadi tidak ada varian
  belok kiri/kanan; mobil "miring" memakai rotasi halus + bayangan elips di bawahnya.
