/**
 * js/tour.js
 * Panduan Interaktif Pengguna (Driver.js) untuk Tema RBI & DG Dasar
 */

// IMPLEMENTASI DRIVER.JS PANDUAN INTERAKTIF DINAMIS (MENYESUAIKAN TEMA RBI vs DG DASAR)
function getDriverStepsForCurrentTheme() {
    const isDg = (currentDashboardTheme === 'dg');

    const steps = [
        {
            popover: {
                title: 'Selamat Datang di Dashboard Indeks Ketersediaan Peta RBI BIG',
                description: isDg
                    ? 'Selamat datang di tema <b>Indeks Data Geospasial Dasar (DG Dasar)</b>. Panduan ini akan menjelaskan komponen dan filter yang aktif pada tema ini.'
                    : 'Selamat datang di tema <b>Indeks Peta Rupabumi Indonesia (RBI)</b>. Panduan ini akan menjelaskan komponen dan filter yang aktif pada tema ini.',
                side: "center", align: 'center'
            }
        },
        {
            element: '#header-nav-tabs',
            popover: {
                title: 'Pilihan Tema Dashboard',
                description: 'Gunakan tab ini kapan saja untuk beralih antara tema <b>Peta RBI</b> dan tema <b>DG Dasar (Foto Udara, LiDAR, DTM/DSM, Citra Satelit)</b> secara instan.',
                side: "bottom", align: 'start'
            }
        },
        {
            element: '#main-filter-panel',
            popover: {
                title: isDg ? 'Panel Filter Indeks DG Dasar' : 'Panel Filter Indeks Peta RBI',
                description: 'Pusat kendali filter data. Dilengkapi sistem <b>Smart Caching Lokal (IndexedDB)</b> untuk pembukaan instan tanpa perlu unduh ulang ke server.',
                side: "right", align: 'start'
            }
        }
    ];

    if (!isDg) {
        // LANGKAH-LANGKAH KHUSUS TEMA INDEKS PETA RBI
        steps.push({
            element: '#group-filter-layer',
            popover: {
                title: 'Layer Indeks RBI',
                description: 'Pilih antara layer <b>Indeks RBI</b> (data terkini bebas tumpang tindih) atau layer <b>Indeks RBI (Riwayat)</b> (mencakup seluruh riwayat historis).',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-status',
            popover: {
                title: 'Status Kemutakhiran Data',
                description: 'Aktifkan sakelar ini untuk menyaring dan langsung membatasi pilihan skala, tahun, serta metode pembuatan pada data termutakhir (< 5 tahun).',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-skala',
            popover: {
                title: 'Filter Skala Peta',
                description: 'Pilih skala peta yang diinginkan. Anda dapat mengeklik baris skala atau memanfaatkan tombol <b>Pilih Semua</b> / <b>Kosongkan</b>.',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-tahun',
            popover: {
                title: 'Filter Tahun Pembuatan',
                description: 'Pilih tahun pembuatan peta. Mendukung tahun tunggal maupun pemilihan banyak tahun sekaligus.',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-metode',
            popover: {
                title: 'Metode Pembuatan',
                description: 'Menyaring indeks peta berdasarkan metode pembuatannya (seperti Digitasi, Seamless, Stereokompilasi). Terintegrasi otomatis dengan sakelar data termutakhir.',
                side: "right", align: 'start'
            }
        });
    } else {
        // LANGKAH-LANGKAH KHUSUS TEMA INDEKS DG DASAR
        steps.push({
            element: '#group-filter-status',
            popover: {
                title: 'Status Kemutakhiran Akuisisi',
                description: 'Aktifkan sakelar ini untuk hanya menampilkan data akuisisi dalam 5 tahun terakhir.',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-skala',
            popover: {
                title: 'Filter Skala Acuan DG',
                description: 'Pilih skala acuan pekerjaan DG Dasar (misal 1:1.000, 1:5.000, 1:10.000, 1:25.000, atau 1:50.000).',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-tahun',
            popover: {
                title: 'Filter Tahun Akuisisi Sensor',
                description: 'Pilih tahun akuisisi data DG Dasar. Mendukung tahun tunggal maupun rentang tahun akuisisi secara cerdas.',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-jenis-dg',
            popover: {
                title: 'Filter Jenis DG (Sensor)',
                description: 'Menyaring indeks berdasarkan jenis produk: Foto Udara, LiDAR, DTM, DSM, atau Citra Satelit Resolusi Tinggi.',
                side: "right", align: 'start'
            }
        });
        steps.push({
            element: '#group-filter-resolusi',
            popover: {
                title: 'Filter Resolusi Spasial',
                description: 'Menyaring indeks berdasarkan kerapatan resolusi spasial data (misal 0.08m, 0.15m, 0.2m, 0.5m, dsb).',
                side: "right", align: 'start'
            }
        });
    }

    // LANGKAH-LANGKAH TOOLBAR & FITUR UMUM
    steps.push(
        {
            element: '#group-btn-apply',
            popover: {
                title: 'Tampilkan Indeks Peta',
                description: 'Setelah menentukan kriteria filter (skala, tahun, atau wilayah), klik tombol ini untuk memuat dan menampilkan grid data pada peta.',
                side: "right", align: 'start'
            }
        },
        {
            element: '#group-btn-reset',
            popover: {
                title: 'Reset Semua Filter',
                description: 'Klik tombol ini untuk mengembalikan seluruh filter ke kondisi awal secara instan.',
                side: "right", align: 'start'
            }
        },
        {
            element: '#group-stats-box',
            popover: {
                title: 'Akumulasi Luas Wilayah',
                description: 'Menampilkan kalkulasi otomatis total luas daratan (km²) dari data indeks yang sedang aktif terfilter di layar.',
                side: "right", align: 'start'
            }
        },
        {
            element: '#tab-btn-filter-style',
            popover: {
                title: 'Tab Upload AOI',
                description: 'Gunakan tab ini untuk mengunggah batas wilayah studi mandiri Anda (.zip Shapefile, .geojson, atau .kml).',
                side: "right", align: 'start'
            }
        },
        {
            element: '#group-upload-aoi',
            popover: {
                title: 'Upload AOI Mandiri',
                description: 'Unggah file AOI Anda (format <b>.shp.zip</b>, <b>.kml</b>, atau <b>.geojson</b>) untuk analisis tumpang tindih dan ketersediaan data secara otomatis. Pastikan file AOI menggunakan sistem proyeksi <b>Web Mercator (EPSG:3857)</b> atau <b>WGS84 (EPSG:4326)</b>.',
                side: "right", align: 'start'
            }
        },
        {
            element: '#legend-styling-section',
            popover: {
                title: isDg ? 'Legenda & Gaya Simbologi DG' : 'Legenda & Gaya Peta',
                description: isDg
                    ? 'Pengaturan <b>Mode Pewarnaan Poligon</b> (berdasarkan jenis sensor, resolusi, skala, tahun, status) serta <b>Transparansi Layer</b> kini berpusat di panel Legenda ini.'
                    : 'Pengaturan <b>Mode Pewarnaan Poligon</b> (berdasarkan skala, tahun, metode, status kemutakhiran) serta <b>Transparansi Layer</b> kini berpusat di panel Legenda ini.',
                side: "left", align: 'end'
            }
        },
        {
            element: '#btn-toggle-basemap',
            popover: {
                title: 'Pilihan Peta Dasar (Basemap)',
                description: 'Ganti tampilan peta dasar antara <b>Esri Light Gray Canvas</b>, <b>Citra Satelit Resolusi Tinggi</b>, dan <b>OpenStreetMap</b>.',
                side: "left", align: 'start'
            }
        },
        {
            element: '#btn-toggle-search',
            popover: {
                title: 'Pencarian Wilayah (Geocoder)',
                description: 'Cari provinsi, kota, kabupaten, atau kecamatan untuk menyaring grid dan seluruh panel kaskade secara otomatis.',
                side: "left", align: 'start'
            }
        },
        {
            element: '#btn-zoom-extent',
            popover: {
                title: 'Zoom ke Extent Data',
                description: 'Klik 1x untuk langsung memposisikan extent peta agar mencakup seluruh data yang sedang aktif terfilter di layar.',
                side: "left", align: 'start'
            }
        },
        {
            element: '#btn-zoom-box',
            popover: {
                title: 'Box Zoom Tool (Area Pembesar)',
                description: 'Aktifkan tool ini, lalu <b>klik dan drag kotak</b> di atas peta untuk memperbesar wilayah spesifik.',
                side: "left", align: 'start'
            }
        },
        {
            element: '#open-info-btn',
            popover: {
                title: 'Tabel Rekapitulasi & Statistik',
                description: 'Buka modal statistik lengkap untuk melihat rincian ketersediaan data nasional per skala dan per jenis produk.',
                side: "left", align: 'start'
            }
        },
        {
            element: '#open-download-btn',
            popover: {
                title: 'Unduh Data Terfilter (GeoJSON)',
                description: 'Ekspor data spasial hasil filter Anda ke dalam format standar GeoJSON untuk digunakan di GIS desktop.',
                side: "left", align: 'start'
            }
        },
        {
            element: '#timeline-control',
            popover: {
                title: 'Garis Waktu Riwayat (Timeline Slider)',
                description: 'Putar riwayat data tahun ke tahun atau geser *slider* untuk melihat perkembangan data secara dinamis. *(Aktif otomatis saat skala dipilih)*.',
                side: "top", align: 'center'
            },
            onHighlightStarted: () => {
                const el = document.getElementById('timeline-control');
                if (el) el.style.display = 'flex';
            },
            onDeselected: () => {
                if (selectedScales.length === 0) {
                    document.getElementById('timeline-control').style.display = 'none';
                }
            }
        },
        {
            element: '#main-bottom-panel',
            popover: {
                title: 'Daftar Paket Pekerjaan',
                description: 'Menampilkan rincian paket pekerjaan, sumber data, dan metode. Anda dapat mengeklik baris pekerjaan untuk memfilter peta secara spesifik.',
                side: "top", align: 'center'
            }
        }
    );

    return steps;
}

function startInteractiveTour() {
    const steps = getDriverStepsForCurrentTheme();
    const driverObj = window.driver.js.driver({
        showProgress: true,
        animate: true,
        nextBtnText: 'Lanjut ›',
        prevBtnText: '‹ Kembali',
        doneBtnText: 'Selesai',
        allowClose: true,
        onHighlightStarted: (element) => {
            if (element) {
                const filterPanel = document.getElementById('main-filter-panel');
                if (filterPanel && filterPanel.contains(element)) {
                    // Expand filter panel jika sedang diciutkan
                    const expandBtn = document.getElementById('btn-expand-filter-panel');
                    if (filterPanel.classList.contains('collapsed')) {
                        filterPanel.classList.remove('collapsed');
                        if (expandBtn) expandBtn.style.display = 'none';
                    }

                    // Alihkan tab otomatis sesuai konten elemen yang disorot
                    const styleTabContent = document.getElementById('panel-tab-content-style');
                    if (element.id === 'tab-btn-filter-style' || (styleTabContent && styleTabContent.contains(element))) {
                        switchFilterPanelTab('aoi');
                    } else {
                        switchFilterPanelTab('data');
                    }

                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }

                // Jika elemen berada di dalam #map-legend, pastikan legenda dibuka dan terlihat
                const mapLegend = document.getElementById('map-legend');
                if (mapLegend && mapLegend.contains(element)) {
                    mapLegend.style.display = 'block';
                    mapLegend.classList.remove('collapsed');
                    element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }
        },
        steps: steps
    });
    driverObj.drive();
}

const btnStartTour = document.getElementById('btn-start-tour');
if (btnStartTour) btnStartTour.addEventListener('click', startInteractiveTour);

function checkAutoStartDriverTour() {
    // Panduan pengguna dapat dibuka kapan saja melalui tombol 'Panduan Pengguna' di header
}
