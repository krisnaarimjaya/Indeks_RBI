/**
 * js/main.js
 * Binding Event Global & Bootstrap Inisialisasi Aplikasi
 */

// LOGIKA PERKECIL / PERLUAS PANEL BAWAH (COLLAPSIBLE)
const btnToggleBottomPanel = document.getElementById('btn-toggle-bottom-panel');
const mainBottomPanel = document.getElementById('main-bottom-panel');
const iconCollapsePanel = document.getElementById('icon-collapse-panel');
const textCollapsePanel = document.getElementById('text-collapse-panel');

if (btnToggleBottomPanel && mainBottomPanel) {
    btnToggleBottomPanel.addEventListener('click', function () {
        const isCollapsed = mainBottomPanel.classList.toggle('collapsed');
        if (isCollapsed) {
            iconCollapsePanel.innerText = '▲';
            textCollapsePanel.innerText = 'Perluas';
            this.title = 'Tampilkan Daftar Paket Pekerjaan';
        } else {
            iconCollapsePanel.innerText = '▼';
            textCollapsePanel.innerText = 'Sembunyikan';
            this.title = 'Sembunyikan Panel';
        }
        setTimeout(() => { map.invalidateSize(); }, 350);
    });
}

// TOMBOL SINKRONISASI ULANG DATA DENGAN SERVER
const btnForceSync = document.getElementById('btn-force-sync');
if (btnForceSync) {
    btnForceSync.addEventListener('click', function () {
        const currentMode = currentDashboardTheme === 'dg' ? 'dg_termutakhir' : (selectModeLayer.value || 'termutakhir');
        if (typeof isFullDatasetLoaded !== 'undefined') isFullDatasetLoaded[currentMode] = false;
        if (typeof loadedScalePartitions !== 'undefined' && loadedScalePartitions[currentMode]) loadedScalePartitions[currentMode].clear();
        if (typeof partialFeaturePools !== 'undefined' && partialFeaturePools[currentMode]) partialFeaturePools[currentMode].clear();
        loadDataForMode(currentMode, true);
    });
}

const filterJenisDg = document.getElementById('filter-jenis-dg');
if (filterJenisDg) filterJenisDg.addEventListener('change', function () {
    syncCascadingDropdownOptions('all');
});

const filterResolusi = document.getElementById('filter-resolusi');
if (filterResolusi) filterResolusi.addEventListener('change', function () {
    syncCascadingDropdownOptions('all');
});

switchMutakhir.addEventListener('change', function () {
    activeTimelineYear = null;
    selectedJobFilter = null;
    stopTimelineAnimation();

    const cardTrigger = document.getElementById('mutakhir-card-trigger');
    if (cardTrigger) {
        if (this.checked) cardTrigger.classList.add('active');
        else cardTrigger.classList.remove('active');
    }

    if (this.checked) {
        const availScales = getStandardAvailableScales();
        if (selectedScales.length > 0) {
            // Pertahankan skala pilihan user yang memiliki data termutakhir (< 5 thn)
            const keptScales = availScales.filter(r => selectedScales.some(s => isScaleMatched(r, [s])));
            selectedScales = keptScales;
            isAllScalesSelected = (availScales.length > 0 && keptScales.length === availScales.length);
        } else {
            selectedScales = [...availScales];
            isAllScalesSelected = true;
        }

        const availYears = getStandardAvailableYears();
        if (selectedYears.length > 0) {
            const keptYears = availYears.filter(y => selectedYears.includes(y));
            selectedYears = keptYears.length > 0 ? keptYears : [...availYears];
            isAllYearsSelected = (availYears.length > 0 && selectedYears.length === availYears.length);
        } else {
            selectedYears = [...availYears];
            isAllYearsSelected = true;
        }

        const availMethods = getStandardAvailableMethods();
        if (selectedMethods.length > 0) {
            const keptMethods = availMethods.filter(m => selectedMethods.includes(m));
            selectedMethods = keptMethods.length > 0 ? keptMethods : [...availMethods];
            isAllMethodsSelected = (availMethods.length > 0 && selectedMethods.length === availMethods.length);
        } else {
            selectedMethods = [...availMethods];
            isAllMethodsSelected = true;
        }
    } else {
        // Saat dimatikan, pertahankan pilihan spesifik user; hanya kosongkan yang sebelumnya auto-terpilih semua
        if (isAllScalesSelected) {
            selectedScales = [];
            isAllScalesSelected = false;
        }
        if (isAllYearsSelected) {
            selectedYears = [];
            isAllYearsSelected = false;
        }
        if (isAllMethodsSelected) {
            selectedMethods = [];
            isAllMethodsSelected = false;
        }
    }

    populateStandardScaleOptions();
    populateStandardYearOptions();
    populateStandardMethodOptions();
    markFilterModified();
    updateScaleDropdownLabel();
    updateYearDropdownLabel();
    updateMethodDropdownLabel();
});

