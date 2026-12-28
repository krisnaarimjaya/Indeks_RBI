/**
 * js/export.js
 * Ekspor Data Terfilter/Spasial ke Shapefile (.zip) & GeoJSON, Toast, dan Clipboard
 */

// ============================================================
// SISTEM EKSPOR & UNDUH INDEKS PETA (SHAPEFILE & GEOJSON)
// ============================================================
const openDownloadBtn = document.getElementById('open-download-btn');
const linkTermsConditions = document.getElementById('link-terms-conditions');
const btnDoDownloadShp = document.getElementById('btn-do-download-shp');
const btnDoDownloadGeojson = document.getElementById('btn-do-download-geojson');
const btnBadgeDownload = document.getElementById('btn-badge-download');
const btnOpenSpatialDownload = document.getElementById('btn-open-spatial-download');
const radioScopeFiltered = document.getElementById('radio-scope-filtered');
const radioScopeSpatial = document.getElementById('radio-scope-spatial');

function getDownloadCandidates() {
    const filteredList = Array.isArray(latestFilteredFeatures) ? latestFilteredFeatures : [];
    const hasSpatialActive = Boolean(currentAoiPolygon || currentSpatialBounds);
    let spatialList = [];
    if (hasSpatialActive) {
        spatialList = (Array.isArray(currentSpatialIntersectedFeatures) && currentSpatialIntersectedFeatures.length > 0)
            ? currentSpatialIntersectedFeatures
            : (Array.isArray(originalFeatures) ? originalFeatures.filter(f => isFeatureInSpatialFilter(f)) : []);
    }
    return { filteredList, spatialList, hasSpatialActive };
}

function renderDownloadModalSummary() {
    const { filteredList, spatialList, hasSpatialActive } = getDownloadCandidates();
    const targetFeatures = (currentDownloadSource === 'spatial') ? spatialList : filteredList;

    const scopeEl = document.getElementById('download-modal-scope');
    const countEl = document.getElementById('download-modal-count');
    const filterInfoEl = document.getElementById('download-modal-filter-info');
    const warningEl = document.getElementById('download-streaming-warning');
    const warningTextEl = document.getElementById('download-streaming-warning-text');

    const optFiltered = document.getElementById('scope-opt-filtered');
    const optSpatial = document.getElementById('scope-opt-spatial');
    if (optFiltered) optFiltered.classList.toggle('active', currentDownloadSource === 'filtered');
    if (optSpatial) optSpatial.classList.toggle('active', currentDownloadSource === 'spatial');
    if (radioScopeFiltered) radioScopeFiltered.checked = (currentDownloadSource === 'filtered');
    if (radioScopeSpatial) radioScopeSpatial.checked = (currentDownloadSource === 'spatial');

    const locNameRaw = document.getElementById('spatial-modal-loc-name')?.innerText || '';
    const locName = (locNameRaw && locNameRaw !== '-') ? locNameRaw : 'Wilayah Aktif';

    if (scopeEl) {
        scopeEl.innerText = (currentDownloadSource === 'spatial')
            ? `Seluruh AOI: ${locName}`
            : 'Data Terfilter Aktif di Peta';
    }

    if (countEl) {
        countEl.innerText = `${targetFeatures.length.toLocaleString('id-ID')} Lembar Peta`;
    }

    if (filterInfoEl) {
        if (currentDownloadSource === 'spatial') {
            filterInfoEl.innerText = 'Semua Skala & Tahun dalam AOI';
        } else {
            const parts = [];
            if (typeof isMutakhirOnly !== 'undefined' && isMutakhirOnly) parts.push('Termutakhir (< 5 Thn)');
            if (selectedScales.length > 0) parts.push(`Skala: ${selectedScales.join(', ')}`);
            if (selectedYears.length > 0) parts.push(`Tahun: ${selectedYears.join(', ')}`);
            else if (activeTimelineYear) parts.push(`Tahun: ${activeTimelineYear}`);
            if (typeof selectedMethods !== 'undefined' && selectedMethods.length > 0) parts.push(`Metode: ${selectedMethods.join(', ')}`);
            if (typeof activePackageFilter !== 'undefined' && activePackageFilter) parts.push(`Paket Terpilih`);
            if (currentAoiPolygon) parts.push(`AOI Poligon`);
            else if (currentSpatialBounds) parts.push(`Batas Wilayah`);
            filterInfoEl.innerText = parts.length > 0 ? parts.join(' | ') : 'Semua Skala & Tahun';
        }
    }

    if (warningEl && warningTextEl) {
        if (isGisStreamingActive && expectedStreamTotalCount && originalFeatures.length < expectedStreamTotalCount) {
            warningEl.style.display = 'block';
            warningTextEl.innerHTML = `Data dari server BIG masih dalam proses streaming (<strong>${originalFeatures.length.toLocaleString('id-ID')} / ${expectedStreamTotalCount.toLocaleString('id-ID')}</strong> record). Anda dapat mengunduh <strong>${targetFeatures.length.toLocaleString('id-ID')}</strong> lembar yang sudah selesai dimuat saat ini, atau menunggu hingga proses 100% lengkap.`;
        } else {
            warningEl.style.display = 'none';
        }
    }

    const disableDownload = targetFeatures.length === 0;
    if (btnDoDownloadShp) btnDoDownloadShp.disabled = disableDownload;
    if (btnDoDownloadGeojson) btnDoDownloadGeojson.disabled = disableDownload;
}

