# Dashboard Indeks Ketersediaan Peta RBI — BIG

Aplikasi web GIS interaktif untuk penelusuran, analisis spasial (AOI), rekapitulasi, dan pengunduhan indeks ketersediaan **Peta Rupabumi Indonesia (RBI)** serta **Data Geospasial Dasar (DG Dasar)** di lingkungan **Badan Informasi Geospasial (BIG)**.

- **URL Produksi:** https://geoportal.big.go.id/indekspetarbi/
- **URL Preview Pengembangan (GitHub Pages):** https://krisnaarimjaya.github.io/Indeks_RBI/
- **Repository GitHub:** https://github.com/krisnaarimjaya/Indeks_RBI
- **Versi Baseline:** `v2.0.0` (berasal dari `index_peta_RBI v2.0 rev231026.html`, direstrukturisasi menjadi arsitektur modular)
- **Arsitektur:** Pure Static Modular (HTML + CSS + JavaScript murni, tanpa proses *build* / tanpa `node_modules`)

---

## Fitur Utama

- **Dual Tema Dashboard:** Indeks Peta RBI (Termutakhir & Lengkap) dan Indeks DG Dasar *(dalam pengembangan)*.
- **Filter Bertingkat (*Cascading Filters*):** Skala peta, tahun pembuatan, metode pembuatan, status data termutakhir, jenis DG, dan resolusi spasial.
- **Progressive Streaming & Smart Caching:** Pemuatan data GeoJSON bertahap dari GeoServices BIG dengan penyimpanan lokal IndexedDB (`IndeksRBIDatabase_v2`).
- **Pencarian Wilayah & Geocoder:** Pencarian instan 38 provinsi/pulau besar, nomor lembar peta (NLP), koordinat, serta forward/reverse geocoder.
- **Upload & Analisis Spasial AOI:** Mendukung Shapefile (`.zip`), GeoJSON, dan KML dengan algoritma *Fast Point-in-Polygon* dan ringkasan ketersediaan spasial.
- **Simbologi Dinamis & Timeline:** Pewarnaan berdasarkan skala, tahun pembuatan, metode, atau status termutakhir, lengkap dengan animasi *timeline*.
- **Rekapitulasi Nasional & Ekspor Data:** Tabel rekap cakupan luas nasional (CSV/Clipboard) serta ekspor indeks terfilter ke **Shapefile (`.zip`)** dan **GeoJSON**.
- **Panduan Interaktif:** Tur penggunaan aplikasi berbasis `Driver.js`.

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
└── README.md
```

---

## Membuat Paket Rilis (Serah Terima ke DSTIG)

Saat versi baru siap dirilis atau diserahkan ke **Direktorat Standar dan Teknologi Informasi Geospasial (DSTIG)**, Anda dapat menggunakan skrip bawaan `scripts/pack-release.mjs` (hanya membutuhkan Node.js, tanpa `npm install`):

```powershell
node scripts/pack-release.mjs 2.0.1
```

Skrip ini otomatis menghasilkan dua format di folder `release/` (yang diabaikan oleh Git):
1. `release/indeks-peta-rbi-v2.0.1.zip` — Paket ZIP aplikasi modular bersih (`index.html`, `css/`, `js/`, `assets/`) siap deploy atau unggah ke **GitHub Releases**.
2. `release/index_peta_RBI_v2.0.1.html` — Versi **1 file HTML tunggal** (seluruh CSS & JS digabung otomatis) apabila DSTIG meminta format serah terima 1 file utuh.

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