const mutakhirCardTrigger = document.getElementById('mutakhir-card-trigger');
if (mutakhirCardTrigger) {
    mutakhirCardTrigger.addEventListener('click', function (e) {
        if (e.target.closest('input') || e.target.closest('.switch') || e.target.closest('label')) return;
        switchMutakhir.checked = !switchMutakhir.checked;
        switchMutakhir.dispatchEvent(new Event('change'));
    });
}

// EVENT LISTENER ON-DEMAND HITUNG STATISTIK REKAPITULASI
const btnGenerateRecap = document.getElementById('btn-generate-recap');
if (btnGenerateRecap) {
    btnGenerateRecap.addEventListener('click', function () {
        const isAlreadyLoaded = (recapTermutakhirFeatures && recapTermutakhirFeatures.length > 0);
        triggerRecapCalculation(isAlreadyLoaded);
    });
}

const switchRecapMutakhir = document.getElementById('switch-recap-mutakhir');
if (switchRecapMutakhir) {
    switchRecapMutakhir.addEventListener('change', function () {
        if (recapTermutakhirFeatures && recapTermutakhirFeatures.length > 0) {
            calculateMasterRecapTable(recapTermutakhirFeatures);
        }
    });
}

// EVENT LISTENER EKSPOR CSV REKAPITULASI KETERSEDIAAN
const btnExportRecapCsv = document.getElementById('btn-export-recap-csv');
if (btnExportRecapCsv) {
    btnExportRecapCsv.addEventListener('click', function () {
        if (!window._lastCalculatedRecap || !window._lastCalculatedRecap.rows || window._lastCalculatedRecap.rows.length === 0) {
            showToast("Belum ada data statistik ketersediaan untuk diekspor.");
            return;
        }
        let csv = 'Skala,Jumlah NLP,Luas Daratan (km2),Persentase Ketersediaan (%),Persentase Mutakhir (%)\r\n';
        window._lastCalculatedRecap.rows.forEach(r => {
            csv += `"${r.labelSkala}",${r.nlpCount || 0},${r.luas.toFixed(2)},${r.percentage.toFixed(2)},${(r.mutakhirPct || 0).toFixed(1)}\r\n`;
        });
        const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Rekapitulasi_Ketersediaan_RBI_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("Berkas CSV rekapitulasi ketersediaan berhasil diunduh.");
    });
}

// EVENT LISTENER SALIN TABEL REKAPITULASI KE CLIPBOARD
const btnCopyRecapTable = document.getElementById('btn-copy-recap-table');
if (btnCopyRecapTable) {
    btnCopyRecapTable.addEventListener('click', function () {
        if (!window._lastCalculatedRecap || !window._lastCalculatedRecap.rows || window._lastCalculatedRecap.rows.length === 0) {
            showToast("Belum ada data statistik ketersediaan untuk disalin.");
            return;
        }
        let tsv = 'Skala\tJumlah NLP\tLuas Daratan (km²)\t% Ketersediaan\t% Mutakhir\r\n';
        window._lastCalculatedRecap.rows.forEach(r => {
            tsv += `${r.labelSkala}\t${(r.nlpCount || 0).toLocaleString('id-ID')}\t${r.luas.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\t${r.percentage.toFixed(2)}%\t${(r.mutakhirPct || 0).toFixed(1)}%\r\n`;
        });
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(tsv).then(() => {
                showToast("Tabel rekapitulasi berhasil disalin ke clipboard.");
            }).catch(() => fallbackCopyText(tsv));
        } else {
            fallbackCopyText(tsv);
        }
    });
}

// EVENT LISTENER FLOATING ACTIVE FILTER BAR
const btnClearActiveChips = document.getElementById('btn-clear-active-chips');
if (btnClearActiveChips) {
    btnClearActiveChips.addEventListener('click', function () {
        if (btnClearAllFilters) btnClearAllFilters.click();
    });
}


function markFilterModified() {
    dismissInitialMapHint();
    updateActiveFilterBadgeCount();
    const btn = document.getElementById('btn-apply-filter');
    const textEl = document.getElementById('btn-apply-filter-text');
    if (!btn || btn.classList.contains('loading')) return;
    if (textEl) textEl.innerText = "Perbarui Tampilan Peta";
    btn.style.background = 'linear-gradient(135deg, #e65100, #f57c00)';
    btn.title = "Ada perubahan filter. Klik untuk memperbarui tampilan peta.";
}

