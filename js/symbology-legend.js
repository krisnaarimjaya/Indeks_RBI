/**
 * js/symbology-legend.js
 * Simbologi Layer, Rentang Tahun Dinamis, Legenda Peta, dan Zoom-to-Legend
 */

// PALET WARNA TAHUN BERAGAM & KONTRAS TINGGI (BUKAN MONOTON BIRU)
const DISTINCT_YEAR_PALETTE = [
    { fill: '#1976d2', color: '#0d47a1', name: 'Biru Royal' },
    { fill: '#2e7d32', color: '#1b5e20', name: 'Hijau Emerald' },
    { fill: '#f57c00', color: '#e65100', name: 'Oranye Amber' },
    { fill: '#7b1fa2', color: '#4a148c', name: 'Ungu Violet' },
    { fill: '#00897b', color: '#004d40', name: 'Teal Toska' },
    { fill: '#d81b60', color: '#ad1457', name: 'Magenta Pink' },
    { fill: '#d32f2f', color: '#b71c1c', name: 'Merah Crimson' },
    { fill: '#455a64', color: '#263238', name: 'Slate Grey' }
];

let currentYearBreakdownRanges = null;

function calculateDynamicYearRanges(targetFeatures) {
    const feats = (targetFeatures && targetFeatures.length > 0)
        ? targetFeatures
        : ((latestFilteredFeatures && latestFilteredFeatures.length > 0)
            ? latestFilteredFeatures
            : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : []));

    const yrCountMap = {};
    for (let i = 0; i < feats.length; i++) {
        const yrStr = (typeof getFeatureYear === 'function')
            ? getFeatureYear(feats[i].properties)
            : (feats[i].properties[keyThnBuat] || feats[i].properties.thn_buat || feats[i].properties.tahun || '').toString();
        const matchYr = yrStr.match(/\d{4}/g);
        const y = matchYr ? Math.max(...matchYr.map(Number)) : parseInt(yrStr);
        if (!isNaN(y) && y > 1900) {
            yrCountMap[y] = (yrCountMap[y] || 0) + 1;
        }
    }

    const activeYears = Object.keys(yrCountMap).map(Number).sort((a, b) => b - a); // descending
    const categories = [];

    if (activeYears.length === 0) {
        const curY = TAHUN_SEKARANG;
        categories.push(
            { id: 'yr_0', label: `${curY}`, min: curY, max: curY, fill: DISTINCT_YEAR_PALETTE[0].fill, color: DISTINCT_YEAR_PALETTE[0].color, matchFn: y => y >= curY },
            { id: 'yr_1', label: `${curY - 1}`, min: curY - 1, max: curY - 1, fill: DISTINCT_YEAR_PALETTE[1].fill, color: DISTINCT_YEAR_PALETTE[1].color, matchFn: y => y === curY - 1 },
            { id: 'yr_2', label: `< ${curY - 1}`, min: 0, max: curY - 2, fill: DISTINCT_YEAR_PALETTE[2].fill, color: DISTINCT_YEAR_PALETTE[2].color, matchFn: y => y < curY - 1 }
        );
    } else if (activeYears.length <= 5) {
        // KASUS 1: Jumlah tahun terpilih / aktif sedikit (<= 5 tahun, misal 2024, 2023, 2022)
        // Setiap tahun ditampilkan mandiri (individual) dengan warna kontras masing-masing
        activeYears.forEach((yr, idx) => {
            const pal = DISTINCT_YEAR_PALETTE[idx % DISTINCT_YEAR_PALETTE.length];
            categories.push({
                id: `yr_${yr}`,
                label: `${yr}`,
                min: yr,
                max: yr,
                count: yrCountMap[yr] || 0,
                fill: pal.fill,
                color: pal.color,
                matchFn: y => y === yr
            });
        });
    } else {
        // KASUS 2: Jumlah tahun relatif banyak (> 5 tahun)
        // Kelompokkan secara dinamis per 2, 3, atau 5 tahun sesuai bentangan data
        const maxYear = activeYears[0];
        const minYear = activeYears[activeYears.length - 1];
        const span = maxYear - minYear;

        let step = 5;
        if (span <= 10) step = 2;       // rentang per 2 tahun jika bentangan <= 10 thn
        else if (span <= 18) step = 3;  // rentang per 3 tahun jika bentangan <= 18 thn
        else step = 5;                  // rentang per 5 tahun jika bentangan > 18 thn

        let currMax = maxYear;
        let colorIdx = 0;
        const maxBuckets = 5;

        for (let b = 0; b < maxBuckets; b++) {
            const pal = DISTINCT_YEAR_PALETTE[colorIdx % DISTINCT_YEAR_PALETTE.length];
            colorIdx++;

            if (b === maxBuckets - 1 || (currMax - step + 1) <= minYear) {
                const bMax = currMax;
                const bucketYears = activeYears.filter(y => y <= bMax);
                if (bucketYears.length > 0) {
                    let bLabel = `< ${bMax + 1}`;
                    if (bucketYears.length === 1) {
                        bLabel = `${bucketYears[0]}`;
                    } else if (Math.min(...bucketYears) === bMax) {
                        bLabel = `${bMax}`;
                    } else {
                        bLabel = `${Math.min(...bucketYears)} - ${Math.max(...bucketYears)}`;
                    }
                    categories.push({
                        id: `yr_range_${b}`,
                        label: bLabel,
                        min: 0,
                        max: bMax,
                        count: bucketYears.reduce((sum, y) => sum + (yrCountMap[y] || 0), 0),
                        fill: pal.fill,
                        color: pal.color,
                        matchFn: y => y <= bMax
                    });
                }
                break;
            } else {
                const bMin = currMax - step + 1;
                const bMax = currMax;
                const bucketYears = activeYears.filter(y => y >= bMin && y <= bMax);
                if (bucketYears.length > 0) {
                    let bLabel = `${bMin} - ${bMax}`;
                    if (bucketYears.length === 1) {
                        bLabel = `${bucketYears[0]}`;
                    } else {
                        bLabel = `${Math.min(...bucketYears)} - ${Math.max(...bucketYears)}`;
                    }
                    categories.push({
                        id: `yr_range_${b}`,
                        label: bLabel,
                        min: bMin,
                        max: bMax,
                        count: bucketYears.reduce((sum, y) => sum + (yrCountMap[y] || 0), 0),
                        fill: pal.fill,
                        color: pal.color,
                        matchFn: y => y >= bMin && y <= bMax
                    });
                }
                currMax = bMin - 1;
            }
        }
    }

    const byIdMap = {};
    categories.forEach(c => { byIdMap[c.id] = c; });

    currentYearBreakdownRanges = {
        categories: categories,
        ...byIdMap
    };
    return currentYearBreakdownRanges;
}

