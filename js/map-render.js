/**
 * js/map-render.js
 * Popup Atribut RBI, Seleksi/Highlight Layer, Filter Chips, Chunked Renderer, dan Daftar Paket
 */

// ============================================================
// SISTEM POPUP & INTERAKSI SELEKSI LAYER
// ============================================================
function buildRbiPopupContent(feature, bounds) {
    const props = feature.properties || {};
    const nomor_peta = props.nomor_peta || props.NOMOR_PETA || props.nlp || props.NLP || '-';
    const skala_peta = props[keySkala] || '-';
    const numericScale = getNumericScale(skala_peta);
    const formattedScale = numericScale > 0 ? `1:${numericScale.toLocaleString('id-ID')}` : skala_peta;
    const minX = bounds ? bounds.getWest() : 0, minY = bounds ? bounds.getSouth() : 0;
    const maxX = bounds ? bounds.getEast() : 0, maxY = bounds ? bounds.getNorth() : 0;

    if (currentDashboardTheme === 'dg') {
        const jenis_dg = props[keyJenisDg] || '-';
        const resolusi = props[keyResolusi] || '-';
        const akurasi = props[keyAkurasi] || '-';
        const tahun_akuisisi = getFeatureYear(props) || '-';
        const nama_paket = props[keyNamaPek] || '-';
        const status_mutakhir = props[keyStatusMutakhir] || (isDataMutakhir(feature) ? 'Mutakhir' : 'Tidak Termutakhir');
        const badgeStatus = status_mutakhir.toLowerCase().includes('tidak')
            ? '<span class="rbi-badge rbi-badge-riwayat">Tidak Termutakhir</span>'
            : '<span class="rbi-badge rbi-badge-mutakhir">Mutakhir</span>';

        return `
            <div class="rbi-popup-card">
                <div class="rbi-popup-header" style="background: linear-gradient(135deg, #00838f, #006064);">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
                        <div class="rbi-popup-nlp">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="m4.93 4.93 4.24 4.24"></path><path d="m14.83 9.17 4.24-4.24"></path></svg>
                            <span>${nomor_peta}</span>
                        </div>
                        ${badgeStatus}
                    </div>
                    <div class="rbi-popup-sub" title="${jenis_dg}">${jenis_dg} (DG Dasar)</div>
                </div>
                <div class="rbi-popup-body">
                    <div class="rbi-popup-row">
                        <span class="rbi-popup-label">Skala Acuan</span>
                        <span class="rbi-popup-val" style="color: #00838f; font-weight:bold;">${formattedScale}</span>
                    </div>
                    <div class="rbi-popup-row">
                        <span class="rbi-popup-label">Resolusi Spasial</span>
                        <span class="rbi-popup-val" style="color: #00897b; font-weight: bold;">${resolusi}</span>
                    </div>
                    <div class="rbi-popup-row">
                        <span class="rbi-popup-label">Akurasi</span>
                        <span class="rbi-popup-val">${akurasi}</span>
                    </div>
                    <div class="rbi-popup-row">
                        <span class="rbi-popup-label">Tahun Akuisisi</span>
                        <span class="rbi-popup-val">${tahun_akuisisi}</span>
                    </div>
                    <div class="rbi-popup-row">
                        <span class="rbi-popup-label">Paket Pekerjaan</span>
                        <span class="rbi-popup-val" style="max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${nama_paket}">${nama_paket}</span>
                    </div>
                </div>
                <div class="rbi-popup-footer">
                    <button class="rbi-popup-btn" onclick="zoomToFeatureBounds(${minX}, ${minY}, ${maxX}, ${maxY})" title="Perbesar ke lembar grid ini">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                        <span>Zoom</span>
                    </button>
                    <button class="rbi-popup-btn" onclick="copyNlpToClipboard('${nomor_peta.replace(/'/g, "\\'")}')" title="Salin nomor peta">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                        <span>Salin NLP</span>
                    </button>
                    <button class="rbi-popup-btn" onclick="downloadSingleFeatureGeoJson(${feature._uid !== undefined ? feature._uid : 'null'})" title="Unduh data spasial GeoJSON lembar grid ini">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        <span>GeoJSON</span>
                    </button>
                </div>
            </div>
        `;
    }

    // TEMA RBI
    const nama_peta = props.nama_peta || props.NAMA_PETA || props.nama_unsur || props.NAMA_UNSUR || '-';
    const thn_buat = getFeatureYear(props) || '-';
    const nama_pek = props[keyNamaPek] || '-';
    const metode = props[keyMetode] || '-';

    const isMutakhir = isDataMutakhir(feature);
    const badgeStatus = isMutakhir
        ? '<span class="rbi-badge rbi-badge-mutakhir">Termutakhir</span>'
        : '<span class="rbi-badge rbi-badge-riwayat">Riwayat</span>';

    const luasVal = parseFloat(props[keyLuas]);
    const formattedLuas = !isNaN(luasVal) ? `${luasVal.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km²` : '-';

    return `
        <div class="rbi-popup-card">
            <div class="rbi-popup-header">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
                    <div class="rbi-popup-nlp">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
                        <span>${nomor_peta}</span>
                    </div>
                    ${badgeStatus}
                </div>
                <div class="rbi-popup-sub" title="${nama_peta}">${nama_peta}</div>
            </div>
            <div class="rbi-popup-body">
                <div class="rbi-popup-row">
                    <span class="rbi-popup-label">Skala Peta</span>
                    <span class="rbi-popup-val" style="color: #1565c0;">${formattedScale}</span>
                </div>
                <div class="rbi-popup-row">
                    <span class="rbi-popup-label">Tahun Pembuatan</span>
                    <span class="rbi-popup-val">${thn_buat}</span>
                </div>
                <div class="rbi-popup-row">
                    <span class="rbi-popup-label">Metode Pembuatan</span>
                    <span class="rbi-popup-val" style="max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${metode}">${metode}</span>
                </div>
                <div class="rbi-popup-row">
                    <span class="rbi-popup-label">Luas Daratan</span>
                    <span class="rbi-popup-val">${formattedLuas}</span>
                </div>
                <div class="rbi-popup-row">
                    <span class="rbi-popup-label">Paket Pekerjaan</span>
                    <span class="rbi-popup-val" style="max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${nama_pek}">${nama_pek}</span>
                </div>
            </div>
            <div class="rbi-popup-footer">
                <button class="rbi-popup-btn" onclick="zoomToFeatureBounds(${minX}, ${minY}, ${maxX}, ${maxY})" title="Perbesar ke lembar peta ini">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                    <span>Zoom</span>
                </button>
                <button class="rbi-popup-btn" onclick="copyNlpToClipboard('${nomor_peta.replace(/'/g, "\\'")}')" title="Salin nomor peta">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    <span>Salin NLP</span>
                </button>
                <button class="rbi-popup-btn" onclick="downloadSingleFeatureGeoJson(${feature._uid !== undefined ? feature._uid : 'null'})" title="Unduh data spasial GeoJSON lembar peta ini">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                    <span>GeoJSON</span>
                </button>
            </div>
        </div>
    `;
}

