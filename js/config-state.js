/**
 * js/config-state.js
 * Konfigurasi Endpoint GeoServices BIG, Palet Warna, State Tema (RBI vs DG Dasar)
 */

const serviceUrls = {
    termutakhir: 'https://geoservices.big.go.id/rbi/rest/services/INDEKS/indeks_rbi_tersedia_termutakhir/MapServer/0',
    lengkap: 'https://geoservices.big.go.id/rbi/rest/services/INDEKS/indeks_rbi_tersedia/MapServer/0',
    dg_termutakhir: 'https://geoservices.big.go.id/rbi/rest/services/INDEKS/indeks_dg_tersedia_termutakhir/MapServer/0'
};

let currentDashboardTheme = 'rbi'; // 'rbi' atau 'dg'
let isDataLoadedAndActive = false; // State Gatekeeper: true hanya jika user telah klik "Tampilkan Indeks Peta"
let isGisStreamingActive = false; // Status aktivitas streaming data dari server BIG
let expectedStreamTotalCount = 0; // Total record yang diharapkan dari query server
let cachedData = { termutakhir: null, lengkap: null, dg_termutakhir: null };
let originalFeatures = [];
let currentLoadedMode = null; // Melacak mode layer yang saat ini terpasang di originalFeatures ('termutakhir' | 'lengkap' | 'dg_termutakhir')
let geojsonLayer = null;
let keySkala = 'skala_peta', keyThnBuat = 'thn_buat', keyLuas = 'luas', keyNamaPek = 'nama_pek', keyMetode = 'metode', keySbrData = 'sbr_data';
let keyJenisDg = 'jenis_dg', keyResolusi = 'resolusi_spasial', keyAkurasi = 'akurasi', keyStatusMutakhir = 'status_mutakhir';

let selectedJobFilter = null, selectedYears = [], selectedScales = [], selectedMethods = [], isDefaultScaleLoaded = false, isAllScalesSelected = false, isAllYearsSelected = false, isAllMethodsSelected = false;
let activeSpatialScales = null; // Menyimpan skala yang tersedia dalam cakupan wilayah spasial aktif
let hasDismissedInitialHint = false; // Notifikasi belum dimuat hanya muncul saat pertama kali akses landing page

function dismissInitialMapHint() {
    hasDismissedInitialHint = true;
    try { sessionStorage.setItem('rbi_initial_hint_dismissed', '1'); } catch (e) { }
    const hint = document.getElementById('map-placeholder-hint');
    if (hint) hint.classList.add('hidden');
}

const btnCloseMapHint = document.getElementById('btn-close-map-hint');
if (btnCloseMapHint) {
    btnCloseMapHint.addEventListener('click', function (e) {
        e.stopPropagation();
        dismissInitialMapHint();
    });
}

// KONFIGURASI WARNA & SKALA STANDAR INDEKS RBI
const RBI_SCALE_CONFIG = {
    1000:    { fill: '#b71c1c', color: '#7f0000', label: '1:1.000', numScale: 1000 },
    5000:    { fill: '#d32f2f', color: '#b71c1c', label: '1:5.000', numScale: 5000 },
    10000:   { fill: '#ab47bc', color: '#8e24aa', label: '1:10.000', numScale: 10000 },
    25000:   { fill: '#ff9800', color: '#f57c00', label: '1:25.000', numScale: 25000 },
    50000:   { fill: '#43a047', color: '#2e7d32', label: '1:50.000', numScale: 50000 },
    100000:  { fill: '#00897b', color: '#004d40', label: '1:100.000', numScale: 100000 },
    250000:  { fill: '#00acc1', color: '#00838f', label: '1:250.000', numScale: 250000 },
    500000:  { fill: '#1e88e5', color: '#1565c0', label: '1:500.000', numScale: 500000 },
    1000000: { fill: '#3949ab', color: '#283593', label: '1:1.000.000', numScale: 1000000 }
};

