/**
 * js/map-navigation.js
 * State Filter Spasial, Navigasi Peta (Zoom Extent, Box Zoom, Shortcut)
 */

// VARIABEL FILTER SPASIAL KASKADE
let currentSpatialBounds = null; // Dari Geocoder Search
let currentAoiPolygon = null;    // Dari Upload AOI
let currentAoiBboxPolygon = null;// Bounding Box AOI untuk performa awal
let currentAoiBbox = null;       // [minX, minY, maxX, maxY] Bounding Box AOI O(1)
let currentAoiRings = [];        // Pre-indexed ring poligon untuk Fast PIP Ray-Casting

let aoiGeoJsonLayer = null;
let aoiIntersectLayer = null;
let tempUploadedGeoJson = null;
let tempUploadedAoiName = '';
let lastSpatialSummaryData = null;
let lastSpatialSummaryText = '';

// HELPER SINKRONISASI BADGE TAB AOI & WILAYAH
function syncAoiTabBadge() {
    const aoiTabBadge = document.getElementById('aoi-tab-active-badge');
    if (!aoiTabBadge) return;
    const isActive = (currentSpatialBounds !== null || currentAoiPolygon !== null);
    aoiTabBadge.style.display = isActive ? 'inline-block' : 'none';
}

// HELPER CEK APAKAH MASIH ADA FILTER NON-SPASIAL AKTIF
function hasActiveNonSpatialFilters() {
    const hasScale = (typeof selectedScales !== 'undefined' && selectedScales.length > 0);
    const hasYear = (typeof selectedYears !== 'undefined' && selectedYears.length > 0);
    const hasMethod = (typeof selectedMethods !== 'undefined' && selectedMethods.length > 0);
    const hasMutakhir = (typeof switchMutakhir !== 'undefined' && switchMutakhir && switchMutakhir.checked);
    const hasJob = (typeof selectedJobFilter !== 'undefined' && selectedJobFilter !== null);
    const hasJenisDg = document.getElementById('filter-jenis-dg') && document.getElementById('filter-jenis-dg').value !== 'all';
    const hasResolusi = document.getElementById('filter-resolusi') && document.getElementById('filter-resolusi').value !== 'all';
    return hasScale || hasYear || hasMethod || hasMutakhir || hasJob || hasJenisDg || hasResolusi;
}

// HELPER BERSIHKAN FILTER SPASIAL/AOI TANPA MEMICU RENDER 59.580 DATA PENUH SE-INDONESIA
function handleSpatialFilterCleared(toastMsg = 'Filter wilayah/AOI dihapus.') {
    syncAoiTabBadge();
    closeModal('aoi-result-modal');
    lastSpatialSummaryData = null;
    lastSpatialSummaryText = '';
    currentSpatialIntersectedFeatures = [];
    activeSpatialScales = null;
    map.closePopup();

    if (!hasActiveNonSpatialFilters()) {
        // Tidak ada filter skala/tahun/metode lain: bersihkan peta agar tidak me-render seluruh data nasional
        isDataLoadedAndActive = false;
        if (geojsonLayer) geojsonLayer.clearLayers();
        if (typeof currentMountedLayers !== 'undefined') currentMountedLayers.clear();
        latestFilteredFeatures = [];
        activeTimelineYear = null;
        if (typeof stopTimelineAnimation === 'function') stopTimelineAnimation();
        if (typeof syncTimelineVisibility === 'function') syncTimelineVisibility();
        if (typeof populateStandardScaleOptions === 'function') populateStandardScaleOptions();
        if (typeof populateStandardYearOptions === 'function') populateStandardYearOptions();
        if (typeof populateStandardMethodOptions === 'function') populateStandardMethodOptions();
        if (typeof resetApplyButtonState === 'function') resetApplyButtonState();
        updateFiltersCascade();
        updateActiveFilterChips();
        updateLegend();
        map.setView([-2, 118], 5);
        if (toastMsg && typeof showToast === 'function') showToast(toastMsg);
    } else if (isDataLoadedAndActive) {
        updateFiltersCascade();
        updateActiveFilterChips();
        updateLegend();
        if (toastMsg && typeof showToast === 'function') showToast(toastMsg);
    } else {
        if (typeof markFilterModified === 'function') markFilterModified();
        updateActiveFilterChips();
    }
}

