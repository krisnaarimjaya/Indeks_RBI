#!/usr/bin/env python3
"""
scripts/build-admin-chunks.py
Generator aset batas administrasi Indonesia tersimplifikasi (Provinsi, Kabupaten/Kota, Kecamatan)
dari FileGDB resmi BIG ke chunk GeoJSON ringan di `assets/admin/`.

Penggunaan (menggunakan Python bawaan QGIS 3.44+):
    & "C:\\Program Files\\QGIS 3.44.12\\bin\\python-qgis-ltr.bat" scripts/build-admin-chunks.py <path-ke-batas-wilayah.gdb>

Output di `assets/admin/`:
    - admin-index.json          : Indeks pencarian cepat (Provinsi + Kab/Kota + Kecamatan)
    - provinsi.geojson          : 38 Provinsi (dissolved, simplifikasi 0.004 deg, 2D, 4 desimal)
    - kabkota/<kdppum>.geojson  : Chunk Kab/Kota per provinsi (simplifikasi 0.002 deg, 2D, 4 desimal)
    - kecamatan/<kdppum>.geojson: Chunk Kecamatan per provinsi (simplifikasi 0.001 deg, 2D, 4 desimal)
"""

import json
import os
import sys
import time
from collections import defaultdict
from osgeo import gdal, ogr

ogr.UseExceptions()
gdal.SetConfigOption("OGR_ORGANIZE_POLYGONS", "ONLY_CCW")

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(ROOT_DIR, "assets", "admin")
KAB_DIR = os.path.join(OUT_DIR, "kabkota")
KEC_DIR = os.path.join(OUT_DIR, "kecamatan")

TOL_PROV = 0.004   # ~440 m (ringan untuk 38 provinsi)
TOL_KAB = 0.002    # ~220 m (presisi baik untuk kab/kota)
TOL_KEC = 0.001    # ~110 m (presisi tinggi untuk kecamatan)
COORD_DECIMALS = 4 # ~11 m


def round_coords(obj, decimals=COORD_DECIMALS):
    if isinstance(obj, list):
        if len(obj) >= 2 and isinstance(obj[0], (int, float)) and isinstance(obj[1], (int, float)):
            return [round(obj[0], decimals), round(obj[1], decimals)]
        return [round_coords(item, decimals) for item in obj]
    return obj


def clean_and_simplify(geom, tolerance):
    if geom is None or geom.IsEmpty():
        return None
    g = geom.Clone()
    g.FlattenTo2D()
    try:
        if not g.IsValid():
            g = g.MakeValid()
    except Exception:
        pass
    try:
        simp = g.SimplifyPreserveTopology(tolerance)
        if simp is not None and not simp.IsEmpty():
            g = simp
    except Exception:
        pass
    # Pastikan hanya Polygon / MultiPolygon
    gtype = ogr.GT_Flatten(g.GetGeometryType())
    if gtype == ogr.wkbGeometryCollection:
        mp = ogr.Geometry(ogr.wkbMultiPolygon)
        for i in range(g.GetGeometryCount()):
            sub = g.GetGeometryRef(i)
            st = ogr.GT_Flatten(sub.GetGeometryType())
            if st == ogr.wkbPolygon:
                mp.AddGeometry(sub)
            elif st == ogr.wkbMultiPolygon:
                for j in range(sub.GetGeometryCount()):
                    mp.AddGeometry(sub.GetGeometryRef(j))
        g = mp
    if g.IsEmpty():
        return None
    return g


def geom_to_geojson_dict(geom):
    d = json.loads(geom.ExportToJson())
    d["coordinates"] = round_coords(d["coordinates"])
    return d


def geom_bbox(geom):
    minx, maxx, miny, maxy = geom.GetEnvelope()
    return [round(minx, 4), round(miny, 4), round(maxx, 4), round(maxy, 4)]


def remove_sliver_holes(geom, min_hole_area=0.003):
    """Hapus lubang/sliver kecil bekas celah batas antar kab/kota hasil dissolve."""
    gt = ogr.GT_Flatten(geom.GetGeometryType())
    if gt == ogr.wkbPolygon:
        out = ogr.Geometry(ogr.wkbPolygon)
        if geom.GetGeometryCount() > 0:
            out.AddGeometry(geom.GetGeometryRef(0).Clone())
            for i in range(1, geom.GetGeometryCount()):
                ring = geom.GetGeometryRef(i)
                tmp = ogr.Geometry(ogr.wkbPolygon)
                tmp.AddGeometry(ring.Clone())
                if tmp.GetArea() >= min_hole_area:
                    out.AddGeometry(ring.Clone())
        return out
    elif gt == ogr.wkbMultiPolygon:
        mp = ogr.Geometry(ogr.wkbMultiPolygon)
        for i in range(geom.GetGeometryCount()):
            sub = remove_sliver_holes(geom.GetGeometryRef(i), min_hole_area)
            if sub and not sub.IsEmpty():
                mp.AddGeometry(sub)
        return mp
    return geom


