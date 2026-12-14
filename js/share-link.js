/**
 * js/share-link.js
 * Fitur Shareable Link (Deep-Link URL Query Parameters)
 * Memungkinkan pengguna membagikan kondisi pencarian wilayah, filter, gaya peta,
 * dan tampilan Ringkasan Ketersediaan AOI melalui 1 tautan URL (tanpa backend).
 */

function getActiveBasemapValue() {
    const checked = document.querySelector('input[name="basemap-select"]:checked');
    return checked ? checked.value : 'gray';
}

function buildShareableUrl() {
    const params = new URLSearchParams();

    // 1. Tema & Layer
    if (typeof currentDashboardTheme !== 'undefined' && currentDashboardTheme === 'dg') {
        params.set('tema', 'dg');
    }
    if (selectModeLayer && selectModeLayer.value && selectModeLayer.value !== 'termutakhir') {
        params.set('layer', selectModeLayer.value);
    }

    // 2. Filter Aktif (Skala, Tahun, Metode, Status Termutakhir)
    if (switchMutakhir && switchMutakhir.checked) {
        params.set('mutakhir', '1');
    }
    if (Array.isArray(selectedScales) && selectedScales.length > 0 && !isAllScalesSelected) {
        const normScales = selectedScales
            .map(s => {
                const n = getNumericScale(s);
                return n > 0 ? String(n) : s;
            })
            .filter(Boolean);
        if (normScales.length > 0) params.set('skala', [...new Set(normScales)].join(','));
    }
    if (Array.isArray(selectedYears) && selectedYears.length > 0 && !isAllYearsSelected) {
        params.set('tahun', selectedYears.join(','));
    }
    if (Array.isArray(selectedMethods) && selectedMethods.length > 0 && !isAllMethodsSelected) {
        params.set('metode', selectedMethods.join('|'));
    }

    // 3. Wilayah Administrasi Resmi BIG atau Geocoder BBOX
    let hasCustomUploadedAoi = false;
    if (typeof currentAdminSelection !== 'undefined' && currentAdminSelection && currentAdminSelection.level && currentAdminSelection.code) {
        params.set('adm', `${currentAdminSelection.level}:${currentAdminSelection.code}`);
    } else if (typeof currentGeocodedLocationMeta !== 'undefined' && currentGeocodedLocationMeta && currentGeocodedLocationMeta.bbox) {
        const b = currentGeocodedLocationMeta.bbox.map(v => Number(v).toFixed(4));
        params.set('bbox', b.join(','));
        if (currentGeocodedLocationMeta.name) {
            params.set('q', currentGeocodedLocationMeta.name);
        }
    } else if (currentAoiPolygon) {
        hasCustomUploadedAoi = true;
    }

    // 4. Gaya Peta & Basemap
    const bm = getActiveBasemapValue();
    if (bm && bm !== 'gray') {
        params.set('basemap', bm);
    }
    if (selectModeWarna && selectModeWarna.value && (typeof isManualSymbologyMode !== 'undefined' && isManualSymbologyMode)) {
        params.set('warna', selectModeWarna.value);
    }

    // 5. Status Kartu Ringkasan Ketersediaan AOI
    const aoiModal = document.getElementById('aoi-result-modal');
    const spatialCard = document.getElementById('spatial-summary-card');
    if (aoiModal && aoiModal.classList.contains('show') && (!spatialCard || !spatialCard.classList.contains('collapsed'))) {
        params.set('summary', '1');
    } else if (params.has('adm') || params.has('bbox')) {
        params.set('summary', '0');
    }

    // 6. Posisi Kamera Peta (Lat, Lon, Zoom)
    if (typeof map !== 'undefined' && map) {
        const c = map.getCenter();
        const z = map.getZoom();
        params.set('view', `${c.lat.toFixed(4)},${c.lng.toFixed(4)},${z}`);
    }

    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const qs = params.toString();
    return {
        url: qs ? `${baseUrl}?${qs}` : baseUrl,
        hasCustomUploadedAoi
    };
}

function copyShareableLink() {
    const { url, hasCustomUploadedAoi } = buildShareableUrl();
    const okMsg = hasCustomUploadedAoi
        ? 'Tautan filter & posisi peta disalin! Catatan: berkas AOI unggahan mandiri (.shp/.geojson) perlu dikirim terpisah.'
        : 'Tautan hasil tampilan berhasil disalin! Kirim ke rekan Anda untuk membuka hasil yang sama.';

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
            showToast(okMsg);
        }).catch(() => {
            if (typeof fallbackCopyText === 'function') fallbackCopyText(url);
            showToast(okMsg);
        });
    } else {
        if (typeof fallbackCopyText === 'function') fallbackCopyText(url);
        showToast(okMsg);
    }
}