let currentlySelectedLayer = null;
let selectedHighlightLayer = null;
let isZoomingToFeature = false;

function clearSelectionHighlight() {
    if (selectedHighlightLayer) {
        map.removeLayer(selectedHighlightLayer);
        selectedHighlightLayer = null;
    }
    if (currentlySelectedLayer && geojsonLayer) {
        geojsonLayer.resetStyle(currentlySelectedLayer);
        currentlySelectedLayer = null;
    }
}

function selectAndHighlightLayer(layer) {
    if (currentlySelectedLayer && currentlySelectedLayer !== layer && geojsonLayer) {
        geojsonLayer.resetStyle(currentlySelectedLayer);
    }
    currentlySelectedLayer = layer;

    // Highlight overlay Cyan presisi tinggi yang selalu terlihat jelas
    if (selectedHighlightLayer) {
        map.removeLayer(selectedHighlightLayer);
    }
    ensureScalePanesInitialized();
    selectedHighlightLayer = L.geoJSON(layer.feature, {
        pane: 'rbi-highlight-pane',
        renderer: scalePaneRenderers['rbi-highlight-pane'],
        style: {
            color: '#00ffff',
            weight: 4.5,
            fillColor: '#00e5ff',
            fillOpacity: 0.3
        },
        interactive: false
    }).addTo(map);

    const bounds = layer.getBounds();
    const centerLatLng = bounds.getCenter();
    const content = buildRbiPopupContent(layer.feature, bounds);

    let popup = layer.getPopup();
    if (!popup) {
        layer.bindPopup(content, {
            maxWidth: 320,
            autoPan: true,
            autoPanPaddingTopLeft: [340, 75],
            autoPanPaddingBottomRight: [30, 150]
        });
        popup = layer.getPopup();
    } else {
        popup.setContent(content);
    }

    layer.openPopup(centerLatLng);
}

// HELPER AKSI ZOOM TO EXTENT & SALIN NLP
window.zoomToFeatureBounds = function (minX, minY, maxX, maxY) {
    const bounds = L.latLngBounds([[minY, minX], [maxY, maxX]]);
    const isMobile = window.innerWidth <= 768;
    const bottomPanel = document.getElementById('main-bottom-panel');
    const isBottomCollapsed = bottomPanel ? bottomPanel.classList.contains('collapsed') : false;

    // Ruang sidebar kiri (285px), ruang atas untuk popup card (230px agar leluasa di bawah header), ruang bawah (140px)
    const padLeft = (!isMobile) ? 285 : 20;
    const padTop = (!isMobile) ? 230 : 180;
    const padBottom = (!isBottomCollapsed) ? 140 : 35;
    const padRight = 40;

    isZoomingToFeature = true;
    const targetLayer = currentlySelectedLayer;

    map.fitBounds(bounds, {
        paddingTopLeft: [padLeft, padTop],
        paddingBottomRight: [padRight, padBottom],
        maxZoom: 18,
        animate: true
    });

    map.once('moveend', function () {
        isZoomingToFeature = false;
        if (targetLayer) {
            currentlySelectedLayer = targetLayer;
            const centerLatLng = bounds.getCenter();
            targetLayer.openPopup(centerLatLng);
        }
    });
};

