# PLAN.md — Kopi Passport (MVP v1)

Dokumen rencana kerja atomik. Setiap fase hanya dianggap selesai jika seluruh *Acceptance Criteria (AC)* terpenuhi dan lolos verifikasi deterministik.

---

## Fase 1 — Inisialisasi Tauri v2 + Android Toolchain & Fondasi Data

### T1.1 — Verifikasi Environment & Scaffold Proyek
- Cek ketersediaan `rustc`, `cargo`, `node`, `npm`, Android SDK/NDK, dan target Rust Android (`aarch64-linux-android`).
- Init proyek Tauri v2 + React + TypeScript (strict) + Vite + Tailwind CSS di `Coding-Project/kopi-passport/`.
- Susun struktur folder modular: `src/features/passport`, `src/features/map`, `src/features/capture`, `src/db`, `src/components`, `src/lib`.
- **AC:** `npm run build`, `npm run typecheck`, dan `cargo check` di `src-tauri/` lulus tanpa error.

### T1.2 — Plugin Tauri & Layer Database SQLite
- Pasang plugin `tauri-plugin-sql`, `tauri-plugin-fs`, `tauri-plugin-geolocation`, serta konfigurasi capabilities & permission Android (lokasi fine/coarse).
- Implementasi migrasi skema `places` & `visits` serta repository CRUD bertipe ketat dengan validasi input (koordinat, rating 1–5, status enum).
- **AC:** Unit test (Vitest) untuk validasi dan CRUD `places` & `visits` lulus 100%.

### T1.3 — Pipeline Kompresi & Penyimpanan Foto Lokal
- Buat utilitas kompresi gambar di frontend (Canvas API → JPEG/WebP, maks lebar 1280px, kualitas ~0.8) lalu simpan ke direktori internal app via `tauri-plugin-fs`.
- Tangani error file tidak valid, ukuran berlebih, atau pengguna membatalkan pemilihan foto.
- **AC:** Unit test kompresi & naming path lulus; foto >3MB terkompresi otomatis (<300KB) dan gagal baca/batal tidak menyebabkan crash.

---

## Fase 2 — Design Snapshot Gate (Wajib ACC User Sebelum Integrasi Penuh)

### T2.1 — Design Tokens, Shell & Preview Layar Utama
- Implementasi palet warna, tipografi, dan komponen dasar sesuai `docs/DESIGN.md`.
- Bangun preview interaktif dengan data dummy untuk: Bottom Navigation (3 tab), halaman **Passport** (statistik + grid stempel SVG + empty state), dan **Detail Memori** (2 slot foto + metadata).
- **AC:** Audit visual headless Desktop (`1440x900`) & Mobile (`390x844`) lolos 0 horizontal overflow, 0 text clipping, 0 overlap, 0 console error, dan **mendapat ACC dari user**.

---

## Fase 3 — Peta Gratis (MapLibre + OpenFreeMap) & 2 Mode Lokasi

### T3.1 — Layar Peta Bookmark Interaktif
- Integrasi MapLibre GL JS + style OpenFreeMap.
- Render pin *Visited* (terracotta) dan *Wishlist* (matcha olive), filter cepat (*Semua / Visited / Wishlist*), dan *bottom sheet* preview saat pin diketuk.
- Tangani state *loading*, *empty*, dan *offline* (fallback UI rapi).
- **AC:** Peta merender mulus di viewport mobile & desktop, filter bekerja akurat, tap pin membuka *bottom sheet* sesuai data.

### T3.2 — Location Picker (Auto-Detect & Manual Pinpoint)
- **Mode Auto-Detect:** Panggil `tauri-plugin-geolocation` → fokus peta ke koordinat GPS → panggil Nominatim reverse geocoding (dengan timeout & fallback input area manual).
- **Mode Manual Pinpoint:** *Center crosshair* tetap di tengah saat peta digeser + search bar opsional via Photon (debounced).
- **AC:** Kedua mode menghasilkan koordinat valid (`lat`, `lng`) dan `area`; penolakan izin GPS atau kondisi offline otomatis jatuh ke mode *Manual Pinpoint* tanpa error.

---

## Fase 4 — Alur "Cap Passport" End-to-End & Detail Memori

### T4.1 — Form Cap Passport & Simpan Kunjungan
- Gabungkan Location Picker + 2 slot foto (Kopi & Interior) + input nama tempat, area, status (*Visited/Wishlist*), menu, rating, tag cepat, dan catatan.
- Simpan ke SQLite + tampilkan animasi *stamp thud* (hormati `prefers-reduced-motion`).
- **AC:** Simpan *Visited* maupun *Wishlist* langsung terbarui di tab Passport dan Peta tanpa restart aplikasi.

### T4.2 — Detail Memori, Re-Visit, Edit & Hapus
- Halaman Detail menampilkan 2 foto utama, metadata, riwayat kunjungan (bisa tambah kunjungan baru di tempat yang sama), serta ubah *Wishlist* → *Visited*.
- Opsi edit data dan hapus tempat/kunjungan sekaligus membersihkan file foto terkait di storage lokal.
- **AC:** Edit dan hapus terverifikasi konsisten di SQLite, storage lokal, tab Passport, dan tab Peta.

---

## Fase 5 — QA & Build Android Debug APK

### T5.1 — Verifikasi Menyeluruh & Build APK
- Jalankan seluruh `typecheck`, `lint`, `test`, `build`, dan audit visual headless (`1440x900` & `390x844`).
- Inisialisasi & build Android debug (`npx tauri android init` & `npx tauri android build --debug`).
- **AC:** Seluruh automated test & audit lulus; file `.apk` debug berhasil terbangun siap diuji di perangkat Android.