async function restoreStateFromUrlParams() {
    const search = window.location.search;
    if (!search || search.length <= 1) return false;

    const params = new URLSearchParams(search);
    const recognizedKeys = ['tema', 'layer', 'mutakhir', 'skala', 'tahun', 'metode', 'adm', 'bbox', 'basemap', 'warna', 'view'];
    if (!recognizedKeys.some(k => params.has(k))) return false;

    try {
        // 1. Tema
        const tema = params.get('tema');
        if (tema === 'dg' && typeof switchDashboardTheme === 'function') {
            switchDashboardTheme('dg');
        }

        // 2. Layer Mode
        const layer = params.get('layer');
        if (layer && selectModeLayer && (layer === 'termutakhir' || layer === 'lengkap')) {
            selectModeLayer.value = layer;
        }

        // 3. Basemap
        const bm = params.get('basemap');
        if (bm && typeof setBasemapLayer === 'function') {
            setBasemapLayer(bm);
            const radio = document.querySelector(`input[name="basemap-select"][value="${bm}"]`);
            if (radio) radio.checked = true;
        }

        // 4. Status Termutakhir
        const mutakhirParam = params.get('mutakhir');
        if (mutakhirParam === '1' && switchMutakhir) {
            switchMutakhir.checked = true;
            document.getElementById('mutakhir-card-trigger')?.classList.add('active');
        }

        // 5. Filter Skala, Tahun, Metode
        const skalaParam = params.get('skala');
        if (skalaParam) {
            selectedScales = skalaParam.split(',').map(s => s.trim()).filter(Boolean);
            isDefaultScaleLoaded = true;
            isAllScalesSelected = false;
        }
        const tahunParam = params.get('tahun');
        if (tahunParam) {
            selectedYears = tahunParam.split(',').map(y => y.trim()).filter(Boolean);
            isAllYearsSelected = false;
        }
        const metodeParam = params.get('metode');
        if (metodeParam) {
            selectedMethods = metodeParam.split('|').map(m => m.trim()).filter(Boolean);
            isAllMethodsSelected = false;
        }

        if (typeof populateStandardScaleOptions === 'function') populateStandardScaleOptions();
        if (typeof populateStandardYearOptions === 'function') populateStandardYearOptions();
        if (typeof populateStandardMethodOptions === 'function') populateStandardMethodOptions();

        // 6. Mode Pewarnaan Manual
        const warna = params.get('warna');
        if (warna && selectModeWarna) {
            if (typeof isManualSymbologyMode !== 'undefined') isManualSymbologyMode = true;
            selectModeWarna.value = warna;
            if (legendModeWarnaSelect) legendModeWarnaSelect.value = warna;
        }

        // 7. Pemulihan Wilayah Administrasi Resmi BIG / Geocoder BBOX / Filter Biasa
        const admParam = params.get('adm');
        const bboxParam = params.get('bbox');
        const openSummary = params.get('summary') !== '0';

        if (admParam && admParam.includes(':')) {
            const [admLevel, ...codeParts] = admParam.split(':');
            const admCode = codeParts.join(':').trim();
            const items = (typeof ensureAdminIndexLoaded === 'function') ? await ensureAdminIndexLoaded() : [];
            const found = (items || []).find(it => it[3] === admLevel && it[0] === admCode);
            if (found && typeof applyAdminBoundarySelection === 'function') {
                await applyAdminBoundarySelection({
                    code: found[0],
                    name: found[1],
                    parent: found[2],
                    level: found[3],
                    provCode: found[4],
                    bbox: found[5]
                }, { preserveFilters: true, openSummary });
            }
        } else if (bboxParam) {
            const parts = bboxParam.split(',').map(Number);
            if (parts.length === 4 && parts.every(n => !isNaN(n))) {
                const [south, west, north, east] = parts;
                const lat = (south + north) / 2;
                const lon = (west + east) / 2;
                const qName = params.get('q') || `Wilayah (${lat.toFixed(3)}, ${lon.toFixed(3)})`;
                if (typeof applyGeocodedLocation === 'function') {
                    await applyGeocodedLocation(lat, lon, L.latLngBounds([[south, west], [north, east]]), qName, { preserveFilters: true, openSummary });
                }
            }
        } else if (skalaParam || tahunParam || metodeParam || mutakhirParam === '1' || layer) {
            if (typeof applySelectedFilters === 'function') {
                await applySelectedFilters();
            }
        }

        // 8. Posisi Kamera Peta (jika disertakan)
        const viewParam = params.get('view');
        if (viewParam && typeof map !== 'undefined' && map) {
            const vp = viewParam.split(',').map(Number);
            if (vp.length === 3 && vp.every(n => !isNaN(n))) {
                setTimeout(() => {
                    map.setView([vp[0], vp[1]], vp[2]);
                }, 250);
            }
        }

        return true;
    } catch (e) {
        console.warn('Gagal memulihkan state dari tautan URL:', e);
        return false;
    }
}

// Binding tombol Bagikan Tautan di Toolbar Kanan & Kartu Hasil Analisis AOI
const btnShareLink = document.getElementById('btn-share-link');
if (btnShareLink) {
    btnShareLink.addEventListener('click', function (e) {
        e.stopPropagation();
        copyShareableLink();
    });
}

const btnShareAoiLink = document.getElementById('btn-share-aoi-link');
if (btnShareAoiLink) {
    btnShareAoiLink.addEventListener('click', function (e) {
        e.stopPropagation();
        copyShareableLink();
    });
}
