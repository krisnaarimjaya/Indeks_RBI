/**
 * js/filters-timeline.js
 * Katalog Skala/Tahun/Metode, Cascading Filter Engine, dan Timeline Slider
 */

// HELPER FOOTER DROPDOWN (PETUNJUK + TOMBOL SELESAI)
function appendDropdownFooter(containerEl) {
    if (!containerEl) return;
    const footer = document.createElement('div');
    footer.className = 'dropdown-footer-bar';
    footer.innerHTML = `
        <span class="dropdown-footer-hint">☑ Kotak: pilih banyak &middot; Teks: pilih 1</span>
        <button type="button" class="btn-dropdown-done">Selesai ✓</button>
    `;
    footer.querySelector('.btn-dropdown-done').addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
    });
    containerEl.appendChild(footer);
}

// HELPER SINKRONISASI CASCADING RINGAN (HANYA OPSI DROPDOWN, TIDAK LANGSUNG RENDER PETA)
function syncCascadingDropdownOptions(changedLevel) {
    activeTimelineYear = null;
    selectedJobFilter = null;
    stopTimelineAnimation();

    if (changedLevel === 'scale') {
        populateStandardYearOptions();
    } else if (changedLevel === 'year') {
        populateStandardMethodOptions();
    } else if (changedLevel === 'all') {
        populateStandardScaleOptions();
        populateStandardYearOptions();
        populateStandardMethodOptions();
    }
    markFilterModified();
}

// HELPER MATCHER SKALA DENGAN MULTI CHECKBOX
function isScaleMatched(featureScaleVal, selectedScalesList) {
    if (selectedScalesList.length === 0) return true;
    let str = (featureScaleVal ?? '').toString().trim();
    let numScale = getNumericScale(str);
    return selectedScalesList.some(sel => {
        let selClean = sel.toString().trim();
        let selNum = getNumericScale(selClean);
        if (selNum > 0 && numScale > 0) return selNum === numScale;
        return str.toLowerCase() === selClean.toLowerCase();
    });
}

/* FUNGSI UPDATE TEXT LABEL DROPDOWN */
function updateScaleDropdownLabel() {
    const labelEl = document.getElementById('label-dropdown-skala');
    if (!labelEl) return;
    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    const themeSuffix = (currentDashboardTheme === 'dg') ? '(DG Termutakhir)' : '(RBI Termutakhir)';
    const availScales = (typeof getStandardAvailableScales === 'function') ? getStandardAvailableScales() : [];
    isAllScalesSelected = availScales.length > 0 && availScales.every(sc => isScaleMatched(sc, selectedScales));

    if (isMutakhir) {
        if (selectedScales.length === 0) {
            labelEl.innerText = `0 Skala Dipilih ${themeSuffix}`;
            labelEl.style.color = "#ef4444";
            labelEl.style.fontWeight = "700";
        } else if (isAllScalesSelected) {
            labelEl.innerText = `Semua Skala ${themeSuffix}`;
            labelEl.style.color = "#0284c7";
            labelEl.style.fontWeight = "700";
        } else if (selectedScales.length === 1) {
            let numVal = getNumericScale(selectedScales[0]);
            let scText = (numVal > 0) ? `1:${numVal.toLocaleString('id-ID')}` : selectedScales[0];
            labelEl.innerText = `${scText} ${themeSuffix}`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        } else {
            labelEl.innerText = `${selectedScales.length} Skala Dipilih ${themeSuffix}`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        }
    } else {
        if (selectedScales.length === 0) {
            labelEl.innerText = "Semua Skala";
            labelEl.style.color = "#1e293b";
            labelEl.style.fontWeight = "600";
        } else if (selectedScales.length === 1) {
            let numVal = getNumericScale(selectedScales[0]);
            labelEl.innerText = (numVal > 0) ? `1:${numVal.toLocaleString('id-ID')}` : selectedScales[0];
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        } else {
            labelEl.innerText = `${selectedScales.length} Skala Dipilih`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        }
    }
}

function updateYearDropdownLabel() {
    const labelEl = document.getElementById('label-dropdown-tahun');
    if (!labelEl) return;
    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    const availYears = (typeof getStandardAvailableYears === 'function') ? getStandardAvailableYears() : [];
    if (isMutakhir && availYears.length > 0) {
        isAllYearsSelected = availYears.every(y => selectedYears.includes(y));
    }
    if (isMutakhir) {
        if (selectedYears.length === 0) {
            labelEl.innerText = "0 Tahun Dipilih (RBI Termutakhir)";
            labelEl.style.color = "#ef4444";
            labelEl.style.fontWeight = "700";
        } else if (isAllYearsSelected) {
            labelEl.innerText = "Semua Tahun (RBI Termutakhir)";
            labelEl.style.color = "#0284c7";
            labelEl.style.fontWeight = "700";
        } else if (selectedYears.length === 1) {
            labelEl.innerText = `Tahun ${selectedYears[0]} (RBI Termutakhir)`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        } else {
            labelEl.innerText = `${selectedYears.length} Tahun Dipilih (RBI Termutakhir)`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        }
    } else {
        if (selectedYears.length === 0) {
            labelEl.innerText = "Semua Tahun";
            labelEl.style.color = "#1e293b";
            labelEl.style.fontWeight = "600";
        } else if (selectedYears.length === 1) {
            labelEl.innerText = `Tahun ${selectedYears[0]}`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        } else {
            labelEl.innerText = `${selectedYears.length} Tahun Dipilih`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        }
    }
}

function updateMethodDropdownLabel() {
    const labelEl = document.getElementById('label-dropdown-metode');
    if (!labelEl) return;
    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    const availMethods = (typeof getStandardAvailableMethods === 'function') ? getStandardAvailableMethods() : [];
    isAllMethodsSelected = availMethods.length > 0 && availMethods.every(m => selectedMethods.includes(m));

    if (isMutakhir) {
        if (selectedMethods.length === 0) {
            labelEl.innerText = "0 Metode Dipilih (RBI Termutakhir)";
            labelEl.style.color = "#ef4444";
            labelEl.style.fontWeight = "700";
        } else if (isAllMethodsSelected) {
            labelEl.innerText = "Semua Metode (RBI Termutakhir)";
            labelEl.style.color = "#0284c7";
            labelEl.style.fontWeight = "700";
        } else if (selectedMethods.length === 1) {
            labelEl.innerText = `${selectedMethods[0]} (RBI Termutakhir)`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        } else {
            labelEl.innerText = `${selectedMethods.length} Metode Dipilih (RBI Termutakhir)`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        }
    } else {
        if (selectedMethods.length === 0 || isAllMethodsSelected) {
            labelEl.innerText = "Semua Metode";
            labelEl.style.color = "#1e293b";
            labelEl.style.fontWeight = "600";
        } else if (selectedMethods.length === 1) {
            labelEl.innerText = selectedMethods[0];
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        } else {
            labelEl.innerText = `${selectedMethods.length} Metode Dipilih`;
            labelEl.style.color = "#1565c0";
            labelEl.style.fontWeight = "700";
        }
    }
}

const STANDARD_SCALES_RBI = ['1000', '5000', '10000', '25000', '50000', '100000', '250000', '500000', '1000000'];
const STANDARD_SCALES_DG = ['1000', '5000', '10000', '25000', '50000'];

