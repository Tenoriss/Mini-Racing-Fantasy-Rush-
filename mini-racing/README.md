# MINI RACING: Fantasy Rush

Game balapan arcade **pseudo-3D** (gaya OutRun) untuk browser, dibangun dengan **Phaser 3 + Vite + JavaScript ES Modules**.
View kamera dari belakang mobil (chase cam), trek pertama: **SKY ISLAND**.

---

## Menjalankan

Butuh **Node.js 20.19+ atau 22.12+** (Vite 8).

```bash
cd mini-racing
npm install
npm run dev
```

Buka URL yang muncul (default `http://localhost:5173`). Dev server sudah bind ke `0.0.0.0`
supaya bisa dibuka dari perangkat lain di jaringan yang sama.

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Jalankan dev server (hot reload) |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Lihat hasil build |
| `npm test` | Unit test (Node test runner, 27 tes) |
| `npm run assets` | Regenerasi aset placeholder ke `public/assets/` |

---

## Kontrol

| Tombol | Aksi |
| --- | --- |
| `W` / `↑` | Gas |
| `S` / `↓` | Rem |
| `A` `D` / `←` `→` | Belok |
| `SPASI` | Nitro (NOS) |
| `SHIFT` | Drift (tahan sambil belok) |
| `R` | Ulang balapan (saat panel finis tampil) |

Balapan 3 lap. Waktu mulai berjalan saat mobil pertama kali bergerak.
Lap terbaik disimpan di `localStorage` (Time Attack).

### Mekanik

- **Nitro** — tahan `SPASI`. Kecepatan maksimum naik 1.38× (320 → ~440 km/jam),
  akselerasi 2×. Tangki penuh habis dalam ~3 detik. Terisi lambat saat diam,
  **lebih cepat saat drift**, dan **+22 instan di setiap gerbang checkpoint**.
  Setelah habis, tunggu sampai terisi 12% sebelum bisa dipakai lagi.
- **Drift** — tahan `SHIFT` sambil belok pada kecepatan > 30%. Setir jadi lebih
  tajam, gaya sentrifugal berkurang, kecepatan turun sedikit, dan nitro terisi.
  Mobil ikut miring + mengeluarkan asap.
- **Checkpoint** — 3 gerbang neon per lap (25%, 50%, 75% trek). Melewatinya
  mengisi nitro dan menampilkan notifikasi.
- **Tabrakan** — keluar aspal membuat mobil melambat; menabrak dekorasi
  memotong kecepatan ke 35% + kamera bergetar + percikan.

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
│   ├── main.js               # bootstrap Phaser
│   ├── style.css             # kerangka halaman + splash
│   ├── config/gameConfig.js  # semua angka tuning (fisika, jalan, warna, mobil)
│   ├── scenes/
│   │   ├── BootScene.js      # memuat aset + menunggu font
│   │   └── RaceScene.js      # loop balapan, rendering jalan
│   ├── systems/
│   │   ├── TrackSystem.js    # definisi trek + checkpoint (modular)
│   │   ├── RoadSystem.js     # geometri + proyeksi pseudo-3D
│   │   ├── CameraSystem.js   # chase cam, follow lateral, getaran
│   │   ├── NitroSystem.js    # tangki NOS: drain, regen, boost
│   │   ├── CollisionSystem.js# aspal licin + tabrakan dekorasi
│   │   └── EffectsSystem.js  # semburan nitro, speedlines, asap, percikan
│   ├── entities/PlayerCar.js # state & fisika mobil
│   ├── input/
│   │   ├── InputManager.js   # gabung semua sumber kontrol
│   │   └── KeyboardController.js
│   ├── ui/
│   │   ├── HUD.js            # lap, waktu, notifikasi, panel finis
│   │   ├── Speedometer.js    # busur kecepatan + zona redline
│   │   └── NitroBar.js       # tangki NOS bersegmen
│   └── utils/
│       ├── MathUtils.js
│       └── StorageUtils.js
├── tests/                    # unit test (tanpa browser)
└── tools/generate-assets.mjs # generator aset placeholder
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
| `environment/sky_sky_island.png` | 1280×720 | Latar langit penuh layar |
| `environment/hills_sky_island.png` | 1600×420 | **Tileable horizontal**, bagian bawah gelap |
| `environment/trees_sky_island.png` | 1600×300 | **Tileable horizontal**, dasar menyatu cakrawala |
| `cars/player_straight.png` | 360×240 | Tampak belakang, transparan, roda menyentuh bawah |
| `cars/player_left.png` / `player_right.png` | 360×240 | Varian miring saat belok |
| `environment/decor_*.png` | ±200×300 | `crystal`, `rock`, `pillar`, `palm`, `banner` |
| `environment/checkpoint_gate.png` | 1200×420 | Gerbang checkpoint, tengah transparan |
| `cars/fx_glow.png` | 128×128 | Glow nitro (blend additive) |
| `cars/fx_particle.png` | 64×64 | Partikel asap/percikan |
| `environment/fx_speedlines.png` | 1280×720 | Garis kecepatan saat nitro |

Tinggi dekorasi di dunia = 620 satuan (lihat `DECOR_WORLD_HEIGHT` di `RaceScene`),
lebar mengikuti rasio gambar. Mau dekor lebih besar/kecil? Ubah angka itu saja.

---

## Status pengembangan

| Fase | Isi | Status |
| --- | --- | --- |
| 1 | Fondasi proyek, jalan pseudo-3D, mobil, kontrol, speedometer, HUD | ✅ selesai |
| 2 | Nitro, drift, tabrakan lengkap, checkpoint | ✅ selesai |
| 3 | Menu utama, garasi, pemilihan trek, jeda, hasil | ⏳ berikutnya |
| 4 | Time Attack + rekor, AI lawan | ⏳ |
| 5 | Trek tambahan (modular) | ⏳ |
| 6 | Kontrol smartphone (Socket.IO + QR) | ⏳ |
| 7 | Multiplayer | ⏳ |

Catatan: `handling` di `CAR_STATS` masih disiapkan untuk AI/tuning lanjutan.
Nitro memakai `NITRO.capacity` di `gameConfig.js`.
