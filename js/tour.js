/**
 * js/tour.js
 * Panduan Interaktif Pengguna (Driver.js) untuk Tema RBI & DG Dasar
 */

// IMPLEMENTASI DRIVER.JS PANDUAN INTERAKTIF RINGKAS & DINAMIS (MENYESUAIKAN TEMA RBI vs DG DASAR)
function getDriverStepsForCurrentTheme() {
    const isDg = (currentDashboardTheme === 'dg');

    const steps = [
        {
            popover: {
                title: 'Selamat Datang di Dashboard Indeks Peta RBI BIG',
                description: isDg
                    ? 'Panduan singkat ini akan memandu Anda menjelajahi tema <b>Indeks Data Geospasial Dasar (DG Dasar)</b>.<div class="driver-tour-tip"><b>Alur cepat:</b> 1) Pilih kriteria filter → 2) Klik <b>Tampilkan / Perbarui Tampilan Peta</b> → 3) Eksplorasi, analisis AOI, atau unduh data.</div>'
                    : 'Panduan singkat ini akan memandu Anda menjelajahi tema <b>Indeks Peta Rupabumi Indonesia (RBI)</b>.<div class="driver-tour-tip"><b>Alur cepat:</b> 1) Pilih kriteria filter → 2) Klik <b>Tampilkan / Perbarui Tampilan Peta</b> → 3) Eksplorasi, analisis AOI, atau unduh data.</div>',
                side: 'center',
                align: 'center'
            }
        },
        {
            element: '#header-nav-tabs',
            popover: {
                title: 'Pilihan Tema Dashboard',
                description: 'Beralih kapan saja antara tema <b>Indeks Peta RBI</b> dan <b>Indeks DG Dasar</b> (Foto Udara, LiDAR, DTM/DSM, Citra Satelit).',
                side: 'bottom',
                align: 'start'
            }
        },
        {
            element: isDg ? '#group-filter-status' : '#tour-group-layer-status',
            popover: {
                title: isDg ? 'Status Kemutakhiran Akuisisi' : 'Layer Indeks & Status Termutakhir',
                description: isDg
                    ? 'Aktifkan sakelar <b>Hanya Data Termutakhir (&lt; 5 Thn)</b> untuk menyaring data akuisisi 5 tahun terakhir secara cepat.'
                    : 'Pilih layer <b>Indeks RBI</b> (termutakhir bebas tumpang tindih) atau <b>Indeks RBI (Riwayat)</b>, lalu aktifkan sakelar <b>Hanya Data Termutakhir (&lt; 5 Thn)</b> bila ingin membatasi otomatis ke data 5 tahun terakhir.',
                side: 'right',
                align: 'start'
            }
        },
        {
            element: '#tour-group-cascading-filters',
            popover: {
                title: isDg ? 'Cascading Filter Skala, Tahun & Sensor DG' : 'Cascading Filter Skala, Tahun & Metode',
                description: isDg
                    ? 'Tentukan <b>Skala Acuan</b>, <b>Tahun Akuisisi</b>, <b>Jenis DG</b>, dan <b>Resolusi Spasial</b>. Daftar pilihan turunan otomatis menyesuaikan kriteria yang Anda pilih.<div class="driver-tour-tip"><b>Tips interaksi:</b> Klik <b>teks</b> untuk pilih cepat 1 item (dropdown langsung tutup), atau centang <b>kotak ☐</b> untuk memilih banyak item sekaligus.</div>'
                    : 'Tentukan <b>Skala Peta</b>, <b>Tahun Pembuatan</b>, dan <b>Metode</b>. Daftar opsi tahun dan metode otomatis menyaring secara bertingkat sesuai pilihan Anda.<div class="driver-tour-tip"><b>Tips interaksi:</b> Klik <b>teks</b> untuk pilih cepat 1 item (dropdown langsung tutup), atau centang <b>kotak ☐</b> untuk memilih banyak item sekaligus.</div>',
                side: 'right',
                align: 'start'
            }
        },
        {
            element: '#tour-group-action-bar',
            popover: {
                title: 'Tampilkan / Perbarui Peta & Reset',
                description: 'Peta tidak langsung me-render berat di setiap klik filter. Setelah kriteria selesai dipilih, klik <b>Tampilkan / Perbarui Tampilan Peta</b> untuk memuat data (didukung <b>Smart Cache lokal</b>), atau klik ikon <b>Reset</b> di sampingnya untuk mengosongkan filter.',
                side: 'right',
                align: 'start'
            }
        },
        {
            element: '#group-upload-aoi',
            popover: {
                title: 'Upload & Analisis Spasial AOI',
                description: 'Unggah batas wilayah studi mandiri Anda dalam format <b>.shp.zip</b>, <b>.geojson</b>, atau <b>.kml</b> (EPSG:4326 atau EPSG:3857) untuk memeriksa ketersediaan peta dan mengekspor indeks khusus di dalam area AOI.',
                side: 'right',
                align: 'start'
            }
        },
        {
            element: '#legend-styling-section',
            popover: {
                title: isDg ? 'Legenda & Gaya Simbologi DG' : 'Legenda & Gaya Peta',
                description: 'Atur <b>Mode Pewarnaan</b> (default: <b>Skala Peta</b>), <b>Transparansi Layer</b>, dan lihat jumlah lembar per kelas. Saat beberapa skala bertumpuk, <b>skala lebih besar selalu tampil di atas skala lebih kecil</b>.<div class="driver-tour-tip">Klik salah satu item warna pada legenda untuk langsung <i>zoom</i> ke sebarannya.</div>',
                side: 'left',
                align: 'end'
            }
        },
        {
            element: '#btn-toggle-basemap',
            popover: {
                title: 'Pilihan Peta Dasar (Basemap)',
                description: 'Pilih dari <b>8 peta dasar resmi bebas blokir</b>, termasuk <b>Peta Dasar RBI (BIG)</b>, Esri Light Gray, Esri Streets, Citra Satelit Hybrid, Topografi, hingga Mode Gelap.',
                side: 'left',
                align: 'start'
            }
        },
        {
            element: '#btn-toggle-search',
            popover: {
                title: 'Pencarian Wilayah, Koordinat & NLP',
                description: 'Cari <b>38 provinsi/kabupaten/kecamatan</b>, ketik <b>koordinat (lat, lon)</b>, atau cari <b>Nomor Lembar Peta (NLP)</b> langsung dari kotak pencarian ini.',
                side: 'left',
                align: 'start'
            }
        },
        {
            element: '#btn-toggle-timeline',
            popover: {
                title: 'Jalur Waktu (Timeline Slider)',
                description: 'Klik ikon jam ini untuk menampilkan atau menyembunyikan <b>Jalur Waktu</b> di bagian bawah peta agar Anda dapat memutar riwayat tahun pembuatan peta secara dinamis.',
                side: 'left',
                align: 'start'
            }
        },
        {
            element: '#open-info-btn',
            popover: {
                title: 'Tabel Rekapitulasi Nasional',
                description: 'Buka ringkasan statistik cakupan luas daratan dan persentase ketersediaan nasional per skala. Tabel dapat disalin ke <i>clipboard</i> atau diekspor ke <b>CSV</b>.',
                side: 'left',
                align: 'start'
            }
        },
        {
            element: '#open-download-btn',
            popover: {
                title: 'Unduh Indeks Terfilter (SHP & GeoJSON)',
                description: 'Ekspor seluruh grid indeks hasil filter aktif maupun hasil potongan AOI ke format <b>Shapefile (.zip)</b> atau <b>GeoJSON</b> untuk diolah lebih lanjut di QGIS/ArcGIS.',
                side: 'left',
                align: 'start'
            }
        },
        {
            element: '#tour-group-map-nav',
            popover: {
                title: 'Navigasi Peta (Zoom Extent & Box Zoom)',
                description: 'Gunakan kelompok tombol ini untuk <b>Zoom ke Extent Data</b>, <b>Box Zoom</b> (klik &amp; tarik kotak area), serta <b>Perbesar / Perkecil</b> peta.',
                side: 'left',
                align: 'center'
            }
        },
        {
            element: '#main-bottom-panel',
            popover: {
                title: 'Daftar Paket Pekerjaan',
                description: 'Perluas panel bawah ini untuk menelusuri rincian paket pekerjaan, sumber data, dan metode, serta mengeklik baris pekerjaan untuk memfilter peta secara spesifik.',
                side: 'top',
                align: 'center'
            }
        }
    ];

    return steps;
}