function getYearBreakdownRanges() {
    if (!currentYearBreakdownRanges || !currentYearBreakdownRanges.categories) {
        return calculateDynamicYearRanges();
    }
    return currentYearBreakdownRanges;
}

function getFeatureYearColor(tahun) {
    if (isNaN(tahun)) return { fill: '#9e9e9e', color: '#757575' };
    const yrRanges = currentYearBreakdownRanges || getYearBreakdownRanges();
    if (!yrRanges || !yrRanges.categories || yrRanges.categories.length === 0) {
        return { fill: '#1976d2', color: '#0d47a1' };
    }
    for (let i = 0; i < yrRanges.categories.length; i++) {
        if (yrRanges.categories[i].matchFn && yrRanges.categories[i].matchFn(tahun)) {
            return { fill: yrRanges.categories[i].fill, color: yrRanges.categories[i].color };
        }
    }
    const first = yrRanges.categories[0];
    if (first && tahun >= first.min) return { fill: first.fill, color: first.color };
    const last = yrRanges.categories[yrRanges.categories.length - 1];
    return { fill: last.fill, color: last.color };
}

// PALET WARNA KHUSUS DG DASAR
const DG_JENIS_COLORS = {
    'CSTRST': { fill: '#d81b60', color: '#ad1457' }, // Pink / Magenta
    'Foto Udara': { fill: '#1e88e5', color: '#1565c0' }, // Blue
    'Foto Udara dan Lidar': { fill: '#8e24aa', color: '#6a1b9a' }, // Purple
    'DTM Non-Urban': { fill: '#fb8c00', color: '#e65100' }, // Orange
    'DTM Urban': { fill: '#f4511e', color: '#d84315' }, // Deep Orange
    'DSM Non-Urban': { fill: '#43a047', color: '#2e7d32' }, // Green
    'DSM Urban': { fill: '#7cb342', color: '#558b2f' }, // Light Green
    'PORI': { fill: '#00897b', color: '#004d40' }, // Teal
    'CORI': { fill: '#3949ab', color: '#283593' }, // Indigo
    'XORI': { fill: '#6d4c41', color: '#4e342e' }  // Brown
};

let isManualSymbologyMode = false;
const hiddenLegendClasses = new Set();

function getFeatureLegendClassKey(feature) {
    const mode = selectModeWarna ? selectModeWarna.value : 'skala';
    const props = (feature && feature.properties) ? feature.properties : {};
    if (mode === 'skala') {
        const scNum = getNumericScale(props[keySkala] || props.skala_peta || props.skala || '');
        return scNum > 0 ? `skala:${scNum}` : null;
    }
    if (mode === 'tahun') {
        const yrStr = (typeof getFeatureYear === 'function')
            ? getFeatureYear(props)
            : (props[keyThnBuat] || props.thn_buat || props.tahun || '').toString();
        const matchYr = yrStr.match(/\d{4}/g);
        const tahun = matchYr ? Math.max(...matchYr.map(Number)) : parseInt(yrStr);
        if (!isNaN(tahun) && currentYearBreakdownRanges && currentYearBreakdownRanges.categories) {
            for (let j = 0; j < currentYearBreakdownRanges.categories.length; j++) {
                const c = currentYearBreakdownRanges.categories[j];
                if (c.matchFn && c.matchFn(tahun)) return `tahun:${c.id}`;
            }
        }
        return null;
    }
    if (mode === 'metode') {
        const met = (props[keyMetode] ?? '').toString().trim();
        return (!met || met === '-' || met === 'null' || met === 'undefined') ? 'metode:__unknown__' : `metode:${met}`;
    }
    if (mode === 'mutakhir') {
        return `mutakhir:${isDataMutakhir(feature) ? 'true' : 'false'}`;
    }
    return null;
}

function isFeatureHiddenByLegend(feature) {
    if (hiddenLegendClasses.size === 0) return false;
    const key = getFeatureLegendClassKey(feature);
    return key ? hiddenLegendClasses.has(key) : false;
}

window.toggleLegendClassVisibility = function (classKey, event) {
    if (event) event.stopPropagation();
    if (hiddenLegendClasses.has(classKey)) {
        hiddenLegendClasses.delete(classKey);
    } else {
        hiddenLegendClasses.add(classKey);
    }
    updateLayerSymbology();
    updateLegend();
};

window.showAllLegendClasses = function (event) {
    if (event) event.stopPropagation();
    hiddenLegendClasses.clear();
    updateLayerSymbology();
    updateLegend();
};