function getRbiScaleColorConfig(scaleVal) {
    const num = (typeof scaleVal === 'number') ? scaleVal : getNumericScale(scaleVal);
    if (num <= 0) return { fill: '#78909c', color: '#546e7a', label: 'Lainnya', numScale: 0 };
    if (RBI_SCALE_CONFIG[num]) return RBI_SCALE_CONFIG[num];
    // Jika nilai skala tidak persis dalam preset, gunakan skema warna bertingkat dengan label akurat
    let baseConfig;
    if (num <= 1000) baseConfig = RBI_SCALE_CONFIG[1000];
    else if (num <= 5000) baseConfig = RBI_SCALE_CONFIG[5000];
    else if (num <= 10000) baseConfig = RBI_SCALE_CONFIG[10000];
    else if (num <= 25000) baseConfig = RBI_SCALE_CONFIG[25000];
    else if (num <= 50000) baseConfig = RBI_SCALE_CONFIG[50000];
    else if (num <= 100000) baseConfig = RBI_SCALE_CONFIG[100000];
    else if (num <= 250000) baseConfig = RBI_SCALE_CONFIG[250000];
    else if (num <= 500000) baseConfig = RBI_SCALE_CONFIG[500000];
    else baseConfig = RBI_SCALE_CONFIG[1000000];

    return {
        fill: baseConfig.fill,
        color: baseConfig.color,
        label: `1:${num.toLocaleString('id-ID')}`,
        numScale: num
    };
}

// KONFIGURASI WARNA METODE PEMBUATAN INDEKS RBI
const RBI_METHOD_COLOR_CONFIG = {
    'Digitasi':                                                                      { fill: '#1e88e5', color: '#1565c0' }, // Biru
    'Stereokompilasi':                                                               { fill: '#8e24aa', color: '#6a1b9a' }, // Ungu
    'Digitasi + Stereokompilasi':                                                    { fill: '#fb8c00', color: '#e65100' }, // Oranye
    'Digitasi dan Seamless':                                                         { fill: '#00acc1', color: '#00838f' }, // Cyan
    'Seamless':                                                                      { fill: '#00897b', color: '#004d40' }, // Teal
    'Stereoplotting':                                                                { fill: '#fbc02d', color: '#f57f17' }, // Amber
    'Generalisasi':                                                                  { fill: '#43a047', color: '#2e7d32' }, // Hijau
    'Survei Toponim, Penyelarasan dan Konversi Skema Data':                          { fill: '#d81b60', color: '#ad1457' }, // Pink
    'Pembentukan DTM, Orthorektifikasi, Stereokompilasi, dan Survei Kelengkapan Lapangan': { fill: '#6d4c41', color: '#4e342e' }  // Cokelat
};

const RBI_METHOD_FALLBACK_PALETTE = [
    { fill: '#3949ab', color: '#283593' }, // Indigo
    { fill: '#e53935', color: '#c62828' }, // Merah
    { fill: '#00897b', color: '#004d40' }, // Teal
    { fill: '#7cb342', color: '#558b2f' }, // Light Green
    { fill: '#8e24aa', color: '#6a1b9a' }, // Ungu
    { fill: '#f4511e', color: '#d84315' }  // Deep Orange
];

function getRbiMethodColor(metodeName) {
    const trimmed = (metodeName ?? '').toString().trim();
    if (!trimmed || trimmed === '-' || trimmed === 'null' || trimmed === 'undefined') {
        return { fill: '#78909c', color: '#455a64' }; // Abu-abu Netral
    }
    if (RBI_METHOD_COLOR_CONFIG[trimmed]) {
        return RBI_METHOD_COLOR_CONFIG[trimmed];
    }
    let hash = 0;
    for (let i = 0; i < trimmed.length; i++) {
        hash = (hash << 5) - hash + trimmed.charCodeAt(i);
        hash |= 0;
    }
    const idx = Math.abs(hash) % RBI_METHOD_FALLBACK_PALETTE.length;
    return RBI_METHOD_FALLBACK_PALETTE[idx];
}

let timelineYearsPool = [], activeTimelineYear = null;
let isPlaying = false, animationTimeout = null, preFilteredTimelineData = {};
let debounceMapTimeout = null;
const LUAS_INDONESIA_KONSTAN = 1890179.12;
const TAHUN_SEKARANG = new Date().getFullYear();

// NAVIGASI SWITCHER TEMA (TAB HEADER)
const tabBtnRbi = document.getElementById('tab-btn-rbi');
const tabBtnDg = document.getElementById('tab-btn-dg');

