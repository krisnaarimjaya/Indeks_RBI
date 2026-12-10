/**
 * js/ui-panels.js
 * Kontrol Modal, Legenda, Dropdown Checkbox, dan Tab Panel Filter
 */

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('show');
}
function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('show');
}

// TUTUP MODAL SAAT KLIK PADA BACKDROP LUAR
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function (e) {
        if (e.target === this) {
            this.classList.remove('show');
        }
    });
});

// TUTUP MODAL DENGAN TOMBOL ESCAPE
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.show').forEach(modal => {
            modal.classList.remove('show');
        });
    }
});

document.getElementById('open-info-btn').addEventListener('click', () => openModal('info-modal'));
document.getElementById('close-info-btn').addEventListener('click', () => closeModal('info-modal'));

const spatialBadge = document.getElementById('spatial-badge');
const spatialBadgeText = document.getElementById('spatial-badge-text');
const btnResetSpatial = document.getElementById('btn-reset-spatial');
const btnViewSpatialSummary = document.getElementById('btn-view-spatial-summary');
const btnClearAllFilters = document.getElementById('btn-clear-all-filters');
const switchMutakhir = document.getElementById('switch-mutakhir');
const selectModeLayer = document.getElementById('filter-mode-layer');
const legendModeWarnaSelect = document.getElementById('legend-mode-warna-select');
const selectModeWarna = document.getElementById('filter-mode-warna') || legendModeWarnaSelect;
const statsTitleLabel = document.getElementById('stats-title-label');

const timelineControl = document.getElementById('timeline-control');
const timelineSlider = document.getElementById('timeline-slider');
const timelineLabel = document.getElementById('timeline-label');
const btnPlayTimeline = document.getElementById('btn-play-timeline');
const scaleCheckboxContainer = document.getElementById('scale-checkboxes-container');
const yearCheckboxContainer = document.getElementById('year-checkboxes-container');
const methodCheckboxContainer = document.getElementById('method-checkboxes-container');
const mapLegend = document.getElementById('map-legend');
const legendContent = document.getElementById('legend-content');
const btnCollapseLegend = document.getElementById('btn-collapse-legend');
const btnCloseLegend = document.getElementById('btn-close-legend');
const sliderPolygonOpacity = document.getElementById('slider-polygon-opacity');
const labelPolygonOpacity = document.getElementById('label-polygon-opacity');
let currentPolygonOpacity = 0.45;

const btnReopenAoiResult = document.getElementById('btn-reopen-aoi-result');
const jobSearchInput = document.getElementById('job-search-input');

// COLLAPSE HANDLER UNTUK KARTU RINGKASAN SPASIAL (FLOATING NON-BLOCKING)
const btnCollapseSpatialCard = document.getElementById('btn-collapse-spatial-card');
const spatialSummaryCard = document.getElementById('spatial-summary-card');
const iconCollapseSpatial = document.getElementById('icon-collapse-spatial');

if (btnCollapseSpatialCard && spatialSummaryCard) {
    btnCollapseSpatialCard.addEventListener('click', function (e) {
        e.stopPropagation();
        spatialSummaryCard.classList.toggle('collapsed');
        if (spatialSummaryCard.classList.contains('collapsed')) {
            if (iconCollapseSpatial) iconCollapseSpatial.innerHTML = '<polyline points="18 15 12 9 6 15"></polyline>';
            btnCollapseSpatialCard.title = "Perluas Panel";
        } else {
            if (iconCollapseSpatial) iconCollapseSpatial.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
            btnCollapseSpatialCard.title = "Kecilkan Panel";
        }
    });
}

if (sliderPolygonOpacity) {
    sliderPolygonOpacity.addEventListener('input', function () {
        const val = parseInt(this.value);
        currentPolygonOpacity = val / 100;
        if (labelPolygonOpacity) labelPolygonOpacity.innerText = val + '%';
        updateLayerSymbology();
    });
}

let isLegendManuallyClosed = false;