// FUNGSI BERSIHKAN FILTER UPLOAD AOI
function clearAoiUploadFilter() {
    currentAoiPolygon = null;
    currentAoiBboxPolygon = null;
    currentAoiBbox = null;
    currentAoiRings = [];
    if (typeof currentAdminSelection !== 'undefined') currentAdminSelection = null;
    if (typeof currentGeocodedLocationMeta !== 'undefined') currentGeocodedLocationMeta = null;
    if (aoiGeoJsonLayer) { map.removeLayer(aoiGeoJsonLayer); aoiGeoJsonLayer = null; }
    if (aoiIntersectLayer) { map.removeLayer(aoiIntersectLayer); aoiIntersectLayer = null; }
    const aoiInput = document.getElementById('file-aoi-input');
    if (aoiInput) aoiInput.value = "";
    const btnReopen = document.getElementById('btn-reopen-aoi-result');
    if (btnReopen) btnReopen.style.display = 'none';
    syncAoiTabBadge();
}

// VARIABEL GLOBAL PENYIMPAN FITUR TERFILTER UNTUK LOGIKA UNDUH
let latestFilteredFeatures = [];
let currentSpatialIntersectedFeatures = [];
let currentDownloadSource = 'filtered'; // 'filtered' | 'spatial'

btnResetSpatial.addEventListener('click', function () {
    currentSpatialBounds = null;
    spatialBadge.style.display = 'none';
    selectedJobFilter = null;
    if (customGeocoderInput) customGeocoderInput.value = '';
    if (geocoderResultsDropdown) {
        geocoderResultsDropdown.style.display = 'none';
        geocoderResultsDropdown.innerHTML = '';
    }
    if (geocoderMarker) {
        map.removeLayer(geocoderMarker);
        geocoderMarker = null;
    }
    clearAoiUploadFilter();
    handleSpatialFilterCleared('Filter wilayah/AOI telah dihapus.');
});

if (btnViewSpatialSummary) {
    btnViewSpatialSummary.addEventListener('click', function (e) {
        e.stopPropagation();
        if (lastSpatialSummaryData) {
            showSpatialAvailabilitySummary(lastSpatialSummaryData);
        } else {
            openModal('aoi-result-modal');
        }
    });
}

btnClearAllFilters.addEventListener('click', function () {
    if (document.getElementById('filter-metode')) document.getElementById('filter-metode').value = 'all';
    if (document.getElementById('filter-jenis-dg')) document.getElementById('filter-jenis-dg').value = 'all';
    if (document.getElementById('filter-resolusi')) document.getElementById('filter-resolusi').value = 'all';
    if (typeof isManualSymbologyMode !== 'undefined') isManualSymbologyMode = false;
    if (typeof hiddenLegendClasses !== 'undefined') hiddenLegendClasses.clear();
    selectModeWarna.value = 'skala';
    if (legendModeWarnaSelect) legendModeWarnaSelect.value = 'skala';
    currentPolygonOpacity = 0.45;
    if (sliderPolygonOpacity) sliderPolygonOpacity.value = 45;
    if (labelPolygonOpacity) labelPolygonOpacity.innerText = '45%';
    switchMutakhir.checked = false;
    document.getElementById('mutakhir-card-trigger')?.classList.remove('active');
    selectedYears = [];
    isAllYearsSelected = false;
    selectedScales = [];
    isAllScalesSelected = false;
    selectedMethods = [];
    isAllMethodsSelected = false;
    activeSpatialScales = null;
    activeTimelineYear = null;
    stopTimelineAnimation();
    minimizeMapLegend();
    updateLegend();

    isDataLoadedAndActive = false;
    populateStandardScaleOptions();
    populateStandardYearOptions();
    populateStandardMethodOptions();
    updateMethodDropdownLabel();
    resetApplyButtonState();

    // Notifikasi "Indeks Peta Belum Dimuat" hanya muncul di awal akses landing page, tidak dimunculkan kembali saat reset filter

    selectedJobFilter = null;
    currentSpatialBounds = null;
    spatialBadge.style.display = 'none';
    if (jobSearchInput) jobSearchInput.value = '';

    // Hapus titik marker geocoding & reverse geocoding
    if (geocoderMarker) {
        map.removeLayer(geocoderMarker);
        geocoderMarker = null;
    }
    if (customGeocoderInput) customGeocoderInput.value = '';
    if (geocoderResultsDropdown) {
        geocoderResultsDropdown.style.display = 'none';
        geocoderResultsDropdown.innerHTML = '';
    }

    // Tutup dan bersihkan kartu/modal Hasil Pemeriksaan Ketersediaan AOI
    closeModal('aoi-result-modal');
    lastSpatialSummaryData = null;
    lastSpatialSummaryText = '';
    currentSpatialIntersectedFeatures = [];
    const spatialCard = document.getElementById('spatial-summary-card');
    if (spatialCard) spatialCard.classList.remove('collapsed');

    clearAoiUploadFilter();
    if (geojsonLayer) geojsonLayer.clearLayers();
    currentMountedLayers.clear();
    latestFilteredFeatures = [];
    map.closePopup();
    map.setView([-2, 118], 5);
    updateFiltersCascade();
    updateActiveFilterChips();
    updateActiveFilterBadgeCount();
    showToast("Semua filter telah direset.");
});