// SMART AUTO-SYMBOLOGY: Pilih mode pewarnaan paling informatif sesuai hasil filter (kecuali user sudah pilih manual)
function applySmartDefaultSymbology(featuresData) {
    if (isManualSymbologyMode || currentDashboardTheme === 'dg' || !selectModeWarna) return;
    if (!featuresData || featuresData.length === 0) return;

    const scales = new Set();
    const years = new Set();
    const methods = new Set();
    for (let i = 0; i < featuresData.length; i++) {
        const p = featuresData[i].properties || {};
        const sc = getNumericScale(p[keySkala]);
        if (sc > 0) scales.add(sc);
        const yr = (typeof getFeatureYear === 'function') ? getFeatureYear(p) : (p[keyThnBuat] || '').toString();
        if (yr) years.add(yr);
        const met = (p[keyMetode] || '').toString().trim();
        if (met && met !== '-') methods.add(met);
        if (scales.size > 1) break;
    }

    let targetMode = 'skala';
    if (scales.size === 1) {
        if (years.size > 1) targetMode = 'tahun';
        else if (methods.size > 1) targetMode = 'metode';
        else targetMode = 'skala';
    }

    if (selectModeWarna.value !== targetMode) {
        hiddenLegendClasses.clear();
        selectModeWarna.value = targetMode;
        if (legendModeWarnaSelect) legendModeWarnaSelect.value = targetMode;
    }
}

function getFeatureStyle(feature) {
    if (isFeatureHiddenByLegend(feature)) {
        return { color: 'transparent', weight: 0, opacity: 0, fillColor: 'transparent', fillOpacity: 0 };
    }
    const mode = selectModeWarna.value;
    const props = feature.properties;
    let fillColor = '#3388ff', color = '#1976d2', weight = 1, fillOpacity = currentPolygonOpacity;

    if (currentDashboardTheme === 'dg') {
        fillColor = '#00acc1'; color = '#00838f'; // Default DG Cyan

        if (mode === 'jenis_dg') {
            const jDg = (props[keyJenisDg] || '').toString().trim();
            const cMatch = DG_JENIS_COLORS[jDg] || { fill: '#78909c', color: '#455a64' };
            fillColor = cMatch.fill; color = cMatch.color;
        } else if (mode === 'resolusi') {
            const resStr = (props[keyResolusi] || '').toString().toLowerCase();
            if (resStr.includes('0.15') || resStr.includes('15 cm') || resStr.includes('12 cm') || resStr.includes('10 cm') || resStr.includes('8 cm')) {
                fillColor = '#00e676'; color = '#00c853'; // Hijau neon resolusi sangat tinggi
            } else if (resStr.includes('0.25') || resStr.includes('25 cm') || resStr.includes('20 cm')) {
                fillColor = '#00b0ff'; color = '#0091ea'; // Biru cerah
            } else if (resStr.includes('0.5') || resStr.includes('0,5') || resStr.includes('0.85')) {
                fillColor = '#2979ff'; color = '#1565c0'; // Biru sedang
            } else if (resStr.includes('1 m') || resStr.includes('2 m') || resStr.includes('5 m')) {
                fillColor = '#ff9100'; color = '#ff6d00'; // Orange
            } else {
                fillColor = '#b0bec5'; color = '#78909c';
            }
        } else if (mode === 'skala') {
            const skala = getNumericScale(props[keySkala]);
            if (skala <= 1000) { fillColor = '#d32f2f'; color = '#b71c1c'; }
            else if (skala <= 5000) { fillColor = '#3949ab'; color = '#283593'; }
            else { fillColor = '#00897b'; color = '#004d40'; }
        } else if (mode === 'tahun') {
            const yrStr = (typeof getFeatureYear === 'function')
                ? getFeatureYear(props)
                : (props[keyThnBuat] || props.thn_buat || props.tahun || '').toString();
            const matchYr = yrStr.match(/\d{4}/g);
            const tahun = matchYr ? Math.max(...matchYr.map(Number)) : parseInt(yrStr);
            const cStyle = getFeatureYearColor(tahun);
            fillColor = cStyle.fill;
            color = cStyle.color;
        } else if (mode === 'mutakhir') {
            if (isDataMutakhir(feature)) { fillColor = '#2e7d32'; color = '#1b5e20'; }
            else { fillColor = '#d32f2f'; color = '#b71c1c'; }
        }
    } else {
        // TEMA RBI
        if (mode === 'skala') {
            const skala = getNumericScale(props[keySkala]);
            const cfg = getRbiScaleColorConfig(skala);
            fillColor = cfg.fill;
            color = cfg.color;
            // Saat banyak skala bertumpuk, haluskan opacity & garis skala kecil agar skala besar di atasnya menonjol
            if (selectedScales && selectedScales.length > 1) {
                if (skala >= 500000) {
                    fillOpacity = Math.max(0.15, currentPolygonOpacity * 0.45);
                    weight = 0.75;
                } else if (skala >= 100000) {
                    fillOpacity = Math.max(0.20, currentPolygonOpacity * 0.65);
                    weight = 0.85;
                } else if (skala <= 10000) {
                    fillOpacity = Math.min(0.85, currentPolygonOpacity * 1.15);
                    weight = 1.2;
                }
            }
        } else if (mode === 'tahun') {
            const yrStr = (typeof getFeatureYear === 'function')
                ? getFeatureYear(props)
                : (props[keyThnBuat] || props.thn_buat || props.tahun || '').toString();
            const matchYr = yrStr.match(/\d{4}/g);
            const tahun = matchYr ? Math.max(...matchYr.map(Number)) : parseInt(yrStr);
            const cStyle = getFeatureYearColor(tahun);
            fillColor = cStyle.fill;
            color = cStyle.color;
        } else if (mode === 'metode') {
            const met = (props[keyMetode] || '').toString().trim();
            const mColor = getRbiMethodColor(met);
            fillColor = mColor.fill;
            color = mColor.color;
        } else if (mode === 'mutakhir') {
            if (isDataMutakhir(feature)) { fillColor = '#2e7d32'; color = '#1b5e20'; }
            else { fillColor = '#d32f2f'; color = '#b71c1c'; }
        }
    }
    return { color: color, weight: weight, opacity: 1, fillColor: fillColor, fillOpacity: fillOpacity };
}

