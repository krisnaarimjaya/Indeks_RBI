/**
 * js/geocoder.js
 * Pencarian Koordinat, Wilayah Indonesia, NLP, dan Geocoder/Reverse Geocoder
 */

// ============================================================
// PENGELOLA PENCARIAN WILAYAH & GEOCODER / REVERSE GEOCODER
// ============================================================
const geocoderPopover = document.getElementById('geocoder-popover');
const btnToggleSearch = document.getElementById('btn-toggle-search');
const customGeocoderInput = document.getElementById('custom-geocoder-input');
const btnClearGeocoderSearch = document.getElementById('btn-clear-geocoder-search');
const geocoderResultsDropdown = document.getElementById('geocoder-results-dropdown');
let geocoderDebounceTimeout = null;
let geocoderMarker = null;

if (btnToggleSearch) {
    btnToggleSearch.addEventListener('click', function (e) {
        e.stopPropagation();
        geocoderPopover.classList.toggle('show');
        btnToggleSearch.classList.toggle('active');
        if (geocoderPopover.classList.contains('show')) {
            setTimeout(() => { if (customGeocoderInput) customGeocoderInput.focus(); }, 50);
        }
        if (basemapPopover) {
            basemapPopover.classList.remove('show');
            btnToggleBasemap.classList.remove('active');
        }
    });
}

// PARSER KOORDINAT MULTIFORMAT (REVERSE GEOCODING)
function parseCoordinates(input) {
    if (!input) return null;
    const str = input.trim();

    // 1. Format Desimal: "-6.2088, 106.8456" atau "-6.2088 106.8456" atau "106.8456, -6.2088"
    const decRegex = /^([+-]?\d+(?:\.\d+)?)[,\s]+([+-]?\d+(?:\.\d+)?)$/;
    const m = str.match(decRegex);
    if (m) {
        let v1 = parseFloat(m[1]);
        let v2 = parseFloat(m[2]);
        if (!isNaN(v1) && !isNaN(v2)) {
            let lat = null, lon = null;
            if (v1 >= -90 && v1 <= 90 && v2 >= -180 && v2 <= 180) {
                // Deteksi cerdas koordinat Indonesia (Lintang: -11 s/d +6, Bujur: 95 s/d 141)
                if (v1 >= -15 && v1 <= 15 && v2 >= 90 && v2 <= 145) {
                    lat = v1; lon = v2;
                } else if (v2 >= -15 && v2 <= 15 && v1 >= 90 && v1 <= 145) {
                    lat = v2; lon = v1;
                } else {
                    lat = v1; lon = v2;
                }
                return { lat, lon };
            }
        }
    }

    // 2. Format Arah Mata Angin: "6.2088 S, 106.8456 E" atau "S 6.2088, E 106.8456"
    const dirRegex = /([NSns]?)\s*([0-9.]+)\s*([NSns]?)[,\s]+([EWew]?)\s*([0-9.]+)\s*([EWew]?)/;
    const dm = str.match(dirRegex);
    if (dm && (dm[1] || dm[3] || dm[4] || dm[6])) {
        let d1 = parseFloat(dm[2]);
        let d2 = parseFloat(dm[5]);
        let dir1 = (dm[1] || dm[3] || '').toUpperCase();
        let dir2 = (dm[4] || dm[6] || '').toUpperCase();
        let lat = (dir1 === 'S') ? -d1 : (dir1 === 'N' ? d1 : null);
        let lon = (dir2 === 'W') ? -d2 : (dir2 === 'E' ? d2 : null);
        if (lat !== null && lon !== null) {
            return { lat, lon };
        }
    }

    // 3. Format Derajat Menit Detik (DMS): 6°12'31"S 106°50'44"E
    const dmsRegex = /(\d+)[°\s]+(\d+)['\s]+(\d+(?:\.\d+)?)["\s]*([NSEWnsew])[,\s]+(\d+)[°\s]+(\d+)['\s]+(\d+(?:\.\d+)?)["\s]*([NSEWnsew])/i;
    const dmsMatch = str.match(dmsRegex);
    if (dmsMatch) {
        const dmsToDec = (d, min, sec, dir) => {
            let dec = parseFloat(d) + parseFloat(min) / 60 + parseFloat(sec) / 3600;
            if (dir.toUpperCase() === 'S' || dir.toUpperCase() === 'W') dec = -dec;
            return dec;
        };
        let c1 = dmsToDec(dmsMatch[1], dmsMatch[2], dmsMatch[3], dmsMatch[4]);
        let c2 = dmsToDec(dmsMatch[5], dmsMatch[6], dmsMatch[7], dmsMatch[8]);
        let lat = (dmsMatch[4].toUpperCase() === 'N' || dmsMatch[4].toUpperCase() === 'S') ? c1 : c2;
        let lon = (dmsMatch[8].toUpperCase() === 'E' || dmsMatch[8].toUpperCase() === 'W') ? c2 : c1;
        return { lat, lon };
    }

    return null;
}

// FUNGSI REVERSE GEOCODING (KOORDINAT -> ALAMAT)
async function fetchReverseGeocode(lat, lon) {
    try {
        const url = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lon},${lat}&f=json`;
        const resp = await fetch(url);
        if (resp.ok) {
            const data = await resp.json();
            if (data && data.address) {
                const addr = data.address;
                const mainPart = addr.Address || addr.PlaceName || addr.Match_addr || addr.LongLabel || 'Titik Lokasi';
                const subPart = [addr.District || addr.Subregion || addr.City, addr.Region || addr.CntryName].filter(Boolean).join(', ');
                return { title: mainPart, subtitle: subPart || addr.Match_addr || '' };
            }
        }
    } catch (e) {
        console.warn("ArcGIS reverse geocode warning:", e);
    }

    // Fallback: Photon API
    try {
        const url = `https://photon.komoot.io/reverse?lon=${lon}&lat=${lat}`;
        const resp = await fetch(url);
        if (resp.ok) {
            const data = await resp.json();
            if (data && data.features && data.features.length > 0) {
                const p = data.features[0].properties;
                const name = p.name || p.street || 'Titik Lokasi';
                const sub = [p.district || p.city, p.state || p.country].filter(Boolean).join(', ');
                return { title: name, subtitle: sub };
            }
        }
    } catch (e) {
        console.warn("Photon reverse geocode warning:", e);
    }

    return { title: `Koordinat: ${lat.toFixed(5)}, ${lon.toFixed(5)}`, subtitle: 'Wilayah Terpilih' };
}


