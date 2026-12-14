/**
 * js/aoi-spatial.js
 * Upload AOI (SHP/GeoJSON/KML), Fast PIP Ray-Casting, dan Ringkasan Spasial
 */

// LOGIKA UPLOAD AOI & ANALISIS
const btnTriggerUpload = document.getElementById('btn-trigger-upload');
const fileAoiInput = document.getElementById('file-aoi-input');
const dropZoneAoi = document.getElementById('drop-zone-aoi');

function processAoiFile(file) {
    if (!file) return;
    dismissInitialMapHint();

    const reader = new FileReader();
    const fileName = file.name.toLowerCase();
    tempUploadedAoiName = file.name;

    if (aoiGeoJsonLayer) { map.removeLayer(aoiGeoJsonLayer); aoiGeoJsonLayer = null; }
    if (aoiIntersectLayer) { map.removeLayer(aoiIntersectLayer); aoiIntersectLayer = null; }
    if (typeof btnReopenAoiResult !== 'undefined' && btnReopenAoiResult) {
        btnReopenAoiResult.style.display = 'none';
    }

    if (fileName.endsWith('.zip') || fileName.endsWith('.shp')) {
        reader.onload = function (event) {
            shp(event.target.result).then(function (geojson) {
                tempUploadedGeoJson = geojson; openModal('aoi-privacy-modal');
            }).catch(err => alert("Gagal membaca file Shapefile (.zip). Pastikan arsip berisi .shp, .shx, dan .dbf"));
        };
        reader.readAsArrayBuffer(file);
    }
    else if (fileName.endsWith('.kml')) {
        reader.onload = function (event) {
            const dom = new DOMParser().parseFromString(event.target.result, 'text/xml');
            tempUploadedGeoJson = toGeoJSON.kml(dom); openModal('aoi-privacy-modal');
        };
        reader.readAsText(file);
    }
    else if (fileName.endsWith('.geojson') || fileName.endsWith('.json')) {
        reader.onload = function (event) {
            try {
                tempUploadedGeoJson = JSON.parse(event.target.result); openModal('aoi-privacy-modal');
            } catch (err) { alert("Format GeoJSON tidak valid!"); }
        };
        reader.readAsText(file);
    } else {
        alert("Format file tidak didukung! Gunakan .shp (dalam .zip), .kml, atau .geojson");
    }
}

if (btnTriggerUpload && fileAoiInput) {
    btnTriggerUpload.addEventListener('click', (e) => {
        e.stopPropagation();
        fileAoiInput.click();
    });
}

if (fileAoiInput) {
    fileAoiInput.addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (file) {
            processAoiFile(file);
            fileAoiInput.value = ''; // Reset input agar file yang sama bisa diunggah ulang jika diinginkan
        }
    });
}

// HTML5 Drag & Drop untuk Drop Zone AOI
if (dropZoneAoi) {
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZoneAoi.addEventListener(eventName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dropZoneAoi.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'dragend'].forEach(eventName => {
        dropZoneAoi.addEventListener(eventName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dropZoneAoi.classList.remove('dragover');
        }, false);
    });

    dropZoneAoi.addEventListener('drop', function (e) {
        e.preventDefault();
        e.stopPropagation();
        dropZoneAoi.classList.remove('dragover');

        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files.length > 0) {
            processAoiFile(dt.files[0]);
        }
    }, false);
}