btnReopenAoiResult.addEventListener('click', function () {
    if (aoiIntersectLayer) {
        map.fitBounds(aoiIntersectLayer.getBounds(), { padding: [50, 50] });
    }
    if (lastSpatialSummaryData) {
        showSpatialAvailabilitySummary(lastSpatialSummaryData);
    } else {
        openModal('aoi-result-modal');
    }
});

// FITUR NAVIGASI & INTERAKSI SPASIAL GIS (ZOOM EXTENT & BOX ZOOM)
const btnZoomExtent = document.getElementById('btn-zoom-extent');
const btnZoomBox = document.getElementById('btn-zoom-box');
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');

if (btnZoomIn) btnZoomIn.addEventListener('click', () => map.zoomIn());
if (btnZoomOut) btnZoomOut.addEventListener('click', () => map.zoomOut());

function zoomToFilteredDataExtent() {
    if (geojsonLayer && geojsonLayer.getLayers().length > 0) {
        try {
            const bounds = geojsonLayer.getBounds();
            if (bounds && bounds.isValid()) {
                map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: true });
                showToast(`Peta disesuaikan ke extent ${geojsonLayer.getLayers().length.toLocaleString('id-ID')} data.`);
                return;
            }
        } catch (e) {
            console.warn("Gagal fitBounds layer:", e);
        }
    }

    if (latestFilteredFeatures && latestFilteredFeatures.length > 0) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < latestFilteredFeatures.length; i++) {
            const box = latestFilteredFeatures[i]._bbox || computeFeatureBbox(latestFilteredFeatures[i]);
            if (box) {
                if (box[0] < minX) minX = box[0];
                if (box[1] < minY) minY = box[1];
                if (box[2] > maxX) maxX = box[2];
                if (box[3] > maxY) maxY = box[3];
            }
        }
        if (minX !== Infinity && minX !== -Infinity) {
            const bounds = L.latLngBounds([minY, minX], [maxY, maxX]);
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: true });
            showToast("Peta disesuaikan ke extent data.");
            return;
        }
    }

    map.setView([-2, 118], 5, { animate: true });
    showToast("Kembali ke extent seluruh Indonesia.");
}

if (btnZoomExtent) btnZoomExtent.addEventListener('click', zoomToFilteredDataExtent);

// FITUR INTERAKTIF BOX ZOOM (DRAG AREA KOTAK SEPERTI SOFTWARE GIS)
let isBoxZoomActive = false;
let justFinishedBoxZoom = false;
let boxZoomStartPoint = null;
let boxZoomMarqueeEl = null;