// HELPER PENCARIAN CEPAT PRE-DEFINED WILAYAH NASIONAL (0ms INSTANT DENGAN RELEVANCE RANKING)
function searchPredefinedRegions(query) {
    if (!query || query.trim().length < 2) return [];
    const clean = query.trim().toLowerCase();
    const stripped = clean.replace(/^(pulau|provinsi|prov|propinsi|kepulauan|kep|daerah)\s+/i, '').trim();
    const scoredMatches = [];

    for (let i = 0; i < INDONESIA_REGIONS.length; i++) {
        const reg = INDONESIA_REGIONS[i];
        const regNameLower = reg.name.toLowerCase();
        let score = 0;

        for (let alias of reg.aliases) {
            if (clean === alias || stripped === alias) {
                score = Math.max(score, 100); // Exact alias match (e.g. 'jateng' -> Jawa Tengah)
            } else if (regNameLower === clean || regNameLower === stripped) {
                score = Math.max(score, 95); // Exact name match
            } else if (alias.startsWith(clean) || alias.startsWith(stripped)) {
                score = Math.max(score, 80); // Alias starts with query
            } else if (clean.startsWith(alias) || stripped.startsWith(alias)) {
                score = Math.max(score, 60); // Query starts with alias
            } else if (regNameLower.includes(stripped) || alias.includes(stripped)) {
                score = Math.max(score, 40); // Partial contains
            }
        }

        if (score > 0) {
            scoredMatches.push({
                score: score,
                name: reg.name,
                subtitle: reg.subtitle,
                lat: reg.lat,
                lon: reg.lon,
                bbox: L.latLngBounds(reg.bbox)
            });
        }
    }

    scoredMatches.sort((a, b) => b.score - a.score);
    return scoredMatches.map(m => ({
        name: m.name,
        subtitle: m.subtitle,
        lat: m.lat,
        lon: m.lon,
        bbox: m.bbox
    }));
}

