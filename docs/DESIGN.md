# DESIGN.md — CoffeStalks Design System

## 1. Arah Visual: *Tactile Roastery Editorial & Collectible Passport*
Desain **CoffeStalks** memadukan kehangatan jurnal kertas analog, keanggunan palet *Roastery Forest & Milk Cream*, serta struktur *Collectible Card* modern dengan *notched badge* yang artistik namun tetap sangat mudah dipahami pengguna.

**Prinsip Anti-AI-Slop (Dilarang):**
- Tidak menggunakan tema gelap neon/cyberpunk, gradasi ungu-biru generik, atau font kaku default.
- Tidak menumpuk teks di atas foto tanpa *scrim gradient* kontras tinggi.
- Tidak menggunakan warna *mid-tone* di atas *mid-tone* yang menyulitkan keterbacaan di layar HP.

---

## 2. Palet Warna

| Token CSS | Nama | Hex | Penggunaan |
|---|---|---|---|
| `--canvas-cream` | Milk Cream | `#FAF7F0` | Kanvas utama aplikasi (cerah, hangat, menonjolkan foto kopi) |
| `--surface-parchment` | Warm Parchment | `#F1E9DC` | Kartu sekunder, input field, *bottom sheet*, skeleton loading |
| `--surface-elevated` | Gallery Paper | `#FFFFFF` | Bingkai polaroid, kartu galeri utama, modal, *Shareable Card* varian terang |
| `--ink-espresso` | Deep Espresso | `#231A15` | Teks utama, ikon aktif, kontras > 12:1 di atas Milk Cream |
| `--ink-walnut` | Roasted Walnut | `#6E5D52` | Metadata tanggal, koordinat, label sekunder |
| `--brand-forest` | Roastery Forest | `#1E3F32` | Warna primer artistik (Hero Dashboard, CTA primer, pin *Wishlist*, tema kartu) |
| `--accent-terracotta` | Terracotta Stamp | `#B84A39` | Aksi *Cap/Stempel*, pin *Visited*, stempel tinta merah bata |
| `--accent-crema` | Crema Gold | `#C98A3A` | Rating bintang (Kopi & Tempat), badge favorit/milestone |
| `--border-linen` | Linen Hairline | `#DED2C0` | Garis pemisah tipis `1px` dan garis putus-putus ala paspor |
| `--state-danger` | Burnt Sienna | `#A63429` | Konfirmasi hapus & pesan error validasi |

---

## 3. Tipografi
- **Display & Judul Coffee Shop:** `Fraunces` (SemiBold 600 / Bold 700, tracking `-0.02em`) dengan fallback editorial (`"Iowan Old Style", Georgia, serif`).
- **Editorial Script Accent (Hemat — maks 1 elemen per layar):** `Instrument Serif Italic` / `Georgia Italic` untuk sapaan personal atau catatan kutipan pada *Shareable Card*.
- **Body & UI:** `Plus Jakarta Sans` (400 / 500 / 600 / 700) dengan fallback sistem modern.
- **Metadata (Koordinat GPS, Tanggal Cap, Nomor Seri `#014`):** `IBM Plex Mono` / `JetBrains Mono` (`11px–12px`, `tabular-nums`).

---

## 4. Aset Vector Asli (`src/assets/vectors/`)
Seluruh vector menggunakan gaya *organic craft* (stroke `1.75px`, `stroke-linecap="round"`, `stroke-linejoin="round"`):
1. `logo-mark.svg` — Siluet pin lokasi + biji kopi / cangkir berlekuk tangkai (*stalk*) dalam `#1E3F32` & `#FAF7F0`.
2. `logo-wordmark.svg` — Lockup logo + tipografi `CoffeStalks` untuk header & *brand signature bar* pada *Shareable Card*.
3. `stamp-classic-seal.svg` — Stempel lingkaran ganda (luar putus-putus, dalam solid).
4. `stamp-postage-ticket.svg` — Stempel bingkai prangko pos bergerigi tipis dengan nomor seri.
5. `stamp-botanical-oval.svg` — Stempel oval klasik dengan ornamen daun kopi (khusus spot rating tinggi).
6. `pin-visited.svg` — Pin lokasi Terracotta (`#B84A39`) dengan ikon cangkir kopi.
7. `pin-wishlist.svg` — Pin lokasi Roastery Forest (`#1E3F32`) dengan ikon bookmark.
8. `watermark-pattern.svg` — Tile *line-art* biji kopi & garis kontur peta (opacity 4%–5%) untuk latar Hero Card & Collector Card.