window.copyNlpToClipboard = function (nlpText) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(nlpText).then(() => {
            showToast(`Nomor NLP "${nlpText}" berhasil disalin.`);
        }).catch(() => {
            fallbackCopyText(nlpText);
        });
    } else {
        fallbackCopyText(nlpText);
    }
};

window.downloadSingleFeatureGeoJson = function (uid) {
    let targetFeature = null;
    if (uid !== undefined && originalFeatures) {
        targetFeature = originalFeatures.find(f => f._uid === uid);
    }
    if (!targetFeature && currentlySelectedLayer) {
        targetFeature = currentlySelectedLayer.feature;
    }
    if (!targetFeature) {
        showToast("Data fitur spasial tidak ditemukan.");
        return;
    }

    const p = targetFeature.properties || {};
    const rawNlp = p.nomor_peta || p.NOMOR_PETA || p.nlp || p.NLP || p.no_peta || 'LEMBAR_PETA';
    const cleanNlp = rawNlp.toString().trim().replace(/[/\\?%*:|"<>]/g, '_');

    const fc = {
        type: "FeatureCollection",
        name: `RBI_${cleanNlp}`,
        crs: { type: "name", properties: { name: "urn:ogc:def:crs:OGC:1.3:CRS84" } },
        features: [targetFeature]
    };

    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: "application/geo+json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RBI_${cleanNlp}.geojson`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Lembar peta "${rawNlp}" berhasil diunduh dalam format GeoJSON.`);
};

map.on('popupclose', function () {
    if (!isZoomingToFeature) {
        clearSelectionHighlight();
    }
});

// ============================================================
// HIERARKI LEAFLET PANE BERDASARKAN SKALA PETA
// Menjamin skala lebih besar (1:1.000, 1:5.000, dst.) SELALU tampil
// dan menerima klik/hover di atas skala lebih kecil (1:250.000, 1:1.000.000)
// ============================================================
const SCALE_PANE_TIERS = [
    { maxDenom: 1500, name: 'rbi-scale-1000', zIndex: 450 },
    { maxDenom: 7500, name: 'rbi-scale-5000', zIndex: 445 },
    { maxDenom: 15000, name: 'rbi-scale-10000', zIndex: 440 },
    { maxDenom: 35000, name: 'rbi-scale-25000', zIndex: 435 },
    { maxDenom: 75000, name: 'rbi-scale-50000', zIndex: 430 },
    { maxDenom: 150000, name: 'rbi-scale-100000', zIndex: 425 },
    { maxDenom: 350000, name: 'rbi-scale-250000', zIndex: 420 },
    { maxDenom: 750000, name: 'rbi-scale-500000', zIndex: 415 },
    { maxDenom: Infinity, name: 'rbi-scale-1000000', zIndex: 410 }
];
const scalePaneRenderers = {};
let scalePanesReady = false;

function ensureScalePanesInitialized() {
    if (scalePanesReady) return;
    const allPanes = [
        { name: 'rbi-scale-other', zIndex: 405 },
        ...SCALE_PANE_TIERS,
        { name: 'rbi-highlight-pane', zIndex: 470 }
    ];
    allPanes.forEach(p => {
        let paneEl = map.getPane(p.name);
        if (!paneEl) {
            paneEl = map.createPane(p.name);
        }
        paneEl.style.zIndex = String(p.zIndex);
        scalePaneRenderers[p.name] = L.canvas({ pane: p.name });
    });
    scalePanesReady = true;
}

function getScalePaneNameForFeature(feature) {
    const props = feature && feature.properties ? feature.properties : {};
    const numScale = (typeof getNumericScale === 'function') ? getNumericScale(props[keySkala]) : 0;
    if (!numScale || numScale <= 0) return 'rbi-scale-other';
    for (let i = 0; i < SCALE_PANE_TIERS.length; i++) {
        if (numScale <= SCALE_PANE_TIERS[i].maxDenom) {
            return SCALE_PANE_TIERS[i].name;
        }
    }
    return 'rbi-scale-1000000';
}

function ensureGeoJsonLayer() {
    ensureScalePanesInitialized();
    if (!geojsonLayer) {
        const layerOptions = {
            style: getFeatureStyle,
            onEachFeature: function (feature, layer) {
                // INTERAKSI HOVER & KLIK CEPAT TANPA MERUSAK TATA LETAK Z-INDEX SKALA
                layer.on({
                    mouseover: function (e) {
                        if (isBoxZoomActive || justFinishedBoxZoom) return;
                        const l = e.target;
                        if (l !== currentlySelectedLayer) {
                            l.setStyle({
                                weight: 2.8,
                                color: '#00e5ff', // Cyan terang saat kursor diarahkan (hover)
                                fillOpacity: 0.75
                            });
                        }
                    },
                    mouseout: function (e) {
                        if (isBoxZoomActive || justFinishedBoxZoom) return;
                        const l = e.target;
                        if (l !== currentlySelectedLayer && geojsonLayer) {
                            geojsonLayer.resetStyle(l);
                        }
                    },
                    click: function (e) {
                        if (isBoxZoomActive || justFinishedBoxZoom) return;
                        selectAndHighlightLayer(e.target);
                    }
                });
                if (feature._uid !== undefined) {
                    currentMountedLayers.set(feature._uid, layer);
                }
            }
        };

        geojsonLayer = L.geoJSON(null, layerOptions).addTo(map);

        // Override addData agar setiap fitur otomatis masuk ke pane & canvas renderer sesuai skalanya
        geojsonLayer.addData = function (geojson) {
            const features = Array.isArray(geojson)
                ? geojson
                : (geojson && geojson.type === 'FeatureCollection' ? geojson.features : (geojson ? [geojson] : []));
            if (!features || features.length === 0) return this;

            for (let i = 0; i < features.length; i++) {
                const f = features[i];
                if (!f || !f.geometry) continue;
                const paneName = getScalePaneNameForFeature(f);
                const opts = Object.assign({}, this.options, {
                    pane: paneName,
                    renderer: scalePaneRenderers[paneName]
                });
                const layer = L.GeoJSON.geometryToLayer(f, opts);
                if (!layer) continue;
                layer.feature = L.GeoJSON.asFeature(f);
                layer.defaultOptions = layer.options;
                this.resetStyle(layer);
                if (opts.onEachFeature) {
                    opts.onEachFeature(f, layer);
                }
                this.addLayer(layer);
            }
            return this;
        };
    }
    return geojsonLayer;
}

// ============================================================
// LOGIKA ACTIVE FILTER CHIPS (FLOATING BAR DI ATAS PETA)
// ============================================================
function updateActiveFilterChips() {
    updateActiveFilterBadgeCount();
    const bar = document.getElementById('active-filter-bar');
    const list = document.getElementById('active-filter-chips-list');
    if (!bar || !list) return;

    if (!isDataLoadedAndActive) {
        bar.style.display = 'none';
        list.innerHTML = '';
        return;
    }

    const chips = [];

    // 1. Skala (ringkas jadi 1 chip jika > 3 skala agar bar selalu kompak 1 baris)
    if (selectedScales && selectedScales.length > 0) {
        if (selectedScales.length > 3) {
            const scaleListText = selectedScales.map(sc => {
                const num = getNumericScale(sc);
                return num > 0 ? `1:${num.toLocaleString('id-ID')}` : sc;
            }).join(', ');
            chips.push(`
                <span class="filter-chip filter-chip-summary" title="Skala aktif: ${scaleListText}. Klik × untuk menghapus semua skala.">
                    <span>Skala: ${selectedScales.length} dipilih</span>
                    <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('skala-all')">×</button>
                </span>
            `);
        } else {
            selectedScales.forEach(sc => {
                const num = getNumericScale(sc);
                const label = num > 0 ? `1:${num.toLocaleString('id-ID')}` : sc;
                chips.push(`
                    <span class="filter-chip" title="Hapus filter skala ${label}">
                        <span>Skala: ${label}</span>
                        <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('skala', '${sc.replace(/'/g, "\\'")}')">×</button>
                    </span>
                `);
            });
        }
    }

    // 2. Tahun & Status Termutakhir (ringkas jika > 3 tahun)
    if (switchMutakhir && switchMutakhir.checked) {
        if (isAllYearsSelected || selectedYears.length === 0) {
            chips.push(`
                <span class="filter-chip" title="Hapus filter termutakhir">
                    <span>RBI Termutakhir (&lt; 5 thn)</span>
                    <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('mutakhir')">×</button>
                </span>
            `);
        } else {
            if (selectedYears.length > 3) {
                chips.push(`
                    <span class="filter-chip filter-chip-summary" title="Tahun aktif: ${selectedYears.join(', ')}. Klik × untuk menghapus semua tahun.">
                        <span>Tahun: ${selectedYears.length} dipilih</span>
                        <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('all-years')">×</button>
                    </span>
                `);
            } else {
                selectedYears.forEach(y => {
                    chips.push(`
                        <span class="filter-chip" title="Hapus filter tahun ${y}">
                            <span>Tahun: ${y}</span>
                            <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('tahun', '${y}')">×</button>
                        </span>
                    `);
                });
            }
            chips.push(`
                <span class="filter-chip" title="Hapus filter termutakhir">
                    <span>RBI Termutakhir</span>
                    <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('mutakhir')">×</button>
                </span>
            `);
        }
    } else if (selectedYears && selectedYears.length > 0) {
        if (selectedYears.length > 3) {
            chips.push(`
                <span class="filter-chip filter-chip-summary" title="Tahun aktif: ${selectedYears.join(', ')}. Klik × untuk menghapus semua tahun.">
                    <span>Tahun: ${selectedYears.length} dipilih</span>
                    <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('all-years')">×</button>
                </span>
            `);
        } else {
            selectedYears.forEach(y => {
                chips.push(`
                    <span class="filter-chip" title="Hapus filter tahun ${y}">
                        <span>Tahun: ${y}</span>
                        <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('tahun', '${y}')">×</button>
                    </span>
                `);
            });
        }
    }

    // 4. Metode / Sumber Data / Jenis DG / Resolusi
    if (currentDashboardTheme === 'dg') {
        const jenisVal = document.getElementById('filter-jenis-dg')?.value;
        if (jenisVal && jenisVal !== 'all') {
            chips.push(`
                <span class="filter-chip" title="Hapus filter jenis DG">
                    <span>Jenis: ${jenisVal}</span>
                    <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('jenis-dg')">×</button>
                </span>
            `);
        }
        const resVal = document.getElementById('filter-resolusi')?.value;
        if (resVal && resVal !== 'all') {
            chips.push(`
                <span class="filter-chip" title="Hapus filter resolusi">
                    <span>Resolusi: ${resVal}</span>
                    <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('resolusi')">×</button>
                </span>
            `);
        }
    } else {
        if (selectedMethods && selectedMethods.length > 0) {
            if (selectedMethods.length > 2) {
                chips.push(`
                    <span class="filter-chip filter-chip-summary" title="Metode aktif: ${selectedMethods.join(', ')}. Klik × untuk menghapus semua metode.">
                        <span>Metode: ${selectedMethods.length} dipilih</span>
                        <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('metode-all')">×</button>
                    </span>
                `);
            } else {
                selectedMethods.forEach(m => {
                    const shortM = m.length > 22 ? m.substring(0, 20) + '...' : m;
                    chips.push(`
                        <span class="filter-chip" title="Hapus filter metode ${m}">
                            <span>Metode: ${shortM}</span>
                            <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('metode', '${m.replace(/'/g, "\\'")}')">×</button>
                        </span>
                    `);
                });
            }
        }
    }

    // 5. Spasial / AOI
    if (currentAoiPolygon) {
        chips.push(`
            <span class="filter-chip" title="Hapus filter batas AOI">
                <span>Wilayah: AOI Poligon</span>
                <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('aoi')">×</button>
            </span>
        `);
    } else if (currentSpatialBounds) {
        chips.push(`
            <span class="filter-chip" title="Hapus filter wilayah batas">
                <span>Wilayah: Batas Terpilih</span>
                <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('spatial')">×</button>
            </span>
        `);
    }

    // 6. Pekerjaan
    if (selectedJobFilter) {
        const jobName = selectedJobFilter.split('|||')[0];
        const shortJob = jobName.length > 20 ? jobName.substring(0, 18) + '...' : jobName;
        chips.push(`
            <span class="filter-chip" title="Hapus filter pekerjaan: ${jobName}">
                <span>Paket: ${shortJob}</span>
                <button type="button" class="filter-chip-remove" onclick="removeSpecificFilter('job')">×</button>
            </span>
        `);
    }

    if (chips.length > 0) {
        list.innerHTML = chips.join('');
        bar.style.display = 'flex';
    } else {
        bar.style.display = 'none';
        list.innerHTML = '';
    }
}

window.removeSpecificFilter = function (type, val) {
    if (type === 'skala-all') {
        selectedScales = [];
        isAllScalesSelected = false;
        updateScaleDropdownLabel();
        if (scaleCheckboxContainer) {
            scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                cb.checked = false;
                cb.closest('.ux-checkbox-item')?.classList.remove('checked');
            });
        }
        if (!isDataLoadedAndActive) populateStandardYearOptions();
    } else if (type === 'skala') {
        selectedScales = selectedScales.filter(s => !isScaleMatched(s, [val]));
        isAllScalesSelected = false;
        updateScaleDropdownLabel();
        if (scaleCheckboxContainer) {
            scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                if (isScaleMatched(cb.value, [val])) {
                    cb.checked = false;
                    cb.closest('.ux-checkbox-item')?.classList.remove('checked');
                }
            });
        }
        if (!isDataLoadedAndActive) populateStandardYearOptions();
    } else if (type === 'metode-all') {
        selectedMethods = [];
        isAllMethodsSelected = false;
        updateMethodDropdownLabel();
        if (methodCheckboxContainer) {
            methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                cb.checked = false;
                cb.closest('.ux-checkbox-item')?.classList.remove('checked');
            });
        }
    } else if (type === 'tahun') {
        selectedYears = selectedYears.filter(y => y !== val);
        isAllYearsSelected = false;
        updateYearDropdownLabel();
        if (yearCheckboxContainer) {
            yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                if (cb.value === val) {
                    cb.checked = false;
                    cb.closest('.ux-checkbox-item')?.classList.remove('checked');
                }
            });
        }
    } else if (type === 'all-years') {
        selectedYears = [];
        isAllYearsSelected = false;
        updateYearDropdownLabel();
        if (yearCheckboxContainer) {
            yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                cb.checked = false;
                cb.closest('.ux-checkbox-item')?.classList.remove('checked');
            });
        }
    } else if (type === 'mutakhir') {
        if (switchMutakhir) {
            switchMutakhir.checked = false;
            document.getElementById('mutakhir-card-trigger')?.classList.remove('active');
            selectedYears = [];
            isAllYearsSelected = false;
            selectedMethods = [];
            isAllMethodsSelected = false;
            if (!isDataLoadedAndActive) {
                populateStandardYearOptions();
                populateStandardMethodOptions();
            }
            updateYearDropdownLabel();
            updateMethodDropdownLabel();
        }
    } else if (type === 'metode') {
        if (val) {
            selectedMethods = selectedMethods.filter(m => m !== val);
            if (methodCheckboxContainer) {
                methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                    if (cb.value === val) {
                        cb.checked = false;
                        cb.closest('.ux-checkbox-item')?.classList.remove('checked');
                    }
                });
            }
        } else {
            selectedMethods = [];
            if (methodCheckboxContainer) {
                methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                    cb.checked = false;
                    cb.closest('.ux-checkbox-item')?.classList.remove('checked');
                });
            }
        }
        isAllMethodsSelected = false;
        updateMethodDropdownLabel();
    } else if (type === 'jenis-dg') {
        const el = document.getElementById('filter-jenis-dg');
        if (el) el.value = 'all';
    } else if (type === 'resolusi') {
        const el = document.getElementById('filter-resolusi');
        if (el) el.value = 'all';
    } else if (type === 'aoi') {
        clearAoiUploadFilter();
    } else if (type === 'spatial') {
        currentSpatialBounds = null;
        if (spatialBadge) spatialBadge.style.display = 'none';
        if (geocoderMarker) {
            map.removeLayer(geocoderMarker);
            geocoderMarker = null;
        }
    } else if (type === 'job') {
        selectedJobFilter = null;
        document.querySelectorAll('.job-list-item.selected').forEach(el => el.classList.remove('selected'));
    }

    activeTimelineYear = null;
    stopTimelineAnimation();
    if (isDataLoadedAndActive) {
        updateFiltersCascade();
    } else {
        markFilterModified();
    }
    updateActiveFilterChips();
};