function switchDashboardTheme(newTheme) {
    if (newTheme === 'dg') {
        openModal('dg-under-development-modal');
        return;
    }
    if (currentDashboardTheme === newTheme && originalFeatures.length > 0) return;
    currentDashboardTheme = newTheme;

    // Reset filter & seleksi ke kondisi awal
    selectedJobFilter = null;
    selectedYears = [];
    isAllYearsSelected = false;
    selectedScales = [];
    activeTimelineYear = null;
    stopTimelineAnimation();
    currentMountedLayers.clear();
    if (geojsonLayer) geojsonLayer.clearLayers();
    isDataLoadedAndActive = false;

    if (newTheme === 'rbi') {
        tabBtnRbi.classList.add('active');
        tabBtnDg.classList.remove('active');
        document.getElementById('main-dashboard-title').innerText = "Dashboard Indeks Ketersediaan Peta RBI";
        const pTitle = document.getElementById('panel-filter-title');
        if (pTitle) {
            const span = pTitle.querySelector('span');
            if (span) span.innerText = "Filter Indeks Peta RBI";
            else pTitle.innerText = "Filter Indeks Peta RBI";
        }
        document.getElementById('group-filter-layer').style.display = 'block';
        document.getElementById('group-filter-metode').style.display = 'block';
        document.getElementById('group-filter-jenis-dg').style.display = 'none';
        document.getElementById('group-filter-resolusi').style.display = 'none';
        const lblThnRbi = document.getElementById('label-text-filter-tahun');
        if (lblThnRbi) lblThnRbi.textContent = "Tahun Pembuatan";
        const subRbi = document.getElementById('mutakhir-subtext-desc');
        if (subRbi) subRbi.textContent = "Saring skala & tahun 5 tahun terakhir";
        document.getElementById('job-search-input').placeholder = "Cari paket pekerjaan, sumber data, atau metode...";

        selectModeWarna.innerHTML = `
            <option value="default" selected>Default (Biru Seragam)</option>
            <option value="skala">Skala Peta (Hierarki Visual)</option>
            <option value="tahun">Tahun Pembuatan (Gradasi Waktu)</option>
            <option value="metode">Metode Pembuatan</option>
            <option value="mutakhir">Status Kemutakhiran (Biner)</option>
        `;
        if (legendModeWarnaSelect) legendModeWarnaSelect.innerHTML = selectModeWarna.innerHTML;
    } else {
        tabBtnDg.classList.add('active');
        tabBtnRbi.classList.remove('active');
        document.getElementById('main-dashboard-title').innerText = "Dashboard Indeks Ketersediaan Data Geospasial Dasar";
        const pTitle = document.getElementById('panel-filter-title');
        if (pTitle) {
            const span = pTitle.querySelector('span');
            if (span) span.innerText = "Filter Indeks DG Dasar";
            else pTitle.innerText = "Filter Indeks DG Dasar";
        }
        document.getElementById('group-filter-layer').style.display = 'none';
        document.getElementById('group-filter-metode').style.display = 'none';
        document.getElementById('group-filter-jenis-dg').style.display = 'block';
        document.getElementById('group-filter-resolusi').style.display = 'block';
        const lblThnDg = document.getElementById('label-text-filter-tahun');
        if (lblThnDg) lblThnDg.textContent = "Tahun Akuisisi";
        const subDg = document.getElementById('mutakhir-subtext-desc');
        if (subDg) subDg.textContent = "Saring akuisisi sensor 5 tahun terakhir";
        document.getElementById('job-search-input').placeholder = "Cari nama paket pekerjaan, jenis DG, resolusi...";

        selectModeWarna.innerHTML = `
            <option value="default" selected>Default (Cyan Seragam)</option>
            <option value="jenis_dg">Jenis DG (Kategori Sensor)</option>
            <option value="resolusi">Resolusi Spasial (Gradasi Kerapatan)</option>
            <option value="skala">Skala Peta (Hierarki Visual)</option>
            <option value="tahun">Tahun Akuisisi (Gradasi Waktu)</option>
            <option value="mutakhir">Status Kemutakhiran (Biner)</option>
        `;
        if (legendModeWarnaSelect) legendModeWarnaSelect.innerHTML = selectModeWarna.innerHTML;
    }

    // Tampilkan placeholder panduan & reset opsi filter standar
    populateStandardScaleOptions(newTheme);
    populateStandardYearOptions();
    if (newTheme === 'rbi') {
        populateStandardMethodOptions();
        updateMethodDropdownLabel();
    }
    resetApplyButtonState();

    const hint = document.getElementById('map-placeholder-hint');
    if (hint) {
        if (!hasDismissedInitialHint) {
            hint.classList.remove('hidden');
            const titleText = document.getElementById('hint-title-text');
            const descText = document.getElementById('hint-desc-text');
            if (newTheme === 'rbi') {
                if (titleText) titleText.innerText = "Indeks Peta RBI Belum Dimuat";
                if (descText) descText.innerHTML = "Silakan tentukan kriteria filter (Skala, Wilayah, atau Tahun) pada panel di sebelah kiri, lalu klik tombol <b>Tampilkan Indeks Peta</b>.";
            } else {
                if (titleText) titleText.innerText = "Indeks DG Dasar Belum Dimuat";
                if (descText) descText.innerHTML = "Silakan tentukan jenis DG, skala acuan, atau tahun akuisisi, lalu klik tombol <b>Tampilkan Indeks Peta</b>.";
            }
        } else {
            hint.classList.add('hidden');
        }
    }

    const luasEl = document.getElementById('total-luas');
    if (luasEl) luasEl.innerText = "- km²";
    const statusEl = document.getElementById('status-loading');
    if (statusEl) statusEl.innerText = "Filter siap ditentukan.";
    const jobList = document.getElementById('job-list-container');
    if (jobList) jobList.innerHTML = '<li style="padding: 12px; color: #888; font-style: italic;">Belum ada data ditampilkan. Silakan tentukan filter dan klik "Tampilkan Indeks Peta".</li>';
    const listCounter = document.getElementById('list-counter');
    if (listCounter) listCounter.innerText = "Daftar Paket Pekerjaan (0)";
    updateLegend();
    timelineControl.style.display = 'none';
    updateActiveFilterBadgeCount();
}

