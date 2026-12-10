/**
 * js/map-basemap.js
 * Inisialisasi Peta Leaflet & Manajemen Layer Basemap
 */

// ============================================================
// INISIALISASI BASEMAP RESMI & BEBAS BLOKIR (TANPA PERLU API KEY)
// ============================================================
// 1. Peta Dasar Rupabumi Indonesia (Resmi Badan Informasi Geospasial / BIG)
const basemapBigRbi = L.tileLayer('https://geoservices.big.go.id/rbi/rest/services/BASEMAP/Rupabumi_Indonesia/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Badan Informasi Geospasial (BIG)',
    maxNativeZoom: 20,
    maxZoom: 20
});

// 2. Esri Light Gray Canvas
const grayBaseLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri, USGS, Garmin',
    maxNativeZoom: 16,
    maxZoom: 19,
    zIndex: 1
});
const grayRefLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri',
    maxNativeZoom: 16,
    maxZoom: 19,
    zIndex: 5
});
const basemapGray = L.layerGroup([grayBaseLayer, grayRefLayer]);

// 3. Esri World Street Map
const basemapEsriStreet = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri, HERE, Garmin',
    maxNativeZoom: 19,
    maxZoom: 19,
    zIndex: 1
});
const basemapOsm = basemapEsriStreet; // Alias backward-compatibility aman

// 4. Esri Satelit Hybrid (Citra Satelit + Batas & Label Wilayah)
const satTileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri World Imagery',
    maxNativeZoom: 18,
    maxZoom: 19,
    zIndex: 1
});
const satLabelLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri Boundaries & Places',
    maxNativeZoom: 18,
    maxZoom: 19,
    zIndex: 5
});
const basemapEsriSatHybrid = L.layerGroup([satTileLayer, satLabelLayer]);

// 5. Esri Satelit Murni (Citra Satelit Tanpa Label)
const basemapEsriSatPure = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri World Imagery',
    maxNativeZoom: 18,
    maxZoom: 19,
    zIndex: 1
});
const basemapEsriSat = basemapEsriSatHybrid; // Alias backward-compatibility

// 6. Esri World Topographic
const basemapEsriTopo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri, USGS',
    maxNativeZoom: 19,
    maxZoom: 19,
    zIndex: 1
});

// 7. Esri Dark Gray Canvas
const darkBaseLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri, DeLorme, HERE',
    maxNativeZoom: 16,
    maxZoom: 19,
    zIndex: 1
});
const darkRefLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri',
    maxNativeZoom: 16,
    maxZoom: 19,
    zIndex: 5
});
const basemapEsriDark = L.layerGroup([darkBaseLayer, darkRefLayer]);
const basemapCartoDark = basemapEsriDark; // Alias backward-compatibility

// 8. Esri National Geographic World Map (Kartografi NatGeo)
const basemapNatGeo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; National Geographic, Esri',
    maxNativeZoom: 16,
    maxZoom: 19
});

const map = L.map('map', {
    zoomControl: false,
    preferCanvas: true,
    maxZoom: 19,
    layers: [basemapGray]
}).setView([-2, 118], 5);

// PENGELOLA TILE BASEMAP
let activeBasemapLayer = basemapGray;
const basemapPopover = document.getElementById('basemap-popover');
const btnToggleBasemap = document.getElementById('btn-toggle-basemap');

if (btnToggleBasemap) {
    btnToggleBasemap.addEventListener('click', function (e) {
        e.stopPropagation();
        basemapPopover.classList.toggle('show');
        btnToggleBasemap.classList.toggle('active');
        if (geocoderPopover) {
            geocoderPopover.classList.remove('show');
            btnToggleSearch.classList.remove('active');
        }
    });
}

function setBasemapLayer(val) {
    if (activeBasemapLayer) map.removeLayer(activeBasemapLayer);
    if (val === 'big_rbi') activeBasemapLayer = basemapBigRbi;
    else if (val === 'gray') activeBasemapLayer = basemapGray;
    else if (val === 'streets' || val === 'osm' || val === 'osm_voyager' || val === 'osm_standard') activeBasemapLayer = basemapEsriStreet;
    else if (val === 'sat' || val === 'sat_hybrid') activeBasemapLayer = basemapEsriSatHybrid;
    else if (val === 'sat_pure') activeBasemapLayer = basemapEsriSatPure;
    else if (val === 'topo') activeBasemapLayer = basemapEsriTopo;
    else if (val === 'dark') activeBasemapLayer = basemapEsriDark;
    else if (val === 'natgeo') activeBasemapLayer = basemapNatGeo;
    else activeBasemapLayer = basemapGray;

    activeBasemapLayer.addTo(map);
    if (typeof activeBasemapLayer.setZIndex === 'function') {
        activeBasemapLayer.setZIndex(1);
    } else if (activeBasemapLayer.eachLayer) {
        let z = 1;
        activeBasemapLayer.eachLayer(l => {
            if (typeof l.setZIndex === 'function') l.setZIndex(z++);
        });
    }
}

document.querySelectorAll('input[name="basemap-select"]').forEach(radio => {
    radio.addEventListener('change', function () {
        setBasemapLayer(this.value);
        const itemTitle = this.closest('.popover-item')?.querySelector('.popover-item-title') || this.nextElementSibling;
        const titleText = itemTitle ? itemTitle.innerText.replace(/Default|Resmi BIG|Bebas Blokir|Hybrid|Dark/gi, '').trim() : this.value;
        showToast(`Peta dasar diubah ke ${titleText}`);
    });
});