document.getElementById('btn-agree-aoi').addEventListener('click', async function () {
    closeModal('aoi-privacy-modal');
    dismissInitialMapHint();
    if (!tempUploadedGeoJson) return;

    const overlay = document.getElementById('loading-overlay');
    document.getElementById('loading-text-status').innerText = "Menganalisis irisan AOI dan memeriksa ketersediaan data...";
    overlay.style.display = 'flex';
    overlay.style.opacity = '1';

    // Pastikan data dimuat
    await ensureDataLoadedForSpatialQuery();
    isDataLoadedAndActive = true;

    setTimeout(() => {
        try {
            currentSpatialBounds = null;

            currentAoiPolygon = tempUploadedGeoJson;
            const aoiBbox = turf.bbox(tempUploadedGeoJson);
            currentAoiBbox = aoiBbox;
            currentAoiBboxPolygon = turf.bboxPolygon(aoiBbox);
            currentAoiRings = extractPolygonRings(tempUploadedGeoJson);

            if (aoiGeoJsonLayer) map.removeLayer(aoiGeoJsonLayer);
            if (aoiIntersectLayer) map.removeLayer(aoiIntersectLayer);

            aoiGeoJsonLayer = L.geoJSON(tempUploadedGeoJson, {
                style: { color: '#d32f2f', weight: 2, dashArray: '5, 5', fillOpacity: 0.05, fillColor: '#ffc107' }
            }).addTo(map);

            let totalAoiAreaM2 = 0;
            const aoiFeatures = tempUploadedGeoJson.features || [tempUploadedGeoJson];
            aoiFeatures.forEach(feat => { if (feat.geometry) totalAoiAreaM2 += turf.area(feat); });
            const totalAoiAreaKm2 = totalAoiAreaM2 / 1000000;

            let intersectedFeatures = [];
            let matchingRbiIndexFeatures = [];
            const candidateRbiFeatures = originalFeatures.filter(rbiFeat => {
                if (!rbiFeat.geometry) return false;
                const matchesSkala = selectedScales.length === 0 || isScaleMatched((rbiFeat.properties[keySkala] ?? '').toString(), selectedScales);
                return matchesSkala && turf.booleanIntersects(currentAoiBboxPolygon, rbiFeat);
            });

            candidateRbiFeatures.forEach(rbiFeat => {
                let intersectsAnyAoi = false;
                for (let i = 0; i < aoiFeatures.length; i++) {
                    const aoiFeat = aoiFeatures[i];
                    if (!aoiFeat.geometry) continue;
                    if (turf.booleanIntersects(aoiFeat, rbiFeat)) {
                        intersectsAnyAoi = true;
                        try {
                            const intersection = turf.intersect(aoiFeat, rbiFeat);
                            if (intersection) {
                                intersection.properties = rbiFeat.properties;
                                intersectedFeatures.push(intersection);
                            }
                        } catch (e) { }
                    }
                }
                if (intersectsAnyAoi) {
                    matchingRbiIndexFeatures.push(rbiFeat);
                }
            });

            selectedJobFilter = null;
            updateFiltersCascade();

            if (intersectedFeatures.length > 0) {
                aoiIntersectLayer = L.geoJSON(L.featureGroup(intersectedFeatures.map(f => L.geoJSON(f))).toGeoJSON(), {
                    style: { color: '#00e5ff', weight: 2.5, fillColor: '#00e5ff', fillOpacity: 0.65 },
                    onEachFeature: function (feature, layer) {
                        layer.on({
                            mouseover: function (e) {
                                e.target.setStyle({ weight: 3.5, color: '#00e5ff', fillOpacity: 0.85 });
                            },
                            mouseout: function (e) {
                                if (aoiIntersectLayer) aoiIntersectLayer.resetStyle(e.target);
                            },
                            click: function (e) {
                                const l = e.target;
                                const bounds = l.getBounds();
                                const centerLatLng = bounds.getCenter();
                                const props = feature.properties || {};
                                const nomor_peta = props.nomor_peta || props.NOMOR_PETA || props.nlp || props.NLP || '-';
                                const skala_peta = props[keySkala] || '-';
                                const thn_buat = props[keyThnBuat] || '-';
                                const numSc = getNumericScale(skala_peta);
                                const fmtSc = numSc > 0 ? `1:${numSc.toLocaleString('id-ID')}` : skala_peta;
                                const minX = bounds.getWest(), minY = bounds.getSouth(), maxX = bounds.getEast(), maxY = bounds.getNorth();

                                const popupHtml = `
                                    <div class="rbi-popup-card">
                                        <div class="rbi-popup-header" style="background: linear-gradient(135deg, #0288d1, #01579b);">
                                            <div class="rbi-popup-nlp">
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
                                                <span>${nomor_peta}</span>
                                            </div>
                                            <div class="rbi-popup-sub">Area Terpenuhi AOI</div>
                                        </div>
                                        <div class="rbi-popup-body">
                                            <div class="rbi-popup-row">
                                                <span class="rbi-popup-label">Skala Peta</span>
                                                <span class="rbi-popup-val" style="color: #0288d1;">${fmtSc}</span>
                                            </div>
                                            <div class="rbi-popup-row">
                                                <span class="rbi-popup-label">Tahun Pembuatan</span>
                                                <span class="rbi-popup-val">${thn_buat}</span>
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
                                        </div>
                                    </div>
                                `;
                                l.bindPopup(popupHtml, {
                                    maxWidth: 300,
                                    autoPan: true,
                                    autoPanPaddingTopLeft: [340, 75],
                                    autoPanPaddingBottomRight: [30, 150]
                                }).openPopup(centerLatLng);
                            }
                        });
                    }
                }).addTo(map);
                aoiIntersectLayer.bringToFront();
            }

            btnReopenAoiResult.style.display = 'flex';
            spatialBadgeText.innerText = `AOI: ${tempUploadedAoiName ? tempUploadedAoiName.split('.')[0] : 'Filter Aktif'}`;
            spatialBadge.style.display = 'flex';

            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.style.display = 'none';
                if (aoiGeoJsonLayer) { map.fitBounds(aoiGeoJsonLayer.getBounds(), { padding: [50, 50] }); }
                showSpatialAvailabilitySummary({
                    type: 'aoi',
                    name: tempUploadedAoiName || 'File AOI',
                    polygon: tempUploadedGeoJson,
                    intersectedFeatures: intersectedFeatures,
                    indexFeatures: matchingRbiIndexFeatures,
                    totalAoiAreaKm2: totalAoiAreaKm2
                });
            }, 300);

        } catch (error) {
            overlay.style.display = 'none';
            alert("Terjadi kesalahan komputasi geometri AOI.");
            console.error(error);
        }
    }, 50);
});

// FUNGSI MEMASTIKAN DATA TERMUAT UNTUK PENCARIAN SPASIAL (GEOCODING / AOI)
// Mendukung Fast Spatial Query (intersects BBOX ~0.7 detik) saat full cache nasional belum tersedia!
async function ensureDataLoadedForSpatialQuery(boundsHint = null) {
    const curMode = (currentDashboardTheme === 'dg') ? 'dg_termutakhir' : (selectModeLayer?.value || 'termutakhir');
    if (typeof isFullDatasetLoaded !== 'undefined' && isFullDatasetLoaded[curMode] && cachedData[curMode] && cachedData[curMode].length > 0) {
        originalFeatures = cachedData[curMode];
        currentLoadedMode = curMode;
        return originalFeatures;
    }
    if (cachedData[curMode] && cachedData[curMode].length > 0) {
        originalFeatures = cachedData[curMode];
        currentLoadedMode = curMode;
        if (typeof isFullDatasetLoaded !== 'undefined') isFullDatasetLoaded[curMode] = true;
        processAndRenderModeData(cachedData[curMode], curMode);
        return originalFeatures;
    }
    const localData = await getLocalCache(curMode);
    if (localData && localData.features && localData.features.length > 0) {
        cachedData[curMode] = localData.features;
        originalFeatures = localData.features;
        currentLoadedMode = curMode;
        if (typeof isFullDatasetLoaded !== 'undefined') isFullDatasetLoaded[curMode] = true;
        processAndRenderModeData(cachedData[curMode], curMode);
        return originalFeatures;
    }

    // FAST PATH: Jika ada batas wilayah/AOI aktif, unduh HANYA lembar yang bersinggungan (~0.6–1.5 detik)
    const activeBounds = boundsHint || currentAoiBbox || currentSpatialBounds;
    if (activeBounds && typeof fetchFeaturesByBounds === 'function') {
        await fetchFeaturesByBounds(curMode, activeBounds);
        return originalFeatures;
    }

    // Fallback: unduh penuh dari server BIG
    showGisStreamLoader("Mengunduh data untuk analisis ketersediaan...", 15);
    originalFeatures = [];
    currentLoadedMode = curMode;
    await loadDataForMode(curMode);
    return originalFeatures;
}