let currentMountedLayers = new Map(); // uid -> leaflet layer
let activeRenderToken = 0;

function renderFilteredMap(featuresData, isAnimating = false) {
    latestFilteredFeatures = featuresData;
    currentlySelectedLayer = null;

    // Selaraskan pembagian kategori & palet warna tahun dengan data hasil filter saat ini
    calculateDynamicYearRanges(featuresData);

    updateActiveFilterChips();
    updateLegend();

    // Increment token to cancel any ongoing chunked rendering from previous filter
    const renderToken = ++activeRenderToken;

    ensureGeoJsonLayer();

    // 1. INSTANT STATISTIK & SIDEBAR (Langsung terhitung dalam hitungan milidetik)
    let totalLuasTerfilter = 0;
    const distinctScalesInResult = new Set();
    for (let i = 0; i < featuresData.length; i++) {
        const props = featuresData[i].properties || {};
        totalLuasTerfilter += parseFloat(props[keyLuas]) || 0;
        const scNum = getNumericScale(props[keySkala]);
        if (scNum > 0) distinctScalesInResult.add(scNum);
    }
    document.getElementById('total-luas').innerText = `${totalLuasTerfilter.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km²`;
    if (statsTitleLabel) {
        if (distinctScalesInResult.size > 1) {
            statsTitleLabel.innerText = `Akumulasi Luas (${distinctScalesInResult.size} Skala) ⓘ`;
            statsTitleLabel.title = 'Penjumlahan luas lembar dari seluruh skala yang tampil (termasuk area bertumpuk antar skala). Untuk luas cakupan per skala, buka tombol Info & Rekapitulasi (i).';
            statsTitleLabel.style.cursor = 'help';
        } else {
            statsTitleLabel.innerText = 'Total Luas Terfilter';
            statsTitleLabel.title = 'Total luas lembar indeks peta yang tampil pada skala terpilih.';
            statsTitleLabel.style.cursor = 'default';
        }
    }

    if (!isAnimating) {
        if (debounceMapTimeout) clearTimeout(debounceMapTimeout);
        debounceMapTimeout = setTimeout(() => { updateJobList(featuresData); }, 50);
    }

    if (featuresData.length === 0) {
        geojsonLayer.clearLayers();
        currentMountedLayers.clear();
        hideGisStreamLoader("Tidak ada data terfilter");
        return;
    }

    // 2. DIFFERENTIAL / DELTA LAYER RENDERING ANALYSIS
    const currentMountedCount = currentMountedLayers.size;
    const actualLeafletLayersCount = geojsonLayer ? Object.keys(geojsonLayer._layers || {}).length : 0;
    const isSyncReliable = (currentMountedCount > 0 && Math.abs(currentMountedCount - actualLeafletLayersCount) <= 5);

    if (isSyncReliable) {
        const toAdd = [];
        for (let i = 0; i < featuresData.length; i++) {
            if (!currentMountedLayers.has(featuresData[i]._uid)) {
                toAdd.push(featuresData[i]);
            }
        }
        const toKeepCount = featuresData.length - toAdd.length;
        const toRemoveCount = currentMountedCount - toKeepCount;

        // KASUS A: PURE INCREMENTAL ADDITION (SUPERSET EXPANSION)
        // Contoh: Dari 1:5.000 (645k) -> Semua Data (646k). Hanya tambah sisa 1.161 data!
        if (toRemoveCount === 0 && toAdd.length > 0) {
            toAdd.sort((a, b) => {
                const scaleA = getNumericScale(a.properties[keySkala]) || 999999999;
                const scaleB = getNumericScale(b.properties[keySkala]) || 999999999;
                if (scaleB !== scaleA) return scaleB - scaleA;
                const yrA = parseInt((getFeatureYear(a.properties).match(/\d{4}/) || [0])[0]);
                const yrB = parseInt((getFeatureYear(b.properties).match(/\d{4}/) || [0])[0]);
                return yrA - yrB;
            });

            if (toAdd.length <= 5000) {
                geojsonLayer.addData(toAdd);
                hideGisStreamLoader(`${featuresData.length.toLocaleString('id-ID')} grid data tersaji`);
                return;
            } else {
                renderChunkedFeatures(toAdd, renderToken, featuresData.length, isAnimating);
                return;
            }
        }

        // KASUS B: PURE INCREMENTAL REMOVAL (SUBSET REDUCTION)
        // Contoh: Dari Semua Data (646k) -> 1:5.000 (hapus hanya 1.161 data lain!)
        if (toAdd.length === 0 && toRemoveCount > 0 && toRemoveCount <= 50000) {
            const newUids = new Set(featuresData.map(f => f._uid));
            currentMountedLayers.forEach((layer, uid) => {
                if (!newUids.has(uid)) {
                    geojsonLayer.removeLayer(layer);
                    currentMountedLayers.delete(uid);
                }
            });
            hideGisStreamLoader(`${featuresData.length.toLocaleString('id-ID')} grid data tersaji`);
            return;
        }
    }

    // KASUS C: FULL FRESH RENDER (Reset atau dataset berubah drastis)
    geojsonLayer.clearLayers();
    currentMountedLayers.clear();

    // PENGURUTAN SKALA & TAHUN (Hierarki Visual Z-Index: Skala kecil di bawah, skala besar di atas; untuk skala sama, tahun termutakhir di paling atas)
    const sortedFeatures = [...featuresData].sort((a, b) => {
        const scaleA = getNumericScale(a.properties[keySkala]) || 999999999;
        const scaleB = getNumericScale(b.properties[keySkala]) || 999999999;
        if (scaleB !== scaleA) return scaleB - scaleA;
        const yrA = parseInt((getFeatureYear(a.properties).match(/\d{4}/) || [0])[0]);
        const yrB = parseInt((getFeatureYear(b.properties).match(/\d{4}/) || [0])[0]);
        return yrA - yrB;
    });

    if (sortedFeatures.length <= 5000) {
        geojsonLayer.addData(sortedFeatures);
        if (!isAnimating && !currentSpatialBounds && !currentAoiPolygon) {
            try {
                const bounds = geojsonLayer.getBounds();
                if (bounds.isValid()) {
                    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
                }
            } catch (e) {
                console.warn("Gagal menyesuaikan zoom peta:", e);
            }
        }
        return;
    }

    renderChunkedFeatures(sortedFeatures, renderToken, sortedFeatures.length, isAnimating);
}