function populateStandardScaleOptions(theme = currentDashboardTheme) {
    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    const rawScales = getStandardAvailableScales();
    scaleCheckboxContainer.innerHTML = '';

    // Quick Actions Bar
    const quickBar = document.createElement('div');
    quickBar.className = 'dropdown-quick-bar';
    quickBar.innerHTML = `
        <span class="dropdown-quick-title">Pilihan Skala</span>
        <div class="dropdown-quick-links">
            <button type="button" class="btn-quick-link" id="btn-quick-scale-all">Pilih Semua</button>
            <span style="color:#cbd5e1;">|</span>
            <button type="button" class="btn-quick-link clear" id="btn-quick-scale-clear">Kosongkan</button>
        </div>
    `;
    quickBar.querySelector('#btn-quick-scale-all').addEventListener('click', function (e) {
        e.stopPropagation();
        isDefaultScaleLoaded = true;
        isAllScalesSelected = true;
        selectedScales = [...rawScales];
        scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            cb.closest('.ux-checkbox-item')?.classList.add('checked');
        });
        updateScaleDropdownLabel();
        syncCascadingDropdownOptions('scale');
    });
    quickBar.querySelector('#btn-quick-scale-clear').addEventListener('click', function (e) {
        e.stopPropagation();
        isDefaultScaleLoaded = true;
        isAllScalesSelected = false;
        selectedScales = [];
        scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            cb.closest('.ux-checkbox-item')?.classList.remove('checked');
        });
        updateScaleDropdownLabel();
        syncCascadingDropdownOptions('scale');
    });
    scaleCheckboxContainer.appendChild(quickBar);

    const gridDiv = document.createElement('div');
    gridDiv.className = 'scale-options-grid';

    if (isMutakhir && isAllScalesSelected) {
        selectedScales = [...rawScales];
    } else if (selectedScales.length > 0) {
        // Normalisasi nilai ke format kanonik rawScales agar tidak pernah terkunci oleh beda format ('5000' vs '1:5.000')
        const normalized = [];
        rawScales.forEach(r => {
            if (isScaleMatched(r, selectedScales)) normalized.push(r);
        });
        selectedScales = normalized;
    }

    rawScales.forEach(sc => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'ux-checkbox-item';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = sc;
        checkbox.title = 'Centang untuk memilih lebih dari satu skala';

        let numVal = getNumericScale(sc);
        let labelText = (numVal > 0) ? `1:${numVal.toLocaleString('id-ID')}` : sc;

        const textSpan = document.createElement('span');
        textSpan.innerText = labelText;
        textSpan.title = `Klik teks untuk pilih cepat ${labelText} saja & tutup dropdown`;

        const isChecked = selectedScales.length > 0 && isScaleMatched(sc, selectedScales);
        if (isChecked) {
            checkbox.checked = true;
            itemDiv.classList.add('checked');
        }

        // OPSI B: Klik teks/baris = Pilih Tunggal (Quick-Pick) & otomatis tutup dropdown
        itemDiv.addEventListener('click', function (e) {
            e.stopPropagation();
            isDefaultScaleLoaded = true;
            selectedScales = [sc];
            isAllScalesSelected = (rawScales.length === 1);
            scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                const match = isScaleMatched(cb.value, [sc]);
                cb.checked = match;
                cb.closest('.ux-checkbox-item')?.classList.toggle('checked', match);
            });
            updateScaleDropdownLabel();
            syncCascadingDropdownOptions('scale');
            if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
        });

        // OPSI B: Klik kotak centang = Multi-Select (dropdown tetap terbuka)
        checkbox.addEventListener('click', function (e) {
            e.stopPropagation();
            isDefaultScaleLoaded = true;
            if (this.checked) {
                itemDiv.classList.add('checked');
                if (!selectedScales.some(val => isScaleMatched(val, [sc]))) selectedScales.push(sc);
            } else {
                itemDiv.classList.remove('checked');
                selectedScales = selectedScales.filter(val => !isScaleMatched(val, [sc]));
            }
            isAllScalesSelected = (rawScales.length > 0 && rawScales.every(r => isScaleMatched(r, selectedScales)));
            updateScaleDropdownLabel();
            syncCascadingDropdownOptions('scale');
        });

        itemDiv.appendChild(checkbox);
        itemDiv.appendChild(textSpan);
        gridDiv.appendChild(itemDiv);
    });

    scaleCheckboxContainer.appendChild(gridDiv);
    appendDropdownFooter(scaleCheckboxContainer);
    updateScaleDropdownLabel();
}

// KATALOG TAHUN HISTORIS RIIL SESUAI DATABASE RESMI BIG PER SKALA
const KNOWN_RBI_TERMUTAKHIR_YEARS_BY_SCALE = {
    '1000': ['2019'],
    '5000': ['2024', '2021', '2019', '2018', '2017', '2016', '2015', '2014', '2013'],
    '10000': ['2014', '2013', '2012', '2011', '2010', '2009', '2005'],
    '25000': ['2024', '2023', '2018', '2017', '2016', '2014', '2013', '2012', '2006', '2000'],
    '50000': ['2023', '2022', '2018', '2017', '2016'],
    '100000': ['2014'],
    '250000': ['2013'],
    '500000': ['2013'],
    '1000000': ['2014']
};

const KNOWN_RBI_LENGKAP_YEARS_BY_SCALE = {
    '1000': ['2019'],
    '5000': ['2024', '2021', '2020', '2019', '2018', '2017', '2016', '2015', '2014', '2013'],
    '10000': ['2014', '2013', '2012', '2011', '2010', '2009', '2005'],
    '25000': ['2024', '2023', '2022', '2018', '2017', '2016', '2014', '2013', '2012', '2006', '2005', '2000', '1996'],
    '50000': ['2023', '2022', '2018', '2017', '2016', '2015', '2014', '2013', '2012', '2011', '2010', '2009', '2008', '2007', '2006', '2005', '2004', '2003', '2002', '2001', '2000', '1997', '1993'],
    '100000': ['2014'],
    '250000': ['2013', '2012', '2011', '2010', '2006', '2005', '2004', '2003', '2002', '2001'],
    '500000': ['2013'],
    '1000000': ['2014']
};

const KNOWN_RBI_YEARS_BY_SCALE = KNOWN_RBI_TERMUTAKHIR_YEARS_BY_SCALE;

const KNOWN_DG_YEARS_BY_SCALE = {
    '1000': ['2018'],
    '5000': ['2024', '2022', '2021', '2020', '2019', '2018', '2017', '2016', '2015', '2014', '2013'],
    '10000': ['2013', '2012', '2011']
};

function getCascadingCatalogSource(curMode) {
    const hasSpatial = (currentSpatialBounds !== null || currentAoiPolygon !== null);
    const isFull = (typeof isFullDatasetLoaded !== 'undefined') ? isFullDatasetLoaded[curMode] : false;

    // 1. Jika ada filter wilayah/AOI aktif dan data spasial sudah dimuat, pakai subset spasial aktual
    if (hasSpatial && currentLoadedMode === curMode && originalFeatures && originalFeatures.length > 0) {
        return originalFeatures;
    }
    // 2. Jika full dataset sudah ada di RAM, pakai langsung
    if (isFull && cachedData[curMode] && cachedData[curMode].length > 0) {
        return cachedData[curMode];
    }
    // 3. Prioritaskan Live Attribute Catalog dari server BIG (48–108 baris distinct, 100% sesuai database live!)
    if (typeof liveFilterCatalog !== 'undefined' && liveFilterCatalog[curMode] && liveFilterCatalog[curMode].length > 0) {
        return liveFilterCatalog[curMode];
    }
    return null;
}