function openMapLegend() {
    isLegendManuallyClosed = false;
    if (mapLegend) {
        mapLegend.style.display = 'block';
        mapLegend.classList.remove('collapsed');
        mapLegend.removeAttribute('title');
        const icon = document.getElementById('icon-collapse-legend');
        if (icon) icon.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
        if (btnCollapseLegend) btnCollapseLegend.title = "Kecilkan Legenda dan Gaya Peta";
        if (btnToggleLegend) btnToggleLegend.classList.add('active');
    }
}
window.openMapLegend = openMapLegend;

function minimizeMapLegend() {
    if (mapLegend) {
        mapLegend.classList.add('collapsed');
        mapLegend.title = "Klik untuk memperluas Legenda dan Gaya Peta";
        const icon = document.getElementById('icon-collapse-legend');
        if (icon) icon.innerHTML = '<polyline points="18 15 12 9 6 15"></polyline>';
        if (btnCollapseLegend) btnCollapseLegend.title = "Perluas Legenda dan Gaya Peta";
        if (btnToggleLegend) btnToggleLegend.classList.remove('active');
    }
}
window.minimizeMapLegend = minimizeMapLegend;

if (btnCollapseLegend) {
    btnCollapseLegend.addEventListener('click', function (e) {
        e.stopPropagation();
        if (mapLegend.classList.contains('collapsed')) {
            openMapLegend();
        } else {
            minimizeMapLegend();
        }
    });
}

// Klik di mana saja pada bar legenda saat minimized langsung memperluas panel
if (mapLegend) {
    mapLegend.addEventListener('click', function (e) {
        if (mapLegend.classList.contains('collapsed')) {
            if (e.target.closest('#btn-close-legend')) return;
            e.stopPropagation();
            openMapLegend();
        }
    });
}

const btnToggleLegend = document.getElementById('btn-toggle-legend');

if (btnCloseLegend) {
    btnCloseLegend.addEventListener('click', function (e) {
        e.stopPropagation();
        isLegendManuallyClosed = true;
        mapLegend.style.display = 'none';
        if (btnToggleLegend) btnToggleLegend.classList.remove('active');
    });
}

if (btnToggleLegend) {
    btnToggleLegend.addEventListener('click', function (e) {
        e.stopPropagation();
        if (mapLegend.style.display === 'none') {
            openMapLegend();
            showToast("Panel Legenda & Gaya Peta dibuka.");
        } else if (mapLegend.classList.contains('collapsed')) {
            openMapLegend();
            showToast("Panel Legenda & Gaya Peta diperluas.");
        } else {
            minimizeMapLegend();
            showToast("Panel Legenda & Gaya Peta diminimalkan.");
        }
    });
}

function focusAndOpenLegend() {
    if (mapLegend) {
        openMapLegend();
        mapLegend.classList.remove('highlight-pulse');
        void mapLegend.offsetWidth;
        mapLegend.classList.add('highlight-pulse');
        setTimeout(() => { if (mapLegend) mapLegend.classList.remove('highlight-pulse'); }, 1500);
        showToast("Panel Legenda & Gaya Peta aktif di pojok kanan bawah.");
    }
}
window.focusAndOpenLegend = focusAndOpenLegend;

/* ELEMENT CUSTOM DROPDOWN CHECKBOX */
const btnDropdownSkala = document.getElementById('btn-dropdown-skala');
const wrapperDropdownSkala = document.getElementById('dropdown-skala-wrapper');
const btnDropdownTahun = document.getElementById('btn-dropdown-tahun');
const wrapperDropdownTahun = document.getElementById('dropdown-tahun-wrapper');
const btnDropdownMetode = document.getElementById('btn-dropdown-metode');
const wrapperDropdownMetode = document.getElementById('dropdown-metode-wrapper');

// LOGIKA BUKA/TUTUP CUSTOM DROPDOWN
btnDropdownSkala.addEventListener('click', function (e) {
    e.stopPropagation();
    scaleCheckboxContainer.classList.toggle('show');
    wrapperDropdownSkala.classList.toggle('open');
    yearCheckboxContainer.classList.remove('show');
    wrapperDropdownTahun.classList.remove('open');
    if (methodCheckboxContainer) methodCheckboxContainer.classList.remove('show');
    if (wrapperDropdownMetode) wrapperDropdownMetode.classList.remove('open');
});

