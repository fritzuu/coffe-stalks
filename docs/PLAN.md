# PLAN.md — CoffeStalks (MVP v1)

Dokumen rencana kerja atomik. Setiap fase hanya dianggap selesai jika seluruh *Acceptance Criteria (AC)* terpenuhi dan lolos verifikasi deterministik.

---

## Fase 1 — Inisialisasi Tauri v2 + Android Toolchain & Fondasi Data *(DONE)*

### T1.1 — Verifikasi Environment & Scaffold Proyek *(DONE)*
- Cek `rustc`, `cargo`, `node`, `npm`, Android SDK/NDK, dan target Rust Android.
- Init proyek Tauri v2 + React + TypeScript (strict) + Vite + Tailwind CSS v4.
- **AC:** `npm run build`, `npm run typecheck`, dan `cargo check` di `src-tauri/` lulus tanpa error.

### T1.2 — Plugin Tauri & Layer Database SQLite *(DONE)*
- Pasang `tauri-plugin-sql`, `tauri-plugin-fs`, `tauri-plugin-geolocation` beserta capabilities.
- Implementasi migrasi tabel `places` & `visits` + repository CRUD bertipe ketat dengan validasi input.
- **AC:** Unit test (Vitest) validasi & CRUD lulus 100%.

### T1.3 — Pipeline Kompresi & Penyimpanan Foto Lokal *(DONE)*
- Kompresi gambar di frontend (Canvas API → JPEG, maks lebar 1280px, `<300KB`) dan simpan via `tauri-plugin-fs`.
- **AC:** Unit test kompresi & sanitasi path lulus 100%.

---

## Fase 2 — Design System, Aset Vector & Design Snapshot Gate *(DONE)*

### T2.1 — Design Snapshot Gate & Audit Visual *(DONE)*
- Implementasi shell mobile-first, grid stempel, dan Detail Memori + audit visual Playwright Desktop (`1440x900`) & Mobile (`390x844`).
- **AC:** 0 horizontal overflow, 0 clipping, 0 console error.

### T2.2 — CoffeStalks Brand System & Custom SVG Vector Pack *(DONE)*
- Perbarui `docs/PRD.md`, `docs/DESIGN.md`, `docs/PLAN.md` dengan identitas **CoffeStalks** (*Roastery Forest + Milk Cream*, Dual Rating Kopi & Tempat, Interactive Shareable Collector Card).
- Buat seluruh aset vector asli di `src/assets/vectors/` (`logo-mark.svg`, `logo-wordmark.svg`, 3 stempel SVG, 2 pin peta SVG, dan `watermark-pattern.svg`) + update design tokens & animasi di `src/index.css`.
- **AC:** Seluruh aset SVG valid, token CSS terpasang, `npm test`, `npm run typecheck`, dan `npm run build` lulus.

---

## Fase 3 — Peta Gratis (MapLibre + OpenFreeMap) & 2 Mode Lokasi *(DONE)*

### T3.1 — Layar Peta Bookmark Interaktif *(DONE)*
- Integrasi MapLibre GL JS + OpenFreeMap, pin *Visited* vs *Wishlist*, filter cepat, *bottom sheet* preview, dan mode cadangan offline/non-WebGL.
- **AC:** Peta merender mulus, filter akurat, audit visual 0 overflow/error.

### T3.2 — Location Picker (Auto-Detect & Manual Pinpoint) *(DONE)*
- Auto-Detect GPS + Nominatim reverse geocoding (dengan fallback manual saat offline/ditolak) & Manual Pinpoint *center crosshair* + Photon search.
- **AC:** Kedua mode menghasilkan koordinat valid & area; unit test geocoding lulus.

---

## Fase 4 — CoffeStalks End-to-End: Dashboard, Form Dual Rating, SQLite & Shareable Card

### T4.1 — Upgrade Skema Dual Rating, SQLite Live Store & Dashboard Interaktif
- Tambah migrasi v2 untuk kolom `coffee_rating` dan `place_rating` di tabel `visits` + update `KopiRepository` & unit test.
- Sambungkan aplikasi ke persistence layer nyata (SQLite di Tauri runtime + `localStorage` fallback saat preview browser) menggantikan data dummy.
- Upgrade halaman **Dashboard** sesuai `docs/DESIGN.md`: Hero Card *Roastery Forest* (`#1E3F32`) + *milestone progress*, strip *Recent Memories*, filter (*Semua / Visited / Wishlist / Favorit*), dan grid stempel beridentitas `CoffeStalks`.
- **AC:** Unit test Dual Rating & repository lulus; data bertahan lintas reload; audit visual 0 overflow/error.

### T4.2 — Form Cap Coffee Shop End-to-End, Detail Memori (Edit/Hapus/Re-Visit) & Shareable Collector Card
- Lengkapi `CaptureView` dengan 2 slot upload & kompresi foto (Kopi & Interior), input menu, **Dual Rating (Kopi & Tempat)**, Vibe Tags, catatan, dan tombol **"Stempel ke Paspor"** + animasi `stamp-thud`.
- Lengkapi `PlaceDetailView` dengan tambah *re-visit*, ubah *Wishlist → Visited*, edit data, dan hapus beserta pembersihan file foto lokal.
- Bangun **CoffeStalks Collector Card** interaktif (rasio `9:16` / `4:5`, 3 tema *Milk Cream / Forest Editorial / Warm Kraft*, efek *3D tilt + paper sheen*, dan export PNG beridentitas `CoffeStalks`).
- **AC:** Simpan, edit, hapus, dan export PNG Collector Card berjalan mulus tanpa error; seluruh test & audit visual `1440x900` + `390x844` lulus.

---

## Fase 5 — QA Menyeluruh & Build Android Debug APK

### T5.1 — Verifikasi Final & Build APK
- Jalankan `npm test`, `npm run typecheck`, `npm run build`, `cargo check`, dan `node scripts/visual-audit.mjs`.
- Inisialisasi & build Android debug (`npx tauri android init` & `npx tauri android build --debug`) dengan nama aplikasi **CoffeStalks**.
- **AC:** Seluruh check lulus dan file `.apk` debug berhasil terbangun siap dipasang di HP Android.
