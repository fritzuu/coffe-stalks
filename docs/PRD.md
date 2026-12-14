# PRD — Kopi Passport (MVP v1)

## 1. Visi Produk
**Kopi Passport** adalah aplikasi Android *offline-first* bergaya buku paspor dan jurnal kopi. Pengguna dapat mengoleksi stempel digital dari setiap coffee shop yang dikunjungi, menyimpan memori visual (foto kopi dan interior), serta memetakan seluruh jejak kunjungan dan daftar *wishlist* dalam satu peta pribadi.

## 2. Target Pengguna & Nilai Utama
- **Pengguna:** Penikmat kopi dan penjelajah coffee shop yang ingin menyimpan jejak kunjungan secara personal, rapi, dan cepat tanpa bergantung pada media sosial atau koneksi internet terus-menerus.
- **Nilai Utama:**
  - Sensasi mengoleksi stempel layaknya paspor museum.
  - Memori visual yang fokus (foto minuman + suasana tempat).
  - Peta bookmark pribadi dengan input lokasi fleksibel (*Auto-Detect* saat di lokasi & *Manual Pinpoint*).

## 3. Batasan Scope

### Masuk MVP (V1)
1. **Buku Passport (Grid Stempel):**
   - Menampilkan koleksi stempel coffee shop yang berstatus *Visited*.
   - Tiap stempel menampilkan nama tempat, area/kota, tanggal kunjungan terakhir, rating (1–5), dan indikator jumlah kunjungan.
   - Statistik ringkas di header: Total Tempat, Total Area/Kota, Total Cap.
2. **Peta Bookmark Interaktif (Gratis, Tanpa API Key Berbayar):**
   - Menggunakan **MapLibre GL JS + OpenFreeMap** (vector tiles berbasis OpenStreetMap).
   - 2 jenis pin berbeda: **Visited** (terracotta) dan **Wishlist** (matcha olive).
   - Filter cepat di atas peta: *Semua*, *Visited*, *Wishlist*.
   - Mengetuk pin membuka *bottom sheet* preview singkat (foto mini, nama, area, rating) dengan tombol menuju Detail Memori.
3. **Input Lokasi 2 Mode:**
   - **Auto-Detect:** Mengambil koordinat GPS langsung via `tauri-plugin-geolocation`, lalu mengisi field area/kota otomatis melalui Nominatim *reverse geocoding* (jika online; tetap bisa diisi manual saat offline).
   - **Manual Pinpoint:** Peta geser dengan *center crosshair* tetap di tengah layar untuk akurasi tinggi, dilengkapi pencarian alamat opsional via Photon (Komoot).
4. **Kartu Memori Kunjungan:**
   - 2 slot foto utama: **Foto Kopi** dan **Foto Interior/Vibe**.
   - Input menu yang dipesan, rating (1–5), catatan rasa/suasana, dan tag cepat (*Slow Bar*, *Manual Brew*, *WFH-Friendly*, *Cozy*, *Roastery*, *Outdoor*).
   - Mendukung penambahan kunjungan ulang (*re-visit*) di tempat yang sama maupun pengubahan status *Wishlist* menjadi *Visited*.
5. **100% Offline-First:**
   - Metadata tersimpan di SQLite lokal (`tauri-plugin-sql`).
   - Foto dikompres di sisi klien (lebar maks 1280px, WebP/JPEG) dan disimpan di storage lokal aplikasi (`tauri-plugin-fs`).

### Di Luar Scope MVP (V2+)
- Akun pengguna, login, dan *cloud sync*.
- Fitur sosial (follow, feed publik, berbagi ulasan).
- Export kartu memori ke format IG Story.
- Lebih dari 2 foto per kunjungan.

## 4. Tech Stack
- **Core Runtime:** Rust + Tauri v2 (Android target)
- **Frontend:** React + TypeScript (strict) + Vite + Tailwind CSS
- **Database & Storage:** `tauri-plugin-sql` (SQLite) + `tauri-plugin-fs`
- **Map & Lokasi:** MapLibre GL JS + OpenFreeMap + Photon/Nominatim + `tauri-plugin-geolocation`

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
  notes TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  coffee_photo_path TEXT,
  interior_photo_path TEXT,
  created_at TEXT NOT NULL
);
```

## 6. Alur Pengguna Utama (Core Flows)
1. **Cap Passport Baru:** Tap `+ Cap` → Pilih lokasi (*Auto-Detect* atau *Manual Pinpoint*) → Isi nama coffee shop & area → Pilih status (*Visited* / *Wishlist*). Jika *Visited*: ambil/pilih Foto Kopi & Foto Interior, isi menu, tag, rating, catatan → Tap **"Stempel Sekarang"** → Data tersimpan & animasi stempel tampil.
2. **Eksplor Peta:** Buka tab **Peta** → Filter (*Semua* / *Visited* / *Wishlist*) → Tap pin → Lihat preview di *bottom sheet* → Tap untuk buka Detail Memori.
3. **Buka Buku Passport:** Buka tab **Passport** → Lihat statistik ringkas & grid stempel → Tap stempel untuk melihat kartu memori, riwayat kunjungan, edit, atau hapus.