function setBoxZoomMode(active) {
    isBoxZoomActive = active;
    const mapContainer = map.getContainer();

    if (isBoxZoomActive) {
        map.closePopup();
        clearSelectionHighlight();
        if (btnZoomBox) btnZoomBox.classList.add('active');
        mapContainer.classList.add('map-crosshair');
        map.dragging.disable();
        showToast("Mode Box Zoom Aktif: Klik & drag area kotak di peta (Tekan Esc untuk batal)");
    } else {
        if (btnZoomBox) btnZoomBox.classList.remove('active');
        mapContainer.classList.remove('map-crosshair');
        map.dragging.enable();
        if (boxZoomMarqueeEl) {
            boxZoomMarqueeEl.remove();
            boxZoomMarqueeEl = null;
        }
        boxZoomStartPoint = null;
    }
}

if (btnZoomBox) {
    btnZoomBox.addEventListener('click', () => {
        setBoxZoomMode(!isBoxZoomActive);
    });
}

const mapDomElement = map.getContainer();

mapDomElement.addEventListener('mousedown', function (e) {
    if (!isBoxZoomActive || e.button !== 0) return; // Hanya klik kiri
    e.preventDefault();
    e.stopPropagation();

    const rect = mapDomElement.getBoundingClientRect();
    boxZoomStartPoint = {
        clientX: e.clientX,
        clientY: e.clientY,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };

    if (!boxZoomMarqueeEl) {
        boxZoomMarqueeEl = document.createElement('div');
        boxZoomMarqueeEl.className = 'box-zoom-marquee';
        mapDomElement.appendChild(boxZoomMarqueeEl);
    }

    boxZoomMarqueeEl.style.left = `${boxZoomStartPoint.x}px`;
    boxZoomMarqueeEl.style.top = `${boxZoomStartPoint.y}px`;
    boxZoomMarqueeEl.style.width = '0px';
    boxZoomMarqueeEl.style.height = '0px';
    boxZoomMarqueeEl.style.display = 'block';
});

window.addEventListener('mousemove', function (e) {
    if (!isBoxZoomActive || !boxZoomStartPoint || !boxZoomMarqueeEl) return;
    const rect = mapDomElement.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const left = Math.min(boxZoomStartPoint.x, currentX);
    const top = Math.min(boxZoomStartPoint.y, currentY);
    const width = Math.abs(currentX - boxZoomStartPoint.x);
    const height = Math.abs(currentY - boxZoomStartPoint.y);

    boxZoomMarqueeEl.style.left = `${left}px`;
    boxZoomMarqueeEl.style.top = `${top}px`;
    boxZoomMarqueeEl.style.width = `${width}px`;
    boxZoomMarqueeEl.style.height = `${height}px`;
});

window.addEventListener('mouseup', function (e) {
    if (!isBoxZoomActive || !boxZoomStartPoint) return;
    const rect = mapDomElement.getBoundingClientRect();
    const endPoint = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };

    const width = Math.abs(endPoint.x - boxZoomStartPoint.x);
    const height = Math.abs(endPoint.y - boxZoomStartPoint.y);

    if (width > 12 && height > 12) {
        const p1 = L.point(boxZoomStartPoint.x, boxZoomStartPoint.y);
        const p2 = L.point(endPoint.x, endPoint.y);

        const latLng1 = map.containerPointToLatLng(p1);
        const latLng2 = map.containerPointToLatLng(p2);

        const zoomBounds = L.latLngBounds(latLng1, latLng2);
        map.fitBounds(zoomBounds, { animate: true });
        showToast("Peta di-zoom ke area kotak.");
    }

    justFinishedBoxZoom = true;
    setTimeout(() => { justFinishedBoxZoom = false; }, 350);
    setBoxZoomMode(false);
});

window.addEventListener('click', function (e) {
    if (isBoxZoomActive || justFinishedBoxZoom) {
        if (btnZoomBox && (e.target === btnZoomBox || btnZoomBox.contains(e.target))) {
            return;
        }
        e.stopPropagation();
        e.preventDefault();
    }
}, true);

window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isBoxZoomActive) {
        justFinishedBoxZoom = true;
        setTimeout(() => { justFinishedBoxZoom = false; }, 350);
        setBoxZoomMode(false);
        showToast("Mode Box Zoom dibatalkan.");
    }
});