function openDownloadModal() {
    const { filteredList, spatialList, hasSpatialActive } = getDownloadCandidates();

    if (filteredList.length === 0 && spatialList.length === 0) {
        alert("Tidak ada record data indeks yang dapat diunduh untuk filter ini. Silakan tentukan atau sesuaikan filter terlebih dahulu.");
        return;
    }

    // Samakan perilaku dari mana pun akses unduhnya:
    // Default ke 'filtered' bila ada data terfilter di layar, fallback ke 'spatial' bila hanya AOI yang tersedia.
    currentDownloadSource = (filteredList.length > 0) ? 'filtered' : 'spatial';

    const selectorEl = document.getElementById('download-scope-selector');
    const countFilteredEl = document.getElementById('scope-count-filtered');
    const countSpatialEl = document.getElementById('scope-count-spatial');
    const optFiltered = document.getElementById('scope-opt-filtered');
    const optSpatial = document.getElementById('scope-opt-spatial');

    if (selectorEl) {
        if (hasSpatialActive && spatialList.length > 0) {
            selectorEl.style.display = 'block';
            if (countFilteredEl) countFilteredEl.innerText = `${filteredList.length.toLocaleString('id-ID')} Lembar`;
            if (countSpatialEl) countSpatialEl.innerText = `${spatialList.length.toLocaleString('id-ID')} Lembar`;
            if (radioScopeFiltered) radioScopeFiltered.disabled = (filteredList.length === 0);
            if (optFiltered) optFiltered.classList.toggle('disabled', filteredList.length === 0);
            if (radioScopeSpatial) radioScopeSpatial.disabled = (spatialList.length === 0);
            if (optSpatial) optSpatial.classList.toggle('disabled', spatialList.length === 0);
        } else {
            selectorEl.style.display = 'none';
        }
    }

    renderDownloadModalSummary();
    openModal('download-confirm-modal');
}

if (radioScopeFiltered) {
    radioScopeFiltered.addEventListener('change', function () {
        if (this.checked) {
            currentDownloadSource = 'filtered';
            renderDownloadModalSummary();
        }
    });
}

if (radioScopeSpatial) {
    radioScopeSpatial.addEventListener('change', function () {
        if (this.checked) {
            currentDownloadSource = 'spatial';
            renderDownloadModalSummary();
        }
    });
}

// SEMUA PINTU AKSES UNDUH MEMBUKA DIALOG INTERAKTIF YANG SAMA
if (openDownloadBtn) {
    openDownloadBtn.addEventListener('click', function () {
        openDownloadModal();
    });
}

if (btnBadgeDownload) {
    btnBadgeDownload.addEventListener('click', function (e) {
        e.stopPropagation();
        openDownloadModal();
    });
}

if (btnOpenSpatialDownload) {
    btnOpenSpatialDownload.addEventListener('click', function () {
        openDownloadModal();
    });
}