function updateLayerSymbology() {
    if (selectModeWarna && selectModeWarna.value === 'tahun') {
        const feats = (latestFilteredFeatures && latestFilteredFeatures.length > 0)
            ? latestFilteredFeatures
            : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : []);
        calculateDynamicYearRanges(feats);
    }
    if (geojsonLayer) geojsonLayer.setStyle(getFeatureStyle);
}

function buildYearLegendHtml(featuresList, yrRanges) {
    if (!featuresList || featuresList.length === 0) {
        return `<div style="font-size:11.5px; color:#64748b; padding:6px 4px; font-style:italic;">Tidak ada data tahun pada hasil filter saat ini.</div>`;
    }

    const ranges = yrRanges || currentYearBreakdownRanges || calculateDynamicYearRanges(featuresList);
    if (!ranges || !ranges.categories || ranges.categories.length === 0) {
        return `<div style="font-size:11.5px; color:#64748b; padding:6px 4px; font-style:italic;">Tidak ada data tahun pada hasil filter saat ini.</div>`;
    }

    const catCounts = {};
    ranges.categories.forEach(c => { catCounts[c.id] = 0; });
    for (let i = 0; i < featuresList.length; i++) {
        const p = featuresList[i].properties || {};
        const yrStr = (typeof getFeatureYear === 'function')
            ? getFeatureYear(p)
            : (p[keyThnBuat] || p.thn_buat || p.tahun || '').toString();
        const matchYr = yrStr.match(/\d{4}/g);
        const tahun = matchYr ? Math.max(...matchYr.map(Number)) : parseInt(yrStr);
        if (!isNaN(tahun)) {
            for (let j = 0; j < ranges.categories.length; j++) {
                if (ranges.categories[j].matchFn && ranges.categories[j].matchFn(tahun)) {
                    catCounts[ranges.categories[j].id]++;
                    break;
                }
            }
        }
    }

    let outHtml = '';
    ranges.categories.forEach(c => {
        const count = catCounts[c.id] || 0;
        if (count > 0 || ranges.categories.length <= 5) {
            const clsKey = `tahun:${c.id}`;
            const isHid = hiddenLegendClasses.has(clsKey);
            const eyeIcon = isHid ? '🚫' : '👁';
            outHtml += `<div class="legend-item legend-item-clickable ${isHid ? 'legend-hidden' : ''}" data-year-range="${c.id}" onclick="zoomToYearRangeExtent('${c.id}', '${c.label}')" title="Klik untuk zoom ke cakupan ${c.label} (${count.toLocaleString('id-ID')} lembar)"><div class="legend-color" style="background:${c.fill}; border: 1.5px solid ${c.color};"></div><span>${c.label}</span><span class="legend-item-count">${count.toLocaleString('id-ID')}</span><button type="button" class="legend-eye-btn" onclick="toggleLegendClassVisibility('${clsKey}', event)" title="${isHid ? 'Tampilkan kembali kelas ini' : 'Sembunyikan sementara kelas ini'}">${eyeIcon}</button></div>`;
        }
    });

    if (!outHtml) {
        outHtml = `<div style="font-size:11.5px; color:#64748b; padding:6px 4px; font-style:italic;">Tidak ada data tahun pada hasil filter saat ini.</div>`;
    }
    return outHtml;
}

