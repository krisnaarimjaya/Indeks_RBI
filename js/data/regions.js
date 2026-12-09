/**
 * js/data/regions.js
 * Kamus Geografis Wilayah Indonesia (Pulau Besar & 38 Provinsi)
 */

// KAMUS GEOGRAFIS NASIONAL INDONESIA: PULAU BESAR & 38 PROVINSI
// Menyediakan koordinat & Bounding Box utuh tanpa terpotong untuk seluruh kepulauan & provinsi
const INDONESIA_REGIONS = [
    // KEPULAUAN & PULAU BESAR
    {
        name: 'Pulau Jawa (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Pulau Besar',
        aliases: ['jawa', 'pulau jawa', 'java', 'se pulau jawa'],
        lat: -7.25, lon: 110.0,
        bbox: [[-8.90, 105.00], [-5.55, 114.70]] // Dari Ujung Kulon s/d Banyuwangi & Karimunjawa/Madura
    },
    {
        name: 'Pulau Sumatera (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Pulau Besar',
        aliases: ['sumatera', 'pulau sumatera', 'sumatra', 'pulau sumatra'],
        lat: -0.5, lon: 101.5,
        bbox: [[-6.05, 95.00], [6.00, 106.20]] // Dari Sabang s/d Bakauheni/Lampung
    },
    {
        name: 'Pulau Kalimantan (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Pulau Besar',
        aliases: ['kalimantan', 'pulau kalimantan', 'borneo'],
        lat: -0.5, lon: 114.0,
        bbox: [[-4.35, 108.50], [4.50, 119.20]]
    },
    {
        name: 'Pulau Sulawesi (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Pulau Besar',
        aliases: ['sulawesi', 'pulau sulawesi', 'celebes'],
        lat: -2.0, lon: 121.0,
        bbox: [[-5.90, 118.50], [2.20, 125.50]]
    },
    {
        name: 'Wilayah Papua (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Pulau Besar',
        aliases: ['papua', 'pulau papua', 'irian', 'tanah papua', 'bumi cenderawasih'],
        lat: -4.5, lon: 136.0,
        bbox: [[-9.25, 130.40], [-0.45, 141.15]] // Dari Sorong/Raja Ampat s/d Jayapura/Merauke
    },
    {
        name: 'Pulau Bali (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Pulau',
        aliases: ['bali', 'pulau bali'],
        lat: -8.45, lon: 115.18,
        bbox: [[-8.90, 114.38], [-8.00, 115.80]]
    },
    {
        name: 'Kepulauan Nusa Tenggara (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Wilayah Regional',
        aliases: ['nusa tenggara', 'kepulauan nusa tenggara', 'sunda kecil', 'flobamora'],
        lat: -8.8, lon: 120.0,
        bbox: [[-11.15, 115.70], [-7.85, 125.40]]
    },
    {
        name: 'Kepulauan Maluku (Seluruh Wilayah)',
        subtitle: 'Kepulauan / Wilayah Regional',
        aliases: ['maluku', 'kepulauan maluku', 'moluccas'],
        lat: -2.5, lon: 128.5,
        bbox: [[-8.60, 125.60], [2.80, 131.70]]
    },

    // 38 PROVINSI SE-INDONESIA
    {
        name: 'Aceh',
        subtitle: 'Provinsi',
        aliases: ['aceh', 'd.i. aceh', 'daerah istimewa aceh', 'nad', 'nanggroe aceh darussalam'],
        lat: 4.10, lon: 96.75,
        bbox: [[1.90, 95.10], [6.00, 98.40]]
    },
    {
        name: 'Sumatera Utara',
        subtitle: 'Provinsi',
        aliases: ['sumatera utara', 'sumut'],
        lat: 2.15, lon: 99.00,
        bbox: [[0.45, 96.95], [4.40, 100.15]]
    },
    {
        name: 'Sumatera Barat',
        subtitle: 'Provinsi',
        aliases: ['sumatera barat', 'sumbar'],
        lat: -0.75, lon: 100.50,
        bbox: [[-3.50, 98.55], [1.00, 101.95]]
    },
    {
        name: 'Riau',
        subtitle: 'Provinsi',
        aliases: ['riau'],
        lat: 0.50, lon: 101.70,
        bbox: [[-1.20, 99.95], [2.55, 103.55]]
    },
    {
        name: 'Kepulauan Riau',
        subtitle: 'Provinsi',
        aliases: ['kepulauan riau', 'kepri', 'batam', 'tanjungpinang'],
        lat: 1.10, lon: 104.50,
        bbox: [[-0.95, 103.05], [4.85, 109.25]]
    },
    {
        name: 'Jambi',
        subtitle: 'Provinsi',
        aliases: ['jambi'],
        lat: -1.60, lon: 102.80,
        bbox: [[-2.80, 101.05], [-0.70, 104.60]]
    },
    {
        name: 'Sumatera Selatan',
        subtitle: 'Provinsi',
        aliases: ['sumatera selatan', 'sumsel', 'palembang'],
        lat: -3.20, lon: 104.10,
        bbox: [[-5.00, 102.00], [-1.55, 106.25]]
    },
    {
        name: 'Kepulauan Bangka Belitung',
        subtitle: 'Provinsi',
        aliases: ['bangka belitung', 'kepulauan bangka belitung', 'babel', 'bangka', 'belitung'],
        lat: -2.50, lon: 106.50,
        bbox: [[-3.80, 105.05], [-1.40, 108.80]]
    },
    {
        name: 'Bengkulu',
        subtitle: 'Provinsi',
        aliases: ['bengkulu'],
        lat: -3.80, lon: 102.30,
        bbox: [[-5.60, 100.95], [-2.20, 103.90]]
    },
    {
        name: 'Lampung',
        subtitle: 'Provinsi',
        aliases: ['lampung'],
        lat: -4.90, lon: 105.20,
        bbox: [[-6.05, 103.50], [-3.65, 106.15]]
    },
    {
        name: 'DKI Jakarta',
        subtitle: 'Provinsi',
        aliases: ['dki jakarta', 'jakarta', 'dki'],
        lat: -6.20, lon: 106.83,
        bbox: [[-6.42, 106.63], [-5.10, 107.02]]
    },
    {
        name: 'Jawa Barat',
        subtitle: 'Provinsi',
        aliases: ['jawa barat', 'jabar', 'bandung'],
        lat: -6.90, lon: 107.60,
        bbox: [[-7.90, 106.30], [-5.85, 108.90]]
    },
    {
        name: 'Banten',
        subtitle: 'Provinsi',
        aliases: ['banten', 'serang', 'cilegon', 'tangerang'],
        lat: -6.45, lon: 106.10,
        bbox: [[-7.10, 105.05], [-5.80, 106.80]]
    },
    {
        name: 'Jawa Tengah',
        subtitle: 'Provinsi',
        aliases: ['jawa tengah', 'jateng', 'semarang', 'solo', 'surakarta'],
        lat: -7.15, lon: 110.15,
        bbox: [[-8.40, 108.50], [-5.60, 111.80]] // Mencakup Karimunjawa & Brebes/Cilacap secara penuh
    },
    {
        name: 'D.I. Yogyakarta',
        subtitle: 'Provinsi',
        aliases: ['yogyakarta', 'di yogyakarta', 'd.i. yogyakarta', 'jogja', 'diy'],
        lat: -7.88, lon: 110.40,
        bbox: [[-8.28, 109.95], [-7.45, 110.90]]
    },
    {
        name: 'Jawa Timur',
        subtitle: 'Provinsi',
        aliases: ['jawa timur', 'jatim', 'surabaya', 'malang'],
        lat: -7.75, lon: 112.60,
        bbox: [[-8.90, 110.80], [-6.70, 114.70]] // Mencakup Banyuwangi, Madura & Bawean secara utuh
    },
    {
        name: 'Nusa Tenggara Barat',
        subtitle: 'Provinsi',
        aliases: ['nusa tenggara barat', 'ntb', 'lombok', 'sumbawa', 'mataram'],
        lat: -8.60, lon: 117.50,
        bbox: [[-9.20, 115.75], [-8.00, 119.40]]
    },
    {
        name: 'Nusa Tenggara Timur',
        subtitle: 'Provinsi',
        aliases: ['nusa tenggara timur', 'ntt', 'flores', 'timor', 'kupang', 'labuan bajo'],
        lat: -9.50, lon: 122.00,
        bbox: [[-11.15, 118.85], [-8.00, 125.35]]
    },
    {
        name: 'Kalimantan Barat',
        subtitle: 'Provinsi',
        aliases: ['kalimantan barat', 'kalbar', 'pontianak'],
        lat: -0.10, lon: 111.10,
        bbox: [[-3.15, 108.55], [2.20, 114.30]]
    },
    {
        name: 'Kalimantan Tengah',
        subtitle: 'Provinsi',
        aliases: ['kalimantan tengah', 'kalteng', 'palangkaraya'],
        lat: -1.60, lon: 113.30,
        bbox: [[-3.65, 110.70], [0.90, 115.90]]
    },
    {
        name: 'Kalimantan Selatan',
        subtitle: 'Provinsi',
        aliases: ['kalimantan selatan', 'kalsel', 'banjarmasin', 'banjarbaru'],
        lat: -2.95, lon: 115.35,
        bbox: [[-4.25, 114.20], [-1.20, 116.65]]
    },
    {
        name: 'Kalimantan Timur',
        subtitle: 'Provinsi',
        aliases: ['kalimantan timur', 'kaltim', 'samarinda', 'balikpapan', 'ikn'],
        lat: 0.55, lon: 117.15,
        bbox: [[-2.60, 115.50], [2.65, 119.15]]
    },
    {
        name: 'Kalimantan Utara',
        subtitle: 'Provinsi',
        aliases: ['kalimantan utara', 'kaltara', 'tarakan', 'tanjung selor'],
        lat: 2.95, lon: 116.50,
        bbox: [[1.05, 114.50], [4.50, 118.10]]
    },
    {
        name: 'Sulawesi Utara',
        subtitle: 'Provinsi',
        aliases: ['sulawesi utara', 'sulut', 'manado'],
        lat: 1.30, lon: 124.85,
        bbox: [[0.20, 123.05], [5.65, 127.25]]
    },
    {
        name: 'Gorontalo',
        subtitle: 'Provinsi',
        aliases: ['gorontalo'],
        lat: 0.65, lon: 122.45,
        bbox: [[0.20, 121.10], [1.10, 123.65]]
    },
    {
        name: 'Sulawesi Tengah',
        subtitle: 'Provinsi',
        aliases: ['sulawesi tengah', 'sulteng', 'palu'],
        lat: -1.15, lon: 121.25,
        bbox: [[-3.45, 119.40], [1.45, 124.45]]
    },
    {
        name: 'Sulawesi Barat',
        subtitle: 'Provinsi',
        aliases: ['sulawesi barat', 'sulbar', 'mamuju'],
        lat: -2.40, lon: 119.25,
        bbox: [[-3.70, 118.65], [-0.80, 119.90]]
    },
    {
        name: 'Sulawesi Selatan',
        subtitle: 'Provinsi',
        aliases: ['sulawesi selatan', 'sulsel', 'makassar'],
        lat: -4.10, lon: 120.00,
        bbox: [[-7.65, 116.95], [-1.85, 121.90]]
    },
    {
        name: 'Sulawesi Tenggara',
        subtitle: 'Provinsi',
        aliases: ['sulawesi tenggara', 'sultra', 'kendari'],
        lat: -4.30, lon: 122.30,
        bbox: [[-6.30, 120.70], [-2.70, 124.75]]
    },
    {
        name: 'Maluku',
        subtitle: 'Provinsi',
        aliases: ['maluku', 'ambon'],
        lat: -4.00, lon: 129.00,
        bbox: [[-8.55, 125.65], [-2.65, 131.65]]
    },
    {
        name: 'Maluku Utara',
        subtitle: 'Provinsi',
        aliases: ['maluku utara', 'malut', 'ternate', 'tidore', 'sofifi', 'halmahera'],
        lat: 0.70, lon: 127.50,
        bbox: [[-2.55, 124.15], [2.75, 129.70]]
    },
    {
        name: 'Papua',
        subtitle: 'Provinsi',
        aliases: ['papua', 'jayapura'],
        lat: -2.50, lon: 139.50,
        bbox: [[-3.55, 137.45], [-0.95, 141.10]]
    },
    {
        name: 'Papua Barat',
        subtitle: 'Provinsi',
        aliases: ['papua barat', 'manokwari'],
        lat: -2.50, lon: 133.50,
        bbox: [[-4.35, 131.95], [-0.75, 135.30]]
    },
    {
        name: 'Papua Barat Daya',
        subtitle: 'Provinsi',
        aliases: ['papua barat daya', 'sorong', 'raja ampat'],
        lat: -1.00, lon: 131.80,
        bbox: [[-2.45, 129.95], [0.65, 133.55]]
    },
    {
        name: 'Papua Tengah',
        subtitle: 'Provinsi',
        aliases: ['papua tengah', 'nabire', 'mimika', 'timika'],
        lat: -3.80, lon: 136.50,
        bbox: [[-5.25, 134.45], [-2.05, 138.55]]
    },
    {
        name: 'Papua Pegunungan',
        subtitle: 'Provinsi',
        aliases: ['papua pegunungan', 'wamena', 'jayawijaya'],
        lat: -4.10, lon: 139.40,
        bbox: [[-5.15, 137.75], [-3.15, 141.10]]
    },
    {
        name: 'Papua Selatan',
        subtitle: 'Provinsi',
        aliases: ['papua selatan', 'merauke'],
        lat: -7.00, lon: 139.50,
        bbox: [[-9.25, 137.45], [-4.75, 141.10]]
    }
];
