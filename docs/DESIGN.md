# DESIGN.md — CoffeStalks Tactile Coffee Album & Semi-Passport (v2)

## 1. Arah Visual: *Physical Field Book & Photo Album (Anti-AI-Slop)*
**CoffeStalks** dirancang menyerupai **buku album foto semi-paspor fisik** berbahan kain linen & kertas krem hangat — bukan aplikasi dashboard CRUD atau galeri statis.

### Aturan Ketat Anti-AI-Slop
1. **0 Frosted Glass (`backdrop-blur`) di dalam buku:** Material buku adalah kertas, kain linen, tinta stempel, dan pita kain — bukan kaca buram.
2. **0 Nested Cards:** Dilarang menumpuk kotak bulat di dalam kotak bulat. Hierarki dibentuk lewat ruang napas (*whitespace*), nomor halaman (`02 / 07`), dan garis tipis `1px`.
3. **Disiplin Pill & Badge:** Tidak menempelkan 3–4 pill di atas foto. Foto kopi tampil bersih dengan sudut foto (*photo corners*) & bingkai cetak.
4. **4 Skala Tipografi Tegas:** `Fraunces` (Display judul), `Instrument Serif Italic` (kutipan menu/catatan), `Plus Jakarta Sans` (body UI), dan `IBM Plex Mono` (nomor halaman, koordinat, stempel).
5. **Icon System (`@phosphor-icons/react`):** Menggunakan gaya **`duotone`** / `regular` (maks 4–6 ikon fungsional per layar), menggantikan `lucide-react` generik.

---

## 2. Palet Warna & Material Buku
| Token CSS | Nama | Hex | Penggunaan |
|---|---|---|---|
| `--canvas-cream` | Paper Cream | `#FAF7F0` | Lembaran halaman buku utama |
| `--surface-parchment` | Warm Parchment | `#F1E9DC` | Tepi kertas, indeks bawah, foto mat |
| `--surface-elevated` | Print Paper | `#FFFFFF` | Bingkai foto polaroid & kertas cetak |
| `--ink-espresso` | Deep Espresso | `#1E1612` | Tinta teks utama & kontras tinggi |
| `--ink-walnut` | Roasted Walnut | `#6B5A4E` | Metadata halaman, koordinat, leader dots |
| `--brand-forest` | Roastery Forest | `#1E3F32` | Sampul linen default, CTA primer, pita pembatas |
| `--accent-terracotta` | Terracotta Ink | `#B84A39` | Stempel tinta Visited, tombol wax-seal `+ Cap` |
| `--accent-crema` | Foil Gold | `#C98A3A` | Foil emas sampul & rating bintang |
| `--border-linen` | Linen Hairline | `#DFD3C0` | Garis pemisah tipis `1px` |

### 4 Material Sampul Buku (Kustomisasi Pemilik)
- `forest-cloth`: Kain linen hijau Roastery Forest (`#1E3F32`) + foil emas.
- `espresso-leather`: Kulit gelap Espresso (`#2A1E18`) + foil emas hangat.
- `terracotta-linen`: Kain Terracotta (`#9C4031`) + foil krem.
- `warm-kraft`: Karton Kraft (`#D9C5A5`) + tinta Espresso.

---

## 3. Arsitektur Pengalaman Buku
1. **Halaman `00` — Sampul Fisik 3D (`BookCover`):** Punggung buku (*spine*) di kiri, tumpukan kertas (*page stack*) di kanan, pita pembatas atas, judul foil emas. Geser kiri atau tap tepi kanan → animasi 3D `rotateY` membuka sampul.
2. **Halaman `01` — Daftar Isi Cetak (`TableOfContents`):** Indeks buku dengan *dotted leaders* (`Nama Kedai ········ 02`), dikelompokkan per **Bab / Kota**, pencarian bergaya garis bawah editorial, pita *"Lanjut halaman terakhir"*, dan lompatan cepat ke **Lembar Stempel** & **Kolofon Coffee DNA**.
3. **Halaman `02..N` — Lembaran Album (`AlbumSpreadPage`):** Gesture **swipe kiri/kanan** (`drag="x"` + `rotateY` 3D) membalik halaman dengan bayangan lipatan *spine*. Menampilkan foto kopi ber-*photo-corners*, sisipan polaroid interior (tap untuk tukar), stempel tinta SVG, Dual Rating minimalis, *Cocok Buat*, *Verdict Balik Lagi* + *"Next Time Coba"*, tombol **Google Maps** (Rust native), dan **Collector Card Studio**.
4. **Lembar Stempel (`StampSheetPage`):** Kolase stempel paspor di belakang buku + export **Poster Stamp Sheet PNG**.
5. **Kolofon & Coffee DNA (`ColophonDnaPage`):** Halaman penutup bergaya kolofon buku (karakter rasa, spektrum flavor notes, kota, total kopi, status penyimpanan Android dari Rust, serta **Backup & Restore JSON**).
6. **Paper Index Bar (`BottomNav`):** Strip tipis solid tanpa blur di bawah buku: **Buku · Indeks · `+ Cap` (wax seal) · Peta · Stempel**.