function getStandardAvailableScales() {
    const curMode = (currentDashboardTheme === 'dg') ? 'dg_termutakhir' : (selectModeLayer.value || 'termutakhir');
    const sourceFeatures = getCascadingCatalogSource(curMode);

    if (sourceFeatures && sourceFeatures.length > 0) {
        const matchedFeatures = sourceFeatures.filter(f => {
            return !switchMutakhir?.checked || isDataMutakhir(f);
        });
        const scales = [...new Set(matchedFeatures.map(f => (f.properties[keySkala] ?? '').toString().trim()))]
            .filter(s => s && s !== 'undefined' && s !== 'null' && s !== '');
        scales.sort((a, b) => getNumericScale(a) - getNumericScale(b));
        return scales;
    }

    if (switchMutakhir && switchMutakhir.checked) {
        const dict = (currentDashboardTheme === 'dg') ? KNOWN_DG_YEARS_BY_SCALE : KNOWN_RBI_TERMUTAKHIR_YEARS_BY_SCALE;
        return Object.keys(dict).filter(s => {
            if (!dict[s] || dict[s].length === 0) return false;
            return dict[s].some(y => {
                const n = parseInt(y);
                return !isNaN(n) && (TAHUN_SEKARANG - n) < 5;
            });
        }).sort((a, b) => getNumericScale(a) - getNumericScale(b));
    }

    const rawScales = (currentDashboardTheme === 'dg') ? STANDARD_SCALES_DG : STANDARD_SCALES_RBI;
    return [...rawScales];
}

function getStandardAvailableYears() {
    const curMode = (currentDashboardTheme === 'dg') ? 'dg_termutakhir' : (selectModeLayer.value || 'termutakhir');
    const sourceFeatures = getCascadingCatalogSource(curMode);

    if (sourceFeatures && sourceFeatures.length > 0) {
        const matchedFeatures = sourceFeatures.filter(f => {
            const p = f.properties || {};
            const matchesScale = selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales);
            const matchesMutakhir = !switchMutakhir?.checked || isDataMutakhir(f);
            return matchesScale && matchesMutakhir;
        });
        const years = [...new Set(matchedFeatures.map(f => getFeatureYear(f.properties)))]
            .filter(y => y && y !== 'undefined' && y !== 'null' && y !== '-' && y !== '');
        const getSortYear = (str) => {
            const m = str.match(/\d{4}/g);
            return m ? Math.max(...m.map(Number)) : 0;
        };
        years.sort((a, b) => {
            const numB = getSortYear(b);
            const numA = getSortYear(a);
            if (numB !== numA) return numB - numA;
            return b.localeCompare(a);
        });
        return years;
    }

    const dict = (currentDashboardTheme === 'dg')
        ? KNOWN_DG_YEARS_BY_SCALE
        : (curMode === 'lengkap' ? KNOWN_RBI_LENGKAP_YEARS_BY_SCALE : KNOWN_RBI_TERMUTAKHIR_YEARS_BY_SCALE);
    let yearSet = new Set();
    if (selectedScales.length === 0) {
        Object.values(dict).forEach(yrList => yrList.forEach(y => yearSet.add(y)));
    } else {
        selectedScales.forEach(sc => {
            const num = getNumericScale(sc).toString();
            if (dict[num]) {
                dict[num].forEach(y => yearSet.add(y));
            } else if (dict[sc]) {
                dict[sc].forEach(y => yearSet.add(y));
            }
        });
    }

    if (switchMutakhir && switchMutakhir.checked) {
        yearSet = new Set([...yearSet].filter(y => {
            const n = parseInt(y);
            return !isNaN(n) && (TAHUN_SEKARANG - n) < 5;
        }));
    }

    const rawYears = Array.from(yearSet);
    const getSortYear = (str) => {
        const m = str.match(/\d{4}/g);
        return m ? Math.max(...m.map(Number)) : 0;
    };
    rawYears.sort((a, b) => {
        const numB = getSortYear(b);
        const numA = getSortYear(a);
        if (numB !== numA) return numB - numA;
        return b.localeCompare(a);
    });
    return rawYears;
}

function populateStandardYearOptions() {
    yearCheckboxContainer.innerHTML = '';
    const rawYears = getStandardAvailableYears();

    // Quick Actions Bar
    const quickBar = document.createElement('div');
    quickBar.className = 'dropdown-quick-bar';
    quickBar.innerHTML = `
        <span class="dropdown-quick-title">Pilihan Tahun</span>
        <div class="dropdown-quick-links">
            <button type="button" class="btn-quick-link" id="btn-quick-year-all">Pilih Semua</button>
            <span style="color:#cbd5e1;">|</span>
            <button type="button" class="btn-quick-link clear" id="btn-quick-year-clear">Kosongkan</button>
        </div>
    `;
    quickBar.querySelector('#btn-quick-year-all').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllYearsSelected = true;
        selectedYears = [...rawYears];
        yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            cb.closest('.ux-checkbox-item')?.classList.add('checked');
        });
        updateYearDropdownLabel();
        syncCascadingDropdownOptions('year');
    });
    quickBar.querySelector('#btn-quick-year-clear').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllYearsSelected = false;
        selectedYears = [];
        yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            cb.closest('.ux-checkbox-item')?.classList.remove('checked');
        });
        updateYearDropdownLabel();
        syncCascadingDropdownOptions('year');
    });
    yearCheckboxContainer.appendChild(quickBar);

    if (rawYears.length === 0) {
        yearCheckboxContainer.innerHTML += '<div style="font-size:11px; color:#888; font-style:italic; padding:8px;">Tidak ada data tahun untuk skala ini</div>';
        selectedYears = [];
        updateYearDropdownLabel();
        populateStandardMethodOptions();
        return;
    }

    const gridDiv = document.createElement('div');
    gridDiv.className = 'year-options-grid';

    // Jika sebelumnya user klik 'Pilih Semua' (isAllYearsSelected), pastikan seluruh opsi baru terpilih
    if (isAllYearsSelected) {
        selectedYears = [...rawYears];
    } else if (selectedYears.length > 0) {
        // Filter hanya tahun yang masih ada dalam rawYears
        selectedYears = selectedYears.filter(yr => rawYears.includes(yr));
    }

    rawYears.forEach(yr => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'ux-checkbox-item';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = yr;
        checkbox.title = 'Centang untuk memilih lebih dari satu tahun';

        const textSpan = document.createElement('span');
        textSpan.innerText = yr;
        textSpan.title = `Klik teks untuk pilih cepat Tahun ${yr} saja & tutup dropdown`;

        if (selectedYears.includes(yr)) {
            checkbox.checked = true;
            itemDiv.classList.add('checked');
        }

        // OPSI B: Klik teks/baris = Pilih Tunggal (Quick-Pick) & otomatis tutup dropdown
        itemDiv.addEventListener('click', function (e) {
            e.stopPropagation();
            selectedYears = [yr];
            isAllYearsSelected = (rawYears.length === 1);
            yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                const match = (cb.value === yr);
                cb.checked = match;
                cb.closest('.ux-checkbox-item')?.classList.toggle('checked', match);
            });
            updateYearDropdownLabel();
            syncCascadingDropdownOptions('year');
            if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
        });

        // OPSI B: Klik kotak centang = Multi-Select (dropdown tetap terbuka)
        checkbox.addEventListener('click', function (e) {
            e.stopPropagation();
            if (this.checked) {
                itemDiv.classList.add('checked');
                if (!selectedYears.includes(this.value)) selectedYears.push(this.value);
            } else {
                itemDiv.classList.remove('checked');
                selectedYears = selectedYears.filter(val => val !== this.value);
            }
            isAllYearsSelected = (selectedYears.length === rawYears.length);
            updateYearDropdownLabel();
            syncCascadingDropdownOptions('year');
        });

        itemDiv.appendChild(checkbox);
        itemDiv.appendChild(textSpan);
        gridDiv.appendChild(itemDiv);
    });

    yearCheckboxContainer.appendChild(gridDiv);
    appendDropdownFooter(yearCheckboxContainer);
    updateYearDropdownLabel();
    populateStandardMethodOptions();
}