function renderChunkedFeatures(featuresToRender, renderToken, totalFilteredCount, isAnimating) {
    showGisStreamLoader(`Menyiapkan ${featuresToRender.length.toLocaleString('id-ID')} grid ke peta...`, 8);

    const batchSize = 10000;
    let currentOffset = 0;

    function renderNextBatch() {
        if (renderToken !== activeRenderToken) return;

        const end = Math.min(currentOffset + batchSize, featuresToRender.length);
        const chunk = featuresToRender.slice(currentOffset, end);
        geojsonLayer.addData(chunk);
        currentOffset = end;

        const percent = Math.min(Math.round((currentOffset / featuresToRender.length) * 100), 99);
        updateGisStreamProgress(currentOffset, featuresToRender.length, percent);

        if (currentOffset < featuresToRender.length) {
            if (window.requestAnimationFrame) {
                requestAnimationFrame(renderNextBatch);
            } else {
                setTimeout(renderNextBatch, 0);
            }
        } else {
            hideGisStreamLoader(`${totalFilteredCount.toLocaleString('id-ID')} grid tersaji di peta`);
            if (!isAnimating && !currentSpatialBounds && !currentAoiPolygon) {
                try {
                    const bounds = geojsonLayer.getBounds();
                    if (bounds.isValid()) {
                        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
                    }
                } catch (e) {
                    console.warn("Gagal menyesuaikan zoom peta:", e);
                }
            }
        }
    }

    renderNextBatch();
}