def merge_geoms(geom_list, close_slivers=False):
    if len(geom_list) == 1:
        return geom_list[0]
    mp = ogr.Geometry(ogr.wkbMultiPolygon)
    for g in geom_list:
        g_use = g.Buffer(0.0022, 2) if close_slivers else g
        gt = ogr.GT_Flatten(g_use.GetGeometryType())
        if gt == ogr.wkbPolygon:
            mp.AddGeometry(g_use)
        elif gt == ogr.wkbMultiPolygon:
            for i in range(g_use.GetGeometryCount()):
                mp.AddGeometry(g_use.GetGeometryRef(i))
    try:
        unioned = mp.UnionCascaded()
        if unioned is not None and not unioned.IsEmpty():
            if close_slivers:
                shrunk = unioned.Buffer(-0.0022, 2)
                if shrunk is not None and not shrunk.IsEmpty():
                    unioned = shrunk
                unioned = remove_sliver_holes(unioned, min_hole_area=0.003)
            return unioned
    except Exception:
        pass
    return mp


def write_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    return os.path.getsize(path)


def main():
    t0 = time.time()
    if len(sys.argv) < 2:
        print("Penggunaan: python scripts/build-admin-chunks.py <path-ke-file.gdb>")
        sys.exit(1)
    gdb_path = sys.argv[1]
    if not os.path.exists(gdb_path):
        print(f"[ERROR] GDB tidak ditemukan: {gdb_path}")
        sys.exit(1)

    os.makedirs(KAB_DIR, exist_ok=True)
    os.makedirs(KEC_DIR, exist_ok=True)

    ds = ogr.Open(gdb_path)
    if ds is None:
        print(f"[ERROR] Gagal membuka GDB: {gdb_path}")
        sys.exit(1)

    # ================================================================
    # 1. PROSES KABUPATEN / KOTA + DISSOLVE PROVINSI
    # ================================================================
    print("[1/3] Membaca & menyederhanakan ADMINISTRASI_KABKOTA_AR_2026...")
    lyr_kab = ds.GetLayerByName("ADMINISTRASI_KABKOTA_AR_2026")
    kab_groups = defaultdict(list)       # (kdppum, kdpkab) -> list of (wadmpr, wadmkk, geom)
    prov_groups = defaultdict(list)      # kdppum -> list of (wadmpr, geom)
    prov_names = {}

    for feat in lyr_kab:
        kdppum = (feat.GetField("KDPPUM") or "").strip()
        wadmpr = (feat.GetField("WADMPR") or "").strip()
        kdpkab = (feat.GetField("KDPKAB") or "").strip()
        wadmkk = (feat.GetField("WADMKK") or "").strip()
        namobj = (feat.GetField("NAMOBJ") or "").strip()
        geom = feat.GetGeometryRef()

        if not kdppum or not wadmpr or geom is None or geom.IsEmpty():
            continue

        prov_names[kdppum] = wadmpr
        # Simplifikasi dulu sebelum dissolve provinsi agar sangat cepat
        g_kab = clean_and_simplify(geom, TOL_KAB)
        if g_kab is None:
            continue

        prov_groups[kdppum].append(g_kab)

        if kdpkab and wadmkk and "tidak terdefinisi" not in namobj.lower():
            kab_groups[(kdppum, kdpkab)].append((wadmpr, wadmkk, g_kab))

    # Tulis provinsi.geojson
    admin_index = []  # [code, name, parent, level, provCode, [minX, minY, maxX, maxY]]
    prov_features = []
    for kdppum in sorted(prov_groups.keys()):
        wadmpr = prov_names[kdppum]
        merged = merge_geoms(prov_groups[kdppum], close_slivers=True)
        simp_prov = clean_and_simplify(merged, TOL_PROV)
        if simp_prov is not None:
            simp_prov = remove_sliver_holes(simp_prov, min_hole_area=0.003)
        if simp_prov is None:
            continue
        bbox = geom_bbox(simp_prov)
        prov_features.append({
            "type": "Feature",
            "properties": {
                "code": kdppum,
                "name": wadmpr,
                "level": "provinsi"
            },
            "geometry": geom_to_geojson_dict(simp_prov)
        })
        admin_index.append([kdppum, wadmpr, "Indonesia", "prov", kdppum, bbox])

    prov_path = os.path.join(OUT_DIR, "provinsi.geojson")
    prov_bytes = write_json(prov_path, {"type": "FeatureCollection", "features": prov_features})
    print(f"  -> provinsi.geojson: {len(prov_features)} provinsi ({prov_bytes / 1024:.1f} KB)")

    # Tulis kabkota/<kdppum>.geojson
    kab_by_prov = defaultdict(list)
    for (kdppum, kdpkab), items in sorted(kab_groups.items()):
        wadmpr, wadmkk, _ = items[0]
        merged = merge_geoms([it[2] for it in items])
        if merged is None or merged.IsEmpty():
            continue
        bbox = geom_bbox(merged)
        kab_by_prov[kdppum].append({
            "type": "Feature",
            "properties": {
                "code": kdpkab,
                "name": wadmkk,
                "prov": wadmpr,
                "provCode": kdppum,
                "level": "kabkota"
            },
            "geometry": geom_to_geojson_dict(merged)
        })
        admin_index.append([kdpkab, wadmkk, wadmpr, "kab", kdppum, bbox])

    total_kab_bytes = 0
    total_kab_count = 0
    for kdppum, feats in sorted(kab_by_prov.items()):
        p = os.path.join(KAB_DIR, f"{kdppum}.geojson")
        total_kab_bytes += write_json(p, {"type": "FeatureCollection", "features": feats})
        total_kab_count += len(feats)
    print(f"  -> kabkota/*.geojson: {total_kab_count} kab/kota dalam {len(kab_by_prov)} file ({total_kab_bytes / 1024:.1f} KB)")

    # ================================================================
    # 2. PROSES KECAMATAN PER PROVINSI
    # ================================================================
    print("[2/3] Membaca & menyederhanakan ADMINISTRASI_KECAMATAN_AR_2026...")
    lyr_kec = ds.GetLayerByName("ADMINISTRASI_KECAMATAN_AR_2026")
    kec_groups = defaultdict(list)  # (kdppum, kdcpum) -> list of (wadmpr, wadmkk, wadmkc, geom)

    skipped_kec = 0
    for feat in lyr_kec:
        kdppum = (feat.GetField("KDPPUM") or "").strip()
        wadmpr = (feat.GetField("WADMPR") or "").strip()
        wadmkk = (feat.GetField("WADMKK") or "").strip()
        kdcpum = (feat.GetField("KDCPUM") or "").strip()
        wadmkc = (feat.GetField("WADMKC") or "").strip()
        namobj = (feat.GetField("NAMOBJ") or "").strip()
        geom = feat.GetGeometryRef()

        if (
            not kdppum
            or not kdcpum
            or not wadmkc
            or "tidak terdefinisi" in namobj.lower()
            or geom is None
            or geom.IsEmpty()
        ):
            skipped_kec += 1
            continue

        g_kec = clean_and_simplify(geom, TOL_KEC)
        if g_kec is None:
            skipped_kec += 1
            continue

        kec_groups[(kdppum, kdcpum)].append((wadmpr, wadmkk, wadmkc, g_kec))

    kec_by_prov = defaultdict(list)
    for (kdppum, kdcpum), items in sorted(kec_groups.items()):
        wadmpr, wadmkk, wadmkc, _ = items[0]
        merged = merge_geoms([it[3] for it in items])
        if merged is None or merged.IsEmpty():
            continue
        bbox = geom_bbox(merged)
        parent_str = f"{wadmkk}, {wadmpr}" if wadmkk else wadmpr
        kec_by_prov[kdppum].append({
            "type": "Feature",
            "properties": {
                "code": kdcpum,
                "name": wadmkc,
                "kab": wadmkk,
                "prov": wadmpr,
                "provCode": kdppum,
                "level": "kecamatan"
            },
            "geometry": geom_to_geojson_dict(merged)
        })
        admin_index.append([kdcpum, wadmkc, parent_str, "kec", kdppum, bbox])

    total_kec_bytes = 0
    total_kec_count = 0
    for kdppum, feats in sorted(kec_by_prov.items()):
        p = os.path.join(KEC_DIR, f"{kdppum}.geojson")
        total_kec_bytes += write_json(p, {"type": "FeatureCollection", "features": feats})
        total_kec_count += len(feats)
    print(f"  -> kecamatan/*.geojson: {total_kec_count} kecamatan dalam {len(kec_by_prov)} file ({total_kec_bytes / 1024:.1f} KB), dilewati={skipped_kec}")

    # ================================================================
    # 3. TULIS ADMIN-INDEX.JSON
    # ================================================================
    print("[3/3] Menulis assets/admin/admin-index.json...")
    index_path = os.path.join(OUT_DIR, "admin-index.json")
    index_payload = {
        "source": "PEMUTAKHIRAN_BATAS_WILAYAH_20260612.gdb (BIG)",
        "fields": ["code", "name", "parent", "level", "provCode", "bbox"],
        "counts": {
            "prov": len(prov_features),
            "kab": total_kab_count,
            "kec": total_kec_count
        },
        "items": admin_index
    }
    idx_bytes = write_json(index_path, index_payload)
    total_mb = (prov_bytes + total_kab_bytes + total_kec_bytes + idx_bytes) / (1024 * 1024)
    print(f"  -> admin-index.json: {len(admin_index)} entri ({idx_bytes / 1024:.1f} KB)")
    print(f"[SELESAI] Total ukuran assets/admin/: {total_mb:.2f} MB dalam {time.time() - t0:.1f} detik.")


if __name__ == "__main__":
    main()
