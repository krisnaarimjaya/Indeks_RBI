/**
 * js/recap.js
 * Perhitungan & Pembaruan Tabel Rekap Ketersediaan Nasional
 */

let recapTermutakhirFeatures = null;
let isRecapCalculating = false;
const RECAP_SERVICE_URL = 'https://geoservices.big.go.id/rbi/rest/services/INDEKS/indeks_rbi_tersedia_termutakhir/MapServer/0';

async function triggerRecapCalculation(forceRefresh = false) {
    if (isRecapCalculating) return;

    const btn = document.getElementById('btn-generate-recap');
    const btnText = document.getElementById('btn-generate-recap-text');
    const progressContainer = document.getElementById('recap-progress-container');
    const progressBar = document.getElementById('recap-progress-bar');
    const progressText = document.getElementById('recap-progress-text');
    const progressPercent = document.getElementById('recap-progress-percent');
    const tbody = document.getElementById('recap-table-body');

    // 1. Jika data sudah ada di memory RAM dan bukan forceRefresh, langsung hitung seketika
    if (!forceRefresh && recapTermutakhirFeatures && recapTermutakhirFeatures.length > 0) {
        calculateMasterRecapTable(recapTermutakhirFeatures);
        if (btnText) btnText.innerText = "Hitung Ulang / Perbarui";
        return;
    }

    // 2. Jika cachedData['termutakhir'] sudah ada di RAM (dari unduhan peta mode termutakhir), gunakan
    if (!forceRefresh && cachedData['termutakhir'] && cachedData['termutakhir'].length > 0) {
        recapTermutakhirFeatures = cachedData['termutakhir'];
        calculateMasterRecapTable(recapTermutakhirFeatures);
        if (btnText) btnText.innerText = "Hitung Ulang / Perbarui";
        return;
    }

    // 3. Periksa apakah sudah ada di IndexedDB lokal
    if (!forceRefresh) {
        if (progressContainer) {
            progressContainer.style.display = 'block';
            if (progressBar) progressBar.style.width = '20%';
            if (progressPercent) progressPercent.innerText = '20%';
            if (progressText) progressText.innerHTML = '<span class="recap-spinner"></span> Memeriksa basis data lokal...';
        }

        const localRecap = await getLocalCache('recap_rbi_termutakhir');
        if (localRecap && localRecap.features && localRecap.features.length > 0) {
            recapTermutakhirFeatures = localRecap.features;
            calculateMasterRecapTable(recapTermutakhirFeatures);
            if (progressContainer) progressContainer.style.display = 'none';
            if (btnText) btnText.innerText = "Hitung Ulang / Perbarui";
            return;
        }

        const localTermutakhir = await getLocalCache('termutakhir');
        if (localTermutakhir && localTermutakhir.features && localTermutakhir.features.length > 0) {
            recapTermutakhirFeatures = localTermutakhir.features;
            calculateMasterRecapTable(recapTermutakhirFeatures);
            if (progressContainer) progressContainer.style.display = 'none';
            if (btnText) btnText.innerText = "Hitung Ulang / Perbarui";
            return;
        }
    }

    // 4. Unduh secara ringan dari server BIG (tanpa geometri poligon)
    isRecapCalculating = true;
    if (btn) btn.classList.add('loading');
    if (btnText) btnText.innerText = "Menghitung Statistik...";
    if (progressContainer) progressContainer.style.display = 'block';
    if (progressBar) progressBar.style.width = '5%';
    if (progressPercent) progressPercent.innerText = '5%';
    if (progressText) progressText.innerHTML = '<span class="recap-spinner"></span> Menghubungi server BIG...';

    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3" class="text-center" style="padding: 20px; color: #1976d2; font-size: 12px; background: #f0f7ff;">
                    <span class="recap-spinner"></span>
                    <span style="font-weight: 600; margin-left: 8px;">Mengunduh &amp; memproses data ketersediaan nasional...</span>
                </td>
            </tr>
        `;
    }

    L.esri.query({ url: RECAP_SERVICE_URL }).where('1=1').count(function (error, serverCount) {
        const expectedTotal = (!error && serverCount) ? serverCount : 59579;
        fetchRecapChunk(0, [], expectedTotal);
    });
}

function fetchRecapChunk(offset, accumulated, expectedTotal) {
    const limit = 2000;
    const progressContainer = document.getElementById('recap-progress-container');
    const progressBar = document.getElementById('recap-progress-bar');
    const progressText = document.getElementById('recap-progress-text');
    const progressPercent = document.getElementById('recap-progress-percent');
    const btn = document.getElementById('btn-generate-recap');
    const btnText = document.getElementById('btn-generate-recap-text');
    const tbody = document.getElementById('recap-table-body');

    L.esri.query({ url: RECAP_SERVICE_URL })
        .where('1=1')
        .fields(['skala_peta', 'luas', 'thn_buat', 'status_mutakhir'])
        .returnGeometry(false)
        .offset(offset)
        .limit(limit)
        .run(async function (err, featCol) {
            if (err) {
                console.error("Gagal mengunduh chunk rekap:", err);
                isRecapCalculating = false;
                if (btn) btn.classList.remove('loading');
                if (btnText) btnText.innerText = "Coba Lagi";
                if (progressContainer) progressContainer.style.display = 'none';
                if (tbody) {
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="3" class="text-center" style="padding: 16px; color: #c62828; font-size: 12px;">
                                Gagal menghubungi server BIG. Silakan periksa koneksi internet Anda dan coba lagi.
                            </td>
                        </tr>
                    `;
                }
                showToast("Gagal memuat data statistik dari server BIG.");
                return;
            }

            const features = featCol.features || [];
            accumulated = accumulated.concat(features);

            const percent = expectedTotal ? Math.min(Math.round((accumulated.length / expectedTotal) * 100), 99) : 50;
            if (progressBar) progressBar.style.width = percent + '%';
            if (progressPercent) progressPercent.innerText = percent + '%';
            if (progressText) {
                progressText.innerHTML = `<span class="recap-spinner"></span> Mengunduh atribut: ${accumulated.length.toLocaleString('id-ID')} / ${expectedTotal.toLocaleString('id-ID')} record...`;
            }

            if (features.length > 0 && features.length === limit) {
                fetchRecapChunk(offset + limit, accumulated, expectedTotal);
            } else {
                // Selesai unduh seluruh data statistik
                if (progressBar) progressBar.style.width = '100%';
                if (progressPercent) progressPercent.innerText = '100%';
                if (progressText) progressText.innerText = `Selesai (${accumulated.length.toLocaleString('id-ID')} record).`;

                recapTermutakhirFeatures = accumulated;
                await saveLocalCache('recap_rbi_termutakhir', accumulated.length, accumulated);

                isRecapCalculating = false;
                if (btn) btn.classList.remove('loading');
                if (btnText) btnText.innerText = "Hitung Ulang / Perbarui";
                setTimeout(() => {
                    if (progressContainer) progressContainer.style.display = 'none';
                }, 1200);

                calculateMasterRecapTable(recapTermutakhirFeatures);
                showToast(`Statistik ketersediaan berhasil dihitung (${accumulated.length.toLocaleString('id-ID')} record).`);
            }
        });
}

