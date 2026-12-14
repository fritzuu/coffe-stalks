# coffe-stalks (Kopi Passport)

Aplikasi Android *offline-first* bergaya buku paspor & jurnal kopi untuk mengoleksi stempel digital coffee shop, menyimpan memori visual (foto kopi + interior), dan memetakan jejak kunjungan maupun *wishlist*.

## Tech Stack
- **Core:** Rust + Tauri v2 (Android)
- **Frontend:** React + TypeScript (strict) + Vite + Tailwind CSS
- **Database & Storage:** SQLite (`tauri-plugin-sql`) + local storage (`tauri-plugin-fs`)
- **Map & Lokasi:** MapLibre GL JS + OpenFreeMap + Photon/Nominatim + `tauri-plugin-geolocation`

## Dokumentasi
- `docs/PRD.md` — Visi produk, batasan scope MVP, dan skema data
- `docs/DESIGN.md` — Palet warna, tipografi, layout mobile-first, dan aturan motion
- `docs/PLAN.md` — Rencana kerja atomik Fase 1–5 dan acceptance criteria