const STANDARD_METHODS_RBI = [
    'Digitasi',
    'Digitasi dan Seamless',
    'Stereokompilasi',
    'Digitasi + Stereokompilasi',
    'Seamless',
    'Stereoplotting',
    'Survei Toponim, Penyelarasan dan Konversi Skema Data',
    'Pembentukan DTM, Orthorektifikasi, Stereokompilasi, dan Survei Kelengkapan Lapangan',
    'Generalisasi'
];
const KNOWN_RBI_MUTAKHIR_METHODS = ['Digitasi', 'Digitasi dan Seamless'];

function getStandardAvailableMethods() {
    const curMode = (currentDashboardTheme === 'dg') ? 'dg_termutakhir' : (selectModeLayer?.value || 'termutakhir');
    const sourceFeatures = getCascadingCatalogSource(curMode);

    const isMutakhir = switchMutakhir && switchMutakhir.checked;

    if (sourceFeatures && sourceFeatures.length > 0) {
        const hasSpatial = (currentSpatialBounds !== null || currentAoiPolygon !== null);
        const matchedFeatures = sourceFeatures.filter(f => {
            const p = f.properties || {};
            const matchesScale = selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales);
            const matchesYear = (selectedYears.length === 0 || isYearMatched(getFeatureYear(p), activeTimelineYear, selectedYears));
            const matchesMutakhir = !isMutakhir || isDataMutakhir(f);
            const matchesSpatial = (hasSpatial && f.geometry && typeof isFeatureInSpatialFilter === 'function') ? isFeatureInSpatialFilter(f) : true;
            return matchesScale && matchesYear && matchesMutakhir && matchesSpatial;
        });
        const methods = [...new Set(matchedFeatures.map(f => (f.properties[keyMetode] ?? '').toString().trim()))]
            .filter(m => m !== '' && m !== 'undefined' && m !== 'null');
        methods.sort((a, b) => a.localeCompare(b));
        return methods;
    }

    if (isMutakhir) {
        return [...KNOWN_RBI_MUTAKHIR_METHODS];
    }
    return [...STANDARD_METHODS_RBI];
}

function populateStandardMethodOptions() {
    if (!methodCheckboxContainer) return;
    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    const rawMethods = getStandardAvailableMethods();
    methodCheckboxContainer.innerHTML = '';

    // Quick Actions Bar
    const quickBar = document.createElement('div');
    quickBar.className = 'dropdown-quick-bar';
    quickBar.innerHTML = `
        <span class="dropdown-quick-title">Pilihan Metode</span>
        <div class="dropdown-quick-links">
            <button type="button" class="btn-quick-link" id="btn-quick-method-all">Pilih Semua</button>
            <span style="color:#cbd5e1;">|</span>
            <button type="button" class="btn-quick-link clear" id="btn-quick-method-clear">Kosongkan</button>
        </div>
    `;
    quickBar.querySelector('#btn-quick-method-all').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllMethodsSelected = true;
        selectedMethods = [...rawMethods];
        methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            cb.closest('.ux-checkbox-item')?.classList.add('checked');
        });
        updateMethodDropdownLabel();
        syncCascadingDropdownOptions('method');
    });
    quickBar.querySelector('#btn-quick-method-clear').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllMethodsSelected = false;
        selectedMethods = [];
        methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            cb.closest('.ux-checkbox-item')?.classList.remove('checked');
        });
        updateMethodDropdownLabel();
        syncCascadingDropdownOptions('method');
    });
    methodCheckboxContainer.appendChild(quickBar);

    if (rawMethods.length === 0) {
        methodCheckboxContainer.innerHTML += '<div style="font-size:11px; color:#888; font-style:italic; padding:8px;">Tidak ada data metode untuk kombinasi skala & tahun ini</div>';
        selectedMethods = [];
        updateMethodDropdownLabel();
        return;
    }

    const gridDiv = document.createElement('div');
    gridDiv.className = 'method-options-grid';

    if (isAllMethodsSelected) {
        selectedMethods = [...rawMethods];
    } else if (selectedMethods.length > 0) {
        selectedMethods = selectedMethods.filter(m => rawMethods.includes(m));
    }

    rawMethods.forEach(met => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'ux-checkbox-item';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = met;
        checkbox.title = 'Centang untuk memilih lebih dari satu metode';

        const textSpan = document.createElement('span');
        textSpan.innerText = met;
        textSpan.title = `Klik teks untuk pilih cepat "${met}" saja & tutup dropdown`;

        if (selectedMethods.includes(met)) {
            checkbox.checked = true;
            itemDiv.classList.add('checked');
        }

        // OPSI B: Klik teks/baris = Pilih Tunggal (Quick-Pick) & otomatis tutup dropdown
        itemDiv.addEventListener('click', function (e) {
            e.stopPropagation();
            selectedMethods = [met];
            isAllMethodsSelected = (rawMethods.length === 1);
            methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                const match = (cb.value === met);
                cb.checked = match;
                cb.closest('.ux-checkbox-item')?.classList.toggle('checked', match);
            });
            updateMethodDropdownLabel();
            syncCascadingDropdownOptions('method');
            if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
        });

        // OPSI B: Klik kotak centang = Multi-Select (dropdown tetap terbuka)
        checkbox.addEventListener('click', function (e) {
            e.stopPropagation();
            if (this.checked) {
                itemDiv.classList.add('checked');
                if (!selectedMethods.includes(this.value)) selectedMethods.push(this.value);
            } else {
                itemDiv.classList.remove('checked');
                selectedMethods = selectedMethods.filter(val => val !== this.value);
            }
            isAllMethodsSelected = (selectedMethods.length === rawMethods.length);
            updateMethodDropdownLabel();
            syncCascadingDropdownOptions('method');
        });

        itemDiv.appendChild(checkbox);
        itemDiv.appendChild(textSpan);
        gridDiv.appendChild(itemDiv);
    });

    methodCheckboxContainer.appendChild(gridDiv);
    appendDropdownFooter(methodCheckboxContainer);
    updateMethodDropdownLabel();
}