// ENGINE UNIVERSAL RINGKASAN KETERSEDIAAN DATA SPASIAL
// (Mendukung Geocoding Nama Wilayah, Reverse Geocoding Titik Koordinat, dan Upload AOI)
async function showSpatialAvailabilitySummary(options) {
    if (!options) return;
    lastSpatialSummaryData = options;

    const { type, name, bounds, polygon, intersectedFeatures, indexFeatures, totalAoiAreaKm2: inputAoiArea } = options;

    const modal = document.getElementById('aoi-result-modal');
    if (!modal) return;

    const titleEl = document.getElementById('spatial-modal-title-text');
    const locNameEl = document.getElementById('spatial-modal-loc-name');
    const resultTextEl = document.getElementById('aoi-result-text');

    if (titleEl) {
        if (type === 'aoi') titleEl.innerText = "Hasil Pemeriksaan Ketersediaan AOI";
        else if (type === 'reverse_geocoding') titleEl.innerText = "Ringkasan Ketersediaan Koordinat";
        else titleEl.innerText = "Ringkasan Ketersediaan Wilayah";
    }
    if (locNameEl) locNameEl.innerText = name || 'Wilayah Terpilih';
    if (resultTextEl) {
        resultTextEl.innerHTML = `
            <div style="padding:22px 14px; text-align:center; color:#475569; font-size:12px; display:flex; flex-direction:column; align-items:center; gap:10px;">
                <div class="recap-spinner" style="width:22px; height:22px; border-width:2.5px;"></div>
                <div style="font-weight:600; color:#1e293b;">Menganalisis ketersediaan data spasial...</div>
                <div style="font-size:11px; color:#64748b;">Menghitung irisan poligon untuk wilayah <b>${name || 'terpilih'}</b></div>
            </div>
        `;
    }

    if (spatialSummaryCard) {
        spatialSummaryCard.classList.remove('collapsed');
        if (iconCollapseSpatial) iconCollapseSpatial.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
        if (btnCollapseSpatialCard) btnCollapseSpatialCard.title = "Kecilkan Panel";
    }

    openModal('aoi-result-modal');
    if (typeof minimizeMapLegend === 'function') minimizeMapLegend();

    // Beri jeda 1 frame agar animasi spinner & batas poligon tampil mulus sebelum komputasi spasial
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 20)));

    // Pastikan data telah dimuat ke memori (menggunakan Fast Spatial Query bila cache nasional belum ada)
    await ensureDataLoadedForSpatialQuery(bounds || currentAoiBbox || currentSpatialBounds);

    // Jika browser baru / Incognito sedang streaming data dari server BIG, tahan tampilan loading
    // dan biarkan processAndRenderModeData() otomatis memanggil ulang fungsi ini begitu unduhan selesai
    if ((typeof isGisStreamingActive !== 'undefined' && isGisStreamingActive) || (!originalFeatures || originalFeatures.length === 0)) {
        if (!indexFeatures || indexFeatures.length === 0) {
            if (resultTextEl) {
                resultTextEl.innerHTML = `
                    <div style="padding:22px 14px; text-align:center; color:#475569; font-size:12px; display:flex; flex-direction:column; align-items:center; gap:10px;">
                        <div class="recap-spinner" style="width:22px; height:22px; border-width:2.5px;"></div>
                        <div style="font-weight:600; color:#1e293b;">Mengunduh data indeks dari server BIG...</div>
                        <div style="font-size:11px; color:#64748b;">Tabel ringkasan untuk <b>${name || 'wilayah ini'}</b> akan tampil otomatis begitu unduhan selesai.</div>
                    </div>
                `;
            }
            return;
        }
    }

    // 1. Hitung total luas wilayah pencarian (km²)
    let totalAreaKm2 = 0;
    if (type === 'aoi' && inputAoiArea && inputAoiArea > 0) {
        totalAreaKm2 = inputAoiArea;
    } else if (polygon) {
        const polyFeatures = polygon.features || [polygon];
        let totalM2 = 0;
        polyFeatures.forEach(f => {
            if (f.geometry && typeof turf !== 'undefined') {
                try { totalM2 += turf.area(f); } catch (e) { }
            }
        });
        totalAreaKm2 = totalM2 / 1000000;
    } else if (bounds && typeof bounds.getWest === 'function') {
        const west = bounds.getWest(), south = bounds.getSouth();
        const east = bounds.getEast(), north = bounds.getNorth();
        if (typeof turf !== 'undefined') {
            try {
                const bboxPoly = turf.bboxPolygon([west, south, east, north]);
                totalAreaKm2 = turf.area(bboxPoly) / 1000000;
            } catch (e) { }
        }
        if (totalAreaKm2 === 0) {
            const dLat = Math.abs(north - south) * 110.574;
            const dLon = Math.abs(east - west) * 111.320 * Math.cos(((north + south) / 2) * Math.PI / 180);
            totalAreaKm2 = dLat * dLon;
        }
    }

    // 2. Dapatkan fitur-fitur indeks RBI (kotak-kotak indeks) untuk analisis & download
    let candidateFeatures = [];
    if (indexFeatures && indexFeatures.length > 0) {
        candidateFeatures = indexFeatures;
    } else if (originalFeatures && originalFeatures.length > 0) {
        candidateFeatures = originalFeatures.filter(f => isFeatureInSpatialFilter(f));
    } else if (intersectedFeatures && intersectedFeatures.length > 0) {
        candidateFeatures = intersectedFeatures;
    }
    currentSpatialIntersectedFeatures = candidateFeatures;
    const dlCountBadge = document.getElementById('download-feature-count-badge');
    if (dlCountBadge) {
        dlCountBadge.innerText = `${candidateFeatures.length.toLocaleString('id-ID')} Lembar`;
    }

    // 3. Kelompokkan & Agregasi Berdasarkan Skala (O(N) dengan Set agar instan bahkan untuk Region 20.000+ lembar)
    const scaleMap = {};
    const allNlpSet = new Set();
    const allYears = new Set();
    const allMetodes = new Set();

    candidateFeatures.forEach(feat => {
        const p = feat.properties || {};
        const rawSc = (p[keySkala] ?? '').toString().trim() || 'Lainnya';
        const nlp = (p['nomor_peta'] || p['nlp'] || p['no_peta'] || p['nama_peta'] || p[keyNamaPek] || '').toString().trim();
        if (nlp) allNlpSet.add(nlp);

        const yr = (p[keyThnBuat] ?? '').toString().trim();
        if (yr && yr !== '-' && yr !== 'undefined' && yr !== 'null') allYears.add(yr);

        const met = (p[keyMetode] || p[keyJenisDg] || p[keySbrData] || '').toString().trim();
        if (met && met !== '-' && met !== 'undefined' && met !== 'null') allMetodes.add(met);

        if (!scaleMap[rawSc]) {
            scaleMap[rawSc] = {
                rawScale: rawSc,
                numScale: getNumericScale(rawSc),
                count: 0,
                areaM2: 0,
                years: new Set(),
                metodes: new Set(),
                nlps: []
            };
        }
        scaleMap[rawSc].count++;
        if (nlp && scaleMap[rawSc].nlps.length < 5) {
            scaleMap[rawSc].nlps.push(nlp);
        }
        if (yr && yr !== '-' && yr !== 'undefined') scaleMap[rawSc].years.add(yr);
        if (met && met !== '-' && met !== 'undefined') scaleMap[rawSc].metodes.add(met);
    });
    const allNlpList = Array.from(allNlpSet);

    // Akumulasi luas tertutup per skala (prioritaskan atribut luas BIG yang sudah terhitung agar 100x lebih cepat dari turf.area)
    const hasCustomIntersection = (intersectedFeatures && intersectedFeatures.length > 0);
    const areaSourceFeatures = hasCustomIntersection ? intersectedFeatures : candidateFeatures;

    areaSourceFeatures.forEach(feat => {
        const p = feat.properties || {};
        const rawSc = (p[keySkala] ?? '').toString().trim() || 'Lainnya';
        if (!scaleMap[rawSc]) return;

        let fAreaM2 = 0;
        if (!hasCustomIntersection) {
            const rawLuas = parseFloat(p[keyLuas]);
            if (rawLuas > 0) fAreaM2 = rawLuas * 1000000;
        }
        if (fAreaM2 === 0 && typeof turf !== 'undefined' && feat.geometry) {
            try { fAreaM2 = turf.area(feat); } catch (e) { }
        }
        scaleMap[rawSc].areaM2 += fAreaM2;
    });

    // Urutkan skala dari terkecil ke terbesar pembagi (misal: 1:1.000 -> 1:5.000 -> 1:25.000 -> 1:50.000)
    const sortedScales = Object.values(scaleMap).sort((a, b) => {
        if (a.numScale > 0 && b.numScale > 0) return a.numScale - b.numScale;
        return a.rawScale.localeCompare(b.rawScale);
    });

    // Hitung persentase cakupan
    let maxCoveredKm2 = 0;
    sortedScales.forEach(s => {
        const scKm2 = s.areaM2 / 1000000;
        if (scKm2 > maxCoveredKm2) maxCoveredKm2 = scKm2;
    });

    let overallCoveragePct = 0;
    if (totalAreaKm2 > 0) {
        overallCoveragePct = Math.min(100, Math.round((maxCoveredKm2 / totalAreaKm2) * 100));
    } else if (candidateFeatures.length > 0) {
        overallCoveragePct = 100;
    }

    // Rentang tahun keseluruhan
    const sortedYears = Array.from(allYears).map(Number).filter(n => !isNaN(n) && n > 1900).sort((a, b) => a - b);
    let yearRangeStr = '-';
    if (sortedYears.length === 1) yearRangeStr = sortedYears[0].toString();
    else if (sortedYears.length > 1) yearRangeStr = `${sortedYears[0]} - ${sortedYears[sortedYears.length - 1]}`;

    // Bangun baris tabel rincian per skala
    let tableRowsHtml = '';
    sortedScales.forEach(scItem => {
        const numVal = scItem.numScale;
        const labelSc = (numVal > 0) ? `1:${numVal.toLocaleString('id-ID')}` : scItem.rawScale;
        const scKm2 = scItem.areaM2 / 1000000;
        let scPct = totalAreaKm2 > 0 ? Math.min(100, Math.round((scKm2 / totalAreaKm2) * 100)) : 100;

        const isBboxMode = (type === 'geocoding' && !polygon);
        let scBadge = '';
        if (isBboxMode) {
            scBadge = scItem.count > 0
                ? `<span style="display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; padding: 2px 8px; border-radius: 12px; font-size: 9.5px; font-weight: 700; line-height: 1.2;">Tersedia</span>`
                : `<span style="display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 2px 7px; border-radius: 12px; font-size: 9.5px; font-weight: 700; line-height: 1.2;">Belum Ada</span>`;
        } else if (scPct >= 95) {
            scBadge = `<span style="display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; background: #e8f5e9; color: #1b5e20; border: 1px solid #a5d6a7; padding: 2px 7px; border-radius: 12px; font-size: 9.5px; font-weight: 700; line-height: 1.2;">Tersedia Penuh</span>`;
        } else if (scPct > 0) {
            scBadge = `<span style="display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; background: #fff8e1; color: #b45309; border: 1px solid #fde68a; padding: 2px 7px; border-radius: 12px; font-size: 9.5px; font-weight: 700; line-height: 1.2;">Sebagian (~${scPct}%)</span>`;
        } else {
            scBadge = `<span style="display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 2px 7px; border-radius: 12px; font-size: 9.5px; font-weight: 700; line-height: 1.2;">Belum Ada</span>`;
        }

        const yearsArr = Array.from(scItem.years).map(Number).filter(n => !isNaN(n)).sort((a, b) => b - a).join(', ') || '-';
        const metArr = Array.from(scItem.metodes).slice(0, 2).join(', ') || '-';

        tableRowsHtml += `
            <tr style="border-bottom: 1px solid #f1f5f9; cursor: pointer;" onclick="filterAndZoomScaleFromSpatial('${numVal}')" title="Klik untuk memfilter peta ke skala ${labelSc} &amp; zoom ke cakupannya">
                <td style="padding: 6px 6px; font-weight: 700; color: #0284c7; white-space: nowrap;">${labelSc}</td>
                <td style="padding: 6px 5px; text-align: right; font-weight: 700; color: #0f172a; white-space: nowrap;">${scItem.count.toLocaleString('id-ID')}</td>
                <td style="padding: 6px 6px; text-align: right; color: #334155; white-space: nowrap;">${scKm2 > 0 ? scKm2.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' km²' : '-'}</td>
                <td style="padding: 6px 5px; color: #475569; font-size: 10px; max-width: 68px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${yearsArr}">${yearsArr}</td>
                <td style="padding: 6px 5px; color: #475569; font-size: 10px; max-width: 88px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${Array.from(scItem.metodes).join(', ')}">${metArr}</td>
                <td style="padding: 6px 5px; text-align: center; white-space: nowrap;">${scBadge}</td>
            </tr>
        `;
    });

    // Alert status banner
    const isBboxQuery = (type === 'geocoding' && !polygon);
    let alertBannerHtml = '';
    if (candidateFeatures.length === 0) {
        alertBannerHtml = `
            <div style="background:#fef2f2; color:#991b1b; border:1px solid #fecaca; padding:10px 14px; border-radius:8px; font-size:12px; margin-bottom:12px; display:flex; align-items:center; gap:8px;">
                <span style="font-size:16px;">⚠️</span>
                <div><strong>Data Belum Tersedia:</strong> Belum ditemukan lembar indeks peta pada area ini untuk tema layer yang aktif saat ini.</div>
            </div>
        `;
    } else if (isBboxQuery) {
        alertBannerHtml = `
            <div style="background:#f0f9ff; color:#075985; border:1px solid #bae6fd; padding:9px 12px; border-radius:8px; font-size:11.5px; margin-bottom:12px; display:flex; align-items:center; gap:8px;">
                <span style="font-size:15px;">🗺️</span>
                <div><strong>Indeks Ditemukan (${sortedScales.length} Skala):</strong> Pencarian wilayah menggunakan kotak batas perkiraan (<i>Bounding Box</i>). Untuk analisis % cakupan presisi, gunakan fitur <b>Upload AOI</b> (.shp/.geojson).</div>
            </div>
        `;
    } else if (overallCoveragePct >= 95) {
        alertBannerHtml = `
            <div style="background:#f0fdf4; color:#166534; border:1px solid #bbf7d0; padding:10px 14px; border-radius:8px; font-size:12px; margin-bottom:12px; display:flex; align-items:center; gap:8px;">
                <span style="font-size:16px;">✅</span>
                <div><strong>Cakupan Lengkap (100%):</strong> Seluruh area AOI telah ter-cover oleh data indeks peta BIG.</div>
            </div>
        `;
    } else {
        alertBannerHtml = `
            <div style="background:#fffbeb; color:#92400e; border:1px solid #fde68a; padding:10px 14px; border-radius:8px; font-size:12px; margin-bottom:12px; display:flex; align-items:center; gap:8px;">
                <span style="font-size:16px;">ℹ️</span>
                <div><strong>Cakupan Sebagian (~${overallCoveragePct}%):</strong> Ditemukan data pada beberapa skala, namun terdapat bagian AOI yang belum terpetakan.</div>
            </div>
        `;
    }

    // Kartu Ringkasan KPI
    const areaCardTitle = isBboxQuery ? 'Luas BBOX' : 'Luas AOI';
    const areaCardSub = isBboxQuery ? 'km² Kotak Batas' : 'km² Poligon AOI';
    const kpiCardsHtml = `
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                <div style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">Total Indeks</div>
                <div style="font-size: 17px; font-weight: 800; color: #0284c7; margin-top: 2px;">${candidateFeatures.length.toLocaleString('id-ID')}</div>
                <div style="font-size: 9.5px; color: #94a3b8;">Lembar Peta</div>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                <div style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">${areaCardTitle}</div>
                <div style="font-size: 17px; font-weight: 800; color: #0f766e; margin-top: 2px;">${totalAreaKm2 > 0 ? totalAreaKm2.toLocaleString('id-ID', { maximumFractionDigits: 1 }) : '-'}</div>
                <div style="font-size: 9.5px; color: #94a3b8;">${areaCardSub}</div>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                <div style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">Skala Tersedia</div>
                <div style="font-size: 17px; font-weight: 800; color: #e65100; margin-top: 2px;">${sortedScales.length}</div>
                <div style="font-size: 9.5px; color: #94a3b8;">Tingkat Skala</div>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                <div style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">Rentang Tahun</div>
                <div style="font-size: 14px; font-weight: 800; color: #4338ca; margin-top: 4px;">${yearRangeStr}</div>
                <div style="font-size: 9.5px; color: #94a3b8;">Tahun Data</div>
            </div>
        </div>
    `;

    // Tabel Rincian per Skala
    let tableContainerHtml = '';
    if (sortedScales.length > 0) {
        tableContainerHtml = `
            <div style="margin-top: 10px;">
                <div style="font-weight: 700; font-size: 11.5px; color: #334155; margin-bottom: 6px; display:flex; justify-content:space-between; align-items:center;">
                    <span>Rincian Indeks per Skala:</span>
                    <span style="font-size:10px; font-weight:normal; color:#64748b;">(Klik baris skala untuk memfilter &amp; zoom peta)</span>
                </div>
                <div style="max-height: 220px; overflow-y: auto; overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 8px;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 10.5px; background: #ffffff;">
                        <thead>
                            <tr style="background: #f1f5f9; color: #475569; position: sticky; top: 0; z-index: 1;">
                                <th style="padding: 6px 6px; text-align: left; border-bottom: 1px solid #cbd5e1; white-space: nowrap;">Skala</th>
                                <th style="padding: 6px 5px; text-align: right; border-bottom: 1px solid #cbd5e1; white-space: nowrap;">NLP</th>
                                <th style="padding: 6px 6px; text-align: right; border-bottom: 1px solid #cbd5e1; white-space: nowrap;">Luas</th>
                                <th style="padding: 6px 6px; text-align: left; border-bottom: 1px solid #cbd5e1; white-space: nowrap;">Tahun</th>
                                <th style="padding: 6px 6px; text-align: left; border-bottom: 1px solid #cbd5e1; white-space: nowrap;">Metode</th>
                                <th style="padding: 6px 6px; text-align: center; border-bottom: 1px solid #cbd5e1; white-space: nowrap;">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRowsHtml}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    // Contoh nomor lembar peta
    let sampleNlpHtml = '';
    if (allNlpList.length > 0) {
        const sampleList = allNlpList.slice(0, 8).join(', ');
        sampleNlpHtml = `
            <div style="margin-top: 10px; padding: 7px 10px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; font-size: 10.5px; color: #475569;">
                <strong>Contoh Lembar Peta (NLP):</strong> ${sampleList}${allNlpList.length > 8 ? ` ... (+${allNlpList.length - 8} lembar lainnya)` : ''}
            </div>
        `;
    }

    if (resultTextEl) {
        resultTextEl.innerHTML = `
            ${alertBannerHtml}
            ${kpiCardsHtml}
            ${tableContainerHtml}
            ${sampleNlpHtml}
        `;
    }

    // Format plain-text untuk Salin Ringkasan
    let summaryText = `RINGKASAN KETERSEDIAAN DATA SPASIAL BIG\n`;
    summaryText += `==========================================\n`;
    summaryText += `Wilayah/Lokasi : ${name}\n`;
    summaryText += `Luas Wilayah   : ${totalAreaKm2 > 0 ? totalAreaKm2.toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' km²' : '-'}\n`;
    summaryText += `Total Indeks   : ${candidateFeatures.length} Lembar Peta\n`;
    summaryText += `Rentang Tahun  : ${yearRangeStr}\n`;
    summaryText += `Status Cakupan : ${overallCoveragePct >= 95 ? 'Tersedia Penuh (100%)' : (overallCoveragePct > 0 ? `Tersedia Sebagian (~${overallCoveragePct}%)` : 'Belum Tersedia')}\n\n`;
    summaryText += `RINCIAN PER SKALA:\n`;
    sortedScales.forEach(s => {
        const numVal = s.numScale;
        const labelSc = (numVal > 0) ? `1:${numVal.toLocaleString('id-ID')}` : s.rawScale;
        const yearsArr = Array.from(s.years).join(', ') || '-';
        const scKm2 = (s.areaM2 / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 });
        summaryText += `- Skala ${labelSc}: ${s.count} lembar (${scKm2} km²), Tahun: ${yearsArr}\n`;
    });
    summaryText += `\nDiperoleh dari WebGIS Portal Indeks BIG (https://tanahair.indonesia.go.id)`;
    lastSpatialSummaryText = summaryText;

    // WhatsApp link
    const targetWaNumber = "628111195005";
    const btnWaAkses = document.getElementById('btn-wa-akses');
    const btnWaPenyediaan = document.getElementById('btn-wa-penyediaan');

    const scalesOverview = sortedScales.map(s => {
        const n = s.numScale;
        return (n > 0) ? `1:${n.toLocaleString('id-ID')}` : s.rawScale;
    }).join(', ') || '-';

    if (overallCoveragePct >= 95) {
        const textBaseAkses = `Halo Layanan Informasi BIG, saya ingin mengajukan permohonan akses data peta untuk wilayah [${name}] (luas ~${totalAreaKm2.toFixed(1)} km²). Hasil analisis mandiri menunjukkan ketersediaan data ${candidateFeatures.length} lembar pada skala ${scalesOverview}. Mohon arahan petunjuk teknis lebih lanjut. Terima kasih.`;
        if (btnWaAkses) {
            btnWaAkses.href = `https://wa.me/${targetWaNumber}?text=${encodeURIComponent(textBaseAkses)}`;
            btnWaAkses.style.display = 'flex';
        }
        if (btnWaPenyediaan) btnWaPenyediaan.style.display = 'none';
    } else {
        const textBasePenyediaan = `Halo Layanan BIG, berdasarkan visualisasi portal indeks, wilayah [${name}] (luas ~${totalAreaKm2.toFixed(1)} km²) baru terpenuhi sekitar ${overallCoveragePct}%. Oleh karena itu, saya ingin mengajukan permohonan koordinasi/penyediaan peta baru untuk area kosong tersebut. Terima kasih.`;
        if (btnWaPenyediaan) {
            btnWaPenyediaan.href = `https://wa.me/${targetWaNumber}?text=${encodeURIComponent(textBasePenyediaan)}`;
            btnWaPenyediaan.style.display = 'flex';
        }
        if (btnWaAkses) btnWaAkses.style.display = 'none';
    }

    if (btnReopenAoiResult) btnReopenAoiResult.style.display = 'flex';
    if (typeof syncAoiTabBadge === 'function') syncAoiTabBadge();
    // Ciutkan legenda otomatis agar kartu Ringkasan Spasial tidak bertabrakan dengan Legenda di pojok kanan bawah
    if (typeof minimizeMapLegend === 'function') minimizeMapLegend();
}

// AKSI KLIK BARIS SKALA PADA TABEL HASIL ANALISIS SPASIAL / AOI:
// Filter peta ke skala terpilih (di dalam batas AOI/wilayah), ciutkan kartu ringkasan, lalu zoom ke cakupannya
window.filterAndZoomScaleFromSpatial = function (scaleNum) {
    const targetStr = scaleNum.toString();
    isDefaultScaleLoaded = true;
    isAllScalesSelected = false;

    // Cari nilai kanonik yang cocok di checkbox skala agar sinkron penuh
    let canonicalVal = targetStr;
    if (scaleCheckboxContainer) {
        const cbs = Array.from(scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]'));
        const matchedCb = cbs.find(cb => isScaleMatched(cb.value, [targetStr]));
        if (matchedCb) canonicalVal = matchedCb.value;
    }

    selectedScales = [canonicalVal];
    if (scaleCheckboxContainer) {
        scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            const match = isScaleMatched(cb.value, [canonicalVal]);
            cb.checked = match;
            cb.closest('.ux-checkbox-item')?.classList.toggle('checked', match);
        });
    }
    updateScaleDropdownLabel();
    activeTimelineYear = null;
    selectedJobFilter = null;
    stopTimelineAnimation();

    // Ciutkan kartu Ringkasan Spasial agar peta yang baru difilter langsung terlihat jelas
    const spatialCard = document.getElementById('spatial-summary-card');
    const iconCollapse = document.getElementById('icon-collapse-spatial');
    if (spatialCard && !spatialCard.classList.contains('collapsed')) {
        spatialCard.classList.add('collapsed');
        if (iconCollapse) iconCollapse.style.transform = 'rotate(180deg)';
    }

    if (isDataLoadedAndActive) {
        updateFiltersCascade();
    } else {
        applySelectedFilters();
    }
    updateActiveFilterChips();

    // Zoom ke cakupan skala terpilih di dalam wilayah/AOI
    if (typeof window.zoomToScaleExtent === 'function') {
        setTimeout(() => { window.zoomToScaleExtent(scaleNum); }, 120);
    }

    const numVal = getNumericScale(canonicalVal);
    const labelText = numVal > 0 ? `1:${numVal.toLocaleString('id-ID')}` : canonicalVal;
    if (typeof showToast === 'function') {
        showToast(`Peta difilter ke skala ${labelText} pada wilayah aktif.`);
    }
};


