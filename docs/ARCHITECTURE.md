# Arsitektur Aplikasi — Dashboard Indeks Peta RBI

Dokumen ini menjelaskan struktur teknis, urutan pemuatan modul, sumber data GeoServices BIG, dan catatan pengembangan ke depan.

---

## 1. Prinsip Desain

- **Pure Static Modular:** Tidak memerlukan *bundler* atau `node_modules` saat pengembangan maupun saat deploy ke server statis (`https://geoportal.big.go.id/indekspetarbi/`).
- **Urutan Pemuatan Deterministik:** Seluruh modul `css/*.css` dimuat sesuai urutan *cascade* aslinya, dan seluruh modul `js/*.js` dimuat berurutan di bagian bawah `<body>` pada `index.html`.
- **Single-File Handover Ready:** Skrip `scripts/pack-release.mjs` dapat mengemas ulang aplikasi menjadi **ZIP modular** maupun **1 file HTML tunggal** untuk kebutuhan serah terima ke DSTIG.

---

## 2. Urutan Pemuatan Modul JavaScript

Modul dimuat pada `index.html` dengan urutan berikut (setiap modul dapat mengakses konstanta/fungsi yang didefinisikan pada modul sebelumnya):

1. `js/ui-panels.js` — Helper modal (`openModal`, `closeModal`), kontrol panel filter kiri, tab switcher, dropdown checkbox, dan kontrol buka/tutup legenda.
2. `js/map-basemap.js` — Inisialisasi objek `map` (Leaflet) serta layer basemap resmi BIG RBI dan Esri.
3. `js/data/regions.js` — Dataset statis `INDONESIA_REGIONS` (pulau besar & 38 provinsi beserta *bounding box*).
4. `js/geocoder.js` — Parser koordinat, pencarian wilayah instan (`INDONESIA_REGIONS`), pencarian NLP lokal, serta ArcGIS & Photon forward/reverse geocoder.
5. `js/map-navigation.js` — State spasial (`currentSpatialBounds`, `currentAoiPolygon`, dll.), reset AOI, Zoom Extent, dan Box Zoom marquee.
6. `js/config-state.js` — `serviceUrls` (endpoint GeoServices BIG), state tema (`rbi` vs `dg`), konfigurasi warna skala/metode, dan `switchDashboardTheme`.
7. `js/symbology-legend.js` — Perhitungan rentang tahun dinamis, fungsi `getFeatureStyle`, pembaruan legenda, dan handler klik legenda (`window.zoomTo*Extent`).
8. `js/cache.js` — Layer akses IndexedDB (`IndeksRBIDatabase_v2`) dengan 3 store: `layer_cache`, `admin_cache`, dan `admin_geom_cache`.
9. `js/data-loader.js` — Indikator *progressive streaming*, `loadDataForMode`, pengunduhan chunk GeoJSON dengan mekanisme *retry* dan praperhitungan `bbox`.
10. `js/recap.js` — Pengunduhan & perhitungan tabel rekapitulasi ketersediaan peta nasional (`triggerRecapCalculation`, `calculateMasterRecapTable`).
11. `js/aoi-spatial.js` — Upload & drag-and-drop file AOI (`.zip` SHP, `.geojson`, `.kml`), algoritma *Fast Point-in-Polygon* (ray-casting), dan kartu ringkasan ketersediaan spasial.
12. `js/filters-timeline.js` — Katalog skala/tahun/metode standar, mesin *cascading filter* (`updateFiltersCascade`), serta kontrol & animasi *timeline slider*.
13. `js/map-render.js` — Hierarki *Leaflet Pane* & *Canvas Renderer* per tingkat skala (`zIndex` 410–450 untuk menjamin skala lebih besar selalu di atas skala lebih kecil, `470` untuk highlight), popup atribut RBI, *active filter chips* 1 baris, renderer peta bertahap (*chunked rendering*), dan daftar paket pekerjaan di panel bawah.
14. `js/export.js` — Modal konfirmasi unduh, sanitasi koordinat 2D, ekspor **Shapefile (`.zip`)** & **GeoJSON**, notifikasi *toast*, dan salin ke *clipboard*.
15. `js/tour.js` — Definisi langkah panduan interaktif `Driver.js` yang menyesuaikan tema aktif (RBI vs DG Dasar).
16. `js/main.js` — Pengikatan *event listener* global (panel bawah, force sync, tombol rekap, tombol terapkan filter) dan pemanggilan awal `initFilterFirstState()`.