function resetApplyButtonState() {
    const btn = document.getElementById('btn-apply-filter');
    const textEl = document.getElementById('btn-apply-filter-text');
    if (!btn) return;
    btn.classList.remove('loading');
    btn.style.background = '';
    btn.title = "Klik untuk memuat dan menampilkan data sesuai kriteria filter yang dipilih";
    if (textEl) textEl.innerText = "Tampilkan Indeks Peta";
}

async function applySelectedFilters() {
    if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
    dismissInitialMapHint();
    const btn = document.getElementById('btn-apply-filter');
    const textEl = document.getElementById('btn-apply-filter-text');
    const curMode = (currentDashboardTheme === 'dg') ? 'dg_termutakhir' : (selectModeLayer.value || 'termutakhir');

    // Validasi: periksa apakah pengguna sudah menentukan setidaknya 1 kriteria filter
    const hasScaleFilter = selectedScales.length > 0;
    const hasYearFilter = selectedYears.length > 0;
    const hasSpatialFilter = currentSpatialBounds !== null || currentAoiPolygon !== null;
    const hasMetodeFilter = selectedMethods.length > 0;
    const hasJenisDgFilter = document.getElementById('filter-jenis-dg') && document.getElementById('filter-jenis-dg').value !== 'all';
    const hasResolusiFilter = document.getElementById('filter-resolusi') && document.getElementById('filter-resolusi').value !== 'all';
    const hasMutakhirFilter = switchMutakhir && switchMutakhir.checked;

    const hasAnyFilter = hasScaleFilter || hasYearFilter || hasSpatialFilter || hasMetodeFilter || hasJenisDgFilter || hasResolusiFilter || hasMutakhirFilter;

    if (!hasAnyFilter) {
        const proceed = confirm("Perhatian: Anda belum memilih skala, tahun, atau wilayah tertentu.\n\nMemuat seluruh data peta se-Indonesia tanpa filter memerlukan waktu unduh dan dapat membebani peramban. Apakah Anda yakin ingin memuat seluruh data?");
        if (!proceed) return;
    }

    if (btn) {
        btn.classList.add('loading');
        if (textEl) textEl.innerText = "Memproses Data...";
    }

    isDataLoadedAndActive = true;

    // 1. Jika full dataset sudah ada di RAM (cachedData)
    if (cachedData[curMode] && cachedData[curMode].length > 0 && (typeof isFullDatasetLoaded === 'undefined' || isFullDatasetLoaded[curMode])) {
        originalFeatures = cachedData[curMode];
        currentLoadedMode = curMode;
        processAndRenderModeData(cachedData[curMode], curMode);
        zoomToFilteredDataExtent();
        resetApplyButtonState();
        openMapLegend();
        showToast("Data terfilter berhasil ditampilkan.");
        return;
    }

    // 2. Jika full dataset sudah ada di cache lokal IndexedDB
    showGisStreamLoader("Memeriksa data lokal...", 15);
    const localData = await getLocalCache(curMode);
    if (localData && localData.features && localData.features.length > 0) {
        cachedData[curMode] = localData.features;
        if (typeof isFullDatasetLoaded !== 'undefined') isFullDatasetLoaded[curMode] = true;
        originalFeatures = localData.features;
        currentLoadedMode = curMode;
        processAndRenderModeData(cachedData[curMode], curMode);
        zoomToFilteredDataExtent();
        resetApplyButtonState();
        openMapLegend();
        hideGisStreamLoader(`${localData.features.length.toLocaleString('id-ID')} Data Siap`);
        showToast(`Data berhasil dimuat (${localData.features.length.toLocaleString('id-ID')} record).`);
        return;
    }

    // 3. ON-DEMAND FAST PATH A: Ada filter wilayah/AOI aktif -> Query spasial intersects (~0.7 detik)
    if (hasSpatialFilter && typeof fetchFeaturesByBounds === 'function') {
        const activeBounds = currentAoiBbox || currentSpatialBounds;
        await fetchFeaturesByBounds(curMode, activeBounds);
        updateFiltersCascade();
        zoomToFilteredDataExtent();
        resetApplyButtonState();
        openMapLegend();
        return;
    }

    // 4. ON-DEMAND FAST PATH B: Ada filter skala spesifik (tidak semua 9 skala) -> Unduh & cache per partisi skala
    const maxScaleCount = (currentDashboardTheme === 'dg') ? 5 : 9;
    if (hasScaleFilter && selectedScales.length < maxScaleCount && typeof loadScalePartitionsForMode === 'function') {
        await loadScalePartitionsForMode(curMode, selectedScales);
        updateFiltersCascade();
        zoomToFilteredDataExtent();
        resetApplyButtonState();
        openMapLegend();
        return;
    }

    // 5. Jika user meminta seluruh skala nasional tanpa batas wilayah, unduh penuh dari server BIG
    showGisStreamLoader("Menghubungi server BIG...", 10);
    originalFeatures = [];
    currentLoadedMode = curMode;
    await loadDataForMode(curMode);
    resetApplyButtonState();
    openMapLegend();
}