// ============================================================
// PRE-PROCESSING POLIGON AOI KE DALAM RING BBOX & ARRAY UNTUK FAST PIP (MIKRODETIK)
// ============================================================
function extractPolygonRings(geojson) {
    const rings = [];
    if (!geojson) return rings;
    const features = geojson.features || (geojson.type === 'Feature' ? [geojson] : (geojson.type === 'Polygon' || geojson.type === 'MultiPolygon' ? [{ geometry: geojson }] : []));

    for (let i = 0; i < features.length; i++) {
        const geom = features[i].geometry || features[i];
        if (!geom) continue;

        let ringSets = [];
        if (geom.type === 'Polygon') {
            if (geom.coordinates && geom.coordinates.length > 0) ringSets.push(geom.coordinates[0]);
        } else if (geom.type === 'MultiPolygon') {
            if (geom.coordinates) {
                for (let p = 0; p < geom.coordinates.length; p++) {
                    if (geom.coordinates[p] && geom.coordinates[p].length > 0) ringSets.push(geom.coordinates[p][0]);
                }
            }
        }

        for (let r = 0; r < ringSets.length; r++) {
            const ring = ringSets[r];
            if (!ring || ring.length < 3) continue;
            let rMinX = ring[0][0], rMaxX = ring[0][0], rMinY = ring[0][1], rMaxY = ring[0][1];
            for (let j = 1; j < ring.length; j++) {
                const x = ring[j][0], y = ring[j][1];
                if (x < rMinX) rMinX = x;
                if (x > rMaxX) rMaxX = x;
                if (y < rMinY) rMinY = y;
                if (y > rMaxY) rMaxY = y;
            }
            rings.push({
                bbox: [rMinX, rMinY, rMaxX, rMaxY],
                ring: ring
            });
        }
    }
    return rings;
}

