# PLAN.md — CoffeStalks Book Album v2 (Rust Android + Anti-AI-Slop)

## Fase 1–4 Sebelumnya *(DONE)*
Fondasi Tauri v2, SQLite v1–v3, kompresi foto lokal, MapLibre + OpenFreeMap, Dual Rating, dan Collector Card PNG sudah selesai dan terverifikasi.

---

## Transformasi Book Album Semi-Paspor (Rust + Frontend)

### B1 — Rust Android Backend & SQLite v4
- Tambah `tauri-plugin-opener` + capabilities `geo:*` & Google Maps.
- Tambah SQLite Migration v4 di `src-tauri/src/lib.rs`: tabel `book_settings` + kolom `places.chapter`, `visits.best_for_json`, `visits.return_verdict`, `visits.next_order_note`.
- Tambah `src-tauri/src/commands.rs` dengan 5 command native:
  1. `get_album_storage_stats` (audit ruang foto/export/backup lokal di Android)
  2. `save_png_artifact` (validasi header PNG + sanitasi nama file + tulis ke `app_data_dir/exports`)
  3. `write_album_backup` (validasi + tulis atomik `.json` ke `app_data_dir/backups`)
  4. `validate_album_backup` (validasi skema & koordinat/rating ketat di sisi Rust)
  5. `open_maps_location` (luncurkan `geo:` native Android / Google Maps URL)
- Tambah Rust unit tests (`cargo test`) untuk semua helper Rust.
- **AC:** `cargo test` & `cargo check` lulus 100%.

### B2 — Migrasi Icon (`@phosphor-icons/react`) & Data Layer TS v4
- Hapus `lucide-react`, pasang `@phosphor-icons/react` (gaya `duotone` / `regular`).
- Perbarui `src/db/` (`types.ts`, `schema.ts`, `validation.ts`, `repository.ts`, `localStore.ts`, `repository.test.ts`, `mockData.ts`) untuk mendukung `book_settings`, `chapter`, `bestFor`, `returnVerdict`, `nextOrderNote`, serta backup/restore JSON.
- Tambah `src/lib/native.ts` sebagai bridge command Rust + haptic feedback.
- **AC:** `npm test` & `npm run typecheck` lulus 100%.

### B3 — Anti-AI-Slop Book Album Engine (Framer Motion 3D)
- Bangun `BookCover` (sampul 3D + 4 tema kain/kulit + edit nama/volume), `TableOfContents` (daftar isi cetak ber-leader dots + Bab + search editorial), `AlbumSpreadPage` (page-flip 3D swipe + photo corners + polaroid tuck + Google Maps + Verdict/Next Order), `StampSheetPage` (+ export Poster PNG), dan `ColophonDnaPage` (Coffee DNA + Rust storage stats + Backup/Restore JSON).
- Ganti floating glass dock dengan `BottomNav` *Paper Index Bar* (0 frosted glass).
- Upgrade `CaptureView` (tambah Bab, Cocok Buat, Verdict, Next Order) & sambungkan `MapBookmarkView` Photo-Pin agar langsung melompat ke halaman buku kedai tersebut.
- **AC:** `visual-audit.mjs` lulus 0 overflow/clipping/console error; `slop-audit.mjs` menunjukkan penurunan drastis pill, 0 glassmorphism di buku, 0 nested cards.

### B4 — Build Android Debug APK (Fase 5)
- Jalankan `npx tauri android init` dan `npx tauri android build --debug`.
- **AC:** File `.apk` debug CoffeStalks terbangun rapi dan siap dipasang di perangkat Android.