function updateLegend() {
    const mode = selectModeWarna.value;
    if (legendModeWarnaSelect && legendModeWarnaSelect.value !== mode) {
        legendModeWarnaSelect.value = mode;
    }

    if (typeof isLegendManuallyClosed === 'undefined' || !isLegendManuallyClosed) {
        mapLegend.style.display = 'block';
    }
    if (btnToggleLegend) {
        const isVisibleOpen = (mapLegend.style.display !== 'none' && !mapLegend.classList.contains('collapsed'));
        btnToggleLegend.classList.toggle('active', isVisibleOpen);
    }
    const iconCollapse = document.getElementById('icon-collapse-legend');
    if (iconCollapse && !mapLegend.classList.contains('collapsed')) {
        iconCollapse.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
    }
    let html = '';

    if (mode === 'default') {
        if (currentDashboardTheme === 'dg') {
            html = `<div class="legend-item"><div class="legend-color" style="background:#00bcd4; border: 1.5px solid #0097a7;"></div><span>Indeks DG Dasar (Cyan Seragam)</span></div>`;
        } else {
            html = `<div class="legend-item"><div class="legend-color" style="background:#1976d2; border: 1.5px solid #0d47a1;"></div><span>Indeks Peta RBI (Biru Seragam)</span></div>`;
        }
        legendContent.innerHTML = html;
        return;
    }

    if (!isDataLoadedAndActive) {
        html = `<div style="font-size:11.5px; color:#64748b; padding:6px 4px; font-style:italic;">Data belum dimuat. Silakan tentukan filter atau klik &quot;Tampilkan Indeks Peta&quot;.</div>`;
        legendContent.innerHTML = html;
        return;
    }

    if (!latestFilteredFeatures || latestFilteredFeatures.length === 0) {
        html = `<div style="font-size:11.5px; color:#ef4444; padding:6px 4px; font-style:italic;">Tidak ada data yang sesuai filter saat ini.</div>`;
        legendContent.innerHTML = html;
        return;
    }

    if (currentDashboardTheme === 'dg') {
        if (mode === 'jenis_dg') {
            let jenisKeys = Object.keys(DG_JENIS_COLORS);
            const activeJenis = new Set();
            latestFilteredFeatures.forEach(f => {
                const j = (f.properties[keyJenisDg] ?? '').toString().trim();
                if (j) activeJenis.add(j);
            });
            if (activeJenis.size > 0) {
                jenisKeys = jenisKeys.filter(k => activeJenis.has(k));
            }
            jenisKeys.forEach(jName => {
                const item = DG_JENIS_COLORS[jName];
                if (item) {
                    html += `<div class="legend-item legend-item-clickable" data-jenis-dg="${jName}" onclick="zoomToJenisDgExtent('${jName}')" title="Klik untuk zoom ke cakupan jenis ${jName}"><div class="legend-color" style="background:${item.fill};"></div><span>${jName}</span></div>`;
                }
            });
        } else if (mode === 'resolusi') {
            html += `<div class="legend-item legend-item-clickable" data-resolusi="tinggi" onclick="zoomToResolusiExtent('tinggi', 'Resolusi Tinggi (≤ 15 cm)')" title="Klik untuk zoom ke cakupan Resolusi Tinggi"><div class="legend-color" style="background:#00e676;"></div><span>Resolusi Tinggi (&le; 15 cm)</span></div>`;
            html += `<div class="legend-item legend-item-clickable" data-resolusi="25" onclick="zoomToResolusiExtent('25', 'Resolusi 20 - 25 cm')" title="Klik untuk zoom ke cakupan Resolusi 20 - 25 cm"><div class="legend-color" style="background:#00b0ff;"></div><span>Resolusi 20 - 25 cm</span></div>`;
            html += `<div class="legend-item legend-item-clickable" data-resolusi="50" onclick="zoomToResolusiExtent('50', 'Resolusi 50 cm / 0.5 m')" title="Klik untuk zoom ke cakupan Resolusi 50 cm"><div class="legend-color" style="background:#2979ff;"></div><span>Resolusi 50 cm / 0.5 m</span></div>`;
            html += `<div class="legend-item legend-item-clickable" data-resolusi="dtm" onclick="zoomToResolusiExtent('dtm', 'Resolusi ≥ 1 m')" title="Klik untuk zoom ke cakupan Resolusi ≥ 1 m"><div class="legend-color" style="background:#ff9100;"></div><span>Resolusi &ge; 1 m (DTM/DSM)</span></div>`;
        } else if (mode === 'skala') {
            const scSet = new Set();
            const feats = (latestFilteredFeatures && latestFilteredFeatures.length > 0)
                ? latestFilteredFeatures
                : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : []);
            feats.forEach(f => {
                const props = f.properties || {};
                const rawSc = props[keySkala] || props.skala_peta || props.skala || props.SKALA_PETA || props.SKALA || '';
                const scNum = getNumericScale(rawSc);
                if (scNum > 0) scSet.add(scNum);
            });
            const displayScales = Array.from(scSet).sort((a, b) => a - b);
            if (displayScales.length === 0) {
                html = `<div style="font-size:11.5px; color:#64748b; padding:6px 4px; font-style:italic;">Tidak ada data skala pada hasil filter saat ini.</div>`;
            } else {
                displayScales.forEach(scNum => {
                    let fill = '#00897b', color = '#004d40', label = `1:${scNum.toLocaleString('id-ID')}`;
                    if (scNum <= 1000) { fill = '#d32f2f'; color = '#b71c1c'; label = '1:1.000'; }
                    else if (scNum <= 5000) { fill = '#3949ab'; color = '#283593'; label = '1:5.000'; }
                    else if (scNum <= 10000) { fill = '#00897b'; color = '#004d40'; label = '1:10.000'; }
                    html += `<div class="legend-item legend-item-clickable" data-scale="${scNum}" onclick="zoomToScaleExtent('${scNum}')" title="Klik untuk zoom ke cakupan skala ${label}"><div class="legend-color" style="background:${fill}; border: 1.5px solid ${color};"></div><span>${label}</span></div>`;
                });
            }
        } else if (mode === 'tahun') {
            const feats = (latestFilteredFeatures && latestFilteredFeatures.length > 0)
                ? latestFilteredFeatures
                : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : []);
            const yrRanges = calculateDynamicYearRanges(feats);
            html += buildYearLegendHtml(feats, yrRanges);
        } else if (mode === 'mutakhir') {
            const hasMutakhir = latestFilteredFeatures.some(f => isDataMutakhir(f));
            const hasTidakMutakhir = latestFilteredFeatures.some(f => !isDataMutakhir(f));
            if (hasMutakhir) {
                html += `<div class="legend-item legend-item-clickable" data-mutakhir="true" onclick="zoomToMutakhirExtent(true)" title="Klik untuk zoom ke cakupan Mutakhir"><div class="legend-color" style="background:#2e7d32;"></div><span>Mutakhir</span></div>`;
            }
            if (hasTidakMutakhir) {
                html += `<div class="legend-item legend-item-clickable" data-mutakhir="false" onclick="zoomToMutakhirExtent(false)" title="Klik untuk zoom ke cakupan Tidak Termutakhir"><div class="legend-color" style="background:#d32f2f;"></div><span>Tidak Termutakhir</span></div>`;
            }
        }
    } else {
        // LEGENDA RBI
        if (mode === 'skala') {
            const scCounts = new Map();
            const feats = (latestFilteredFeatures && latestFilteredFeatures.length > 0)
                ? latestFilteredFeatures
                : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : []);
            feats.forEach(f => {
                const props = f.properties || {};
                const rawSc = props[keySkala] || props.skala_peta || props.skala || props.SKALA_PETA || props.SKALA || '';
                const scNum = getNumericScale(rawSc);
                if (scNum > 0) scCounts.set(scNum, (scCounts.get(scNum) || 0) + 1);
            });
            const displayScales = Array.from(scCounts.keys()).sort((a, b) => a - b);
            if (displayScales.length === 0) {
                html = `<div style="font-size:11.5px; color:#64748b; padding:6px 4px; font-style:italic;">Tidak ada data skala pada hasil filter saat ini.</div>`;
            } else {
                displayScales.forEach(scNum => {
                    const cfg = getRbiScaleColorConfig(scNum);
                    const cnt = scCounts.get(scNum) || 0;
                    const clsKey = `skala:${scNum}`;
                    const isHid = hiddenLegendClasses.has(clsKey);
                    const eyeIcon = isHid ? '🚫' : '👁';
                    html += `<div class="legend-item legend-item-clickable ${isHid ? 'legend-hidden' : ''}" data-scale="${scNum}" onclick="zoomToScaleExtent('${scNum}')" title="Klik untuk zoom ke cakupan skala ${cfg.label} (${cnt.toLocaleString('id-ID')} lembar)"><div class="legend-color" style="background:${cfg.fill}; border: 1.5px solid ${cfg.color};"></div><span>${cfg.label}</span><span class="legend-item-count">${cnt.toLocaleString('id-ID')}</span><button type="button" class="legend-eye-btn" onclick="toggleLegendClassVisibility('${clsKey}', event)" title="${isHid ? 'Tampilkan kembali skala ini' : 'Sembunyikan sementara skala ini'}">${eyeIcon}</button></div>`;
                });
            }
        } else if (mode === 'tahun') {
            const feats = (latestFilteredFeatures && latestFilteredFeatures.length > 0)
                ? latestFilteredFeatures
                : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : []);
            const yrRanges = calculateDynamicYearRanges(feats);
            html += buildYearLegendHtml(feats, yrRanges);
        } else if (mode === 'metode') {
            const metCounts = new Map();
            let unknownCount = 0;
            latestFilteredFeatures.forEach(f => {
                const m = (f.properties[keyMetode] ?? '').toString().trim();
                if (!m || m === '-' || m === 'null' || m === 'undefined') {
                    unknownCount++;
                } else {
                    metCounts.set(m, (metCounts.get(m) || 0) + 1);
                }
            });
            const activeMethods = Array.from(metCounts.keys()).sort((a, b) => a.localeCompare(b));

            if (activeMethods.length === 0 && unknownCount === 0) {
                html = `<div style="font-size:11.5px; color:#64748b; padding:6px 4px; font-style:italic;">Tidak ada data metode pada hasil filter saat ini.</div>`;
            } else {
                activeMethods.forEach(metName => {
                    const cfg = getRbiMethodColor(metName);
                    const cnt = metCounts.get(metName) || 0;
                    const safeName = metName.replace(/"/g, '&quot;');
                    const safeArg = metName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                    const clsKey = `metode:${metName}`;
                    const safeKey = clsKey.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                    const isHid = hiddenLegendClasses.has(clsKey);
                    const eyeIcon = isHid ? '🚫' : '👁';
                    html += `<div class="legend-item legend-item-clickable ${isHid ? 'legend-hidden' : ''}" data-metode="${safeName}" onclick="zoomToMetodeExtent('${safeArg}', '${safeArg}')" title="Klik untuk zoom ke cakupan metode ${safeName} (${cnt.toLocaleString('id-ID')} lembar)">
                        <div class="legend-color" style="background:${cfg.fill}; border: 1.5px solid ${cfg.color};"></div>
                        <span>${metName}</span>
                        <span class="legend-item-count">${cnt.toLocaleString('id-ID')}</span>
                        <button type="button" class="legend-eye-btn" onclick="toggleLegendClassVisibility('${safeKey}', event)" title="${isHid ? 'Tampilkan kembali metode ini' : 'Sembunyikan sementara metode ini'}">${eyeIcon}</button>
                    </div>`;
                });
                if (unknownCount > 0) {
                    const clsKey = 'metode:__unknown__';
                    const isHid = hiddenLegendClasses.has(clsKey);
                    const eyeIcon = isHid ? '🚫' : '👁';
                    html += `<div class="legend-item legend-item-clickable ${isHid ? 'legend-hidden' : ''}" data-metode="Belum Terdata" onclick="zoomToMetodeExtent('', 'Belum Terdata')" title="Klik untuk zoom ke cakupan metode Belum Terdata (${unknownCount.toLocaleString('id-ID')} lembar)">
                        <div class="legend-color" style="background:#78909c; border: 1.5px solid #455a64;"></div>
                        <span>Belum Terdata</span>
                        <span class="legend-item-count">${unknownCount.toLocaleString('id-ID')}</span>
                        <button type="button" class="legend-eye-btn" onclick="toggleLegendClassVisibility('${clsKey}', event)" title="${isHid ? 'Tampilkan kembali' : 'Sembunyikan sementara'}">${eyeIcon}</button>
                    </div>`;
                }
            }
        } else if (mode === 'mutakhir') {
            let mutCount = 0, nonMutCount = 0;
            latestFilteredFeatures.forEach(f => {
                if (isDataMutakhir(f)) mutCount++;
                else nonMutCount++;
            });
            if (mutCount > 0) {
                const isHid = hiddenLegendClasses.has('mutakhir:true');
                const eyeIcon = isHid ? '🚫' : '👁';
                html += `<div class="legend-item legend-item-clickable ${isHid ? 'legend-hidden' : ''}" data-mutakhir="true" onclick="zoomToMutakhirExtent(true)" title="Klik untuk zoom ke cakupan Termutakhir (${mutCount.toLocaleString('id-ID')} lembar)"><div class="legend-color" style="background:#2e7d32;"></div><span>Termutakhir (&lt; 5 thn)</span><span class="legend-item-count">${mutCount.toLocaleString('id-ID')}</span><button type="button" class="legend-eye-btn" onclick="toggleLegendClassVisibility('mutakhir:true', event)" title="${isHid ? 'Tampilkan kembali' : 'Sembunyikan sementara'}">${eyeIcon}</button></div>`;
            }
            if (nonMutCount > 0) {
                const isHid = hiddenLegendClasses.has('mutakhir:false');
                const eyeIcon = isHid ? '🚫' : '👁';
                html += `<div class="legend-item legend-item-clickable ${isHid ? 'legend-hidden' : ''}" data-mutakhir="false" onclick="zoomToMutakhirExtent(false)" title="Klik untuk zoom ke cakupan Tidak Mutakhir (${nonMutCount.toLocaleString('id-ID')} lembar)"><div class="legend-color" style="background:#d32f2f;"></div><span>Tidak Mutakhir (&ge; 5 thn)</span><span class="legend-item-count">${nonMutCount.toLocaleString('id-ID')}</span><button type="button" class="legend-eye-btn" onclick="toggleLegendClassVisibility('mutakhir:false', event)" title="${isHid ? 'Tampilkan kembali' : 'Sembunyikan sementara'}">${eyeIcon}</button></div>`;
            }
        }
    }

    // Kaki ringkasan total lembar + tombol Tampilkan Semua bila ada kelas yang disembunyikan
    if (isDataLoadedAndActive && latestFilteredFeatures && latestFilteredFeatures.length > 0) {
        const showAllBtn = hiddenLegendClasses.size > 0
            ? `<button type="button" class="legend-show-all-btn" onclick="showAllLegendClasses(event)">Tampilkan Semua</button>`
            : '';
        html += `<div class="legend-total-footer"><span>Total tampil: ${latestFilteredFeatures.length.toLocaleString('id-ID')} NLP</span>${showAllBtn}</div>`;
    }

    legendContent.innerHTML = html;
}