// REPOPULATE CHECKBOX SKALA
function repopulateScaleCheckboxes(filteredData) {
    const curMode = (currentDashboardTheme === 'dg') ? 'dg_termutakhir' : (selectModeLayer?.value || 'termutakhir');
    const hasSpatial = (currentSpatialBounds !== null || currentAoiPolygon !== null);
    const isPartialWithoutSpatial = (typeof isFullDatasetLoaded !== 'undefined' && !isFullDatasetLoaded[curMode] && !hasSpatial);

    // Dalam mode cache parsial per-skala (tanpa batas wilayah), tetap tampilkan seluruh katalog skala standar BIG
    // agar pengguna selalu bebas menambah/beralih ke skala lain untuk diunduh secara on-demand.
    if (isPartialWithoutSpatial || !filteredData || filteredData.length === 0) {
        if (isPartialWithoutSpatial || !isDataLoadedAndActive) {
            populateStandardScaleOptions();
            return;
        }
    }

    const rawScales = [...new Set(filteredData.map(f => (f.properties[keySkala] ?? '').toString().trim()))]
        .filter(s => s !== 'undefined' && s !== 'null' && s !== '');

    rawScales.sort((a, b) => getNumericScale(a) - getNumericScale(b));

    const previouslyChecked = [...selectedScales];
    selectedScales = [];
    scaleCheckboxContainer.innerHTML = '';

    if (rawScales.length === 0) {
        scaleCheckboxContainer.innerHTML = '<div style="font-size:11px; color:#888; font-style:italic; padding:8px;">Tidak ada data skala yang cocok</div>';
        updateScaleDropdownLabel();
        return;
    }

    // Quick Actions Bar
    const quickBar = document.createElement('div');
    quickBar.className = 'dropdown-quick-bar';
    quickBar.innerHTML = `
        <span class="dropdown-quick-title">Pilihan Skala</span>
        <div class="dropdown-quick-links">
            <button type="button" class="btn-quick-link" id="btn-repop-scale-all">Pilih Semua</button>
            <span style="color:#cbd5e1;">|</span>
            <button type="button" class="btn-quick-link clear" id="btn-repop-scale-clear">Kosongkan</button>
        </div>
    `;
    quickBar.querySelector('#btn-repop-scale-all').addEventListener('click', function (e) {
        e.stopPropagation();
        isDefaultScaleLoaded = true;
        isAllScalesSelected = true;
        selectedScales = [...rawScales];
        scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            cb.closest('.ux-checkbox-item')?.classList.add('checked');
        });
        updateScaleDropdownLabel();
        syncCascadingDropdownOptions('scale');
    });
    quickBar.querySelector('#btn-repop-scale-clear').addEventListener('click', function (e) {
        e.stopPropagation();
        isDefaultScaleLoaded = true;
        isAllScalesSelected = false;
        selectedScales = [];
        scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            cb.closest('.ux-checkbox-item')?.classList.remove('checked');
        });
        updateScaleDropdownLabel();
        syncCascadingDropdownOptions('scale');
    });
    scaleCheckboxContainer.appendChild(quickBar);

    const gridDiv = document.createElement('div');
    gridDiv.className = 'scale-options-grid';

    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    if (isMutakhir && isAllScalesSelected) {
        selectedScales = [...rawScales];
    } else {
        // FIX BUG #1: Simpan nilai kanonik dari rawScales (bukan string lama '5000' vs '1:5.000')
        rawScales.forEach(r => {
            if (previouslyChecked.some(prev => isScaleMatched(r, [prev]))) {
                selectedScales.push(r);
            }
        });
    }

    rawScales.forEach(sc => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'ux-checkbox-item';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = sc;
        checkbox.title = 'Centang untuk memilih lebih dari satu skala';

        let numVal = getNumericScale(sc);
        let labelText = (numVal > 0) ? `1:${numVal.toLocaleString('id-ID')}` : sc;

        const textSpan = document.createElement('span');
        textSpan.innerText = labelText;
        textSpan.title = `Klik teks untuk pilih cepat ${labelText} saja & tutup dropdown`;

        const isChecked = selectedScales.length > 0 && isScaleMatched(sc, selectedScales);
        if (isChecked) {
            checkbox.checked = true;
            itemDiv.classList.add('checked');
        }

        // OPSI B: Klik teks/baris = Pilih Tunggal (Quick-Pick) & otomatis tutup dropdown
        itemDiv.addEventListener('click', function (e) {
            e.stopPropagation();
            isDefaultScaleLoaded = true;
            selectedScales = [sc];
            isAllScalesSelected = (rawScales.length === 1);
            scaleCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                const match = isScaleMatched(cb.value, [sc]);
                cb.checked = match;
                cb.closest('.ux-checkbox-item')?.classList.toggle('checked', match);
            });
            updateScaleDropdownLabel();
            syncCascadingDropdownOptions('scale');
            if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
        });

        // OPSI B: Klik kotak centang = Multi-Select (dropdown tetap terbuka)
        checkbox.addEventListener('click', function (e) {
            e.stopPropagation();
            isDefaultScaleLoaded = true;
            if (this.checked) {
                itemDiv.classList.add('checked');
                if (!selectedScales.some(val => isScaleMatched(val, [sc]))) selectedScales.push(sc);
            } else {
                itemDiv.classList.remove('checked');
                selectedScales = selectedScales.filter(val => !isScaleMatched(val, [sc]));
            }
            isAllScalesSelected = (rawScales.length > 0 && rawScales.every(r => isScaleMatched(r, selectedScales)));
            updateScaleDropdownLabel();
            syncCascadingDropdownOptions('scale');
        });

        itemDiv.appendChild(checkbox);
        itemDiv.appendChild(textSpan);
        gridDiv.appendChild(itemDiv);
    });

    scaleCheckboxContainer.appendChild(gridDiv);
    appendDropdownFooter(scaleCheckboxContainer);
    isDefaultScaleLoaded = true;
    updateScaleDropdownLabel();
}

// HELPER UNIVERSAL EKSTRAKSI TAHUN DARI PROPERTI FITUR
function getFeatureYear(props) {
    if (!props) return '';
    const val = props[keyThnBuat] ?? props.thn_buat ?? props.tahun ?? props.THN_BUAT ?? props.TAHUN ?? props.thn ?? props.tahun_akuisisi ?? '';
    return val.toString().trim();
}

// HELPER PENCOCOKAN TAHUN UNTUK STRING & RANGE
function isYearMatched(featureYearVal, activeYear, selectedYearsList) {
    const raw = (featureYearVal ?? '').toString().trim();
    if (!raw || raw === '-' || raw === 'undefined' || raw === 'null') {
        return (!selectedYearsList || selectedYearsList.length === 0) && activeYear === null;
    }

    const matches = raw.match(/\d{4}/g) || [];
    const featureYears = matches.length > 0 ? matches : [raw];

    // 1. FILTER CHECKBOX TAHUN (Wajib cocok jika ada tahun yang dipilih di filter)
    if (selectedYearsList && selectedYearsList.length > 0) {
        const matchesSelected = featureYears.some(yr =>
            selectedYearsList.includes(yr) ||
            selectedYearsList.includes(yr.toString()) ||
            selectedYearsList.some(sel => (sel.match(/\d{4}/g) || []).includes(yr))
        );
        if (!matchesSelected) return false;
    }

    // 2. TIMELINE SLIDER (Jika slider sedang aktif pada tahun tertentu)
    if (activeYear !== null) {
        if (matches.length > 0) {
            if (matches.length === 1) return parseInt(matches[0]) === activeYear;
            const minYr = Math.min(...matches.map(Number));
            const maxYr = Math.max(...matches.map(Number));
            return activeYear >= minYr && activeYear <= maxYr;
        }
        return raw === activeYear.toString();
    }

    return true;
}