// FUNGSI FORWARD GEOCODING (NAMA WILAYAH -> KOORDINAT & BOUNDS)
async function fetchForwardGeocode(query) {
    const results = [];

    // 0. Cek Kamus Wilayah Nasional Terlebih Dahulu (Prioritas Utama untuk Pulau & Provinsi)
    const localRegions = searchPredefinedRegions(query);
    localRegions.forEach(r => results.push(r));

    // 1. ArcGIS World Geocoding Service (Bebas Blokir 403 & Cepat di Indonesia)
    try {
        const url = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?singleLine=${encodeURIComponent(query)}&countryCode=IDN&maxLocations=6&f=json&outFields=*`;
        const resp = await fetch(url);
        if (resp.ok) {
            const data = await resp.json();
            if (data && data.candidates && data.candidates.length > 0) {
                data.candidates.forEach(c => {
                    const candName = (c.address || '').toLowerCase();
                    // Hindari menduplikasi pulau/provinsi yang sudah terdefinisi di kamus nasional
                    if (results.some(r => r.name.toLowerCase().includes(candName) || candName.includes(r.name.toLowerCase()))) {
                        return;
                    }

                    let bbox = null;
                    if (c.extent) {
                        bbox = L.latLngBounds([[c.extent.ymin, c.extent.xmin], [c.extent.ymax, c.extent.xmax]]);
                        const type = (c.attributes?.Type || c.attributes?.Addr_type || '').toLowerCase();
                        if (type.includes('province') || type.includes('state') || type.includes('island') || type.includes('county') || type.includes('city') || type.includes('zone')) {
                            bbox = bbox.pad(0.05); // Tambahkan padding 5% agar batas tepi tidak terpotong
                        }
                    } else if (c.location) {
                        const d = 0.05;
                        bbox = L.latLngBounds([[c.location.y - d, c.location.x - d], [c.location.y + d, c.location.x + d]]);
                    }
                    results.push({
                        name: c.address,
                        subtitle: c.attributes?.Type || c.attributes?.Addr_type || 'Wilayah',
                        lat: c.location.y,
                        lon: c.location.x,
                        bbox: bbox
                    });
                });
                return results;
            }
        }
    } catch (e) {
        console.warn("ArcGIS forward geocode warning:", e);
    }

    // 2. Fallback: Photon API
    try {
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&bbox=95,-11,141,6`;
        const resp = await fetch(url);
        if (resp.ok) {
            const data = await resp.json();
            if (data && data.features && data.features.length > 0) {
                data.features.forEach(f => {
                    const p = f.properties;
                    const coords = f.geometry?.coordinates || [0, 0];
                    const lon = coords[0], lat = coords[1];
                    let bbox = null;
                    if (f.properties.extent) {
                        bbox = L.latLngBounds([[f.properties.extent[1], f.properties.extent[0]], [f.properties.extent[3], f.properties.extent[2]]]);
                        bbox = bbox.pad(0.04);
                    } else {
                        const d = 0.05;
                        bbox = L.latLngBounds([[lat - d, lon - d], [lat + d, lon + d]]);
                    }
                    const fullName = [p.name, p.city || p.county, p.state].filter(Boolean).join(', ');
                    const finalName = fullName || p.name || query;
                    if (!results.some(r => r.name.toLowerCase() === finalName.toLowerCase())) {
                        results.push({
                            name: finalName,
                            subtitle: p.osm_value || 'Wilayah',
                            lat: lat,
                            lon: lon,
                            bbox: bbox
                        });
                    }
                });
            }
        }
    } catch (e) {
        console.warn("Photon forward geocode warning:", e);
    }

    return results;
}

// FUNGSI PASANG MARKER PIN PENCARIAN DI PETA
function setGeocoderMarker(lat, lon, titleText) {
    if (geocoderMarker) {
        map.removeLayer(geocoderMarker);
        geocoderMarker = null;
    }
    const pinIcon = L.divIcon({
        className: 'geocoder-search-pin',
        html: '<div class="geocoder-pin-core"><div class="geocoder-pin-pulse"></div></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8]
    });
    geocoderMarker = L.marker([lat, lon], { icon: pinIcon }).addTo(map);
    geocoderMarker.bindPopup(`
        <div style="font-family:'Plus Jakarta Sans',sans-serif; font-size:12px; padding:2px;">
            <div style="font-weight:700; color:#1e293b; margin-bottom:3px;">📍 ${titleText}</div>
            <div style="font-size:11px; color:#64748b;">Lintang: ${lat.toFixed(5)}, Bujur: ${lon.toFixed(5)}</div>
        </div>
    `).openPopup();
}

// ============================================================
// INDEKS & POLIGON BATAS ADMINISTRASI RESMI BIG (CHUNK PER PROVINSI)
// ============================================================
let adminIndexItems = null;
let adminIndexLoadingPromise = null;
const adminChunkRamCache = new Map();
let currentAdminSelection = null;
let currentGeocodedLocationMeta = null;