btnDropdownTahun.addEventListener('click', function (e) {
    e.stopPropagation();
    yearCheckboxContainer.classList.toggle('show');
    wrapperDropdownTahun.classList.toggle('open');
    scaleCheckboxContainer.classList.remove('show');
    wrapperDropdownSkala.classList.remove('open');
    if (methodCheckboxContainer) methodCheckboxContainer.classList.remove('show');
    if (wrapperDropdownMetode) wrapperDropdownMetode.classList.remove('open');
});

if (btnDropdownMetode) {
    btnDropdownMetode.addEventListener('click', function (e) {
        e.stopPropagation();
        if (methodCheckboxContainer) methodCheckboxContainer.classList.toggle('show');
        if (wrapperDropdownMetode) wrapperDropdownMetode.classList.toggle('open');
        scaleCheckboxContainer.classList.remove('show');
        wrapperDropdownSkala.classList.remove('open');
        yearCheckboxContainer.classList.remove('show');
        wrapperDropdownTahun.classList.remove('open');
    });
}

// Hentikan penutupan saat klik di dalam area opsi dropdown
scaleCheckboxContainer.addEventListener('click', function (e) { e.stopPropagation(); });
yearCheckboxContainer.addEventListener('click', function (e) { e.stopPropagation(); });
if (methodCheckboxContainer) methodCheckboxContainer.addEventListener('click', function (e) { e.stopPropagation(); });

// HELPER UNIVERSAL TUTUP SEMUA DROPDOWN FILTER
function closeAllFilterDropdowns() {
    if (scaleCheckboxContainer) scaleCheckboxContainer.classList.remove('show');
    if (wrapperDropdownSkala) wrapperDropdownSkala.classList.remove('open');
    if (yearCheckboxContainer) yearCheckboxContainer.classList.remove('show');
    if (wrapperDropdownTahun) wrapperDropdownTahun.classList.remove('open');
    if (methodCheckboxContainer) methodCheckboxContainer.classList.remove('show');
    if (wrapperDropdownMetode) wrapperDropdownMetode.classList.remove('open');
}

// Tutup dropdown jika klik dilakukan di luar panel
document.addEventListener('click', closeAllFilterDropdowns);

// Tutup dropdown jika pengguna menekan tombol Escape
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        closeAllFilterDropdowns();
    }
});

// KONTROL TAMPIL/SEMBUNYI TIMELINE SLIDER
let isTimelineManuallyHidden = false;
const btnToggleTimeline = document.getElementById('btn-toggle-timeline');
const btnHideTimeline = document.getElementById('btn-hide-timeline');

function syncTimelineVisibility() {
    if (!timelineControl) return;
    const canShow = (typeof isDataLoadedAndActive !== 'undefined' && isDataLoadedAndActive && typeof selectedScales !== 'undefined' && selectedScales.length > 0);
    if (canShow && !isTimelineManuallyHidden) {
        timelineControl.style.display = 'flex';
        if (btnToggleTimeline) btnToggleTimeline.classList.add('active');
    } else {
        timelineControl.style.display = 'none';
        if (btnToggleTimeline) btnToggleTimeline.classList.remove('active');
    }
}

if (btnToggleTimeline) {
    btnToggleTimeline.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof isDataLoadedAndActive === 'undefined' || !isDataLoadedAndActive || !selectedScales || selectedScales.length === 0) {
            if (typeof showToast === 'function') showToast('Tampilkan data indeks dengan pilihan skala terlebih dahulu untuk memakai Jalur Waktu.');
            return;
        }
        isTimelineManuallyHidden = !isTimelineManuallyHidden;
        if (isTimelineManuallyHidden && typeof stopTimelineAnimation === 'function') {
            stopTimelineAnimation();
        }
        syncTimelineVisibility();
    });
}

if (btnHideTimeline) {
    btnHideTimeline.addEventListener('click', function (e) {
        e.stopPropagation();
        isTimelineManuallyHidden = true;
        if (typeof stopTimelineAnimation === 'function') stopTimelineAnimation();
        syncTimelineVisibility();
    });
}

