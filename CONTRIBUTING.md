# Panduan Kolaborasi & Kontribusi (CONTRIBUTING)

Dokumen ini menjadi pedoman kerja bersama antar co-author dalam mengembangkan **Dashboard Indeks Ketersediaan Peta RBI** menggunakan **Antigravity IDE**, **Five Server**, dan **GitHub Desktop**.

---

## 1. Alur Kerja Git (GitHub Desktop)

Agar branch `main` selalu stabil dan siap dirilis kapan saja:

1. **Jangan commit langsung ke `main`** untuk pengembangan fitur besar.
2. Sebelum mulai bekerja, klik **Fetch origin** dan **Pull origin** di GitHub Desktop pada branch `main`.
3. Buat branch baru dari `main` dengan penamaan yang jelas:
   - Fitur baru: `feat/<nama-fitur>` (contoh: `feat/filter-dg-dasar`, `feat/export-kml`)
   - Perbaikan bug: `fix/<nama-bug>` (contoh: `fix/zoom-aoi-sulawesi`, `fix/popup-nlp`)
   - Perubahan tampilan/CSS: `style/<bagian-ui>` (contoh: `style/responsive-mobile`)
   - Dokumentasi: `docs/<topik>` (contoh: `docs/update-readme`)
4. Lakukan perubahan pada modul terkait, lalu uji secara lokal menggunakan **Five Server** (`Go Live`).
5. Commit perubahan melalui **GitHub Desktop** dengan pesan yang jelas, lalu klik **Publish branch / Push origin**.
6. Buka **Pull Request (PR)** ke branch `main` di GitHub, isi template PR, dan minta co-author lain melakukan *review* singkat sebelum *Merge*.

---

## 2. Pembagian Kerja Co-Author per Modul

Untuk meminimalkan *merge conflict*, usahakan setiap co-author mengerjakan modul yang berbeda secara paralel:

| Area Pekerjaan | File Utama | Cakupan Perubahan |
| :--- | :--- | :--- |
| **Konfigurasi & Endpoint BIG** | `js/config-state.js` | URL GeoServices BIG, palet warna, switch tema RBI/DG |
| **Data Wilayah Indonesia** | `js/data/regions.js` | Penambahan/koreksi bounding box provinsi & pulau |
| **Pencarian & Geocoder** | `js/geocoder.js` | Pencarian koordinat, NLP, ArcGIS/Photon geocoder |
| **Peta & Basemap** | `js/map-basemap.js`, `js/map-navigation.js` | Layer basemap, Zoom Extent, Box Zoom |
| **Filter & Timeline** | `js/filters-timeline.js` | Skala, tahun, metode, cascading filter, animasi timeline |
| **Simbologi & Legenda** | `js/symbology-legend.js` | Pewarnaan layer, rentang tahun dinamis, klik legenda |
| **Upload AOI & Analisis Spasial** | `js/aoi-spatial.js` | Upload SHP/GeoJSON/KML, PIP ray-casting, kartu ringkasan |
| **Pemuatan Data & Cache** | `js/data-loader.js`, `js/cache.js` | Streaming GeoJSON, retry logic, IndexedDB cache |
| **Render Peta & Popup** | `js/map-render.js` | Popup atribut, highlight poligon, filter chips, daftar paket |
| **Rekap Nasional** | `js/recap.js` | Tabel rekap, KPI cards, ekspor CSV/Clipboard |
| **Ekspor Data (SHP/GeoJSON)** | `js/export.js` | Modal unduh, sanitasi koordinat 2D, generator SHP/GeoJSON |
| **Panduan Pengguna (Tour)** | `js/tour.js` | Langkah panduan interaktif Driver.js |
| **Antarmuka & Styling** | `index.html`, `css/*.css`, `js/ui-panels.js` | Tata letak HTML, warna, modal, responsivitas |

> **Tips:** Jika Anda menggunakan AI Agent di Antigravity IDE, sebutkan nama file modul spesifiknya (misal: *"Perbaiki logika parser koordinat di `js/geocoder.js`"*). Dengan begitu perubahan tetap terisolasi di 1 modul dan tidak menyentuh modul yang sedang dikerjakan co-author lain.

---

## 3. Konvensi Pesan Commit

Gunakan awalan standar agar riwayat perubahan di GitHub Desktop dan `CHANGELOG.md` mudah dibaca:

- `feat: ...` — Menambahkan fitur baru (contoh: `feat: tambah filter resolusi spasial untuk DG Dasar`)
- `fix: ...` — Memperbaiki bug (contoh: `fix: perbaiki kesalahan ekspor SHP untuk MultiPolygon`)
- `style: ...` — Perubahan tampilan/CSS tanpa mengubah logika
- `refactor: ...` — Perapian struktur kode tanpa mengubah perilaku fitur
- `docs: ...` — Pembaruan dokumentasi (`README.md`, `ARCHITECTURE.md`, dll.)
- `chore: ...` — Pembaruan konfigurasi repo atau skrip rilis

---

## 4. Checklist Sebelum Pull Request

- [ ] Aplikasi sudah diuji lewat **Five Server / Live Server** pada `index.html`.
- [ ] Tidak ada error di **Browser DevTools Console** (F12 → Console).
- [ ] Fitur utama tetap berfungsi: pilih filter → **Tampilkan Indeks Peta**, klik poligon (popup), pencarian wilayah, upload AOI, rekap tabel, dan unduh GeoJSON/SHP.
- [ ] Tidak ada file sementara (`.zip`, folder `release/`, file backup) yang ikut ter-commit.
- [ ] Perubahan penting dicatat pada `CHANGELOG.md` (bagian `[Unreleased]`).

---

## 5. Prosedur Rilis Versi Baru

1. Pastikan semua PR fitur untuk rilis tersebut sudah di-*merge* ke `main`.
2. Perbarui `CHANGELOG.md` dengan nomor versi baru (misal `v2.1.0`) dan tanggal rilis.
3. Jalankan skrip pengemasan rilis:
   ```powershell
   node scripts/pack-release.mjs 2.1.0
   ```
4. Uji file hasil di folder `release/` (`index_peta_RBI_v2.1.0.html` dan/atau isi `.zip`).
5. Buat **Git Tag** / **GitHub Release** (misal `v2.1.0`) dan lampirkan paket rilis untuk arsip tim serta serah terima ke **DSTIG**.
