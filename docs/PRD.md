# PRD — CoffeStalks (MVP v1)

## 1. Visi Produk
**CoffeStalks** adalah aplikasi Android *offline-first* bergaya buku paspor kopi, galeri memori visual, dan peta eksplorasi coffee shop. Pengguna dapat menyimpan foto kopi dan suasana tempat, melakukan pinpoint lokasi kunjungan, mengoleksi stempel digital, serta membagikan **Collector Card** interaktif ke media sosial dengan identitas CoffeStalks.

## 2. Target Pengguna & Nilai Utama
- **Pengguna:** Penikmat kopi dan penjelajah coffee shop yang ingin mengabadikan jejak kunjungan secara artistik, personal, dan rapi sebagai galeri & pengingat pribadi tanpa bergantung pada server cloud.
- **Nilai Utama:**
  - **Dashboard Interaktif & Buku Paspor:** Progres koleksi, kenangan terbaru, dan stempel digital unik tiap spot.
  - **Memori Visual Ganda & Dual Rating:** 2 foto utama (kopi + interior/vibe) dengan penilaian objektif terpisah untuk **Rating Kopi** dan **Rating Tempat**.
  - **Peta Bookmark Pribadi:** Input lokasi fleksibel (*Auto-Detect GPS* saat di lokasi & *Manual Pinpoint*).
  - **Shareable Collector Card:** Kartu koleksi artistik siap simpan/share sebagai gambar PNG (rasio `9:16` IG Story & `4:5` Feed) beridentitas `CoffeStalks`.

## 3. Batasan Scope

### Masuk MVP (V1)
1. **Dashboard Interaktif & Buku Paspor:**
   - Hero card statistik (Total Spot Dikunjungi, Total Area/Kota, Total Cap, dan *milestone progress* seperti *Roastery Explorer*).
   - Strip horizontal *Recent Memories* (foto kopi & nama tempat terbaru).
   - Filter cepat (*Semua*, *Visited*, *Wishlist*, *Favorit 4.5+*) dan grid stempel digital.
2. **Peta Bookmark Interaktif (Gratis, Tanpa API Key Berbayar):**
   - Menggunakan **MapLibre GL JS + OpenFreeMap** (vector tiles berbasis OpenStreetMap).
   - 2 jenis pin vector custom: **Visited** (Terracotta `#B84A39`) dan **Wishlist** (Roastery Forest `#1E3F32`).
   - Filter cepat di atas peta (*Semua*, *Visited*, *Wishlist*) + tombol *fit-all*.
   - Mengetuk pin membuka *bottom sheet* preview (foto kopi & interior, nama, area, dual rating) dengan tombol ke Detail Memori dan *shortcut* buat Collector Card.
3. **Input Lokasi 2 Mode:**
   - **Auto-Detect:** Koordinat GPS langsung via `tauri-plugin-geolocation` + *reverse geocoding* area/kota melalui Nominatim (dengan *fallback* input manual saat offline).
   - **Manual Pinpoint:** Peta geser dengan *center crosshair* tetap di tengah layar + pencarian lokasi opsional via Photon (Komoot).
4. **Form Input Kunjungan & Kartu Memori:**
   - 2 slot foto utama: **Foto Kopi** dan **Foto Interior/Vibe** (otomatis dikompres maks lebar 1280px, `<300KB`).
   - Input menu yang dipesan, **Dual Rating** (`coffee_rating` 1–5 & `place_rating` 1–5 + skor rata-rata), catatan rasa/suasana, dan tag cepat (*Slow Bar*, *Manual Brew*, *WFH-Friendly*, *Cozy*, *Roastery*, *Outdoor*).
   - Mendukung kunjungan ulang (*re-visit*) dan konversi *Wishlist* → *Visited*.
5. **Interactive Shareable Card (`CoffeStalks Collector Card`):**
   - Pratinjau interaktif dengan efek *3D tilt* halus & *paper sheen*.
   - Pilihan rasio **9:16 (Story)** dan **4:5 (Feed)** serta 3 tema kartu (*Milk Cream*, *Forest Editorial*, *Warm Kraft*).
   - Struktur *notched pill* atas (seri `#014 · VISITED`), kolase foto kopi + polaroid interior, *notched pill* skor rata-rata, detail menu & dual rating, dan *brand signature bar* **CoffeStalks**.
   - Export langsung ke file gambar PNG resolusi tinggi siap dibagikan ke media sosial.
6. **100% Offline-First:**
   - Metadata di SQLite lokal (`tauri-plugin-sql`), foto di storage lokal (`tauri-plugin-fs`).

### Di Luar Scope MVP (V2+)
- Akun pengguna, login, dan *cloud sync*.
- Fitur sosial (follow, feed publik, komentar antar pengguna).
- Lebih dari 2 foto per kunjungan.

## 4. Tech Stack
- **Core Runtime:** Rust + Tauri v2 (Android target)
- **Frontend:** React + TypeScript (strict) + Vite + Tailwind CSS v4
- **Database & Storage:** `tauri-plugin-sql` (SQLite) + `tauri-plugin-fs`
- **Map & Lokasi:** MapLibre GL JS + OpenFreeMap + Photon/Nominatim + `tauri-plugin-geolocation`
- **Vector & Card Export:** Custom SVG assets (`src/assets/vectors/`) + HTML5 Canvas PNG export engine

## 5. Skema Data Inti (SQLite)

```sql
CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  status TEXT NOT NULL CHECK (status IN ('visited', 'wishlist')),
  stamp_style TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  visited_at TEXT NOT NULL,
  menu_ordered TEXT,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  coffee_rating INTEGER CHECK (coffee_rating BETWEEN 1 AND 5),
  place_rating INTEGER CHECK (place_rating BETWEEN 1 AND 5),
  notes TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  coffee_photo_path TEXT,
  interior_photo_path TEXT,
  created_at TEXT NOT NULL
);
```

## 6. Alur Pengguna Utama (Core Flows)
1. **Cap Coffee Shop Baru:** Tap `+ Cap` → Pilih lokasi (*Auto-Detect* atau *Manual Pinpoint*) → Isi nama coffee shop & area → Pilih status (*Visited* / *Wishlist*). Jika *Visited*: upload Foto Kopi & Foto Interior, isi menu, **Rating Kopi & Rating Tempat**, tag cepat, catatan → Tap **"Stempel ke Paspor"** → Animasi *stamp thud* tampil & data langsung tersimpan.
2. **Eksplor Peta:** Buka tab **Peta** → Filter (*Semua* / *Visited* / *Wishlist*) → Tap pin → Lihat preview di *bottom sheet* → Buka Detail Memori atau langsung buka Collector Card.
3. **Dashboard & Share Collector Card:** Buka tab **Dashboard** → Lihat progres paspor, *Recent Memories*, dan grid stempel → Tap stempel untuk melihat Detail Memori, edit/hapus, tambah *re-visit*, atau tap **"Buat Kartu Share"** untuk memilih tema/rasio dan export PNG `CoffeStalks`.