async function ensureAdminIndexLoaded() {
    if (adminIndexItems) return adminIndexItems;
    if (adminIndexLoadingPromise) return adminIndexLoadingPromise;

    adminIndexLoadingPromise = (async () => {
        try {
            const resp = await fetch('assets/admin/admin-index.json');
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const data = await resp.json();
            if (data && Array.isArray(data.items)) {
                adminIndexItems = data.items;
                return adminIndexItems;
            }
        } catch (e) {
            console.warn('Indeks batas administrasi lokal tidak tersedia:', e);
        } finally {
            adminIndexLoadingPromise = null;
        }
        return [];
    })();
    return adminIndexLoadingPromise;
}

function searchLocalAdminIndex(query, max = 6) {
    if (!adminIndexItems || adminIndexItems.length === 0) return [];
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];

    // Format item: [code, name, parent, level ('reg'|'prov'|'kab'|'kec'), provCode, [minX, minY, maxX, maxY]]
    const levelWeight = { reg: 35, prov: 30, kab: 20, kec: 10 };
    const scored = [];

    for (let i = 0; i < adminIndexItems.length; i++) {
        const it = adminIndexItems[i];
        const nameLower = (it[1] || '').toLowerCase();
        const parentLower = (it[2] || '').toLowerCase();
        let score = 0;

        if (nameLower === q) score = 200;
        else if (nameLower.startsWith(q)) score = 140;
        else if (nameLower.includes(' ' + q)) score = 110;
        else if (nameLower.includes(q)) score = 80;
        else if ((nameLower + ' ' + parentLower).includes(q)) score = 40;

        if (score > 0) {
            score += (levelWeight[it[3]] || 0);
            scored.push({
                score,
                code: it[0],
                name: it[1],
                parent: it[2],
                level: it[3],
                provCode: it[4],
                bbox: it[5]
            });
        }
    }

    scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    return scored.slice(0, max);
}

