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
| `npm test` | Unit test (Node test runner, 19 tes) |
| `npm run assets` | Regenerasi aset placeholder ke `public/assets/` |

---

## Kontrol

| Tombol | Aksi |
| --- | --- |
| `W` / `↑` | Gas |
| `S` / `↓` | Rem |
| `A` `D` / `←` `→` | Belok |
| `R` | Ulang balapan (saat panel finis tampil) |

Balapan 3 lap. Waktu mulai berjalan saat mobil pertama kali bergerak.
Lap terbaik disimpan di `localStorage` (Time Attack).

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
│   │   ├── TrackSystem.js    # definisi trek (modular, siap trek baru)
│   │   ├── RoadSystem.js     # geometri + proyeksi pseudo-3D
│   │   └── CameraSystem.js   # chase cam, follow lateral, getaran
│   ├── entities/PlayerCar.js # state & fisika mobil
│   ├── input/
│   │   ├── InputManager.js   # gabung semua sumber kontrol
│   │   └── KeyboardController.js
│   ├── ui/
│   │   ├── HUD.js            # lap, waktu, panel finis
│   │   └── Speedometer.js    # busur kecepatan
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

Tinggi dekorasi di dunia = 620 satuan (lihat `DECOR_WORLD_HEIGHT` di `RaceScene`),
lebar mengikuti rasio gambar. Mau dekor lebih besar/kecil? Ubah angka itu saja.

---

## Status pengembangan

| Fase | Isi | Status |
| --- | --- | --- |
| 1 | Fondasi proyek, jalan pseudo-3D, mobil, kontrol, speedometer, HUD | ✅ selesai |
| 2 | Nitro, drift, tabrakan lengkap, checkpoint | ⏳ berikutnya |
| 3 | Menu utama, garasi, pemilihan trek, jeda, hasil | ⏳ |
| 4 | Time Attack + rekor, AI lawan | ⏳ |
| 5 | Trek tambahan (modular) | ⏳ |
| 6 | Kontrol smartphone (Socket.IO + QR) | ⏳ |
| 7 | Multiplayer | ⏳ |

Catatan: `handling` & `nitroCapacity` di `CAR_STATS` sudah disiapkan untuk fase 2
(belum dipakai fisika fase 1).