if (linkTermsConditions) {
    linkTermsConditions.addEventListener('click', function () {
        openModal('terms-detail-modal');
    });
}

// AKSI DARI DALAM MODAL KONFIRMASI UNDUH
if (btnDoDownloadShp) {
    btnDoDownloadShp.addEventListener('click', function () {
        closeModal('download-confirm-modal');
        exportFilteredIndices('shp', currentDownloadSource);
    });
}

if (btnDoDownloadGeojson) {
    btnDoDownloadGeojson.addEventListener('click', function () {
        closeModal('download-confirm-modal');
        exportFilteredIndices('geojson', currentDownloadSource);
    });
}

// FUNGSI PEMBERSIH KOORDINAT MENJADI STANDAR 2D [X, Y]
function cleanCoordinates2D(coords) {
    if (!Array.isArray(coords)) return coords;
    if (typeof coords[0] === 'number') {
        return [coords[0], coords[1]];
    }
    return coords.map(cleanCoordinates2D);
}

// STANDARISASI ATRIBUT DBF SHAPEFILE & GEOJSON
// Sesuai skema: nlp, skala, nama_peta, thn_buat, metode, sumber, jenis_dg, resolusi, status, luas_km2
function prepareFeaturesForShapefile(features, targetFormat = 'shp') {
    // Filter hanya fitur yang memiliki geometri dan koordinat valid (mencegah shpwrite TypeError null)
    const validFeatures = (features || []).filter(f => {
        if (!f || !f.geometry || !f.geometry.coordinates) return false;
        const coords = f.geometry.coordinates;
        return Array.isArray(coords) && coords.length > 0;
    });

    return validFeatures.map((f, idx) => {
        const p = f.properties || {};
        const cleanProps = {};

        const nlp = (p.nomor_peta || p.nlp || p.NLP || p.no_peta || p.nama_peta || p.NAMA_PETA || '').toString().trim();
        const skala = (p[keySkala] || p.skala || p.skala_peta || p.SKALA || '').toString().trim();
        const nama = (p.nama_peta || p.nama_unsur || p.NAMA_PETA || p[keyNamaPek] || '').toString().trim();
        const thn = (p[keyThnBuat] || p.thn_buat || p.tahun || p.tahun_akuisisi || '').toString().trim();
        const met = (p[keyMetode] || p.metode || '').toString().trim();
        const sbr = (p[keySbrData] || p.sbr_data || p[keyJenisDg] || p.jenis_dg || p.sumber || '').toString().trim();
        const res = (p[keyResolusi] || p.resolusi_spasial || p.resolusi || '').toString().trim();

        let status = '';
        if (p[keyStatusMutakhir] || p.status_mutakhir || p.status) {
            const rawSt = (p[keyStatusMutakhir] || p.status_mutakhir || p.status || '').toString().trim();
            if (rawSt.toLowerCase().includes('tidak') || rawSt.toLowerCase().includes('riwayat')) {
                status = 'Riwayat';
            } else if (rawSt.toLowerCase().includes('termutakhir') || rawSt.toLowerCase().includes('mutakhir') || rawSt.toLowerCase() === 'tersedia') {
                status = 'Termutakhir';
            } else {
                status = rawSt;
            }
        }
        if (!status) {
            status = isDataMutakhir(f) ? 'Termutakhir' : 'Riwayat';
        }

        let luasVal = parseFloat(p[keyLuas] || p.luas);
        if (isNaN(luasVal) && f.geometry && typeof turf !== 'undefined') {
            try { luasVal = turf.area(f) / 1000000; } catch (e) { luasVal = 0; }
        }

        cleanProps['nlp'] = (nlp || '-').substring(0, 50);
        cleanProps['skala'] = (skala || '-').substring(0, 20);
        cleanProps['nama_peta'] = (nama || '-').substring(0, 80);
        cleanProps['thn_buat'] = (thn || '-').substring(0, 10);
        cleanProps['metode'] = (currentDashboardTheme === 'dg' ? '-' : (met || '-')).substring(0, 40);
        cleanProps['sumber'] = (sbr || '-').substring(0, 50);
        cleanProps['jenis_dg'] = (currentDashboardTheme === 'dg' ? (sbr || '-') : (p.jenis_dg || '-')).substring(0, 40);
        cleanProps['resolusi'] = (res || '-').substring(0, 30);
        cleanProps['status'] = status.substring(0, 15);
        cleanProps['luas_km2'] = !isNaN(luasVal) ? Number(luasVal.toFixed(3)) : 0;

        let geom = f.geometry ? JSON.parse(JSON.stringify(f.geometry)) : null;
        if (geom) {
            geom.coordinates = cleanCoordinates2D(geom.coordinates);
            if (targetFormat === 'shp') {
                // SANGAT KRUSIAL: Pustaka @mapbox/shp-write memproses 'Polygon' dan 'MultiPolygon' secara terpisah.
                // Karena keduanya menggunakan nama file tipe yang sama (options.types['polygon']),
                // jika terdapat campuran Polygon & MultiPolygon dalam satu FeatureCollection,
                // pass kedua (MultiPolygon) akan MENIMPA berkas .shp/.dbf pass pertama di dalam berkas ZIP!
                // Standar format ESRI Shapefile menyimpan seluruh fitur poligon (baik single ring maupun multi ring)
                // dalam tipe geometri yang sama (Shape Type 5: Polygon).
                // Dengan menyatukan representasi geometri ke MultiPolygon untuk ekspor Shapefile,
                // seluruh 48.000+ data indeks RBI diproses lengkap dalam 1 pass tanpa ada record yang tertimpa!
                if (geom.type === 'Polygon') {
                    geom = {
                        type: 'MultiPolygon',
                        coordinates: [geom.coordinates]
                    };
                }
            } else if (targetFormat === 'geojson') {
                if (geom.type === 'MultiPolygon' && geom.coordinates && geom.coordinates.length === 1) {
                    geom = {
                        type: 'Polygon',
                        coordinates: geom.coordinates[0]
                    };
                }
            }
        }

        return {
            type: "Feature",
            geometry: geom,
            properties: cleanProps
        };
    });
}