// REPOPULATE CHECKBOX TAHUN
function repopulateYearCheckboxes(filteredData) {
    if (!filteredData || filteredData.length === 0) {
        if (!isDataLoadedAndActive) {
            populateStandardYearOptions();
            return;
        }
    }

    const rawYears = [...new Set(filteredData.map(f => getFeatureYear(f.properties)))]
        .filter(y => y !== 'undefined' && y !== 'null' && y !== '' && y !== '-');

    const getSortYear = (str) => {
        const m = str.match(/\d{4}/g);
        return m ? Math.max(...m.map(Number)) : 0;
    };

    rawYears.sort((a, b) => {
        const numB = getSortYear(b);
        const numA = getSortYear(a);
        if (numB !== numA) return numB - numA;
        return b.localeCompare(a);
    });

    const previouslyChecked = [...selectedYears];
    selectedYears = [];
    yearCheckboxContainer.innerHTML = '';

    if (rawYears.length === 0) {
        yearCheckboxContainer.innerHTML = '<div style="font-size:11px; color:#888; font-style:italic; padding:8px;">Tidak ada data tahun yang cocok</div>';
        updateYearDropdownLabel();
        return;
    }

    // Quick Actions Bar
    const quickBar = document.createElement('div');
    quickBar.className = 'dropdown-quick-bar';
    quickBar.innerHTML = `
        <span class="dropdown-quick-title">Pilihan Tahun</span>
        <div class="dropdown-quick-links">
            <button type="button" class="btn-quick-link" id="btn-repop-year-all">Pilih Semua</button>
            <span style="color:#cbd5e1;">|</span>
            <button type="button" class="btn-quick-link clear" id="btn-repop-year-clear">Kosongkan</button>
        </div>
    `;
    quickBar.querySelector('#btn-repop-year-all').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllYearsSelected = true;
        selectedYears = [...rawYears];
        yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            cb.closest('.ux-checkbox-item')?.classList.add('checked');
        });
        updateYearDropdownLabel();
        syncCascadingDropdownOptions('year');
    });
    quickBar.querySelector('#btn-repop-year-clear').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllYearsSelected = false;
        selectedYears = [];
        yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            cb.closest('.ux-checkbox-item')?.classList.remove('checked');
        });
        updateYearDropdownLabel();
        syncCascadingDropdownOptions('year');
    });
    yearCheckboxContainer.appendChild(quickBar);

    const gridDiv = document.createElement('div');
    gridDiv.className = 'year-options-grid';

    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    if (isMutakhir && isAllYearsSelected) {
        selectedYears = [...rawYears];
    } else {
        rawYears.forEach(r => {
            if (previouslyChecked.some(prev => isYearMatched(r, null, [prev]))) {
                selectedYears.push(r);
            }
        });
    }

    rawYears.forEach(yr => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'ux-checkbox-item';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = yr;
        checkbox.title = 'Centang untuk memilih lebih dari satu tahun';

        const textSpan = document.createElement('span');
        textSpan.innerText = yr;
        textSpan.title = `Klik teks untuk pilih cepat Tahun ${yr} saja & tutup dropdown`;

        const isCheckedYear = selectedYears.includes(yr);
        if (isCheckedYear) {
            checkbox.checked = true;
            itemDiv.classList.add('checked');
        }

        // OPSI B: Klik teks/baris = Pilih Tunggal (Quick-Pick) & otomatis tutup dropdown
        itemDiv.addEventListener('click', function (e) {
            e.stopPropagation();
            selectedYears = [yr];
            isAllYearsSelected = (rawYears.length === 1);
            yearCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                const match = (cb.value === yr);
                cb.checked = match;
                cb.closest('.ux-checkbox-item')?.classList.toggle('checked', match);
            });
            updateYearDropdownLabel();
            syncCascadingDropdownOptions('year');
            if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
        });

        // OPSI B: Klik kotak centang = Multi-Select (dropdown tetap terbuka)
        checkbox.addEventListener('click', function (e) {
            e.stopPropagation();
            if (this.checked) {
                itemDiv.classList.add('checked');
                if (!selectedYears.includes(this.value)) selectedYears.push(this.value);
            } else {
                itemDiv.classList.remove('checked');
                selectedYears = selectedYears.filter(val => val !== this.value);
            }
            isAllYearsSelected = (selectedYears.length === rawYears.length);
            updateYearDropdownLabel();
            syncCascadingDropdownOptions('year');
        });

        itemDiv.appendChild(checkbox);
        itemDiv.appendChild(textSpan);
        gridDiv.appendChild(itemDiv);
    });

    yearCheckboxContainer.appendChild(gridDiv);
    appendDropdownFooter(yearCheckboxContainer);
    updateYearDropdownLabel();
    if (!isDataLoadedAndActive) populateStandardMethodOptions();
}

// REPOPULATE CHECKBOX METODE
function repopulateMethodCheckboxes(filteredData) {
    if (!methodCheckboxContainer) return;
    if (!filteredData || filteredData.length === 0) {
        if (!isDataLoadedAndActive) {
            populateStandardMethodOptions();
            return;
        }
    }

    const isMutakhir = switchMutakhir && switchMutakhir.checked;
    let rawMethods = [...new Set(filteredData.map(f => (f.properties[keyMetode] ?? '').toString().trim()))]
        .filter(m => m !== 'undefined' && m !== 'null' && m !== '');

    rawMethods.sort((a, b) => a.localeCompare(b));

    const previouslyChecked = [...selectedMethods];
    selectedMethods = [];
    methodCheckboxContainer.innerHTML = '';

    if (rawMethods.length === 0) {
        methodCheckboxContainer.innerHTML = '<div style="font-size:11px; color:#888; font-style:italic; padding:8px;">Tidak ada metode yang cocok</div>';
        updateMethodDropdownLabel();
        return;
    }

    // Quick Actions Bar
    const quickBar = document.createElement('div');
    quickBar.className = 'dropdown-quick-bar';
    quickBar.innerHTML = `
        <span class="dropdown-quick-title">Pilihan Metode</span>
        <div class="dropdown-quick-links">
            <button type="button" class="btn-quick-link" id="btn-repop-method-all">Pilih Semua</button>
            <span style="color:#cbd5e1;">|</span>
            <button type="button" class="btn-quick-link clear" id="btn-repop-method-clear">Kosongkan</button>
        </div>
    `;
    quickBar.querySelector('#btn-repop-method-all').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllMethodsSelected = true;
        selectedMethods = [...rawMethods];
        methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            cb.closest('.ux-checkbox-item')?.classList.add('checked');
        });
        updateMethodDropdownLabel();
        syncCascadingDropdownOptions('method');
    });
    quickBar.querySelector('#btn-repop-method-clear').addEventListener('click', function (e) {
        e.stopPropagation();
        isAllMethodsSelected = false;
        selectedMethods = [];
        methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            cb.closest('.ux-checkbox-item')?.classList.remove('checked');
        });
        updateMethodDropdownLabel();
        syncCascadingDropdownOptions('method');
    });
    methodCheckboxContainer.appendChild(quickBar);

    const gridDiv = document.createElement('div');
    gridDiv.className = 'method-options-grid';

    if (isAllMethodsSelected) {
        selectedMethods = [...rawMethods];
    } else if (previouslyChecked.length > 0) {
        selectedMethods = previouslyChecked.filter(prev => rawMethods.includes(prev));
    }

    rawMethods.forEach(met => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'ux-checkbox-item';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = met;
        checkbox.title = 'Centang untuk memilih lebih dari satu metode';

        const textSpan = document.createElement('span');
        textSpan.innerText = met;
        textSpan.title = `Klik teks untuk pilih cepat "${met}" saja & tutup dropdown`;

        if (selectedMethods.includes(met)) {
            checkbox.checked = true;
            itemDiv.classList.add('checked');
        }

        // OPSI B: Klik teks/baris = Pilih Tunggal (Quick-Pick) & otomatis tutup dropdown
        itemDiv.addEventListener('click', function (e) {
            e.stopPropagation();
            selectedMethods = [met];
            isAllMethodsSelected = (rawMethods.length === 1);
            methodCheckboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                const match = (cb.value === met);
                cb.checked = match;
                cb.closest('.ux-checkbox-item')?.classList.toggle('checked', match);
            });
            updateMethodDropdownLabel();
            syncCascadingDropdownOptions('method');
            if (typeof closeAllFilterDropdowns === 'function') closeAllFilterDropdowns();
        });

        // OPSI B: Klik kotak centang = Multi-Select (dropdown tetap terbuka)
        checkbox.addEventListener('click', function (e) {
            e.stopPropagation();
            if (this.checked) {
                itemDiv.classList.add('checked');
                if (!selectedMethods.includes(this.value)) selectedMethods.push(this.value);
            } else {
                itemDiv.classList.remove('checked');
                selectedMethods = selectedMethods.filter(val => val !== this.value);
            }
            isAllMethodsSelected = (selectedMethods.length === rawMethods.length);
            updateMethodDropdownLabel();
            syncCascadingDropdownOptions('method');
        });

        itemDiv.appendChild(checkbox);
        itemDiv.appendChild(textSpan);
        gridDiv.appendChild(itemDiv);
    });

    methodCheckboxContainer.appendChild(gridDiv);
    appendDropdownFooter(methodCheckboxContainer);
    updateMethodDropdownLabel();
}