// ============================================================
// SISTEM ZOOM TO EXTENT UNIVERSAL UNTUK SELURUH ITEM LEGENDA
// (Sifat legenda seragam: klik item legenda langsung zoom ke cakupan tanpa memfilter data lain)
// ============================================================

window.zoomToMatchingFeaturesExtent = function (matchFn, labelText, activeSelector) {
    if (activeSelector) {
        try {
            document.querySelectorAll('#map-legend-content .legend-item-clickable').forEach(el => el.classList.remove('active'));
            const clickedItem = document.querySelector(activeSelector);
            if (clickedItem) clickedItem.classList.add('active');
        } catch (e) { }
    }

    let source = (latestFilteredFeatures && latestFilteredFeatures.length > 0)
        ? latestFilteredFeatures
        : (originalFeatures && originalFeatures.length > 0 ? originalFeatures : []);

    if (source.length === 0) {
        showToast("Data belum dimuat atau tidak ada fitur yang tersedia.");
        return;
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let matchedCount = 0;

    function scanFeatures(featuresList) {
        let cnt = 0;
        for (let i = 0; i < featuresList.length; i++) {
            const f = featuresList[i];
            if (matchFn(f)) {
                cnt++;
                const box = f._bbox || computeFeatureBbox(f);
                if (box) {
                    let bMinX = Array.isArray(box) ? box[0] : (box.minX ?? box.xMin);
                    let bMinY = Array.isArray(box) ? box[1] : (box.minY ?? box.yMin);
                    let bMaxX = Array.isArray(box) ? box[2] : (box.maxX ?? box.xMax);
                    let bMaxY = Array.isArray(box) ? box[3] : (box.maxY ?? box.yMax);
                    if (typeof bMinX === 'number' && !isNaN(bMinX) &&
                        typeof bMinY === 'number' && !isNaN(bMinY) &&
                        typeof bMaxX === 'number' && !isNaN(bMaxX) &&
                        typeof bMaxY === 'number' && !isNaN(bMaxY)) {
                        if (bMinX < minX) minX = bMinX;
                        if (bMinY < minY) minY = bMinY;
                        if (bMaxX > maxX) maxX = bMaxX;
                        if (bMaxY > maxY) maxY = bMaxY;
                    }
                }
            }
        }
        return cnt;
    }

    matchedCount = scanFeatures(source);

    // Jika tidak ditemukan di source tapi ada originalFeatures yang berbeda
    if (matchedCount === 0 && originalFeatures && originalFeatures.length > 0 && source !== originalFeatures) {
        matchedCount = scanFeatures(originalFeatures);
    }

    // Fallback: periksa juga layer aktif di Leaflet geojsonLayer jika belum terhitung
    if ((minX === Infinity || matchedCount === 0) && geojsonLayer) {
        geojsonLayer.eachLayer(layer => {
            if (layer.feature && matchFn(layer.feature)) {
                if (typeof layer.getBounds === 'function') {
                    const b = layer.getBounds();
                    if (b && b.isValid()) {
                        matchedCount++;
                        const sw = b.getSouthWest();
                        const ne = b.getNorthEast();
                        if (sw.lng < minX) minX = sw.lng;
                        if (sw.lat < minY) minY = sw.lat;
                        if (ne.lng > maxX) maxX = ne.lng;
                        if (ne.lat > maxY) maxY = ne.lat;
                    }
                }
            }
        });
    }

    if (matchedCount > 0 && minX !== Infinity && minY !== Infinity) {
        const bounds = L.latLngBounds([minY, minX], [maxY, maxX]);
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16, animate: true });
            showToast(`Zoom ke cakupan ${labelText} (${matchedCount.toLocaleString('id-ID')} lembar).`);
            return;
        }
    }
    showToast(`Tidak ditemukan fitur untuk ${labelText} pada data terfilter.`);
};