---

## 5. Layout, Grid & Aturan Anti-Tumpang Tindih
- **Target Viewport:** Mobile Android (`390x844` baseline), shell terpusat rapi di Desktop preview (`1440x900`, `max-w-[440px]`).
- **Grid 8pt:** Padding tepi layar `16px`, *gutter* antar kartu `12px`, *safe zone* bawah `padding-bottom: 104px` agar konten tidak tertutup *floating bottom bar*.
- **Touch Target:** Minimal `44×44px` untuk semua tombol, chip filter, bintang rating, dan pin interaktif.
- **Radius Terukur:** Kartu besar `20px`, kartu kecil/input `14px`, bingkai foto polaroid `10px`, tombol aksi `9999px` (pill) atau `14px`.
- **Bottom Navigation Bar (3 Item):** `Dashboard` · tombol tengah menonjol **`+ Cap`** (`#B84A39`) · `Peta`.

---

## 6. Spesifikasi Komponen Kunci
1. **Dashboard Interaktif:**
   - **Roastery Forest Hero Card (`#1E3F32`):** Watermark biji kopi 5%, sapaan personal, 3 angka statistik (*Spot*, *Area*, *Cap*), dan *milestone progress bar*.
   - **Recent Memories Strip:** Scroll horizontal kartu foto kopi terbaru.
   - **Stamp Passport Grid:** Filter (*Semua / Visited / Wishlist / Favorit*) + grid 2-kolom stempel dengan rotasi organik `-2°` hingga `+2°`.
2. **Peta Interaktif:**
   - Peta OpenFreeMap *full-bleed* + chip filter melayang + tombol *fit-all*.
   - *Bottom sheet* preview dengan 2 thumbnail (Kopi & Interior), dual rating, tombol **Buka Memori**, dan **Buat Kartu Share**.
3. **Form Cap Coffee Shop (3 Blok Lega):**
   - Blok 1: Location Picker (*Saya di Sini* GPS + *Manual Pinpoint* crosshair + Photon search) + Nama & Area.
   - Blok 2: 2 Slot Upload Foto (Foto Kopi & Foto Interior) dengan preview instan & info kompresi.
   - Blok 3: Menu, **Dual Rating (Rating Kopi 1–5 & Rating Tempat 1–5)**, Vibe Tags, catatan, dan CTA **"Stempel ke Paspor"**.
4. **Interactive Shareable Card (`CoffeStalks Collector Card`):**
   - Toggle rasio **`9:16` (Story)** & **`4:5` (Feed)** serta 3 tema: *Milk Cream* (`#FAF7F0`), *Forest Editorial* (`#1E3F32`), dan *Warm Kraft* (`#EBDCC6`).
   - Anatomi anti-overlap: *Top Notched Pill* (`COFFESTALKS · #014`) → Kolase Foto Kopi + Polaroid Interior → *Bottom Notched Pill* (Skor rata-rata) → Nama Tempat, Area, Koordinat, Menu, & 2-kolom Dual Rating → *Brand Signature Bar* dengan logo `CoffeStalks` & tanggal.

---

## 7. Koreografi Animasi & Aksesibilitas
- **Stamp Thud (`animate-stamp-thud`):** Hentakan stempel `scale(1.2) rotate(-5deg) → scale(1)` (280ms) saat menyimpan kunjungan.
- **3D Card Tilt & Paper Sheen:** Kemiringan halus `±6deg` + pantulan cahaya kertas mengikuti sentuhan di *Collector Card*.
- **Soft Hero Reveal (`animate-soft-reveal`):** Muncul halus `translateY(10px) → 0` (320ms).
- **Reduced Motion:** Wajib mematuhi `@media (prefers-reduced-motion: reduce)` dengan menonaktifkan gerakan/skala dan mempertahankan *fade* minimal.

---

## 8. State Wajib di Setiap Layar
- **Empty State:** Dashboard kosong menampilkan ilustrasi paspor + CTA *"Cap Kopi Pertama"*; Peta kosong menampilkan banner non-intrusif untuk tambah pin.
- **Loading State:** Skeleton `#F1E9DC` saat memuat SQLite/peta; spinner jelas saat mengunci GPS atau merender PNG *Collector Card*.
- **Error State:** Izin GPS ditolak → otomatis jatuh ke *Manual Pinpoint*; offline → mode peta cadangan & input area manual tanpa memblokir simpan; gagal kompresi foto → pesan spesifik + tombol pilih ulang.
