# DESIGN.md — Kopi Passport

## 1. Arah Visual
**Tactile Paper Passport & Roastery Journal** — nuansa buku paspor kertas hangat dengan tinta stempel autentik dan foto analog. Menghindari tampilan generik putih polos + biru SaaS.

## 2. Palet Warna

| Token | Hex | Penggunaan |
|---|---|---|
| `--bg-canvas` (Paper Cream) | `#F6F1E7` | Background utama halaman Passport, Form, dan Detail |
| `--bg-surface` (Warm Parchment) | `#EDE4D3` | Kartu memori, *bottom sheet*, input, skeleton |
| `--ink-primary` (Deep Espresso) | `#241A15` | Teks utama, ikon aktif, garis stempel gelap |
| `--ink-secondary` (Roasted Walnut) | `#6B584C` | Metadata tanggal, koordinat, label sekunder |
| `--accent-visited` (Terracotta Stamp) | `#B84A39` | Stempel utama, pin *Visited*, tombol CTA primer |
| `--accent-wishlist` (Matcha Olive) | `#4F6D4F` | Pin *Wishlist*, badge status belum dikunjungi |
| `--accent-highlight` (Crema Gold) | `#C88A3B` | Rating bintang, highlight angka statistik |
| `--border-hairline` (Passport Line) | `#D8CCB8` | Garis pemisah tipis ala halaman buku paspor |
| `--state-danger` (Burnt Sienna) | `#A63429` | Konfirmasi hapus & pesan error kritis |

## 3. Tipografi
- **Display (Judul Coffee Shop, Header Passport, Teks Stempel):** `Fraunces` atau `Playfair Display` (serif editorial hangat).
- **Body & UI (Catatan, Form, Navigasi):** `Plus Jakarta Sans` (bersih, kontras tinggi di layar mobile).
- **Metadata (Tanggal Cap, Koordinat GPS, Nomor Seri Paspor):** `JetBrains Mono` atau `IBM Plex Mono`.

## 4. Layout & Navigasi Mobile-First
- **Target Viewport Utama:** Mobile Android (`390x844` baseline), tetap rapi dan proporsional pada Desktop preview (`1440x900`).
- **Bottom Navigation Bar (3 Item):**
  1. **Passport** (Koleksi stempel & statistik)
  2. **+ Cap** (Tombol tengah menonjol untuk alur tambah kunjungan/wishlist)
  3. **Peta** (Peta *full-bleed* dengan chip filter melayang & *bottom sheet*)
- **Kartu Memori (Detail):**
  - Layout 2 kolom / *stacked pair* untuk **Foto Kopi** dan **Foto Interior** dengan label halus di bawah bingkai foto (gaya polaroid tipis).
  - Metadata (tanggal, area, koordinat, rating) tersusun dalam blok rapi di bawah foto.
- **Varian Stempel Digital:**
  - Minimal 3 gaya stempel SVG (bulat klasik, persegi panjang border ganda, oval roastery) dengan sudut rotasi acak halus (-4° hingga +4°) agar halaman paspor terasa organik.

## 5. Motion & Aksesibilitas
- **Stamp Thud:** Animasi skala singkat (1.15 → 1.0 + opacity) saat pengguna menekan *"Stempel Sekarang"*.
- **Reduced Motion:** Wajib mematuhi `@media (prefers-reduced-motion: reduce)` dengan mengganti transisi gerak/skala menjadi *fade* sederhana.
- **Touch Target:** Minimum `44x44px` untuk semua tombol, pin interaktif, dan chip filter.

## 6. State Wajib di Setiap Layar
- **Empty State:**
  - *Passport kosong:* Ilustrasi garis buku paspor + copy *"Belum ada cap. Yuk tandai kopi pertamamu."* + tombol langsung ke `+ Cap`.
  - *Peta kosong:* Peta tetap tampil dengan banner kecil non-intrusif untuk menambah pin pertama.
- **Loading State:**
  - Skeleton berwarna *Warm Parchment* (`#EDE4D3`) saat memuat SQLite/peta.
  - Indikator status jelas saat menunggu kunci koordinat GPS (*"Mencari lokasi GPS..."*).
- **Error State:**
  - Izin GPS ditolak / gagal kunci lokasi → pesan singkat + tombol langsung beralih ke mode *Manual Pinpoint*.
  - Perangkat offline saat buka peta atau reverse geocoding → tampilkan banner status offline tanpa memblokir pengguna mengetik area manual dan menyimpan kunjungan.
  - Gagal memuat/mengompres foto → tampilkan pesan error spesifik dengan opsi pilih ulang foto.
