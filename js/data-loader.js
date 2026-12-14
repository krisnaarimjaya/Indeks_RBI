/**
 * js/data-loader.js
 * Progressive GIS Streaming Loader & Chunked GeoJSON Fetcher
 */

// ============================================================
// SISTEM INDIKATOR PROGRESSIVE STREAMING DATA SPASIAL (POJOK KANAN BAWAH PETA)
// ============================================================
let gisStreamTimeout = null;

// ============================================================
// ON-DEMAND PARTITIONED CACHE & FAST SPATIAL QUERY ENGINE
// ============================================================
const isFullDatasetLoaded = { termutakhir: false, lengkap: false, dg_termutakhir: false };
const loadedScalePartitions = { termutakhir: new Set(), lengkap: new Set(), dg_termutakhir: new Set() };
const partialFeaturePools = { termutakhir: new Map(), lengkap: new Map(), dg_termutakhir: new Map() };
const liveFilterCatalog = { termutakhir: null, lengkap: null, dg_termutakhir: null };

// KATALOG ATRIBUT LIVE DARI SERVER BIG (returnDistinctValues=true & returnGeometry=false)
// Hanya ~48–108 baris (~5 KB, ~0.3 detik) agar Cascading Filter 100% akurat sesuai database live tanpa unduh geometri!
async function fetchLiveFilterCatalog(mode) {
    if (liveFilterCatalog[mode] && liveFilterCatalog[mode].length > 0) {
        return liveFilterCatalog[mode];
    }
    const serviceUrl = serviceUrls[mode];
    if (!serviceUrl) return null;

    const fieldsByMode = {
        termutakhir: 'skala_peta,thn_buat,metode,status_mutakhir',
        lengkap: 'skala_peta,thn_buat,metode',
        dg_termutakhir: 'skala_peta,thn_buat,jenis_dg,resolusi_spasial,status_mutakhir'
    };
    const outFields = fieldsByMode[mode] || 'skala_peta,thn_buat,metode';

    try {
        const params = new URLSearchParams({
            where: '1=1',
            outFields: outFields,
            returnDistinctValues: 'true',
            returnGeometry: 'false',
            f: 'json'
        });
        const resp = await fetch(`${serviceUrl}/query?${params.toString()}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        if (data.error || !Array.isArray(data.features)) return null;

        // Konversi ke format pseudo-feature { properties } agar langsung kompatibel dengan semua helper cascading filter
        const rows = data.features
            .map(f => ({ properties: f.attributes || {} }))
            .filter(r => {
                const sc = (r.properties.skala_peta ?? '').toString().trim();
                return sc !== '' && sc !== 'null' && sc !== 'undefined';
            });

        if (rows.length > 0) {
            liveFilterCatalog[mode] = rows;
            return rows;
        }
    } catch (e) {
        console.warn(`Live filter catalog (${mode}) fallback ke katalog lokal:`, e);
    }
    return null;
}

function getFeatureDedupKey(f, fallbackIdx = 0) {
    if (f.id !== undefined && f.id !== null) return `id:${f.id}`;
    const p = f.properties || {};
    const oid = p.OBJECTID ?? p.objectid ?? p.FID ?? p.fid ?? p.gid ?? p.id;
    if (oid !== undefined && oid !== null) return `oid:${oid}`;
    const sc = p.skala_peta || p.skala || '';
    const nlp = p.nomor_peta || p.nlp || p.no_peta || '';
    const thn = p.thn_buat || p.tahun || '';
    if (sc || nlp) return `attr:${sc}|${nlp}|${thn}`;
    return `idx:${fallbackIdx}_${Math.random().toString(36).slice(2, 7)}`;
}

function detectPropertyKeysFromFeatures(featuresList) {
    if (!featuresList || featuresList.length === 0) return;
    const sampleProps = featuresList[0].properties || {};
    for (let k in sampleProps) {
        const lk = k.toLowerCase();
        if (lk === 'skala_peta' || lk === 'skala') keySkala = k;
        if (lk === 'thn_buat' || lk === 'tahun' || lk === 'thn' || lk === 'tahun_akuisisi') keyThnBuat = k;
        if (lk === 'luas' || lk === 'shape_area' || lk === 'shape.area') keyLuas = k;
        if (lk === 'nama_pek' || lk === 'nama_pekerjaan' || lk === 'nama_paket_pekerjaan') keyNamaPek = k;
        if (lk === 'metode' || lk === 'metode_pembuatan') keyMetode = k;
        if (lk === 'sbr_data' || lk === 'sumber_data' || lk === 'sumber') keySbrData = k;
        if (lk === 'jenis_dg') keyJenisDg = k;
        if (lk === 'resolusi_spasial' || lk === 'resolusi') keyResolusi = k;
        if (lk === 'akurasi') keyAkurasi = k;
        if (lk === 'status_mutakhir') keyStatusMutakhir = k;
    }
}

function mergeFeaturesIntoModePool(mode, newFeatures) {
    if (!partialFeaturePools[mode]) partialFeaturePools[mode] = new Map();
    const pool = partialFeaturePools[mode];
    for (let i = 0; i < newFeatures.length; i++) {
        const f = newFeatures[i];
        if (!f || !f.geometry) continue;
        computeFeatureBbox(f);
        const key = getFeatureDedupKey(f, i);
        if (!pool.has(key)) {
            pool.set(key, f);
        }
    }
    const merged = Array.from(pool.values());
    for (let i = 0; i < merged.length; i++) {
        merged[i]._uid = i;
    }
    originalFeatures = merged;
    currentLoadedMode = mode;
    detectPropertyKeysFromFeatures(originalFeatures);
    return originalFeatures;
}

// Helper: Query langsung ke ArcGIS REST GeoServices BIG dengan paginasi otomatis (Promise)
async function queryBigMapServerGeoJson(serviceUrl, extraParams = {}, onProgress = null) {
    const limit = 2000;
    let offset = 0;
    const allFeatures = [];

    while (true) {
        const params = new URLSearchParams({
            where: extraParams.where || '1=1',
            outFields: '*',
            returnGeometry: 'true',
            outSR: '4326',
            resultOffset: String(offset),
            resultRecordCount: String(limit),
            f: 'geojson'
        });
        if (extraParams.geometry) {
            params.set('geometry', extraParams.geometry);
            params.set('geometryType', 'esriGeometryEnvelope');
            params.set('inSR', '4326');
            params.set('spatialRel', 'esriSpatialRelIntersects');
        }

        const resp = await fetch(`${serviceUrl}/query?${params.toString()}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} dari server BIG`);
        const fc = await resp.json();
        if (fc.error) throw new Error(fc.error.message || 'ArcGIS Server Error');

        const batch = Array.isArray(fc.features) ? fc.features : [];
        for (let i = 0; i < batch.length; i++) {
            allFeatures.push(batch[i]);
        }

        if (typeof onProgress === 'function') {
            onProgress(allFeatures.length, batch.length);
        }

        const exceeded = Boolean(fc.exceededTransferLimit || (fc.properties && fc.properties.exceededTransferLimit));
        if (batch.length < limit && !exceeded) {
            break;
        }
        offset += batch.length;
        if (batch.length === 0) break;
    }
    return allFeatures;
}

// TAHAP 1: FAST SPATIAL QUERY (INTERSECTS BBOX) — ~0.6–1.5 DETIK UNTUK 1 KABUPATEN / KECAMATAN / PROVINSI
async function fetchFeaturesByBounds(mode, boundsOrBbox) {
    if (isFullDatasetLoaded[mode] && cachedData[mode] && cachedData[mode].length > 0) {
        originalFeatures = cachedData[mode];
        currentLoadedMode = mode;
        return originalFeatures;
    }

    // Cek apakah full cache sudah ada di IndexedDB lokal
    const fullLocal = await getLocalCache(mode);
    if (fullLocal && fullLocal.features && fullLocal.features.length > 0) {
        cachedData[mode] = fullLocal.features;
        isFullDatasetLoaded[mode] = true;
        processAndRenderModeData(cachedData[mode], mode);
        return originalFeatures;
    }

    let xmin, ymin, xmax, ymax;
    if (Array.isArray(boundsOrBbox) && boundsOrBbox.length === 4) {
        [xmin, ymin, xmax, ymax] = boundsOrBbox;
    } else if (boundsOrBbox && typeof boundsOrBbox.getWest === 'function') {
        xmin = boundsOrBbox.getWest();
        ymin = boundsOrBbox.getSouth();
        xmax = boundsOrBbox.getEast();
        ymax = boundsOrBbox.getNorth();
    } else {
        return await loadDataForMode(mode);
    }

    const serviceUrl = serviceUrls[mode];
    const datasetTitle = getDatasetTitleByMode(mode);
    showGisStreamLoader(`Mengunduh ${datasetTitle} area terpilih...`, 20);

    try {
        const envelope = JSON.stringify({
            xmin, ymin, xmax, ymax,
            spatialReference: { wkid: 4326 }
        });
        const fetched = await queryBigMapServerGeoJson(serviceUrl, { geometry: envelope }, (cnt) => {
            showGisStreamLoader(`Mengunduh area terpilih (${cnt.toLocaleString('id-ID')} lembar)...`, 65);
        });

        mergeFeaturesIntoModePool(mode, fetched);
        const statusEl = document.getElementById('status-loading');
        if (statusEl) {
            statusEl.innerText = `Terunduh ${originalFeatures.length.toLocaleString('id-ID')} ${datasetTitle} (mode parsial).`;
        }
        hideGisStreamLoader(`${fetched.length.toLocaleString('id-ID')} lembar area siap`);
        return originalFeatures;
    } catch (err) {
        console.warn('Fast spatial query gagal, fallback ke unduhan penuh:', err);
        return await loadDataForMode(mode);
    }
}

// TAHAP 2: PARTITIONED CACHE PER SKALA (UNDUH HANYA SKALA YANG DIMINTA & SIMPAN PERMANEN DI INDEXEDDB)
async function loadScalePartitionsForMode(mode, scaleValuesList) {
    if (isFullDatasetLoaded[mode] && cachedData[mode] && cachedData[mode].length > 0) {
        originalFeatures = cachedData[mode];
        currentLoadedMode = mode;
        return originalFeatures;
    }

    // Jika full cache sudah ada di IndexedDB, langsung pakai
    const fullLocal = await getLocalCache(mode);
    if (fullLocal && fullLocal.features && fullLocal.features.length > 0) {
        cachedData[mode] = fullLocal.features;
        isFullDatasetLoaded[mode] = true;
        processAndRenderModeData(cachedData[mode], mode);
        return originalFeatures;
    }

    const serviceUrl = serviceUrls[mode];
    const datasetTitle = getDatasetTitleByMode(mode);
    const normNums = [...new Set(scaleValuesList.map(s => getNumericScale(s)).filter(n => n > 0))];
    if (normNums.length === 0) {
        return await loadDataForMode(mode);
    }

    let fetchedFromServerCount = 0;
    for (let i = 0; i < normNums.length; i++) {
        const num = normNums[i];
        const numKey = String(num);
        const labelSkala = `1:${num.toLocaleString('id-ID')}`;
        const cacheKey = `${mode}_scale_${numKey}`;

        if (loadedScalePartitions[mode].has(numKey)) {
            continue;
        }

        // 1. Cek partisi skala di IndexedDB lokal
        const localPart = await getLocalCache(cacheKey);
        if (localPart && Array.isArray(localPart.features) && localPart.features.length > 0) {
            mergeFeaturesIntoModePool(mode, localPart.features);
            loadedScalePartitions[mode].add(numKey);
            continue;
        }

        // 2. Unduh hanya partisi skala ini dari server BIG
        const pctBase = Math.round((i / normNums.length) * 80) + 10;
        showGisStreamLoader(`Mengunduh skala ${labelSkala}...`, pctBase);

        const whereClause = `skala_peta IN ('${labelSkala}', '1:${numKey}', '${numKey}')`;
        const partFeatures = await queryBigMapServerGeoJson(serviceUrl, { where: whereClause }, (cnt) => {
            showGisStreamLoader(`Mengunduh skala ${labelSkala} (${cnt.toLocaleString('id-ID')} lembar)...`, Math.min(95, pctBase + 15));
        });

        fetchedFromServerCount += partFeatures.length;
        mergeFeaturesIntoModePool(mode, partFeatures);
        loadedScalePartitions[mode].add(numKey);

        // Simpan partisi skala permanen ke IndexedDB browser
        if (partFeatures.length > 0) {
            saveLocalCache(cacheKey, partFeatures.length, partFeatures).catch(() => { });
        }
    }

    const statusEl = document.getElementById('status-loading');
    if (statusEl) {
        statusEl.innerText = `Tersedia ${originalFeatures.length.toLocaleString('id-ID')} ${datasetTitle} (${loadedScalePartitions[mode].size} skala di cache).`;
    }
    hideGisStreamLoader(`${originalFeatures.length.toLocaleString('id-ID')} lembar siap`);
    if (fetchedFromServerCount > 0 && typeof showToast === 'function') {
        showToast(`Berhasil mengunduh ${fetchedFromServerCount.toLocaleString('id-ID')} lembar untuk skala terpilih dan disimpan ke cache lokal.`);
    }
    return originalFeatures;
}

function showGisStreamLoader(text = 'Menghubungkan layanan...', initialPercent = 5) {
    const indicator = document.getElementById('gis-stream-indicator');
    const textEl = document.getElementById('gis-stream-text');
    const barEl = document.getElementById('gis-progress-bar');
    if (!indicator) return;

    if (gisStreamTimeout) clearTimeout(gisStreamTimeout);
    indicator.classList.remove('success', 'error');
    indicator.style.display = 'flex';
    indicator.style.opacity = '1';
    indicator.style.transform = 'translateY(0)';

    if (textEl) textEl.innerText = text;
    if (barEl) {
        barEl.style.background = '';
        barEl.style.width = `${initialPercent}%`;
    }
}

function updateGisStreamProgress(currentCount, totalCount, percent) {
    const indicator = document.getElementById('gis-stream-indicator');
    const textEl = document.getElementById('gis-stream-text');
    const barEl = document.getElementById('gis-progress-bar');
    if (!indicator) return;

    indicator.style.display = 'flex';
    indicator.style.opacity = '1';

    let msg = '';
    if (totalCount && totalCount > 0) {
        const p = percent !== undefined ? percent : Math.min(Math.round((currentCount / totalCount) * 100), 99);
        msg = `Memuat: ${currentCount.toLocaleString('id-ID')} / ${totalCount.toLocaleString('id-ID')} (${p}%)`;
        if (barEl) barEl.style.width = `${Math.max(p, 8)}%`;
    } else {
        msg = `Memuat: ${currentCount.toLocaleString('id-ID')} record...`;
        if (barEl) barEl.style.width = '60%';
    }

    if (textEl) textEl.innerText = msg;
}

function hideGisStreamLoader(finishText = 'Data siap', isError = false) {
    const indicator = document.getElementById('gis-stream-indicator');
    const textEl = document.getElementById('gis-stream-text');
    const barEl = document.getElementById('gis-progress-bar');
    if (!indicator) return;

    if (isError) {
        indicator.classList.add('error');
        if (textEl) textEl.innerText = finishText || 'Gagal memuat data';
        if (barEl) { barEl.style.width = '100%'; barEl.style.background = '#d32f2f'; }
    } else {
        indicator.classList.add('success');
        if (textEl) textEl.innerText = finishText || 'Data lengkap tersaji';
        if (barEl) { barEl.style.width = '100%'; barEl.style.background = '#2e7d32'; }
    }

    if (gisStreamTimeout) clearTimeout(gisStreamTimeout);
    gisStreamTimeout = setTimeout(() => {
        indicator.style.opacity = '0';
        indicator.style.transform = 'translateY(10px)';
        setTimeout(() => {
            indicator.style.display = 'none';
            indicator.classList.remove('success', 'error');
            if (barEl) barEl.style.background = '';
        }, 400);
    }, 2500);
}

function getDatasetTitleByMode(mode) {
    if (mode === 'dg_termutakhir' || currentDashboardTheme === 'dg') {
        return 'Indeks DG Dasar';
    }
    if (mode === 'lengkap') {
        return 'Indeks RBI (Riwayat)';
    }
    return 'Indeks RBI';
}

async function loadDataForMode(mode, forceServerRefresh = false) {
    const overlay = document.getElementById('loading-overlay');
    const loadingTextStatus = document.getElementById('loading-text-status');
    const datasetTitle = getDatasetTitleByMode(mode);

    if (mode === 'dg_termutakhir' || currentDashboardTheme === 'dg') {
        statsTitleLabel.innerText = "Total Luas DG Dasar Terfilter";
    } else {
        statsTitleLabel.innerText = mode === 'termutakhir' ? "Total Luas Daratan Terfilter" : "Total Luas Daratan (mungkin ada overlap)";
    }

    // 1. Jika data sudah ada di RAM dan bukan force refresh, gunakan langsung
    if (cachedData[mode] && !forceServerRefresh) {
        processAndRenderModeData(cachedData[mode], mode);
        return;
    }

    // 2. Jika bukan force refresh, periksa IndexedDB lokal terlebih dahulu
    let localCache = null;
    if (!forceServerRefresh) {
        localCache = await getLocalCache(mode);
    }

    // 3. Handshake ringan ke server BIG: periksa jumlah record terkini (returnCountOnly)
    overlay.style.display = 'flex';
    overlay.style.opacity = '1';
    loadingTextStatus.innerText = `Memeriksa server ${datasetTitle}...`;
    document.getElementById('status-loading').innerText = `Memverifikasi server ${datasetTitle}...`;

    L.esri.query({ url: serviceUrls[mode] }).where('1=1').count(function (error, serverCount) {
        if (error) {
            console.warn("Gagal menghubungi server BIG untuk verifikasi count:", error);
            // Jika server error/offline tapi ada cache lokal, gunakan cache lokal!
            if (localCache && localCache.features && localCache.features.length > 0) {
                cachedData[mode] = localCache.features;
                processAndRenderModeData(cachedData[mode], mode);
                showToast(`Memuat ${localCache.features.length.toLocaleString('id-ID')} data dari basis data lokal (mode offline).`);
                return;
            }
        }

        // Periksa apakah jumlah record di IndexedDB sama persis dengan server
        if (!forceServerRefresh && localCache && localCache.features && localCache.features.length === serverCount) {
            cachedData[mode] = localCache.features;
            processAndRenderModeData(cachedData[mode], mode);
            showToast(`Data ${datasetTitle} berhasil dimuat dari lokal (${serverCount.toLocaleString('id-ID')} record).`);
            showGisStreamLoader(`Memuat data ${datasetTitle} lokal...`, 100);
            hideGisStreamLoader(`${serverCount.toLocaleString('id-ID')} ${datasetTitle} Siap`);
        } else {
            // Cache belum ada, count berbeda (ada penambahan data baru di BIG), atau force refresh
            // Buka muka peta segera dan mulai streaming live chunk GIS
            overlay.style.opacity = '0';
            setTimeout(() => overlay.style.display = 'none', 200);

            // Reset layer peta untuk mulai streaming
            ensureGeoJsonLayer();
            geojsonLayer.clearLayers();
            originalFeatures = [];
            cachedData[mode] = null;

            expectedStreamTotalCount = serverCount || 0;
            isGisStreamingActive = true;
            latestFilteredFeatures = [];
            document.getElementById('status-loading').innerText = `Mengunduh ${datasetTitle} dari server...`;
            showGisStreamLoader(`Mengunduh ${datasetTitle} (${serverCount ? serverCount.toLocaleString('id-ID') + ' record' : '...'} )...`, 5);
            fetchGeoJsonChunk(mode, serviceUrls[mode], 0, [], serverCount, 0);
        }
    });
}


// FUNGSI PERHITUNGAN BBOX & TITIK TENGAH UNIVERSAL (MENDUKUNG POLYGON & MULTIPOLYGON)
function computeFeatureBbox(f) {
    if (f._bbox) return f._bbox;
    const geom = f.geometry;
    if (!geom || !geom.coordinates) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    function scanCoords(arr) {
        if (typeof arr[0] === 'number' && typeof arr[1] === 'number') {
            const x = arr[0], y = arr[1];
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            return;
        }
        for (let i = 0; i < arr.length; i++) {
            if (Array.isArray(arr[i])) scanCoords(arr[i]);
        }
    }

    scanCoords(geom.coordinates);
    if (minX === Infinity || minY === Infinity) return null;
    f._bbox = [minX, minY, maxX, maxY];
    f._center = [(minX + maxX) / 2, (minY + maxY) / 2];
    return f._bbox;
}

function fetchGeoJsonChunk(mode, serviceUrl, offset, accumulatedFeatures, expectedTotalCount, retryCount = 0) {
    isGisStreamingActive = true;
    expectedStreamTotalCount = expectedTotalCount || expectedStreamTotalCount || 0;
    const limit = 2000;

    L.esri.query({ url: serviceUrl }).where('1=1').offset(offset).limit(limit).returnGeometry(true).run(async function (error, featureCollection) {
        if (error) {
            console.warn(`Query chunk gagal pada offset ${offset} (percobaan ke-${retryCount + 1}):`, error);
            if (retryCount < 3) {
                const statusEl = document.getElementById('status-loading');
                if (statusEl) statusEl.innerText = `Menghubungi ulang server BIG (percobaan ${retryCount + 1}/3)...`;
                setTimeout(() => {
                    fetchGeoJsonChunk(mode, serviceUrl, offset, accumulatedFeatures, expectedTotalCount, retryCount + 1);
                }, 1500);
                return;
            }
            isGisStreamingActive = false;
            const statusEl = document.getElementById('status-loading');
            if (statusEl) statusEl.innerText = `Unduhan terhenti pada ${accumulatedFeatures.length.toLocaleString('id-ID')} data.`;
            hideGisStreamLoader("Koneksi server terhenti", true);
            showToast("Gagal mengunduh seluruh data dari server BIG. Data parsial yang tersimpan tetap dapat digunakan.", "warning");
            if (accumulatedFeatures.length > 0) {
                originalFeatures = accumulatedFeatures;
                cachedData[mode] = accumulatedFeatures;
                processAndRenderModeData(cachedData[mode], mode);
            }
            return;
        }
        const features = (featureCollection && featureCollection.features) ? featureCollection.features : [];

        // PRE-INDEXING SPASIAL & IDENTITAS INSTAN O(N) UNTUK SEMUA TIPE GEOMETRI (POLYGON & MULTIPOLYGON)
        const baseUid = accumulatedFeatures.length;
        for (let i = 0; i < features.length; i++) {
            features[i]._uid = baseUid + i;
            computeFeatureBbox(features[i]);
        }

        // DETEKSI ATRIBUT UTAMA DARI FITUR PERTAMA
        if (accumulatedFeatures.length === 0 && features.length > 0) {
            const sampleProps = features[0].properties;
            for (let k in sampleProps) {
                if (k.toLowerCase() === 'skala_peta' || k.toLowerCase() === 'skala') keySkala = k;
                if (k.toLowerCase() === 'thn_buat' || k.toLowerCase() === 'tahun' || k.toLowerCase() === 'thn') keyThnBuat = k;
                if (k.toLowerCase() === 'luas' || k.toLowerCase() === 'shape_area' || k.toLowerCase() === 'shape.area') keyLuas = k;
                if (k.toLowerCase() === 'nama_pek' || k.toLowerCase() === 'nama_pekerjaan') keyNamaPek = k;
                if (k.toLowerCase() === 'metode' || k.toLowerCase() === 'metode_pembuatan') keyMetode = k;
                if (k.toLowerCase() === 'sbr_data' || k.toLowerCase() === 'sumber_data' || k.toLowerCase() === 'sumber') keySbrData = k;
            }
        }

        accumulatedFeatures = accumulatedFeatures.concat(features);
        originalFeatures = accumulatedFeatures;

        // PROGRESSIVE GIS RENDERING HANYA UNTUK FITUR YANG COCOK DENGAN FILTER AKTIF
        ensureGeoJsonLayer();
        if (features.length > 0 && isDataLoadedAndActive) {
            const curJenisDg = document.getElementById('filter-jenis-dg')?.value || 'all';
            const curResolusi = document.getElementById('filter-resolusi')?.value || 'all';
            const hanyaMutakhir = switchMutakhir?.checked || false;

            const chunkFiltered = features.filter(f => {
                const p = f.properties;
                const matchesSkala = (hanyaMutakhir && selectedScales.length === 0) ? false : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
                const matchesYear = isYearMatched(getFeatureYear(p), activeTimelineYear, selectedYears);
                const matchesMetode = (currentDashboardTheme === 'dg' || (hanyaMutakhir && selectedMethods.length === 0 ? false : (selectedMethods.length === 0 || selectedMethods.includes((p[keyMetode] ?? '').toString()))));
                const matchesJenisDg = (currentDashboardTheme !== 'dg' || curJenisDg === 'all' || (p[keyJenisDg] ?? '').toString() === curJenisDg);
                const matchesResolusi = (currentDashboardTheme !== 'dg' || curResolusi === 'all' || (p[keyResolusi] ?? '').toString() === curResolusi);
                const matchesMutakhir = !hanyaMutakhir || isDataMutakhir(f);

                return matchesSkala && matchesYear && matchesMetode && matchesJenisDg && matchesResolusi && matchesMutakhir && isFeatureInSpatialFilter(f) && isJobFilterMatched(f);
            });
            if (chunkFiltered.length > 0) {
                geojsonLayer.addData(chunkFiltered);
                latestFilteredFeatures = latestFilteredFeatures.concat(chunkFiltered);
            }
        }

        // UPDATE PROGRESS LIVE STREAMING (POJOK KANAN BAWAH)
        const percent = expectedTotalCount ? Math.min(Math.round((accumulatedFeatures.length / expectedTotalCount) * 100), 99) : 50;
        updateGisStreamProgress(accumulatedFeatures.length, expectedTotalCount, percent);
        const statusEl = document.getElementById('status-loading');
        if (statusEl) statusEl.innerText = `Terunduh ${accumulatedFeatures.length.toLocaleString('id-ID')} / ${expectedTotalCount ? expectedTotalCount.toLocaleString('id-ID') : '?'} data`;
        const luasEl = document.getElementById('total-luas');
        if (luasEl) luasEl.innerText = `Memuat ${accumulatedFeatures.length.toLocaleString('id-ID')} record...`;

        // LOGIKA KELANJUTAN PAGINASI YANG AKURAT:
        // 1. Majukan offset sejumlah fitur riil yang diterima dari server
        // 2. Lanjutkan selama menerima fitur dan belum mencapai expectedTotalCount
        const receivedCount = features.length;
        const nextOffset = offset + receivedCount;
        const hasMore = (receivedCount > 0) && (expectedTotalCount ? accumulatedFeatures.length < expectedTotalCount : receivedCount >= limit);

        if (hasMore) {
            fetchGeoJsonChunk(mode, serviceUrl, nextOffset, accumulatedFeatures, expectedTotalCount, 0);
        } else {
            isGisStreamingActive = false;
            cachedData[mode] = accumulatedFeatures;
            // Simpan ke IndexedDB lokal untuk pembukaan instan selanjutnya!
            await saveLocalCache(mode, accumulatedFeatures.length, accumulatedFeatures);

            // Finalisasi pemrosesan data & sinkronisasi UI
            const datasetTitle = getDatasetTitleByMode(mode);
            processAndRenderModeData(cachedData[mode], mode);
            zoomToFilteredDataExtent();
            hideGisStreamLoader(`${accumulatedFeatures.length.toLocaleString('id-ID')} ${datasetTitle} Siap`);
            showToast(`${accumulatedFeatures.length.toLocaleString('id-ID')} data ${datasetTitle} tersinkronkan & tersimpan di basis data lokal.`);
        }
    });
}



function processAndRenderModeData(features, mode) {
    originalFeatures = features;
    currentLoadedMode = mode;
    if (cachedData[mode] && cachedData[mode].length === features.length && features.length > 0) {
        isFullDatasetLoaded[mode] = true;
    }
    if (statsTitleLabel) {
        if (mode === 'dg_termutakhir' || currentDashboardTheme === 'dg') {
            statsTitleLabel.innerText = "Total Luas DG Dasar Terfilter";
        } else {
            statsTitleLabel.innerText = (mode === 'termutakhir') ? "Total Luas Daratan Terfilter" : "Total Luas Daratan (mungkin ada overlap)";
        }
    }
    const datasetTitle = getDatasetTitleByMode(mode);
    document.getElementById('status-loading').innerText = `Terunduh ${originalFeatures.length.toLocaleString('id-ID')} ${datasetTitle}.`;

    // PRE-INDEXING SPASIAL & PENOMORAN IDENTITAS UNIK DI MEMORI RAM
    for (let i = 0; i < originalFeatures.length; i++) {
        originalFeatures[i]._uid = i;
        computeFeatureBbox(originalFeatures[i]);
    }

    if (originalFeatures.length > 0) {
        const sampleProps = originalFeatures[0].properties;
        for (let k in sampleProps) {
            const lk = k.toLowerCase();
            if (lk === 'skala_peta' || lk === 'skala') keySkala = k;
            if (lk === 'thn_buat' || lk === 'tahun' || lk === 'thn' || lk === 'tahun_akuisisi') keyThnBuat = k;
            if (lk === 'luas' || lk === 'shape_area' || lk === 'shape.area') keyLuas = k;
            if (lk === 'nama_pek' || lk === 'nama_pekerjaan' || lk === 'nama_paket_pekerjaan') keyNamaPek = k;
            if (lk === 'metode' || lk === 'metode_pembuatan') keyMetode = k;
            if (lk === 'sbr_data' || lk === 'sumber_data' || lk === 'sumber') keySbrData = k;
            if (lk === 'jenis_dg') keyJenisDg = k;
            if (lk === 'resolusi_spasial' || lk === 'resolusi') keyResolusi = k;
            if (lk === 'akurasi') keyAkurasi = k;
            if (lk === 'status_mutakhir') keyStatusMutakhir = k;
        }
        calculateDynamicYearRanges();
    }
    // Preservasi pilihan mode warna yang telah dipilih pengguna di awal
    if (legendModeWarnaSelect && selectModeWarna) {
        legendModeWarnaSelect.value = selectModeWarna.value;
    }
    activeTimelineYear = null;
    selectedJobFilter = null;
    isDefaultScaleLoaded = true;
    isDataLoadedAndActive = true;
    dismissInitialMapHint();
    updateScaleDropdownLabel();
    updateYearDropdownLabel();
    stopTimelineAnimation();
    updateLayerSymbology();
    updateLegend();
    updateFiltersCascade();

    // Jika sedang ada analisis wilayah/AOI tertunda (misal dari Shareable Link di browser baru/Incognito),
    // otomatis hitung & tampilkan tabel ringkasannya sekarang setelah data selesai terunduh penuh!
    if (typeof lastSpatialSummaryData !== 'undefined' && lastSpatialSummaryData && typeof showSpatialAvailabilitySummary === 'function') {
        const aoiModal = document.getElementById('aoi-result-modal');
        const wasSummaryOpen = aoiModal && aoiModal.classList.contains('show');
        showSpatialAvailabilitySummary(lastSpatialSummaryData).then(() => {
            if (!wasSummaryOpen) {
                const spatialCard = document.getElementById('spatial-summary-card');
                if (spatialCard) spatialCard.classList.add('collapsed');
            }
        });
    } else {
        openMapLegend();
    }

    const overlay = document.getElementById('loading-overlay');
    overlay.style.opacity = '0'; setTimeout(() => overlay.style.display = 'none', 400);

    // PENGECEKAN AKTIVASI AUTOMATIS DRIVER.JS TOUR (PERTAMA KALI DIPAKAI)
    checkAutoStartDriverTour();
}
