/**
 * js/cache.js
 * IndexedDB Smart Local Caching (Layer, Admin, Geometry)
 */

// ============================================================
// SISTEM PENYIMPANAN DATA LOKAL (INDEXEDDB SMART CACHING)
// ============================================================
const DB_NAME = 'IndeksRBIDatabase_v2';
const DB_STORE = 'layer_cache';
const DB_ADMIN_STORE = 'admin_cache';
const DB_ADMIN_GEOM_STORE = 'admin_geom_cache';
let idbInstance = null;

function openLocalDB() {
    if (idbInstance) return Promise.resolve(idbInstance);
    return new Promise((resolve) => {
        if (!window.indexedDB) {
            console.warn("IndexedDB tidak didukung oleh peramban ini.");
            resolve(null);
            return;
        }
        const request = indexedDB.open(DB_NAME, 2);
        request.onupgradeneeded = function (e) {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(DB_STORE)) {
                db.createObjectStore(DB_STORE, { keyPath: 'mode' });
            }
            if (!db.objectStoreNames.contains(DB_ADMIN_STORE)) {
                db.createObjectStore(DB_ADMIN_STORE, { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains(DB_ADMIN_GEOM_STORE)) {
                db.createObjectStore(DB_ADMIN_GEOM_STORE, { keyPath: 'key' });
            }
        };
        request.onsuccess = function (e) {
            idbInstance = e.target.result;
            resolve(idbInstance);
        };
        request.onerror = function (e) {
            console.error("Gagal membuka IndexedDB:", e);
            resolve(null);
        };
    });
}

async function getLocalCache(mode) {
    const db = await openLocalDB();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction([DB_STORE], 'readonly');
            const store = tx.objectStore(DB_STORE);
            const req = store.get(mode);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
        } catch (e) {
            resolve(null);
        }
    });
}

async function saveLocalCache(mode, count, features) {
    const db = await openLocalDB();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction([DB_STORE], 'readwrite');
            const store = tx.objectStore(DB_STORE);
            const record = {
                mode: mode,
                count: count,
                timestamp: Date.now(),
                features: features
            };
            const req = store.put(record);
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
        } catch (e) {
            resolve(false);
        }
    });
}

async function getLocalAdminCache() {
    const db = await openLocalDB();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction([DB_ADMIN_STORE], 'readonly');
            const store = tx.objectStore(DB_ADMIN_STORE);
            const req = store.get('hierarchy_master');
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
        } catch (e) {
            resolve(null);
        }
    });
}

async function saveLocalAdminCache(data) {
    const db = await openLocalDB();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction([DB_ADMIN_STORE], 'readwrite');
            const store = tx.objectStore(DB_ADMIN_STORE);
            const req = store.put({ id: 'hierarchy_master', data: data, timestamp: Date.now() });
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
        } catch (e) {
            resolve(false);
        }
    });
}

async function getLocalAdminGeomCache(cacheKey) {
    const db = await openLocalDB();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            if (!db.objectStoreNames.contains(DB_ADMIN_GEOM_STORE)) {
                resolve(null);
                return;
            }
            const tx = db.transaction([DB_ADMIN_GEOM_STORE], 'readonly');
            const store = tx.objectStore(DB_ADMIN_GEOM_STORE);
            const req = store.get(cacheKey);
            req.onsuccess = () => resolve(req.result ? req.result.geojson : null);
            req.onerror = () => resolve(null);
        } catch (e) {
            resolve(null);
        }
    });
}

async function saveLocalAdminGeomCache(cacheKey, geojson) {
    const db = await openLocalDB();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            if (!db.objectStoreNames.contains(DB_ADMIN_GEOM_STORE)) {
                resolve(false);
                return;
            }
            const tx = db.transaction([DB_ADMIN_GEOM_STORE], 'readwrite');
            const store = tx.objectStore(DB_ADMIN_GEOM_STORE);
            const req = store.put({ key: cacheKey, geojson: geojson, timestamp: Date.now() });
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
        } catch (e) {
            resolve(false);
        }
    });
}