---

## 3. Sumber Layanan & Pustaka Eksternal

### Layanan GeoServices BIG (ArcGIS REST)
Dikonfigurasi pada `js/config-state.js` (`serviceUrls`) dan `js/recap.js` (`RECAP_SERVICE_URL`):
- **RBI Termutakhir:** `https://geoservices.big.go.id/rbi/rest/services/INDEKS/indeks_rbi_tersedia_termutakhir/MapServer/0`
- **RBI Lengkap:** `https://geoservices.big.go.id/rbi/rest/services/INDEKS/indeks_rbi_tersedia/MapServer/0`
- **DG Dasar Termutakhir:** `https://geoservices.big.go.id/rbi/rest/services/INDEKS/indeks_dg_tersedia_termutakhir/MapServer/0`
- **Basemap RBI BIG:** `https://geoservices.big.go.id/rbi/rest/services/BASEMAP/Rupabumi_Indonesia/MapServer/tile/{z}/{y}/{x}`

### Pustaka Eksternal (CDN di `index.html`)
- `Leaflet 1.9.4` & `esri-leaflet 3.0.12`
- `leaflet-control-geocoder`
- `@turf/turf 6`
- `shpjs` (parsing Shapefile ZIP untuk upload AOI)
- `@mapbox/togeojson 0.16.0` (parsing KML untuk upload AOI)
- `@mapbox/shp-write` (ekspor ke Shapefile ZIP)
- `Driver.js 1.3.1` (panduan interaktif)

---

## 4. Rekomendasi Peningkatan Teknis Ke Depan

Beberapa hal yang direkomendasikan untuk dikerjakan pada iterasi berikutnya secara bertahap:
1. **Pinning Versi CDN:** Saat ini `shpjs@latest` dan `shp-write@latest` menggunakan tag `@latest`. Mengunci ke versi spesifik (atau menyimpan salinan lokal di `assets/vendor/`) akan mencegah gangguan jika terjadi *breaking change* di CDN.
2. **Aset Logo Lokal:** Simpan file `logo-footer.png` resmi BIG ke folder `assets/` dan arahkan `<img src="assets/logo-footer.png">` di `index.html` agar tidak bergantung pada fallback Wayback Machine.
3. **Pengembangan Modul DG Dasar:** Aktifkan dan sempurnakan filter khusus DG Dasar (`jenis_dg`, `resolusi_spasial`) pada `js/config-state.js` dan `js/filters-timeline.js` saat layanan server DG Dasar sudah siap penuh.
4. **Poligon Batas Administrasi Tersimplifikasi (Chunk JSON) untuk Geocoding:** Untuk menggantikan BBOX pada wilayah *predefined* (provinsi/kabupaten), disarankan menyiapkan file GeoJSON/TopoJSON per wilayah yang telah disimplifikasi (misal via `mapshaper -simplify 5% keep-shapes` atau toleransi `~0.003°–0.005°` / 300–500 m, target ukuran 15–50 KB per wilayah) di folder `assets/admin/` lalu dimuat *lazy on-demand* dan disimpan ke store `admin_geom_cache` di `js/cache.js` — sehingga analisis ketersediaan wilayah otomatis menggunakan mode poligon presisi (`!isBboxQuery`).
5. **Migrasi Bertahap ke ES Modules (`import`/`export`):** Apabila ke depan tim ingin menambah *unit testing* otomatis, modul-modul `js/*.js` saat ini sudah terpisah per domain sehingga sangat mudah dimigrasi ke ES Modules penuh.