function getNumericScale(scaleString) {
    if (scaleString === undefined || scaleString === null) return 0;
    let str = scaleString.toString().trim().toLowerCase(), targetStr = str;
    if (str.includes(':')) { let parts = str.split(':'); if (parts[1]) targetStr = parts[1].trim(); }
    let multiplier = 1; if (targetStr.endsWith('k')) { multiplier = 1000; targetStr = targetStr.slice(0, -1).trim(); }
    let match = targetStr.replace(/\./g, "").replace(/,/g, "").match(/\d+/);
    return match ? parseInt(match[0], 10) * multiplier : 0;
}



function isDataMutakhir(feature) {
    const props = feature.properties || {};
    const st = (props[keyStatusMutakhir] || props.status_mutakhir || props.status || '').toString().trim().toLowerCase();
    if (st === 'mutakhir' || st === 'termutakhir') return true;
    if (st.includes('tidak') || st.includes('riwayat')) return false;

    const yrStr = (props[keyThnBuat] || props.thn_buat || props.tahun || '').toString();
    const matchYr = yrStr.match(/\d{4}/);
    const tahun = matchYr ? parseInt(matchYr[0]) : parseInt(yrStr);
    return !isNaN(tahun) && (TAHUN_SEKARANG - tahun) < 5;
}