tabBtnRbi.addEventListener('click', () => switchDashboardTheme('rbi'));
tabBtnDg.addEventListener('click', () => {
    openModal('dg-under-development-modal');
});

selectModeLayer.addEventListener('change', function () {
    const newMode = this.value;
    if (typeof fetchLiveFilterCatalog === 'function') {
        fetchLiveFilterCatalog(newMode).then(() => {
            populateStandardScaleOptions();
            populateStandardYearOptions();
            populateStandardMethodOptions();
        }).catch(() => { });
    }
    if (cachedData[newMode] && cachedData[newMode].length > 0 && (typeof isFullDatasetLoaded === 'undefined' || isFullDatasetLoaded[newMode])) {
        originalFeatures = cachedData[newMode];
        currentLoadedMode = newMode;
    } else if (typeof partialFeaturePools !== 'undefined' && partialFeaturePools[newMode] && partialFeaturePools[newMode].size > 0) {
        originalFeatures = Array.from(partialFeaturePools[newMode].values());
        currentLoadedMode = newMode;
    } else {
        originalFeatures = [];
        currentLoadedMode = null;
    }
    populateStandardScaleOptions();
    populateStandardYearOptions();
    populateStandardMethodOptions();
    markFilterModified();
});

// EVENT LISTENER MODE WARNA DI LEGENDA PETA
if (legendModeWarnaSelect) {
    legendModeWarnaSelect.addEventListener('change', function () {
        if (typeof isManualSymbologyMode !== 'undefined') isManualSymbologyMode = true;
        if (typeof hiddenLegendClasses !== 'undefined') hiddenLegendClasses.clear();
        if (selectModeWarna && selectModeWarna !== this) {
            selectModeWarna.value = this.value;
        }
        updateLayerSymbology();
        updateLegend();
    });
}
if (selectModeWarna && selectModeWarna !== legendModeWarnaSelect) {
    selectModeWarna.addEventListener('change', function () {
        if (legendModeWarnaSelect) {
            legendModeWarnaSelect.value = this.value;
        }
        updateLayerSymbology();
        updateLegend();
    });
}