const btnApplyFilter = document.getElementById('btn-apply-filter');
if (btnApplyFilter) {
    btnApplyFilter.addEventListener('click', applySelectedFilters);
}

function initFilterFirstState() {
    isDataLoadedAndActive = false;
    currentLoadedMode = null;
    originalFeatures = [];
    populateStandardScaleOptions('rbi');
    populateStandardYearOptions();
    populateStandardMethodOptions();
    updateMethodDropdownLabel();
    if (legendModeWarnaSelect && selectModeWarna) {
        legendModeWarnaSelect.value = selectModeWarna.value;
    }

    let isDismissed = false;
    try { isDismissed = sessionStorage.getItem('rbi_initial_hint_dismissed') === '1'; } catch (e) { }
    if (isDismissed) hasDismissedInitialHint = true;

    const hint = document.getElementById('map-placeholder-hint');
    if (hint) {
        if (hasDismissedInitialHint) {
            hint.classList.add('hidden');
        } else {
            hint.classList.remove('hidden');
        }
    }

    const statusEl = document.getElementById('status-loading');
    if (statusEl) statusEl.innerText = "Filter siap ditentukan.";

    const luasEl = document.getElementById('total-luas');
    if (luasEl) luasEl.innerText = "- km²";

    const jobList = document.getElementById('job-list-container');
    if (jobList) jobList.innerHTML = '<li style="padding: 12px; color: #888; font-style: italic;">Belum ada data ditampilkan. Silakan tentukan filter dan klik "Tampilkan Indeks Peta".</li>';

    const listCounter = document.getElementById('list-counter');
    if (listCounter) listCounter.innerText = "Daftar Paket Pekerjaan (0)";

    resetApplyButtonState();
    updateActiveFilterBadgeCount();
    minimizeMapLegend();
    updateLegend();
    checkAutoStartDriverTour();
    preloadLocalDataForFilterCascading();
    if (typeof restoreStateFromUrlParams === 'function') {
        restoreStateFromUrlParams();
    }
}

async function preloadLocalDataForFilterCascading() {
    try {
        const curMode = (currentDashboardTheme === 'dg') ? 'dg_termutakhir' : (selectModeLayer?.value || 'termutakhir');

        // 1. Muat Live Attribute Catalog (~48–108 baris distinct, ~5 KB, ~0.3 detik) agar dropdown cascading 100% live dari database BIG
        if (typeof fetchLiveFilterCatalog === 'function') {
            fetchLiveFilterCatalog(curMode).then(rows => {
                if (rows && rows.length > 0) {
                    const hasSpatial = (currentSpatialBounds !== null || currentAoiPolygon !== null);
                    if (!hasSpatial) {
                        populateStandardScaleOptions();
                        populateStandardYearOptions();
                        populateStandardMethodOptions();
                        updateActiveFilterBadgeCount();
                    }
                }
            }).catch(() => { });
        }

        // 2. Cek apakah full cache lokal sudah tersedia di IndexedDB
        if (!cachedData[curMode] || cachedData[curMode].length === 0) {
            const localData = await getLocalCache(curMode);
            if (localData && localData.features && localData.features.length > 0) {
                cachedData[curMode] = localData.features;
                if (typeof isFullDatasetLoaded !== 'undefined') isFullDatasetLoaded[curMode] = true;
                // Jika seluruh data sudah tersimpan di cache browser, sembunyikan hint "Belum Dimuat"
                dismissInitialMapHint();
                if (!isDataLoadedAndActive) {
                    populateStandardScaleOptions();
                    populateStandardYearOptions();
                    populateStandardMethodOptions();
                    updateActiveFilterBadgeCount();
                }
            }
        }
    } catch (e) { }
}

// INISIALISASI AWAL (FILTER-FIRST STATE)
initFilterFirstState();
