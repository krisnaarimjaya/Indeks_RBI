# Changelog

Seluruh perubahan penting pada proyek **Dashboard Indeks Ketersediaan Peta RBI** dicatat pada file ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.0.0/).

## [Unreleased]

### Added
- Menambahkan lisensi resmi **Apache License 2.0** (`LICENSE`) atas nama Badan Informasi Geospasial (BIG) serta dokumentasi lisensi data terbuka **CC BY 4.0**, tautan layanan publik batas wilayah BIG, dan *disclaimer* simplifikasi batas di `README.md`.

### Changed
- Membersihkan path lokal hardcoded di `scripts/build-admin-chunks.py` menjadi argumen CLI agar aman untuk repository publik.

## [2.0.2] - 2026-12-10

### Added
- **Aset Poligon Batas Administrasi Resmi BIG (`assets/admin/`):** 79 file chunk GeoJSON 2D tersimplifikasi (bebas *sliver*) dari `PEMUTAKHIRAN_BATAS_WILAYAH_20260612.gdb` beserta indeks pencarian cepat `admin-index.json` (**7.841 entri**: 7 Region *dissolved*, 38 Provinsi, 514 Kabupaten/Kota, dan 7.282 Kecamatan) serta skrip generator `scripts/build-admin-chunks.py`.
- **Smart Auto-Symbology:** Otomatis memilih mode pewarnaan **Skala Peta** saat > 1 skala tampil, dan beralih ke **Tahun Pembuatan** (atau **Metode**) saat hanya 1 skala aktif, dengan tetap menghormati pilihan manual pengguna.
- **Toggle Sembunyi/Tampil Kelas Legenda (`👁` / `🚫`):** Menyembunyikan atau menampilkan sementara kelas warna langsung dari panel Legenda, dilengkapi kaki ringkasan `Total tampil: XX.XXX NLP` dan badge jumlah lembar di seluruh mode pewarnaan.
- **Auto-Zoom Daftar Paket Pekerjaan:** Mengklik baris paket di panel bawah kini otomatis *zoom* ke extent sebaran lembar paket tersebut.

### Changed
- **Pencarian Wilayah & Analisis AOI:** Menghapus BBOX *predefined* lama sehingga pencarian wilayah lokal 100% berbasis poligon resmi BIG (di-cache otomatis di IndexedDB `admin_geom_cache`), memisahkan status BBOX vs Poligon, otomatis berpindah ke tab **AOI & Wilayah**, serta mengklik baris skala di tabel ringkasan langsung memfilter peta, menciutkan kartu ringkasan, dan *zoom*.
- **Peta Dasar (Basemap):** Merapikan nomenklatur & deskripsi seluruh 8 basemap secara ringkas dan objektif (menghapus istilah teknis internal seperti *Bebas Blokir* / *API key* / *pengganti OSM*).
- **Sakelar `Hanya Data Termutakhir (< 5 Thn)`:** Kini melanjutkan *cascading filter* dengan mempertahankan pilihan skala/tahun/metode pengguna sebelumnya (tidak lagi menimpa atau mereset semua filter).
- **Tata Letak Legenda & Kartu Ringkasan:** Menggeser `.map-legend` agar tidak menutupi tombol zoom `+ / -`, menghormati tombol tutup (`×`) legenda, merapikan tampilan kartu ringkasan saat diciutkan (*minimized*), dan mencegah kolom `Status` terpotong.

### Fixed
- **Performa Analisis Spasial Region Kepulauan (Maluku/Sumatera):** Menghilangkan *freeze* / *Page Unresponsive* dengan mengganti deduplikasi $O(N^2)$ ke `Set`, memprioritaskan atribut `luas` resmi BIG dibanding loop `turf.area()`, serta mengganti fallback `turf.booleanIntersects()` dengan uji segmen cepat **Liang-Barsky**.
- **Responsivitas Hover & Klik Lembar NLP:** Mengembalikan rendering indeks ke Single Canvas Leaflet dengan pengurutan skala deterministik dan `pointer-events: none` pada `rbi-highlight-pane` sehingga hover & klik kembali instan sekaligus menjaga skala lebih besar tetap di atas skala lebih kecil.
- **Label Citra Satelit Hybrid & Basemap Referensi:** Memperbaiki `setBasemapLayer()` menggunakan `setZIndex(z++)` agar lapisan batas & nama tempat tampil di atas citra satelit.
- **Bug Filter Spasial & Toggle Legenda:** Menghapus pencarian wilayah/AOI tidak lagi me-render penuh 59.580 grid nasional bila tidak ada filter lain; memperbaiki spinner loading yang tidak berhenti dan garis tepi poligon (`opacity: 1`) saat kelas legenda ditampilkan kembali.

## [2.0.1] - 2026-12-10