// PEMBARUAN FUNGSI UPDATE JOB LIST DENGAN ATRIBUT NAMA PEKERJAAN, SUMBER DATA / JENIS DG & METODE / RESOLUSI
function updateJobList(featuresData) {
    const jobContainer = document.getElementById('job-list-container');
    jobContainer.innerHTML = '';
    const jobCounter = document.getElementById('list-counter');

    let jobMap = {};
    featuresData.forEach(f => {
        const props = f.properties || {};
        const jobName = (props[keyNamaPek] || 'Tidak Teridentifikasi').toString().trim();
        const col1 = currentDashboardTheme === 'dg' ? (props[keyJenisDg] || '-').toString().trim() : (props[keySbrData] || '-').toString().trim();
        const col2 = currentDashboardTheme === 'dg' ? (props[keyResolusi] || '-').toString().trim() : (props[keyMetode] || '-').toString().trim();
        const compKey = `${jobName}|||${col1}|||${col2}`;

        if (!jobMap[compKey]) {
            jobMap[compKey] = {
                key: compKey,
                jobName: jobName,
                col1: col1,
                col2: col2,
                count: 0
            };
        }
        jobMap[compKey].count++;
    });

    const sortedJobItems = Object.values(jobMap).sort((a, b) =>
        a.jobName.localeCompare(b.jobName) || a.col1.localeCompare(b.col1) || a.col2.localeCompare(b.col2)
    );

    jobCounter.innerText = `Daftar Paket Pekerjaan (${sortedJobItems.length})`;
    if (sortedJobItems.length === 0) {
        jobContainer.innerHTML = '<li style="padding: 12px; color: #888; font-style: italic;">Tidak ada paket pekerjaan untuk kombinasi filter ini.</li>';
        return;
    }

    const keyword = (document.getElementById('job-search-input')?.value || '').toLowerCase().trim();

    sortedJobItems.forEach(item => {
        const li = document.createElement('li');
        li.className = 'job-list-card';
        if (selectedJobFilter === item.key || selectedJobFilter === item.jobName) {
            li.classList.add('active-job');
        }

        const labelCol1 = currentDashboardTheme === 'dg' ? 'Jenis DG' : 'Sumber Data';
        const labelCol2 = currentDashboardTheme === 'dg' ? 'Resolusi' : 'Metode';

        li.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 5px;">
                <div style="font-weight: 700; font-size: 12px; color: inherit; line-height: 1.35;">${item.jobName}</div>
                <span class="job-count-badge">${item.count} NLP</span>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 12px; font-size: 11px; color: inherit; opacity: 0.9;">
                <div style="display: flex; align-items: center; gap: 4px;">
                    <span style="font-weight: 600; opacity: 0.8;">${labelCol1}:</span>
                    <span>${item.col1}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 4px;">
                    <span style="font-weight: 600; opacity: 0.8;">${labelCol2}:</span>
                    <span style="background: rgba(0,0,0,0.06); padding: 1px 6px; border-radius: 4px;">${item.col2}</span>
                </div>
            </div>
        `;

        // Pencarian multi-atribut: nama paket pekerjaan, jenis DG / sumber data, dan resolusi / metode
        const matchesSearch = !keyword ||
            item.jobName.toLowerCase().includes(keyword) ||
            item.col1.toLowerCase().includes(keyword) ||
            item.col2.toLowerCase().includes(keyword);

        if (!matchesSearch) {
            li.style.display = 'none';
        }

        li.addEventListener('click', function () {
            if (selectedJobFilter === item.key || selectedJobFilter === item.jobName) {
                selectedJobFilter = null;
                this.classList.remove('active-job');
            } else {
                selectedJobFilter = item.key;
                document.querySelectorAll('#job-list-container li').forEach(el => el.classList.remove('active-job'));
                this.classList.add('active-job');
            }
            updateFiltersCascade();
        });

        jobContainer.appendChild(li);
    });
}

// EVENT LISTENER SEARCH BOX REAL-TIME FILTER (NAMA PEKERJAAN, SUMBER DATA, & METODE)
if (jobSearchInput) {
    jobSearchInput.addEventListener('input', function (e) {
        const keyword = e.target.value.toLowerCase().trim();
        const jobCards = document.querySelectorAll('#job-list-container .job-list-card');

        jobCards.forEach(li => {
            const text = li.innerText.toLowerCase();
            if (!keyword || text.includes(keyword)) {
                li.style.display = '';
            } else {
                li.style.display = 'none';
            }
        });
    });
}