function updateTimelineSliderRange(availableFeaturesForScale) {
    let numericYears = new Set();
    availableFeaturesForScale.forEach(f => {
        const yrStr = (typeof getFeatureYear === 'function') ? getFeatureYear(f.properties) : ((f.properties[keyThnBuat] ?? '').toString());
        const matches = yrStr.match(/\d{4}/g);
        if (matches) {
            matches.forEach(y => numericYears.add(parseInt(y)));
        }
    });
    let years = [...numericYears].sort((a, b) => a - b);
    timelineYearsPool = years;
    if (timelineYearsPool.length === 0) { timelineSlider.min = 0; timelineSlider.max = 0; timelineSlider.value = 0; timelineSlider.disabled = true; timelineLabel.innerText = "Tidak ada data"; activeTimelineYear = null; return; }
    timelineSlider.disabled = false; timelineSlider.min = 0; timelineSlider.max = timelineYearsPool.length; timelineSlider.value = timelineYearsPool.length;
    updateTimelineLabelAndActiveYear(timelineYearsPool.length);
}

function updateTimelineLabelAndActiveYear(val) {
    if (timelineYearsPool.length === 0) { timelineLabel.innerText = "Tidak ada data"; activeTimelineYear = null; return; }
    if (val === timelineYearsPool.length) { timelineLabel.innerText = "Semua Riwayat"; activeTimelineYear = null; }
    else { const yr = timelineYearsPool[val]; timelineLabel.innerText = `Tahun: ${yr}`; activeTimelineYear = yr; }
}

timelineSlider.addEventListener('input', function () {
    stopTimelineAnimation(); updateTimelineLabelAndActiveYear(parseInt(this.value)); selectedJobFilter = null;
    const curJenisDg = document.getElementById('filter-jenis-dg')?.value || 'all';
    const curResolusi = document.getElementById('filter-resolusi')?.value || 'all';
    const hanyaMutakhir = switchMutakhir?.checked || false;

    const finalFilteredFeatures = originalFeatures.filter(f => {
        const p = f.properties;
        const matchesSkala = (hanyaMutakhir && selectedScales.length === 0) ? false : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
        const matchesThemeAttr = (currentDashboardTheme === 'dg')
            ? ((curJenisDg === 'all' || (p[keyJenisDg] ?? '').toString() === curJenisDg) &&
                (curResolusi === 'all' || (p[keyResolusi] ?? '').toString() === curResolusi))
            : (hanyaMutakhir && selectedMethods.length === 0 ? false : (selectedMethods.length === 0 || selectedMethods.includes((p[keyMetode] ?? '').toString())));
        const matchesMutakhir = !hanyaMutakhir || isDataMutakhir(f);
        let matchesYear = isYearMatched(getFeatureYear(p), activeTimelineYear, selectedYears);
        return matchesSkala && matchesThemeAttr && matchesMutakhir && matchesYear && isFeatureInSpatialFilter(f);
    });
    renderFilteredMap(finalFilteredFeatures, true);
});

btnPlayTimeline.addEventListener('click', function () { if (isPlaying) stopTimelineAnimation(); else startTimelineAnimation(); });

function startTimelineAnimation() {
    if (timelineYearsPool.length === 0) return;
    isPlaying = true;
    btnPlayTimeline.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
    btnPlayTimeline.title = "Jeda Jalur Waktu";
    preFilteredTimelineData = {};
    const curJenisDg = document.getElementById('filter-jenis-dg')?.value || 'all';
    const curResolusi = document.getElementById('filter-resolusi')?.value || 'all';
    const hanyaMutakhir = switchMutakhir?.checked || false;

    timelineYearsPool.forEach(yr => {
        preFilteredTimelineData[yr] = originalFeatures.filter(f => {
            const p = f.properties;
            const matchesSkala = (hanyaMutakhir && selectedScales.length === 0) ? false : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
            const matchesThemeAttr = (currentDashboardTheme === 'dg')
                ? ((curJenisDg === 'all' || (p[keyJenisDg] ?? '').toString() === curJenisDg) &&
                    (curResolusi === 'all' || (p[keyResolusi] ?? '').toString() === curResolusi))
                : (hanyaMutakhir && selectedMethods.length === 0 ? false : (selectedMethods.length === 0 || selectedMethods.includes((p[keyMetode] ?? '').toString())));
            const matchesMutakhir = (!hanyaMutakhir || isDataMutakhir(f));
            const matchesYr = isYearMatched(getFeatureYear(p), yr, []);
            return matchesSkala && matchesThemeAttr && matchesMutakhir && matchesYr &&
                isFeatureInSpatialFilter(f) && isJobFilterMatched(f);
        });
    });

    preFilteredTimelineData['all'] = originalFeatures.filter(f => {
        const p = f.properties;
        const matchesSkala = (hanyaMutakhir && selectedScales.length === 0) ? false : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
        const matchesThemeAttr = (currentDashboardTheme === 'dg')
            ? ((curJenisDg === 'all' || (p[keyJenisDg] ?? '').toString() === curJenisDg) &&
                (curResolusi === 'all' || (p[keyResolusi] ?? '').toString() === curResolusi))
            : (hanyaMutakhir && selectedMethods.length === 0 ? false : (selectedMethods.length === 0 || selectedMethods.includes((p[keyMetode] ?? '').toString())));
        const matchesMutakhir = (!hanyaMutakhir || isDataMutakhir(f));
        let matchesYear = isYearMatched(getFeatureYear(p), null, selectedYears);
        return matchesSkala && matchesThemeAttr && matchesMutakhir && matchesYear && isFeatureInSpatialFilter(f) && isJobFilterMatched(f);
    });

    if (parseInt(timelineSlider.value) === timelineYearsPool.length) timelineSlider.value = 0;
    animateStep();
}

function animateStep() {
    if (!isPlaying) return;
    let val = parseInt(timelineSlider.value); updateTimelineLabelAndActiveYear(val);
    renderFilteredMap((activeTimelineYear !== null ? preFilteredTimelineData[activeTimelineYear] : preFilteredTimelineData['all']) || [], true);
    val++; if (val >= timelineYearsPool.length) val = 0;
    animationTimeout = setTimeout(() => { timelineSlider.value = val; animateStep(); }, 1200);
}

function stopTimelineAnimation() {
    isPlaying = false; if (animationTimeout) { clearTimeout(animationTimeout); animationTimeout = null; }
    btnPlayTimeline.innerText = "▶"; btnPlayTimeline.title = "Putar Jalur Waktu";
}


