# Changelog

Seluruh perubahan penting pada proyek **Dashboard Indeks Ketersediaan Peta RBI** dicatat pada file ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.0.0/).

## [Unreleased]

<!-- Catat fitur baru, perbaikan bug, atau perubahan untuk versi berikutnya di sini -->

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