function calculateMasterRecapTable(features) {
    if (!features || features.length === 0) return;
    const hanyaMutakhir = document.getElementById('switch-recap-mutakhir')?.checked || false;
    const thead = document.getElementById('recap-table-head');
    const tbody = document.getElementById('recap-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (thead) {
        thead.innerHTML = `
            <tr>
                <th>Skala</th>
                <th class="text-right">Luas Daratan* km²</th>
                <th class="text-center" style="width: 140px;">% Ketersediaan**</th>
                <th class="text-center" style="width: 60px;" title="Filter skala ini langsung pada peta">Peta</th>
            </tr>
        `;
    }

    let recapMap = {};
    let totalLuasAll = 0;

    features.forEach(f => {
        if (hanyaMutakhir && !isDataMutakhir(f)) return;

        const p = f.properties || f;
        let skalaValue = p.skala_peta || p.skala || p[keySkala];
        let luasValue = parseFloat(p.luas || p.shape_area || p[keyLuas]) || 0;
        if (skalaValue !== undefined && skalaValue !== null && skalaValue !== '') {
            let key = skalaValue.toString().trim();
            if (!recapMap[key]) recapMap[key] = 0;
            recapMap[key] += luasValue;
            totalLuasAll += luasValue;
        }
    });

    let sortedSkalaKeys = Object.keys(recapMap).sort((a, b) => getNumericScale(a) - getNumericScale(b));

    const btnExport = document.getElementById('btn-export-recap-csv');
    const btnCopy = document.getElementById('btn-copy-recap-table');
    const kpiContainer = document.getElementById('recap-kpi-container');

    if (sortedSkalaKeys.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center" style="color:#c62828; font-style:italic;">Tidak ada data termutakhir (&lt; 5 tahun) untuk kriteria ini.</td></tr>';
        if (btnExport) btnExport.disabled = true;
        if (btnCopy) btnCopy.disabled = true;
        if (kpiContainer) kpiContainer.style.display = 'none';
        return;
    }

    // Hitung metrik KPI Summary Cards
    let maxLuas = 0;
    sortedSkalaKeys.forEach(k => {
        if (recapMap[k] > maxLuas) {
            maxLuas = recapMap[k];
        }
    });

    // Ambil seluruh skala yang mencapai cakupan tertinggi (toleransi 0.01 km² untuk presisi float)
    const topScaleKeys = sortedSkalaKeys.filter(k => (recapMap[k] || 0) >= (maxLuas - 0.01) && maxLuas > 0);
    const topLabels = topScaleKeys.map(k => {
        const num = getNumericScale(k);
        return num > 0 ? `1:${num.toLocaleString('id-ID')}` : k;
    });
    const topPct = (maxLuas / LUAS_INDONESIA_KONSTAN) * 100;

    const kpiLuas = document.getElementById('kpi-recap-luas');
    const kpiLuasSub = document.getElementById('kpi-recap-luas-sub');
    const kpiSkalaCount = document.getElementById('kpi-recap-skala-count');
    const kpiTopSkala = document.getElementById('kpi-recap-top-skala');
    const kpiTopPct = document.getElementById('kpi-recap-top-pct');

    if (kpiLuas) kpiLuas.innerText = `${totalLuasAll.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} km²`;
    if (kpiLuasSub) kpiLuasSub.innerText = `${((totalLuasAll / LUAS_INDONESIA_KONSTAN) * 100).toFixed(1)}% Total Indonesia`;
    if (kpiSkalaCount) kpiSkalaCount.innerText = `${sortedSkalaKeys.length} Skala`;

    if (kpiTopSkala) {
        if (topLabels.length === 0) {
            kpiTopSkala.innerText = '-';
            kpiTopSkala.style.fontSize = '';
            kpiTopSkala.removeAttribute('title');
        } else if (topLabels.length === 1) {
            kpiTopSkala.innerText = topLabels[0];
            kpiTopSkala.style.fontSize = '';
            kpiTopSkala.removeAttribute('title');
        } else if (topLabels.length === 2) {
            kpiTopSkala.innerHTML = `${topLabels[0]} <span style="font-weight:500; color:#64748b; font-size:11px;">&amp;</span> ${topLabels[1]}`;
            kpiTopSkala.style.fontSize = '12px';
            kpiTopSkala.style.lineHeight = '1.3';
            kpiTopSkala.title = `Cakupan tertinggi diraih bersama oleh: ${topLabels.join(' dan ')}`;
        } else {
            kpiTopSkala.innerText = `${topLabels.length} Skala`;
            kpiTopSkala.style.fontSize = '';
            kpiTopSkala.title = `Cakupan tertinggi: ${topLabels.join(', ')}`;
        }
    }

    if (kpiTopPct) {
        if (topLabels.length > 1) {
            kpiTopPct.innerText = `${topPct.toFixed(1)}% Cakupan (${topLabels.length} Skala)`;
        } else {
            kpiTopPct.innerText = `${topPct.toFixed(1)}% Cakupan`;
        }
    }
    if (kpiContainer) kpiContainer.style.display = 'grid';

    // Simpan data kalkulasi untuk ekspor dan salin
    window._lastCalculatedRecap = {
        totalLuasAll,
        rows: []
    };

    sortedSkalaKeys.forEach(skalaRaw => {
        let totalLuasSkala = recapMap[skalaRaw];
        let percentage = (totalLuasSkala / LUAS_INDONESIA_KONSTAN) * 100;
        let numValue = getNumericScale(skalaRaw);
        let labelSkala = (numValue > 0) ? `1:${numValue.toLocaleString('id-ID')}` : skalaRaw;
        let barWidth = Math.min(percentage, 100).toFixed(1);
        let barClass = percentage >= 75 ? 'high' : (percentage >= 35 ? 'medium' : 'low');

        window._lastCalculatedRecap.rows.push({
            skalaRaw,
            labelSkala,
            luas: totalLuasSkala,
            percentage
        });

        let tr = document.createElement('tr');
        tr.innerHTML = `
            <td><b>${labelSkala}</b></td>
            <td class="text-right">${totalLuasSkala.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td class="text-center">
                <div class="recap-pct-cell">
                    <span style="font-weight: 600;">${percentage.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>
                    <div class="recap-bar-track">
                        <div class="recap-bar-fill ${barClass}" style="width: ${barWidth}%;"></div>
                    </div>
                </div>
            </td>
            <td class="text-center">
                <button type="button" class="recap-jump-btn" onclick="jumpToScaleFromRecap('${skalaRaw.replace(/'/g, "\\'")}')" title="Tampilkan hanya skala ${labelSkala} pada peta">
                    🔍
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    if (btnExport) btnExport.disabled = false;
    if (btnCopy) btnCopy.disabled = false;
}

window.jumpToScaleFromRecap = function (scaleRaw) {
    closeModal('info-modal');
    isDefaultScaleLoaded = true;
    selectedScales = [scaleRaw.toString()];
    updateScaleDropdownLabel();
    if (scaleCheckboxContainer) {
        scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = isScaleMatched(cb.value, selectedScales);
        });
    }
    activeTimelineYear = null;
    selectedJobFilter = null;
    stopTimelineAnimation();
    if (!isDataLoadedAndActive) {
        const btnApply = document.getElementById('btn-apply-filter');
        if (btnApply) btnApply.click();
    } else {
        updateFiltersCascade();
    }
    updateActiveFilterChips();
    openMapLegend();
    const numVal = getNumericScale(scaleRaw);
    const labelText = (numVal > 0) ? `1:${numVal.toLocaleString('id-ID')}` : scaleRaw;
    showToast(`Filter skala ${labelText} diterapkan ke peta.`);
};