// ZOOM EXTENT SKALA
window.zoomToScaleExtent = function (scaleVal) {
    const numScale = (typeof scaleVal === 'number') ? scaleVal : getNumericScale(scaleVal);
    if (!numScale) return;
    const cfg = (currentDashboardTheme === 'dg')
        ? (numScale <= 1000 ? { label: '1:1.000' } : (numScale <= 5000 ? { label: '1:5.000' } : { label: '1:10.000' }))
        : getRbiScaleColorConfig(numScale);

    zoomToMatchingFeaturesExtent(
        f => {
            const props = f.properties || {};
            const rawSc = props[keySkala] || props.skala_peta || props.skala || props.SKALA_PETA || props.SKALA || '';
            return getNumericScale(rawSc) === numScale;
        },
        `skala ${cfg.label}`,
        `#map-legend-content .legend-item-clickable[data-scale="${numScale}"]`
    );
};

// ZOOM EXTENT TAHUN (Mendukung kategori individual maupun rentang waktu)
window.zoomToYearRangeExtent = function (rangeKey, customLabel) {
    const yr = currentYearBreakdownRanges || getYearBreakdownRanges();
    if (!yr) return;
    const cat = (yr.categories && yr.categories.find(c => c.id === rangeKey)) || yr[rangeKey];
    if (!cat) return;

    zoomToMatchingFeaturesExtent(
        f => {
            const yrStr = (typeof getFeatureYear === 'function')
                ? getFeatureYear(f.properties)
                : (f.properties[keyThnBuat] || f.properties.thn_buat || f.properties.tahun || '').toString();
            const matchYr = yrStr.match(/\d{4}/g);
            const tahun = matchYr ? Math.max(...matchYr.map(Number)) : parseInt(yrStr);
            if (isNaN(tahun)) return false;
            return cat.matchFn ? cat.matchFn(tahun) : false;
        },
        customLabel || `Tahun ${cat.label}`,
        `#map-legend-content .legend-item-clickable[data-year-range="${rangeKey}"]`
    );
};