// RAY-CASTING POINT-IN-POLYGON ALGORITHM BERKECEPATAN MIKRODETIK
function pointInPolygonRing(x, y, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const xi = ring[i][0], yi = ring[i][1];
        const xj = ring[j][0], yj = ring[j][1];

        const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

// HELPER CEPAT O(1): CEK APAKAH SEGMEN GARIS (ax,ay)-(bx,by) MEMOTONG KOTAK BBOX [minX,minY,maxX,maxY]
function segmentIntersectsBbox(ax, ay, bx, by, box) {
    const [minX, minY, maxX, maxY] = box;
    if ((ax < minX && bx < minX) || (ax > maxX && bx > maxX) ||
        (ay < minY && by < minY) || (ay > maxY && by > maxY)) {
        return false;
    }
    if ((ax >= minX && ax <= maxX && ay >= minY && ay <= maxY) ||
        (bx >= minX && bx <= maxX && by >= minY && by <= maxY)) {
        return true;
    }
    // Liang-Barsky parametric clipping
    let t0 = 0, t1 = 1;
    const dx = bx - ax, dy = by - ay;
    const p = [-dx, dx, -dy, dy];
    const q = [ax - minX, maxX - ax, ay - minY, maxY - ay];
    for (let i = 0; i < 4; i++) {
        if (p[i] === 0) {
            if (q[i] < 0) return false;
        } else {
            const t = q[i] / p[i];
            if (p[i] < 0) {
                if (t > t1) return false;
                if (t > t0) t0 = t;
            } else {
                if (t < t0) return false;
                if (t < t1) t1 = t;
            }
        }
    }
    return t0 <= t1;
}

// 2-PHASE SPATIAL FILTERING ENGINE (AOI UPLOAD + GEOCODER SEARCH BOX)
function isFeatureInSpatialFilter(feature) {
    const fBox = feature._bbox || computeFeatureBbox(feature);

    // 1. Evaluasi AOI Upload / Poligon Batas Administrasi Resmi BIG
    if (currentAoiPolygon && currentAoiBbox) {
        if (!fBox) return false;

        // FASE 1 AOI (Broad-Phase): Uji Bounding Box Overlap O(1) < 0.001ms
        if (fBox[0] > currentAoiBbox[2] || fBox[2] < currentAoiBbox[0] || fBox[1] > currentAoiBbox[3] || fBox[3] < currentAoiBbox[1]) {
            return false;
        }

        // FASE 2 AOI (Narrow-Phase): Fast Ray-Casting PIP + Liang-Barsky Edge Clipping per ring pulau
        if (currentAoiRings && currentAoiRings.length > 0) {
            const fCenter = feature._center;
            for (let r = 0; r < currentAoiRings.length; r++) {
                const ar = currentAoiRings[r];
                if (fBox[0] > ar.bbox[2] || fBox[2] < ar.bbox[0] || fBox[1] > ar.bbox[3] || fBox[3] < ar.bbox[1]) {
                    continue;
                }
                // Ring pulau berada sepenuhnya di dalam kotak lembar peta
                if (ar.bbox[0] >= fBox[0] && ar.bbox[2] <= fBox[2] && ar.bbox[1] >= fBox[1] && ar.bbox[3] <= fBox[3]) {
                    return true;
                }
                // Pusat atau salah satu sudut lembar peta berada di dalam poligon ring
                if (fCenter && pointInPolygonRing(fCenter[0], fCenter[1], ar.ring)) {
                    return true;
                }
                if (pointInPolygonRing(fBox[0], fBox[1], ar.ring) ||
                    pointInPolygonRing(fBox[2], fBox[1], ar.ring) ||
                    pointInPolygonRing(fBox[2], fBox[3], ar.ring) ||
                    pointInPolygonRing(fBox[0], fBox[3], ar.ring)) {
                    return true;
                }
                // Uji cepat apakah ada tepi segmen poligon ring yang memotong/masuk ke kotak lembar peta
                const ring = ar.ring;
                for (let j = 0, len = ring.length - 1; j < len; j++) {
                    if (segmentIntersectsBbox(ring[j][0], ring[j][1], ring[j + 1][0], ring[j + 1][1], fBox)) {
                        return true;
                    }
                }
            }
            return false;
        }
        return true;
    }

    // 2. Evaluasi Geocoder Bounding Box
    if (currentSpatialBounds) {
        if (!fBox) return false;
        const sMinX = currentSpatialBounds.getWest(), sMaxX = currentSpatialBounds.getEast();
        const sMinY = currentSpatialBounds.getSouth(), sMaxY = currentSpatialBounds.getNorth();
        return !(fBox[0] > sMaxX || fBox[2] < sMinX || fBox[1] > sMaxY || fBox[3] < sMinY);
    }

    return true;
}

// HELPER PENCOCOKAN FILTER PAKET PEKERJAAN & SPESIFIKASI
function isJobFilterMatched(feature) {
    if (selectedJobFilter === null) return true;
    const p = feature.properties || {};
    const jName = (p[keyNamaPek] || '-').toString().trim();
    const col1 = currentDashboardTheme === 'dg' ? (p[keyJenisDg] || '-').toString().trim() : (p[keySbrData] || '-').toString().trim();
    const col2 = currentDashboardTheme === 'dg' ? (p[keyResolusi] || '-').toString().trim() : (p[keyMetode] || '-').toString().trim();
    const compKey = `${jName}|||${col1}|||${col2}`;
    return selectedJobFilter === compKey || selectedJobFilter === jName;
}