async function loadAdminGeometryChunk(level, provCode) {
    const cacheKey = level === 'reg'
        ? 'admin_reg_2026_v1'
        : (level === 'prov' ? 'admin_prov_2026_v2' : `admin_${level}_${provCode}_2026`);
    if (adminChunkRamCache.has(cacheKey)) {
        return adminChunkRamCache.get(cacheKey);
    }

    // Cek IndexedDB lokal terlebih dahulu
    if (typeof getLocalAdminGeomCache === 'function') {
        try {
            const cached = await getLocalAdminGeomCache(cacheKey);
            if (cached && cached.features) {
                adminChunkRamCache.set(cacheKey, cached);
                return cached;
            }
        } catch (e) { }
    }

    const url = level === 'reg'
        ? 'assets/admin/region.geojson'
        : (level === 'prov'
            ? 'assets/admin/provinsi.geojson'
            : (level === 'kab' ? `assets/admin/kabkota/${provCode}.geojson` : `assets/admin/kecamatan/${provCode}.geojson`));

    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Gagal memuat batas wilayah (${resp.status})`);
    const geojson = await resp.json();
    adminChunkRamCache.set(cacheKey, geojson);

    if (typeof saveLocalAdminGeomCache === 'function') {
        saveLocalAdminGeomCache(cacheKey, geojson).catch(() => { });
    }
    return geojson;
}

async function applyAdminBoundarySelection(adminItem, options = {}) {
    const preserveFilters = Boolean(options.preserveFilters);
    const shouldOpenSummary = options.openSummary !== false;

    dismissInitialMapHint();
    geocoderPopover.classList.remove('show');
    if (btnToggleSearch) btnToggleSearch.classList.remove('active');

    const levelLabel = adminItem.level === 'reg'
        ? 'Region'
        : (adminItem.level === 'prov' ? 'Provinsi' : (adminItem.level === 'kab' ? 'Kab/Kota' : 'Kecamatan'));
    const displayName = (adminItem.level === 'reg' || adminItem.level === 'prov')
        ? `${levelLabel} ${adminItem.name}`
        : `${levelLabel} ${adminItem.name}, ${adminItem.parent}`;

    showToast(`Memuat batas poligon ${displayName}...`);

    try {
        const chunk = await loadAdminGeometryChunk(adminItem.level, adminItem.provCode);
        const targetFeature = (chunk.features || []).find(f => f.properties && f.properties.code === adminItem.code);
        if (!targetFeature || !targetFeature.geometry) {
            // Fallback ke BBOX jika fitur tidak ditemukan
            const [minX, minY, maxX, maxY] = adminItem.bbox;
            const lat = (minY + maxY) / 2;
            const lon = (minX + maxX) / 2;
            applyGeocodedLocation(lat, lon, L.latLngBounds([[minY, minX], [maxY, maxX]]), displayName, options);
            return;
        }

        // Bersihkan filter spasial lama
        clearAoiUploadFilter();
        currentSpatialBounds = null;
        currentGeocodedLocationMeta = null;
        if (geocoderMarker) {
            map.removeLayer(geocoderMarker);
            geocoderMarker = null;
        }

        // Simpan metadata wilayah aktif untuk Shareable Link
        currentAdminSelection = {
            level: adminItem.level,
            code: adminItem.code,
            provCode: adminItem.provCode,
            name: adminItem.name
        };

        // Terapkan poligon batas administrasi resmi BIG sebagai AOI presisi
        currentAoiPolygon = targetFeature;
        const [minX, minY, maxX, maxY] = adminItem.bbox;
        currentAoiBbox = [minX, minY, maxX, maxY];
        currentAoiBboxPolygon = (typeof turf !== 'undefined') ? turf.bboxPolygon(currentAoiBbox) : null;
        currentAoiRings = (typeof extractPolygonRings === 'function') ? extractPolygonRings(targetFeature) : [];

        const leafletBounds = L.latLngBounds([[minY, minX], [maxY, maxX]]);
        aoiGeoJsonLayer = L.geoJSON(targetFeature, {
            style: {
                color: '#0f766e',
                weight: 2.5,
                dashArray: '6, 4',
                fillColor: '#14b8a6',
                fillOpacity: 0.08
            },
            interactive: false
        }).addTo(map);

        map.fitBounds(leafletBounds, { padding: [30, 30], maxZoom: 14 });

        spatialBadgeText.innerText = `${levelLabel}: ${adminItem.name}`;
        spatialBadge.style.display = 'flex';
        if (typeof syncAoiTabBadge === 'function') syncAoiTabBadge();
        if (typeof switchFilterPanelTab === 'function') switchFilterPanelTab('aoi');

        // Reset filter skala sebelumnya kecuali sedang memulihkan dari Shareable Link (preserveFilters)
        if (!preserveFilters) {
            selectedScales = [];
            isAllScalesSelected = false;
            if (typeof scaleCheckboxContainer !== 'undefined' && scaleCheckboxContainer) {
                scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                    cb.checked = false;
                    cb.closest('.ux-checkbox-item')?.classList.remove('checked');
                });
            }
            if (typeof updateScaleDropdownLabel === 'function') updateScaleDropdownLabel();
        }
        selectedJobFilter = null;
        activeTimelineYear = null;
        if (typeof stopTimelineAnimation === 'function') stopTimelineAnimation();

        // Tampilkan indikator loading progresif & beri jeda 1 frame agar UI tidak terasa membeku (freeze) pada Region besar
        if (typeof showGisStreamLoader === 'function') {
            showGisStreamLoader(`Menganalisis wilayah ${adminItem.name}...`, 25);
        }
        await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 25)));

        await ensureDataLoadedForSpatialQuery(leafletBounds);
        isDataLoadedAndActive = true;

        // Jalankan ringkasan analisis lalu render peta (jika tidak sedang streaming awal dari server)
        await showSpatialAvailabilitySummary({
            type: 'aoi',
            name: `${displayName} (Batas Resmi BIG)`,
            polygon: targetFeature,
            bounds: leafletBounds
        });

        if (!shouldOpenSummary) {
            const spatialCard = document.getElementById('spatial-summary-card');
            const iconCollapse = document.getElementById('icon-collapse-spatial');
            if (spatialCard && !spatialCard.classList.contains('collapsed')) {
                spatialCard.classList.add('collapsed');
                if (iconCollapse) iconCollapse.style.transform = 'rotate(180deg)';
            }
        }

        if (!isGisStreamingActive && originalFeatures && originalFeatures.length > 0) {
            updateFiltersCascade();
            if (typeof hideGisStreamLoader === 'function') {
                hideGisStreamLoader(`Analisis ${adminItem.name} selesai`);
            }
        }
    } catch (err) {
        if (typeof hideGisStreamLoader === 'function') {
            hideGisStreamLoader('Gagal memuat batas wilayah', true);
        }
        console.warn('Gagal memuat poligon batas administrasi, beralih ke BBOX:', err);
        const [minX, minY, maxX, maxY] = adminItem.bbox;
        applyGeocodedLocation((minY + maxY) / 2, (minX + maxX) / 2, L.latLngBounds([[minY, minX], [maxY, maxX]]), displayName, options);
    }
}

// Mulai muat indeks wilayah secara ringan di latar belakang
ensureAdminIndexLoaded();

async function applyGeocodedLocation(lat, lon, bbox, displayName, options = {}) {
    const shouldOpenSummary = options.openSummary !== false;
    dismissInitialMapHint();
    clearAoiUploadFilter();
    currentAdminSelection = null;
    const delta = 0.04;
    const effBbox = (bbox && typeof bbox.isValid === 'function' && bbox.isValid())
        ? bbox
        : L.latLngBounds([[lat - delta, lon - delta], [lat + delta, lon + delta]]);
    currentSpatialBounds = effBbox;
    currentGeocodedLocationMeta = {
        lat,
        lon,
        name: displayName,
        bbox: [effBbox.getSouth(), effBbox.getWest(), effBbox.getNorth(), effBbox.getEast()]
    };
    setGeocoderMarker(lat, lon, displayName);
    spatialBadgeText.innerText = `Wilayah: ${displayName.split(',')[0]}`;
    spatialBadge.style.display = 'flex';
    if (typeof syncAoiTabBadge === 'function') syncAoiTabBadge();
    if (typeof switchFilterPanelTab === 'function') switchFilterPanelTab('aoi');
    if (effBbox && effBbox.isValid()) {
        map.fitBounds(effBbox, { padding: [15, 15], maxZoom: 15 });
    } else {
        map.setView([lat, lon], 14);
    }
    selectedJobFilter = null;
    geocoderPopover.classList.remove('show');
    if (btnToggleSearch) btnToggleSearch.classList.remove('active');
    showToast(`Wilayah difilter: ${displayName.split(',')[0]}`);

    // Pastikan data dimuat dan tampilkan di peta (Fast Spatial Query pada area BBOX)
    await ensureDataLoadedForSpatialQuery(effBbox);
    isDataLoadedAndActive = true;
    updateFiltersCascade();

    // Tampilkan ringkasan ketersediaan data untuk wilayah yang dicari
    showSpatialAvailabilitySummary({
        type: 'geocoding',
        name: displayName,
        bounds: effBbox
    });
}

function searchLocalNlpFeatures(query, max = 5) {
    const q = query.trim().toUpperCase();
    if (q.length < 2) return [];

    const source = (latestFilteredFeatures && latestFilteredFeatures.length > 0)
        ? latestFilteredFeatures
        : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : (recapTermutakhirFeatures || []));

    if (!source || source.length === 0) return [];

    const matches = [];
    const seenNlps = new Set();

    for (let i = 0; i < source.length; i++) {
        const f = source[i];
        const p = f.properties || f;
        const nlp = (p.nomor_peta || p.NOMOR_PETA || p.nlp || p.NLP || p.no_peta || '').toString().toUpperCase();
        const nama = (p.nama_peta || p.NAMA_PETA || p.nama_unsur || p.NAMA_UNSUR || '').toString().toUpperCase();

        if (nlp.includes(q) || (nama && nama.includes(q))) {
            const rawNlp = p.nomor_peta || p.NOMOR_PETA || p.nlp || p.NLP || p.no_peta || '-';
            if (seenNlps.has(rawNlp)) continue;
            seenNlps.add(rawNlp);

            matches.push({
                feature: f,
                nlp: rawNlp,
                nama: p.nama_peta || p.NAMA_PETA || p.nama_unsur || p.NAMA_UNSUR || '',
                skala: p[keySkala] || p.skala_peta || p.skala || '',
                tahun: p[keyThnBuat] || p.thn_buat || p.tahun || ''
            });

            if (matches.length >= max) break;
        }
    }
    return matches;
}

function zoomToNlpFeature(feature, nlp) {
    geocoderResultsDropdown.style.display = 'none';
    if (customGeocoderInput) customGeocoderInput.value = nlp;

    if (!isDataLoadedAndActive) {
        const btnApply = document.getElementById('btn-apply-filter');
        if (btnApply) btnApply.click();
    }

    setTimeout(() => {
        let mountedLayer = null;
        if (feature._uid !== undefined && currentMountedLayers.has(feature._uid)) {
            mountedLayer = currentMountedLayers.get(feature._uid);
        }

        if (mountedLayer) {
            selectAndHighlightLayer(mountedLayer);
            const b = mountedLayer.getBounds();
            map.fitBounds(b, { maxZoom: 16, padding: [60, 60] });
        } else if (feature.geometry) {
            const temp = L.geoJSON(feature);
            const b = temp.getBounds();
            map.fitBounds(b, { maxZoom: 16, padding: [60, 60] });
        }
    }, 300);

    showToast(`Menampilkan lembar peta "${nlp}".`);
}

if (customGeocoderInput) {
    customGeocoderInput.addEventListener('click', e => e.stopPropagation());
    customGeocoderInput.addEventListener('input', function () {
        const query = this.value.trim();
        if (query.length < 2) {
            geocoderResultsDropdown.style.display = 'none';
            geocoderResultsDropdown.innerHTML = '';
            return;
        }

        if (geocoderDebounceTimeout) clearTimeout(geocoderDebounceTimeout);

        // 1. Periksa apakah query adalah titik koordinat (Reverse Geocoding)
        const coord = parseCoordinates(query);
        if (coord) {
            geocoderResultsDropdown.innerHTML = `
                <div class="geocoder-result-item" id="geocoder-coord-item">
                    <div style="display:flex; align-items:center; gap:6px; font-weight:700; color:#0f766e;">
                        <span>📍</span> <span>Titik Koordinat: ${coord.lat.toFixed(5)}, ${coord.lon.toFixed(5)}</span>
                    </div>
                    <div id="geocoder-coord-sub" style="font-size:10.5px; color:#64748b; margin-top:2px;">Mencari alamat lokasi (reverse geocoding)...</div>
                </div>
            `;
            geocoderResultsDropdown.style.display = 'block';

            const delta = 0.04;
            const coordBounds = L.latLngBounds([[coord.lat - delta, coord.lon - delta], [coord.lat + delta, coord.lon + delta]]);
            let resolvedName = `Koordinat ${coord.lat.toFixed(4)}, ${coord.lon.toFixed(4)}`;

            const coordItem = document.getElementById('geocoder-coord-item');
            if (coordItem) {
                coordItem.addEventListener('click', () => {
                    applyGeocodedLocation(coord.lat, coord.lon, coordBounds, resolvedName);
                });
            }

            fetchReverseGeocode(coord.lat, coord.lon).then(info => {
                const subEl = document.getElementById('geocoder-coord-sub');
                if (subEl) {
                    resolvedName = info.title;
                    subEl.innerText = `${info.title}${info.subtitle ? ' (' + info.subtitle + ')' : ''}`;
                    subEl.style.color = '#0284c7';
                }
            });
            return;
        }

        // 2. Pencarian Cepat Poligon Wilayah & Batas Administrasi Resmi BIG (Region/Provinsi/Kab/Kec) & NLP (0ms)
        if (!adminIndexItems) ensureAdminIndexLoaded();
        const adminMatches = searchLocalAdminIndex(query, 6);
        const localMatches = searchLocalNlpFeatures(query, 4);
        geocoderResultsDropdown.innerHTML = '';

        // Tampilkan hasil poligon Region / Batas Administrasi Resmi BIG di urutan paling atas
        if (adminMatches.length > 0) {
            adminMatches.forEach(adm => {
                const badgeStyle = adm.level === 'reg'
                    ? 'background:#fef3c7; color:#b45309;'
                    : (adm.level === 'prov'
                        ? 'background:#dbeafe; color:#1d4ed8;'
                        : (adm.level === 'kab' ? 'background:#ccfbf1; color:#0f766e;' : 'background:#f3e8ff; color:#7e22ce;'));
                const levelText = adm.level === 'reg'
                    ? 'Region'
                    : (adm.level === 'prov' ? 'Provinsi' : (adm.level === 'kab' ? 'Kab/Kota' : 'Kecamatan'));
                const iconEmoji = adm.level === 'reg' ? '🏝️' : '🏛️';
                const itemDiv = document.createElement('div');
                itemDiv.className = 'geocoder-result-item';
                itemDiv.style.borderLeft = adm.level === 'reg' ? '3px solid #d97706' : '3px solid #0f766e';
                itemDiv.style.background = adm.level === 'reg' ? '#fffbeb' : '#f0fdfa';
                itemDiv.innerHTML = `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                        <span style="font-weight:700; color:#134e4a;">${iconEmoji} ${adm.name}</span>
                        <span style="font-size:9.5px; ${badgeStyle} padding:1.5px 6px; border-radius:4px; font-weight:700; flex-shrink:0;">${levelText}</span>
                    </div>
                    <div style="font-size:10.5px; color:#0f766e; margin-top:1px;">${adm.parent} • Batas Poligon Resmi BIG</div>
                `;
                itemDiv.addEventListener('click', () => {
                    applyAdminBoundarySelection(adm);
                });
                geocoderResultsDropdown.appendChild(itemDiv);
            });
            geocoderResultsDropdown.style.display = 'block';
        }

        if (localMatches.length > 0) {
            localMatches.forEach(item => {
                const numScale = getNumericScale(item.skala);
                const scaleStr = numScale > 0 ? `1:${numScale.toLocaleString('id-ID')}` : (item.skala || '-');
                const itemDiv = document.createElement('div');
                itemDiv.className = 'geocoder-result-item';
                itemDiv.style.borderLeft = '3px solid #0284c7';
                itemDiv.style.background = '#f0f9ff';
                itemDiv.innerHTML = `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                        <span style="font-weight:700; color:#0369a1;">🗺️ NLP: ${item.nlp}</span>
                        <span style="font-size:10px; background:#e0f2fe; color:#0369a1; padding:2px 6px; border-radius:4px; font-weight:600;">${scaleStr}</span>
                    </div>
                    <div style="font-size:11px; color:#475569; margin-top:2px;">${item.nama ? item.nama + ' • ' : ''}Tahun ${item.tahun || '-'}</div>
                `;
                itemDiv.addEventListener('click', () => {
                    zoomToNlpFeature(item.feature, item.nlp);
                });
                geocoderResultsDropdown.appendChild(itemDiv);
            });
            geocoderResultsDropdown.style.display = 'block';
        }

        // Placeholder status mencari wilayah online
        const searchNotice = document.createElement('div');
        searchNotice.id = 'geocoder-search-notice';
        searchNotice.style.padding = '7px 10px';
        searchNotice.style.fontSize = '11px';
        searchNotice.style.color = '#64748b';
        searchNotice.style.fontStyle = 'italic';
        const hasLocal = (adminMatches.length > 0 || localMatches.length > 0);
        searchNotice.innerText = hasLocal ? 'Mencari alamat / lokasi lainnya...' : 'Mencari lembar peta & wilayah...';
        geocoderResultsDropdown.appendChild(searchNotice);
        geocoderResultsDropdown.style.display = 'block';

        geocoderDebounceTimeout = setTimeout(async () => {
            const results = await fetchForwardGeocode(query);
            const notice = document.getElementById('geocoder-search-notice');
            if (notice) notice.remove();

            if (!results || results.length === 0) {
                if (!hasLocal) {
                    geocoderResultsDropdown.innerHTML = '<div style="padding:8px 10px; font-size:11px; color:#888; font-style:italic;">Wilayah atau NLP tidak ditemukan</div>';
                    geocoderResultsDropdown.style.display = 'block';
                }
                return;
            }

            results.slice(0, 5).forEach(res => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'geocoder-result-item';
                itemDiv.innerHTML = `
                    <div style="font-weight:600; color:#1e293b;">${res.name}</div>
                    <div style="font-size:10.5px; color:#64748b; margin-top:1px;">${res.subtitle}</div>
                `;
                itemDiv.addEventListener('click', () => {
                    applyGeocodedLocation(res.lat, res.lon, res.bbox, res.name);
                });
                geocoderResultsDropdown.appendChild(itemDiv);
            });
            geocoderResultsDropdown.style.display = 'block';
        }, 350);
    });

    customGeocoderInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            const firstItem = geocoderResultsDropdown.querySelector('.geocoder-result-item');
            if (firstItem) firstItem.click();
        }
    });
}

if (btnClearGeocoderSearch) {
    btnClearGeocoderSearch.addEventListener('click', function (e) {
        e.stopPropagation();
        if (customGeocoderInput) customGeocoderInput.value = '';
        geocoderResultsDropdown.style.display = 'none';
        geocoderResultsDropdown.innerHTML = '';
        if (geocoderMarker) {
            map.removeLayer(geocoderMarker);
            geocoderMarker = null;
        }
        closeModal('aoi-result-modal');
        lastSpatialSummaryData = null;
        lastSpatialSummaryText = '';
        map.closePopup();
        if (currentSpatialBounds) {
            currentSpatialBounds = null;
            spatialBadge.style.display = 'none';
            selectedJobFilter = null;
            clearAoiUploadFilter();
            handleSpatialFilterCleared('Filter wilayah pencarian telah dihapus.');
        }
    });
}

// TUTUP POPOVER JIKA KLIK DI LUAR
document.addEventListener('click', function () {
    if (basemapPopover) basemapPopover.classList.remove('show');
    if (geocoderPopover) geocoderPopover.classList.remove('show');
    if (btnToggleBasemap) btnToggleBasemap.classList.remove('active');
    if (btnToggleSearch) btnToggleSearch.classList.remove('active');
});

if (basemapPopover) basemapPopover.addEventListener('click', e => e.stopPropagation());
if (geocoderPopover) geocoderPopover.addEventListener('click', e => e.stopPropagation());