function startInteractiveTour() {
    if (!window.driver || !window.driver.js || !window.driver.js.driver) {
        if (typeof showToast === 'function') {
            showToast('Pustaka panduan interaktif sedang dimuat atau tidak tersedia. Pastikan koneksi internet aktif.');
        }
        return;
    }

    // Tutup popover/dropdown yang mungkin sedang terbuka agar tidak bertabrakan dengan spotlight
    if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
    if (typeof basemapPopover !== 'undefined' && basemapPopover) basemapPopover.classList.remove('show');
    if (typeof btnToggleBasemap !== 'undefined' && btnToggleBasemap) btnToggleBasemap.classList.remove('active');
    if (typeof geocoderPopover !== 'undefined' && geocoderPopover) geocoderPopover.classList.remove('show');
    if (typeof btnToggleSearch !== 'undefined' && btnToggleSearch) btnToggleSearch.classList.remove('active');

    // Simpan snapshot state UI sebelum tur dimulai agar bisa dipulihkan rapi saat tur selesai/ditutup
    const filterPanel = document.getElementById('main-filter-panel');
    const expandBtn = document.getElementById('btn-expand-filter-panel');
    const styleTabBtn = document.getElementById('tab-btn-filter-style');
    const mapLegendEl = document.getElementById('map-legend');

    const prevState = {
        filterCollapsed: filterPanel ? filterPanel.classList.contains('collapsed') : false,
        aoiTabActive: styleTabBtn ? styleTabBtn.classList.contains('active') : false,
        legendCollapsed: mapLegendEl ? mapLegendEl.classList.contains('collapsed') : true,
        legendDisplay: mapLegendEl ? mapLegendEl.style.display : ''
    };

    const steps = getDriverStepsForCurrentTheme();
    let driverObj = null;

    driverObj = window.driver.js.driver({
        showProgress: true,
        progressText: 'Langkah {{current}} dari {{total}}',
        animate: true,
        nextBtnText: 'Lanjut ›',
        prevBtnText: '‹ Kembali',
        doneBtnText: 'Selesai ✓',
        allowClose: true,
        onHighlightStarted: (element) => {
            if (!element) return;

            let layoutChanged = false;
            if (filterPanel && filterPanel.contains(element)) {
                if (filterPanel.classList.contains('collapsed')) {
                    filterPanel.classList.remove('collapsed');
                    if (expandBtn) expandBtn.style.display = 'none';
                    layoutChanged = true;
                }

                const styleTabContent = document.getElementById('panel-tab-content-style');
                if (element.id === 'tab-btn-filter-style' || (styleTabContent && styleTabContent.contains(element))) {
                    switchFilterPanelTab('aoi');
                } else {
                    switchFilterPanelTab('data');
                }
                layoutChanged = true;
                element.scrollIntoView({ behavior: 'auto', block: 'center' });
            }

            if (mapLegendEl && mapLegendEl.contains(element)) {
                mapLegendEl.style.display = 'block';
                mapLegendEl.classList.remove('collapsed');
                layoutChanged = true;
                element.scrollIntoView({ behavior: 'auto', block: 'nearest' });
            }

            // Segarkan posisi spotlight setelah perubahan layout/tab selesai dirender
            if (layoutChanged) {
                requestAnimationFrame(() => {
                    if (driverObj && typeof driverObj.refresh === 'function' && driverObj.isActive()) {
                        driverObj.refresh();
                    }
                });
            }
        },
        onDestroyed: () => {
            // Pulihkan state panel & legenda persis seperti sebelum tur dimulai
            switchFilterPanelTab(prevState.aoiTabActive ? 'aoi' : 'data');
            if (filterPanel) {
                if (prevState.filterCollapsed) {
                    filterPanel.classList.add('collapsed');
                    if (expandBtn) expandBtn.style.display = 'flex';
                } else {
                    filterPanel.classList.remove('collapsed');
                    if (expandBtn) expandBtn.style.display = 'none';
                }
            }
            if (mapLegendEl) {
                mapLegendEl.style.display = prevState.legendDisplay;
                mapLegendEl.classList.toggle('collapsed', prevState.legendCollapsed);
            }
            if (typeof syncTimelineVisibility === 'function') {
                syncTimelineVisibility();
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