// FUNGSI UTAMA ENGINE EKSPOR (SHAPEFILE & GEOJSON)
function exportFilteredIndices(format, source) {
    let featuresToExport = [];
    const isSpatial = (source === 'spatial');

    if (isSpatial) {
        featuresToExport = currentSpatialIntersectedFeatures.length > 0
            ? currentSpatialIntersectedFeatures
            : originalFeatures.filter(f => isFeatureInSpatialFilter(f));
    } else {
        featuresToExport = latestFilteredFeatures;
    }

    if (!featuresToExport || featuresToExport.length === 0) {
        alert("Tidak ada record data indeks yang dapat diunduh untuk kriteria ini.");
        return;
    }

    const cleanFeatures = prepareFeaturesForShapefile(featuresToExport, format);
    if (cleanFeatures.length === 0) {
        alert("Seluruh data indeks terpilih tidak memiliki geometri koordinat yang valid untuk diekspor.");
        return;
    }

    const dateStr = new Date().toISOString().slice(0, 10);
    let baseFilename = '';

    if (isSpatial) {
        const rawLoc = document.getElementById('spatial-modal-loc-name')?.innerText || 'aoi';
        const cleanLoc = rawLoc.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase().slice(0, 25);
        baseFilename = `indeks_rbi_aoi_${cleanLoc}_${dateStr}`;
    } else {
        const themeTag = (currentDashboardTheme === 'dg') ? 'dg_dasar' : 'rbi';
        baseFilename = `indeks_${themeTag}_terfilter_${dateStr}`;
    }

    if (format === 'geojson') {
        const countStr = cleanFeatures.length.toLocaleString('id-ID');
        showToast(`Menyiapkan berkas GeoJSON (${countStr} lembar)...`);
        const geojson = {
            type: "FeatureCollection",
            name: baseFilename,
            crs: {
                type: "name",
                properties: { name: "urn:ogc:def:crs:OGC:1.3:CRS84" }
            },
            features: cleanFeatures
        };

        const jsonString = JSON.stringify(geojson, null, 2);
        const blob = new Blob([jsonString], { type: "application/geo+json;charset=utf-8;" });
        const downloadUrl = URL.createObjectURL(blob);

        const downloadAnchor = document.createElement('a');
        downloadAnchor.href = downloadUrl;
        downloadAnchor.download = `${baseFilename}.geojson`;
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();

        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
        showToast(`Berkas GeoJSON (${countStr} lembar) berhasil diunduh.`);

    } else if (format === 'shp') {
        if (typeof shpwrite === 'undefined') {
            alert("Pustaka generator Shapefile sedang dimuat. Mohon pastikan koneksi internet aktif dan coba lagi.");
            return;
        }

        const countStr = cleanFeatures.length.toLocaleString('id-ID');
        showToast(`Membuat & mengompres Shapefile (${countStr} lembar)... Harap tunggu sebentar.`);
        showGisStreamLoader(`Mengompres Shapefile (${countStr} lembar)...`, 70);

        const cleanGeojson = {
            type: "FeatureCollection",
            features: cleanFeatures
        };

        const shpOptions = {
            folder: baseFilename,
            filename: baseFilename,
            outputType: 'blob',
            types: {
                polygon: baseFilename
            }
        };

        try {
            // Gunakan shpwrite.zip langsung (berbasis Promise) untuk kontrol unduhan penuh
            const zipPromise = (typeof shpwrite.zip === 'function')
                ? shpwrite.zip(cleanGeojson, shpOptions)
                : null;

            if (zipPromise && typeof zipPromise.then === 'function') {
                zipPromise.then(blob => {
                    hideGisStreamLoader(`Shapefile Siap (${countStr} lembar)`);
                    const downloadBlob = (blob instanceof Blob) ? blob : new Blob([blob], { type: 'application/zip' });
                    const downloadUrl = URL.createObjectURL(downloadBlob);
                    const downloadAnchor = document.createElement('a');
                    downloadAnchor.href = downloadUrl;
                    downloadAnchor.download = `${baseFilename}.zip`;
                    document.body.appendChild(downloadAnchor);
                    downloadAnchor.click();
                    downloadAnchor.remove();
                    setTimeout(() => URL.revokeObjectURL(downloadUrl), 40000);
                    showToast(`Berkas Shapefile (${countStr} lembar) berhasil diunduh.`);
                }).catch(err => {
                    hideGisStreamLoader("Gagal membuat Shapefile", true);
                    console.error("Gagal membuat Shapefile:", err);
                    alert("Gagal mengekspor data ke Shapefile: " + (err.message || err));
                });
            } else if (typeof shpwrite.download === 'function') {
                shpwrite.download(cleanGeojson, shpOptions);
                hideGisStreamLoader(`Shapefile Siap (${countStr} lembar)`);
                showToast(`Berkas Shapefile (${countStr} lembar) berhasil diunduh.`);
            } else {
                hideGisStreamLoader("Modul tidak tersedia", true);
                alert("Fungsi shpwrite tidak tersedia pada modul sistem.");
            }
        } catch (e) {
            hideGisStreamLoader("Terjadi kesalahan", true);
            console.error("Kesalahan saat mengekspor Shapefile:", e);
            alert("Terjadi kesalahan saat mengekspor Shapefile: " + (e.message || e));
        }
    }
}

// FUNGSI NOTIFIKASI TOAST
function showToast(message) {
    const toast = document.getElementById('toast-notification');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// SALIN RINGKASAN HASIL ANALISIS SPASIAL / AOI KE CLIPBOARD
const btnCopyAoiSummary = document.getElementById('btn-copy-aoi-summary');
if (btnCopyAoiSummary) {
    btnCopyAoiSummary.addEventListener('click', function () {
        const aoiResultTextEl = document.getElementById('aoi-result-text');
        const textToCopy = lastSpatialSummaryText || (aoiResultTextEl ? aoiResultTextEl.innerText.trim() : '');
        if (!textToCopy) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(textToCopy).then(() => {
                showToast("Ringkasan analisis berhasil disalin.");
            }).catch(() => {
                fallbackCopyText(textToCopy);
            });
        } else {
            fallbackCopyText(textToCopy);
        }
    });
}

function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
    showToast("Ringkasan analisis berhasil disalin.");
}