### Added
- **Hierarki Rendering Per-Skala (Leaflet Panes):** Setiap tingkat skala peta (`1:1.000` s.d. `1:1.000.000`) kini menggunakan *Leaflet Pane* dan *Canvas Renderer* terpisah sehingga skala lebih besar selalu tampil dan menerima klik/hover di atas skala lebih kecil.
- **Kontrol Sembunyi/Tampil Timeline:** Menambahkan tombol `×` pada *Timeline Slider* serta ikon jam (`⏱`) di toolbar kanan atas untuk membuka/menyembunyikan jalur waktu kapan saja.
- **Kolom `Jumlah NLP` & `% Mutakhir` pada Tabel Rekap Nasional:** Dilengkapi catatan metodologi dan ikut terekspor pada **Ekspor CSV** dan **Salin**.
- **Footer Dropdown Filter:** Menambahkan petunjuk interaksi dan tombol **Selesai ✓** di bagian bawah dropdown filter, serta pintasan tombol **`Esc`** untuk menutup dropdown.

### Changed
- **Interaksi Cascading Filter (Opsi B & Manual Apply):**
  - Klik **teks** item pada dropdown kini menjadi *quick single-select* dan langsung menutup dropdown.
  - Klik **kotak centang (`☐`)** menjadi *multi-select* (dropdown tetap terbuka).
  - Seluruh perubahan filter kini konsisten hanya memperbarui opsi dropdown bertingkat secara ringan; render peta hanya dieksekusi saat tombol **Tampilkan / Perbarui Tampilan Peta** diklik.
- **Pembaruan UI Eksplorasi Peta:**
  - *Active Filter Chips Bar* dirampingkan menjadi 1 baris kompak dengan ringkasan otomatis saat banyak kriteria aktif.
  - Mode pewarnaan default diubah ke **Skala Peta (Hierarki Visual)** dengan penyesuaian *opacity* otomatis pada skala kecil saat multi-skala aktif.
  - Label kartu luas di panel kiri otomatis menampilkan `Akumulasi Luas (N Skala) ⓘ` saat lebih dari satu skala ditampilkan.
  - Kartu Legenda diperhalus dengan efek *glassmorphism* kompak dan menampilkan jumlah lembar per skala.
  - Badge `Dev` pada tab *Indeks DG Dasar* ditingkatkan kontrasnya (`#fbbf24` / `#0f172a`).
  - Menghapus tombol duplikat *Gaya & Simbologi* di panel kiri karena sudah tersedia di toolbar kanan.
- **Pembaruan Modal Rekap & KPI Cards:** Mengganti 3 KPI lama (yang sebelumnya menjumlahkan luas antar skala hingga 448,5%) menjadi 2 KPI nasional tetap (**Tingkat Kemutakhiran Data** berbasis rata-rata rasio luas mutakhir/tersedia lintas 9 skala, dan **Produksi Terbaru**), serta merapikan header tabel 2 baris.
- **Penyempurnaan Panduan Penggunaan (`Driver.js`):** Dipadatkan menjadi panduan terfokus dengan kotak sorotan (*spotlight*) yang selaras per kelompok fitur, panah popover utuh, pemulihan state UI otomatis saat tur selesai (`onDestroyed`), dan materi terbaru.

### Fixed
- Memperbaiki bug skala pertama (misal `1:5.000`) yang terkunci dan tidak bisa di-*uncheck* akibat perbedaan format string `'5000'` vs `'1:5.000'`.
- Memperbaiki panah penunjuk popover `Driver.js` yang terpotong karena `overflow: hidden`, serta menghapus sintaks Markdown mentah (`*...*`) pada teks panduan.

## [2.0.0] - 2026-12-09

### Added
- Versi baseline produksi yang telah di-deploy di `https://geoportal.big.go.id/indekspetarbi/` (bersumber dari `index_peta_RBI v2.0 rev231026.html`).
- Dukungan dual tema (Indeks Peta RBI & Indeks DG Dasar Dev), progressive streaming GeoJSON + IndexedDB cache, upload & analisis spasial AOI, rekap ketersediaan nasional, ekspor SHP/GeoJSON, dan panduan interaktif Driver.js.
- Dokumentasi kolaborasi tim (`README.md`, `CONTRIBUTING.md`, `docs/ARCHITECTURE.md`).
- Template Issue & Pull Request GitHub (`.github/`).
- Skrip pengemasan rilis tanpa dependensi `scripts/pack-release.mjs` untuk menghasilkan paket ZIP modular dan versi 1 file HTML tunggal untuk serah terima ke DSTIG.

### Changed
- Restrukturisasi kode monolitik (`index_peta_RBI v2.0 rev231026.html`, 11.846 baris) menjadi struktur repository modular:
  - 8 file stylesheet modular di `css/`
  - 16 modul JavaScript terpisah per domain fitur di `js/` dan `js/data/`
  - Halaman utama bersih `index.html`
