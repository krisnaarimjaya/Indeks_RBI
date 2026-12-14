# Dashboard Indeks Ketersediaan Peta RBI — BIG

Aplikasi web GIS interaktif untuk penelusuran, analisis spasial (AOI), rekapitulasi, dan pengunduhan indeks ketersediaan **Peta Rupabumi Indonesia (RBI)** serta **Data Geospasial Dasar (DG Dasar)** di lingkungan **Badan Informasi Geospasial (BIG)**.

- **URL Produksi:** https://geoportal.big.go.id/indekspetarbi/
- **URL Preview Pengembangan (GitHub Pages):** https://krisnaarimjaya.github.io/Indeks_RBI/
- **Repository GitHub:** https://github.com/krisnaarimjaya/Indeks_RBI
- **Versi Terkini:** `v2.1.0` *(baseline awal `v2.0.0` dari `index_peta_RBI v2.0 rev231026.html`, direstrukturisasi menjadi arsitektur modular)*
- **Lisensi:** Kode di bawah [Apache License 2.0](LICENSE) · Data & Aset Geospasial di bawah [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Arsitektur:** Pure Static Modular (HTML + CSS + JavaScript murni, tanpa proses *build* / tanpa `node_modules`)

---

## Fitur Utama

- **Dual Tema Dashboard:** Indeks Peta RBI (Termutakhir & Riwayat) dan Indeks DG Dasar *(dalam pengembangan)*.
- **Filter Bertingkat (*Cascading Filters*) Berbasis Katalog Server & *Manual Apply*:** Katalog opsi skala, tahun, dan metode ditarik ringan langsung dari database GeoServices BIG (`returnDistinctValues=true`, tanpa geometri), dilengkapi sakelar *Hanya Data Termutakhir (< 5 Thn)* yang mempertahankan filter aktif serta interaksi dropdown cepat (klik teks = pilih tunggal & tutup otomatis; centang kotak = pilih banyak).
- **On-Demand Spatial Query, Partitioned Scale Cache & Progressive Streaming:** Pemuatan data adaptif yang hanya mengunduh lembar beririsan AOI (*spatial query `intersects`*) atau partisi per skala yang dipilih dan menyimpannya bertahap di IndexedDB (`IndeksRBIDatabase_v2`), dengan dukungan *progressive streaming* penuh saat diperlukan.
- **Bagikan Tautan (*Shareable Link*):** Menyalin tautan URL persisten yang mereproduksi posisi peta, filter aktif, wilayah resmi BIG, basemap, simbologi, dan kartu ringkasan AOI — langsung siap dibuka penerima bahkan di browser baru/Incognito.
- **Pencarian Poligon Batas Administrasi Resmi BIG & Geocoder:** Pencarian instan **7.841 wilayah** berbasis poligon tersimplifikasi resmi BIG (**7 Region, 38 Provinsi, 514 Kabupaten/Kota, dan 7.282 Kecamatan**) yang di-cache otomatis, dilengkapi pencarian Nomor Lembar Peta (NLP), koordinat, serta forward/reverse geocoder.
- **Upload & Analisis Spasial AOI:** Mendukung Shapefile (`.zip`), GeoJSON, dan KML dengan algoritma *Fast Point-in-Polygon* + *Liang-Barsky* (responsif hingga wilayah kepulauan besar) serta ringkasan ketersediaan spasial interaktif (klik baris skala untuk langsung memfilter & *zoom*).
- **Smart Auto-Symbology, Legenda Interaktif & Timeline:** Pewarnaan otomatis kontekstual (Skala Peta untuk multi-skala, Tahun/Metode untuk 1 skala), skala lebih besar selalu tampil di atas skala lebih kecil, toggle sembunyi/tampil kelas (`👁`) langsung di legenda dengan jumlah NLP, serta *Timeline Slider* yang dapat disembunyikan/ditampilkan (`⏱`).
- **Rekapitulasi Nasional & Ekspor Data:** KPI **Tingkat Kemutakhiran Data** & **Produksi Terbaru**, tabel per skala lengkap dengan kolom **Jumlah NLP**, **Luas Daratan**, **% Ketersediaan**, dan **% Mutakhir** (ekspor CSV/Clipboard), serta ekspor indeks terfilter/AOI ke **Shapefile (`.zip`)** dan **GeoJSON**.
- **Daftar Paket Pekerjaan & Panduan Interaktif:** Panel bawah daftar paket pekerjaan dengan *auto-zoom* ke sebaran paket, serta tur panduan interaktif ringkas berbasis `Driver.js`.

---

## Cara Menjalankan Secara Lokal

Aplikasi ini tidak memerlukan instalasi *package* (`npm install`) maupun proses *build*.

1. Clone repository ini menggunakan **GitHub Desktop** (atau `git clone`).
2. Buka folder `Indeks_RBI` di **Antigravity IDE** atau **VS Code**.
3. Klik **Go Live** menggunakan ekstensi **Five Server** atau **Live Server** pada file `index.html`.
4. Aplikasi akan langsung berjalan di browser lokal (misalnya `http://127.0.0.1:5500/index.html`).

---

## Struktur Direktori

```text
Indeks_RBI/
├── index.html                        # Kerangka halaman utama & pemuatan modul CSS/JS
├── css/                              # Stylesheet modular per komponen UI
│   ├── tokens.css                    # Variabel warna (:root), scrollbar, gaya dasar
│   ├── layout.css                    # Header, tab tema, loading overlay, streaming pill
│   ├── filter-panel.css              # Panel filter kiri, dropdown checkbox, upload AOI
│   ├── map-controls.css              # Timeline, legenda, toolbar GIS, basemap & geocoder
│   ├── popup-modals.css              # Popup atribut peta, modal window, kartu ringkasan AOI
│   ├── recap.css                     # Tabel rekap nasional, KPI cards, filter chips
│   ├── bottom-panel-responsive.css   # Media queries responsif & panel daftar paket pekerjaan
│   └── tour.css                      # Gaya panduan interaktif (Driver.js)
├── js/                               # Modul JavaScript per domain fitur
│   ├── data/
│   │   └── regions.js                # Kamus geografis pulau besar & 38 provinsi Indonesia
│   ├── ui-panels.js                  # Kontrol modal, legenda, tab & collapse panel
│   ├── map-basemap.js                # Inisialisasi Leaflet map & pilihan basemap
│   ├── geocoder.js                   # Pencarian koordinat, wilayah, NLP & geocoder
│   ├── map-navigation.js             # State spasial, Zoom Extent, Box Zoom & shortcut
│   ├── config-state.js               # Endpoint GeoServices BIG, palet warna & tema
│   ├── symbology-legend.js           # Simbologi peta, legenda & zoom-to-legend
│   ├── cache.js                      # IndexedDB local cache
│   ├── data-loader.js                # Progressive streaming loader & GeoJSON chunk fetcher
│   ├── recap.js                      # Perhitungan tabel rekap ketersediaan nasional
│   ├── aoi-spatial.js                # Upload AOI, Fast PIP ray-casting & ringkasan spasial
│   ├── filters-timeline.js           # Katalog skala/tahun/metode, cascading filter & timeline
│   ├── map-render.js                 # Popup RBI, highlight seleksi, filter chips & daftar paket
│   ├── export.js                     # Ekspor Shapefile (.zip) & GeoJSON, toast & clipboard
│   ├── tour.js                       # Panduan interaktif Driver.js
│   ├── share-link.js                 # Enkode/dekode Shareable Link URL & restorasi state peta
│   └── main.js                       # Event binding global & inisialisasi aplikasi
├── assets/                           # Aset statis & poligon batas administrasi resmi BIG
│   └── admin/                        # Chunk GeoJSON tersimplifikasi (7 Region, 38 Prov, 514 Kab/Kota, 7.282 Kec)
├── docs/                             # Dokumentasi arsitektur teknis
│   └── ARCHITECTURE.md
├── scripts/                          # Utilitas pengemasan rilis & pembangkit aset admin
│   ├── build-admin-chunks.py         # Generator chunk GeoJSON batas administrasi dari FileGDB BIG (QGIS Python)
│   └── pack-release.mjs              # Pengemas ZIP modular & 1 file HTML tunggal untuk serah terima ke DSTIG
├── .github/                          # Template Issue & Pull Request GitHub
├── CHANGELOG.md                      # Riwayat versi rilis
├── CONTRIBUTING.md                   # Panduan kolaborasi tim & pembagian kerja
├── LICENSE                           # Lisensi kode sumber (Apache License 2.0)
└── README.md
```

---

## Membuat Paket Rilis (Serah Terima ke DSTIG)

Saat versi baru siap dirilis atau diserahkan ke **Direktorat Standar dan Teknologi Informasi Geospasial (DSTIG)**, Anda dapat menggunakan skrip bawaan `scripts/pack-release.mjs` (hanya membutuhkan Node.js, tanpa `npm install`):

```powershell
node scripts/pack-release.mjs 2.1.0
```

Skrip ini otomatis menghasilkan dua format di folder `release/` (yang diabaikan oleh Git):
1. `release/indeks-peta-rbi-v2.1.0.zip` — **Format utama yang direkomendasikan:** paket ZIP aplikasi modular bersih (`index.html`, `css/`, `js/`, `assets/` termasuk aset poligon batas administrasi `assets/admin/`) siap deploy ke server statis atau unggah ke **GitHub Releases**.
2. `release/index_peta_RBI_v2.1.0.html` — Versi **1 file HTML tunggal** (seluruh CSS & JS digabung otomatis) untuk kebutuhan serah terima cepat 1 file *(catatan: pencarian poligon batas administrasi lokal membutuhkan folder `assets/admin/` di direktori yang sama)*.

---

## Panduan Kolaborasi

Silakan baca [CONTRIBUTING.md](CONTRIBUTING.md) untuk aturan branching via **GitHub Desktop**, pembagian modul antar co-author, dan konvensi commit, serta [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) untuk memahami alur kerja teknis antar modul.

---

## Lisensi Kode & Data

- **Kode Sumber Aplikasi (`index.html`, `css/`, `js/`, `scripts/`):**
  Dilisensikan di bawah **[Apache License 2.0](LICENSE)** — Hak Cipta © 2026 **Badan Informasi Geospasial (BIG)**.
- **Data Indeks & Aset Geospasial (`assets/admin/`):**
  Dipublikasikan di bawah lisensi terbuka **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)** dengan kewajiban mencantumkan atribusi **Badan Informasi Geospasial (BIG)**.
  - Layanan resmi batas wilayah publik BIG:
    - Batas Kabupaten/Kota: https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_KABKOTA_AR/MapServer
    - Batas Kecamatan: https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_KECAMATAN_AR/MapServer
  - **Disclaimer:** Poligon batas administrasi pada folder `assets/admin/` merupakan **versi tersimplifikasi** untuk kebutuhan pencarian wilayah dan analisis ketersediaan indikatif pada dashboard, bukan merupakan referensi hukum batas administrasi definitif.