// ZOOM EXTENT METODE
window.zoomToMetodeExtent = function (targetMetode, label) {
    zoomToMatchingFeaturesExtent(
        f => {
            const p = f.properties || {};
            const met = (p[keyMetode] ?? '').toString().trim();
            if (!targetMetode) {
                return !met || met === '-' || met === 'null' || met === 'undefined';
            }
            return met.toLowerCase() === targetMetode.toLowerCase();
        },
        `metode ${label || targetMetode}`,
        `#map-legend-content .legend-item-clickable[data-metode="${(targetMetode || 'Belum Terdata').replace(/"/g, '\\"')}"]`
    );
};

// ZOOM EXTENT STATUS MUTAKHIR
window.zoomToMutakhirExtent = function (isMutakhirTarget) {
    const label = isMutakhirTarget ? 'Termutakhir (< 5 thn)' : 'Tidak Mutakhir (≥ 5 thn)';
    zoomToMatchingFeaturesExtent(
        f => isDataMutakhir(f) === isMutakhirTarget,
        `status ${label}`,
        `#map-legend-content .legend-item-clickable[data-mutakhir="${isMutakhirTarget}"]`
    );
};

// ZOOM EXTENT JENIS DG
window.zoomToJenisDgExtent = function (jName) {
    zoomToMatchingFeaturesExtent(
        f => ((f.properties || {})[keyJenisDg] ?? '').toString().trim() === jName,
        `Jenis DG ${jName}`,
        `#map-legend-content .legend-item-clickable[data-jenis-dg="${jName}"]`
    );
};

// ZOOM EXTENT RESOLUSI
window.zoomToResolusiExtent = function (resCategory, label) {
    zoomToMatchingFeaturesExtent(
        f => {
            const resStr = ((f.properties || {})[keyResolusi] || '').toString().toLowerCase();
            if (resCategory === 'tinggi') return resStr.includes('0.15') || resStr.includes('15 cm') || resStr.includes('12 cm') || resStr.includes('10 cm') || resStr.includes('8 cm');
            if (resCategory === '25') return resStr.includes('0.25') || resStr.includes('25 cm') || resStr.includes('20 cm');
            if (resCategory === '50') return resStr.includes('0.5') || resStr.includes('0,5') || resStr.includes('0.85');
            if (resCategory === 'dtm') return resStr.includes('1 m') || resStr.includes('2 m') || resStr.includes('5 m');
            return false;
        },
        `Resolusi ${label || resCategory}`,
        `#map-legend-content .legend-item-clickable[data-resolusi="${resCategory}"]`
    );
};

// DELEGASI filterByLegend AGAR BERSIFAT SAMA DENGAN ZOOM TO EXTENT
window.filterByLegend = function (type, val, extraLabel) {
    if (type === 'skala') {
        zoomToScaleExtent(val);
    } else if (type === 'tahun') {
        zoomToYearRangeExtent(val);
    } else if (type === 'metode') {
        zoomToMetodeExtent(val, extraLabel);
    } else if (type === 'mutakhir') {
        zoomToMutakhirExtent(val);
    } else if (type === 'jenis_dg') {
        zoomToJenisDgExtent(val);
    } else if (type === 'resolusi') {
        zoomToResolusiExtent(val, extraLabel);
    }
};