// PEMBARUAN FILTER KASKADE CEPAT DENGAN SINGLE SPATIAL PASS
function updateFiltersCascade() {
    if (!isDataLoadedAndActive) {
        if (geojsonLayer) geojsonLayer.clearLayers();
        currentMountedLayers.clear();
        const luasEl = document.getElementById('total-luas');
        if (luasEl) luasEl.innerText = "- km²";
        const statusEl = document.getElementById('status-loading');
        if (statusEl) statusEl.innerText = "Filter siap ditentukan.";
        const jobList = document.getElementById('job-list-container');
        if (jobList) jobList.innerHTML = '<li style="padding: 12px; color: #888; font-style: italic;">Belum ada data ditampilkan. Silakan tentukan filter dan klik "Tampilkan Indeks Peta".</li>';
        const listCounter = document.getElementById('list-counter');
        if (listCounter) listCounter.innerText = "Daftar Paket Pekerjaan (0)";
        if (timelineControl) timelineControl.style.display = 'none';
        updateLegend();
        updateActiveFilterChips();
        return;
    }

    const hanyaMutakhir = switchMutakhir.checked;

    if (selectedScales.length === 0) {
        if (timelineControl) timelineControl.style.display = 'none';
        if (typeof btnToggleTimeline !== 'undefined' && btnToggleTimeline) btnToggleTimeline.classList.remove('active');
        stopTimelineAnimation();
        activeTimelineYear = null;
    } else if (typeof syncTimelineVisibility === 'function') {
        syncTimelineVisibility();
    } else if (timelineControl) {
        timelineControl.style.display = 'flex';
    }

    // LANGKAH 1: Filter spasial dan job sekali saja di RAM (High Performance)
    const spatialMatchedFeatures = [];
    for (let i = 0; i < originalFeatures.length; i++) {
        const f = originalFeatures[i];
        if (isFeatureInSpatialFilter(f) && isJobFilterMatched(f)) {
            spatialMatchedFeatures.push(f);
        }
    }

    if (currentDashboardTheme === 'dg') {
        const jenisDgVal = document.getElementById('filter-jenis-dg')?.value || 'all';
        const resolusiVal = document.getElementById('filter-resolusi')?.value || 'all';

        // LANGKAH 2: Hitung skala yang tersedia dari subset spasial
        const availableFeaturesForScales = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            return (jenisDgVal === 'all' || (p[keyJenisDg] ?? '').toString() === jenisDgVal) &&
                (resolusiVal === 'all' || (p[keyResolusi] ?? '').toString() === resolusiVal) &&
                (!hanyaMutakhir || isDataMutakhir(f));
        });
        repopulateScaleCheckboxes(availableFeaturesForScales);

        // LANGKAH 3: Hitung tahun yang tersedia
        const availableFeaturesForYears = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            let matchesSkala = (hanyaMutakhir && selectedScales.length === 0)
                ? false
                : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
            return matchesSkala &&
                (jenisDgVal === 'all' || (p[keyJenisDg] ?? '').toString() === jenisDgVal) &&
                (resolusiVal === 'all' || (p[keyResolusi] ?? '').toString() === resolusiVal) &&
                (!hanyaMutakhir || isDataMutakhir(f));
        });
        repopulateYearCheckboxes(availableFeaturesForYears);

        // LANGKAH 4: Hitung opsi Jenis DG dan Resolusi
        const featuresForDg = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            let matchesYear = (hanyaMutakhir && selectedYears.length === 0 && !isAllYearsSelected)
                ? false
                : isYearMatched(getFeatureYear(p), null, selectedYears);
            let matchesSkala = (hanyaMutakhir && selectedScales.length === 0)
                ? false
                : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
            return matchesSkala &&
                (!hanyaMutakhir || isDataMutakhir(f)) &&
                matchesYear;
        });
        repopulateDropdownOptions('filter-jenis-dg', featuresForDg, keyJenisDg, jenisDgVal);
        repopulateDropdownOptions('filter-resolusi', featuresForDg, keyResolusi, resolusiVal);

        if (selectedScales.length > 0) updateTimelineSliderRange(availableFeaturesForYears);

        // LANGKAH 5: Fitur final yang dirender ke peta
        const curJenisDg = document.getElementById('filter-jenis-dg')?.value || 'all';
        const curResolusi = document.getElementById('filter-resolusi')?.value || 'all';

        const finalFilteredFeatures = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            let matchesYear = (hanyaMutakhir && selectedYears.length === 0 && !isAllYearsSelected)
                ? false
                : isYearMatched(getFeatureYear(p), (selectedScales.length > 0 ? activeTimelineYear : null), selectedYears);
            let matchesSkala = (hanyaMutakhir && selectedScales.length === 0)
                ? false
                : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
            return matchesSkala &&
                (curJenisDg === 'all' || (p[keyJenisDg] ?? '').toString() === curJenisDg) &&
                (curResolusi === 'all' || (p[keyResolusi] ?? '').toString() === curResolusi) &&
                (!hanyaMutakhir || isDataMutakhir(f)) && matchesYear;
        });
        renderFilteredMap(finalFilteredFeatures);

    } else {
        // TEMA RBI
        const matchesMetodeHelper = (p) => {
            if (hanyaMutakhir && selectedMethods.length === 0) return false;
            if (selectedMethods.length === 0) return true;
            return selectedMethods.includes((p[keyMetode] ?? '').toString());
        };

        // LANGKAH 2: Hitung skala yang tersedia dari subset spasial
        const availableFeaturesForScales = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            return matchesMetodeHelper(p) &&
                (!hanyaMutakhir || isDataMutakhir(f));
        });
        repopulateScaleCheckboxes(availableFeaturesForScales);

        // LANGKAH 3: Hitung tahun yang tersedia
        const availableFeaturesForYears = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            let matchesSkala = (hanyaMutakhir && selectedScales.length === 0)
                ? false
                : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
            return matchesSkala &&
                matchesMetodeHelper(p) &&
                (!hanyaMutakhir || isDataMutakhir(f));
        });
        repopulateYearCheckboxes(availableFeaturesForYears);

        // LANGKAH 4: Hitung opsi metode
        const featuresForMetode = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            let matchesYear = (hanyaMutakhir && selectedYears.length === 0 && !isAllYearsSelected)
                ? false
                : isYearMatched(getFeatureYear(p), null, selectedYears);
            let matchesSkala = (hanyaMutakhir && selectedScales.length === 0)
                ? false
                : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
            return matchesSkala &&
                (!hanyaMutakhir || isDataMutakhir(f)) &&
                matchesYear;
        });
        repopulateMethodCheckboxes(featuresForMetode);

        if (selectedScales.length > 0) updateTimelineSliderRange(availableFeaturesForYears);

        // LANGKAH 5: Fitur final yang dirender ke peta
        const finalFilteredFeatures = spatialMatchedFeatures.filter(f => {
            const p = f.properties;
            let matchesYear = (hanyaMutakhir && selectedYears.length === 0 && !isAllYearsSelected)
                ? false
                : isYearMatched(getFeatureYear(p), (selectedScales.length > 0 ? activeTimelineYear : null), selectedYears);
            let matchesSkala = (hanyaMutakhir && selectedScales.length === 0)
                ? false
                : (selectedScales.length === 0 || isScaleMatched((p[keySkala] ?? '').toString(), selectedScales));
            return matchesSkala && matchesMetodeHelper(p) &&
                (!hanyaMutakhir || isDataMutakhir(f)) && matchesYear;
        });
        renderFilteredMap(finalFilteredFeatures);
    }
}

function repopulateDropdownOptions(elementId, filteredData, propertyKey, previousSelectedValue) {
    const selectEl = document.getElementById(elementId);
    if (!selectEl) return;
    let uniqueValues = [...new Set(filteredData.map(f => f.properties[propertyKey]))].filter(val => val !== undefined && val !== null && val !== '');
    uniqueValues.sort((a, b) => a.toString().localeCompare(b.toString()));

    const defaultLabel = elementId === 'filter-jenis-dg' ? 'Semua Jenis DG' : (elementId === 'filter-resolusi' ? 'Semua Resolusi' : 'Semua Data');

    selectEl.innerHTML = `<option value="all">${defaultLabel}</option>`;
    uniqueValues.forEach(val => {
        const option = document.createElement('option'); option.value = val; option.text = val;
        selectEl.appendChild(option);
    });
    selectEl.value = uniqueValues.includes(previousSelectedValue) ? previousSelectedValue : 'all';
}