// ============================================================
// LOGIKA TAB & COLLAPSE PANEL FILTER KIRI
// ============================================================
const tabBtnFilterData = document.getElementById('tab-btn-filter-data');
const tabBtnFilterStyle = document.getElementById('tab-btn-filter-style');
const tabContentFilter = document.getElementById('panel-tab-content-filter');
const tabContentStyle = document.getElementById('panel-tab-content-style');
const btnCollapseFilterPanel = document.getElementById('btn-collapse-filter-panel');
const btnExpandFilterPanel = document.getElementById('btn-expand-filter-panel');
const mainFilterPanel = document.getElementById('main-filter-panel');

function switchFilterPanelTab(tabName) {
    if (tabName === 'aoi' || tabName === 'style' || tabName === 'gaya' || tabName === 'upload') {
        if (tabBtnFilterStyle) tabBtnFilterStyle.classList.add('active');
        if (tabBtnFilterData) tabBtnFilterData.classList.remove('active');
        if (tabContentStyle) tabContentStyle.style.display = 'block';
        if (tabContentFilter) tabContentFilter.style.display = 'none';
    } else {
        if (tabBtnFilterData) tabBtnFilterData.classList.add('active');
        if (tabBtnFilterStyle) tabBtnFilterStyle.classList.remove('active');
        if (tabContentFilter) tabContentFilter.style.display = 'block';
        if (tabContentStyle) tabContentStyle.style.display = 'none';
    }
}

if (tabBtnFilterData) {
    tabBtnFilterData.addEventListener('click', function () {
        switchFilterPanelTab('data');
    });
}

if (tabBtnFilterStyle) {
    tabBtnFilterStyle.addEventListener('click', function () {
        switchFilterPanelTab('aoi');
    });
}

if (btnCollapseFilterPanel && mainFilterPanel) {
    btnCollapseFilterPanel.addEventListener('click', function (e) {
        e.stopPropagation();
        mainFilterPanel.classList.add('collapsed');
        if (btnExpandFilterPanel) {
            btnExpandFilterPanel.style.display = 'flex';
        }
    });
}

if (btnExpandFilterPanel && mainFilterPanel) {
    btnExpandFilterPanel.addEventListener('click', function (e) {
        e.stopPropagation();
        mainFilterPanel.classList.remove('collapsed');
        btnExpandFilterPanel.style.display = 'none';
    });
}

function updateActiveFilterBadgeCount() {
    const filterTabBadge = document.getElementById('filter-tab-count-badge');
    const dockFilterBadge = document.getElementById('dock-filter-badge');

    let count = 0;
    const sScales = (typeof selectedScales !== 'undefined' && Array.isArray(selectedScales)) ? selectedScales : [];
    const sYears = (typeof selectedYears !== 'undefined' && Array.isArray(selectedYears)) ? selectedYears : [];
    const sMutakhir = (typeof switchMutakhir !== 'undefined' && switchMutakhir) ? switchMutakhir.checked : false;
    const sSpatial = ((typeof currentSpatialBounds !== 'undefined' && currentSpatialBounds !== null) || (typeof currentAoiPolygon !== 'undefined' && currentAoiPolygon !== null));
    const sJob = (typeof selectedJobFilter !== 'undefined' && selectedJobFilter);

    count += sScales.length;
    if (sMutakhir && sYears.length > 0) {
        count += sYears.length;
    } else {
        count += sYears.length;
        if (sMutakhir) count += 1;
    }
    if (sSpatial) count += 1;
    if (sJob) count += 1;

    if (typeof currentDashboardTheme !== 'undefined' && currentDashboardTheme === 'dg') {
        const jEl = document.getElementById('filter-jenis-dg');
        if (jEl && jEl.value && jEl.value !== 'all') count += 1;
        const rEl = document.getElementById('filter-resolusi');
        if (rEl && rEl.value && rEl.value !== 'all') count += 1;
    } else {
        const sMethods = (typeof selectedMethods !== 'undefined' && Array.isArray(selectedMethods)) ? selectedMethods : [];
        count += sMethods.length;
    }

    if (filterTabBadge) {
        if (count > 0) {
            filterTabBadge.innerText = count;
            filterTabBadge.style.display = 'inline-block';
        } else {
            filterTabBadge.style.display = 'none';
        }
    }
    if (dockFilterBadge) {
        if (count > 0) {
            dockFilterBadge.innerText = count;
            dockFilterBadge.style.display = 'inline-block';
        } else {
            dockFilterBadge.style.display = 'none';
        }
    }
}
