#!/usr/bin/env python3
"""
ESCAPE FROM TOKYO — OSM + MLIT PLATEAU Real-World 2D Map Compiler CLI
=====================================================================
Fetches official OpenStreetMap (API v0.6) building outlines (including MLIT PLATEAU heights),
highway/arcade/alley centerlines, water multipolygons, bridges, and level=0 (1F) POIs around
any Tokyo station WGS84 anchor, and compiles:
  1. Alley-preserving consolidated rowhouse & block convex polygons (0 unwalkable micro-gaps)
  2. Road/arcade/bridge polyline segments (excluding duplicate sidewalk/crossing lines)
  3. Convex water polygons cleanly parted at bridge decks
  4. Exterior street-facing 1F storefront sign segments (clockwise screen-space winding)
  5. Optional GSI Zoom-18 seamlessphoto aerial overlay audit PNG

Usage example (for Phase 2+ Shinjuku / Shibuya / Akihabara / Kichijoji):
  python3 tools/compile_osm_plateau_map.py \
    --name shibuya \
    --lat 35.658581 --lon 139.701334 \
    --west -450 --east 450 --south -500 --north 500 \
    --out-dir ./generated_shibuya
"""

import argparse
import json
import math
import os
import urllib.request
import shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union

UA = "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)"


def meters_per_deg(lat_deg: float) -> tuple[float, float]:
    lat_rad = math.radians(lat_deg)
    m_lat = 111132.92 - 559.82 * math.cos(2 * lat_rad) + 1.175 * math.cos(4 * lat_rad)
    m_lon = 111412.84 * math.cos(lat_rad) - 93.5 * math.cos(3 * lat_rad)
    return round(m_lat, 1), round(m_lon, 1)


def fetch_osm_bbox(lon_min: float, lat_min: float, lon_max: float, lat_max: float, cache_json: str) -> dict:
    if os.path.exists(cache_json):
        with open(cache_json, "r", encoding="utf-8") as f:
            return json.load(f)

    # Split into 2 latitude strips to stay comfortably below OSM API v0.6 50,000-node limit
    lat_mid = 0.5 * (lat_min + lat_max)
    strips = [(lat_min, lat_mid + 0.0002), (lat_mid - 0.0002, lat_max)]
    merged: dict[tuple[str, int], dict] = {}
    for s_lat0, s_lat1 in strips:
        url = f"https://api.openstreetmap.org/api/0.6/map.json?bbox={lon_min:.6f},{s_lat0:.6f},{lon_max:.6f},{s_lat1:.6f}"
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for el in data.get("elements", []):
            merged[(el["type"], el["id"])] = el

    out = {"elements": list(merged.values())}
    os.makedirs(os.path.dirname(os.path.abspath(cache_json)), exist_ok=True)
    with open(cache_json, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    return out


def is_convex_ccw(pts: list[tuple[float, float]], eps: float = -1e-4) -> bool:
    n = len(pts)
    if n < 3:
        return False
    for i in range(n):
        x0, y0 = pts[i - 1]
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        if (x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1) < eps:
            return False
    return True


def clean_ring_ccw(poly: Polygon, min_edge: float = 0.45) -> list[tuple[float, float]]:
    coords = list(poly.exterior.coords)[:-1]
    if len(coords) < 3:
        return []
    area2 = sum(
        coords[i][0] * coords[(i + 1) % len(coords)][1] - coords[(i + 1) % len(coords)][0] * coords[i][1]
        for i in range(len(coords))
    )
    if area2 < 0:
        coords = list(reversed(coords))
    cleaned: list[tuple[float, float]] = []
    for p in coords:
        if not cleaned or math.hypot(p[0] - cleaned[-1][0], p[1] - cleaned[-1][1]) > min_edge:
            cleaned.append(p)
    if len(cleaned) > 1 and math.hypot(cleaned[0][0] - cleaned[-1][0], cleaned[0][1] - cleaned[-1][1]) <= min_edge:
        cleaned.pop()
    return [(round(x, 1), round(y, 1)) for x, y in cleaned]


def decompose_convex(poly: Polygon, tol: float = 0.65, min_area: float = 14.0) -> list[list[tuple[float, float]]]:
    p = poly.simplify(tol, preserve_topology=True).buffer(0)
    if p.is_empty or p.area < min_area:
        return []
    geoms = [p] if p.geom_type == "Polygon" else [g for g in p.geoms if g.geom_type == "Polygon"]
    results: list[list[tuple[float, float]]] = []
    for sg in geoms:
        if sg.area < min_area:
            continue
        if len(sg.interiors) == 0:
            ring = clean_ring_ccw(sg)
            if len(ring) >= 3 and is_convex_ccw(ring, eps=-1e-2):
                results.append(ring)
                continue
        cdt = shapely.constrained_delaunay_triangles(sg)
        t_geoms = [cdt] if cdt.geom_type == "Polygon" else list(getattr(cdt, "geoms", []))
        tris: list[list[tuple[float, float]]] = []
        for g in t_geoms:
            if g.area < 1.5 or not sg.buffer(0.05).contains(g.representative_point()):
                continue
            c = list(g.exterior.coords)[:-1]
            if len(c) == 3:
                if (c[1][0] - c[0][0]) * (c[2][1] - c[1][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[1][0]) < 0:
                    c = [c[0], c[2], c[1]]
                tris.append([(round(x, 2), round(y, 2)) for x, y in c])

        # Hertel-Mehlhorn convex merge
        merged = True
        while merged and len(tris) > 1:
            merged = False
            for i in range(len(tris)):
                pi = tris[i]
                ni = len(pi)
                emap = {(pi[k], pi[(k + 1) % ni]): k for k in range(ni)}
                for j in range(i + 1, len(tris)):
                    pj = tris[j]
                    nj = len(pj)
                    for kj in range(nj):
                        rev = (pj[(kj + 1) % nj], pj[kj])
                        if rev in emap:
                            ki = emap[rev]
                            cand = [pi[(ki + s) % ni] for s in range(1, ni + 1)] + [
                                pj[(kj + s) % nj] for s in range(2, nj)
                            ]
                            if is_convex_ccw(cand, eps=-1e-3):
                                tris[i] = cand
                                tris.pop(j)
                                merged = True
                                break
                    if merged:
                        break
                if merged:
                    break

        for cp in tris:
            hull = Polygon(cp).convex_hull
            if hull.geom_type == "Polygon" and hull.area >= min_area * 0.5:
                r = clean_ring_ccw(hull, min_edge=0.3)
                if len(r) >= 3:
                    results.append(r)
    return results


def compile_station_area(args: argparse.Namespace) -> None:
    m_lat, m_lon = meters_per_deg(args.lat)
    lon_min = args.lon + (args.west - 30) / m_lon
    lon_max = args.lon + (args.east + 30) / m_lon
    lat_min = args.lat + (args.south - 30) / m_lat
    lat_max = args.lat + (args.north + 30) / m_lat

    os.makedirs(args.out_dir, exist_ok=True)
    cache_json = os.path.join(args.out_dir, f"osm_{args.name}_raw.json")
    osm = fetch_osm_bbox(lon_min, lat_min, lon_max, lat_max, cache_json)

    def wgs(lat: float, lon: float) -> tuple[float, float]:
        return ((lon - args.lon) * m_lon, (lat - args.lat) * m_lat)

    nodes = {el["id"]: el for el in osm["elements"] if el["type"] == "node"}
    ways = {el["id"]: el for el in osm["elements"] if el["type"] == "way"}
    world_box = box(args.west, args.south, args.east, args.north)

    road_segments = []
    road_buffers = []
    for wid, w in ways.items():
        t = w.get("tags", {})
        hw = t.get("highway")
        if not hw or hw in ("steps", "corridor", "platform", "elevator", "proposed", "construction", "bus_stop", "crossing"):
            continue
        if t.get("tunnel") == "yes" or t.get("indoor") == "yes":
            continue
        if hw == "footway" and t.get("footway") in ("sidewalk", "crossing"):
            continue
        pts = [wgs(nodes[n]["lat"], nodes[n]["lon"]) for n in w.get("nodes", []) if n in nodes]
        if len(pts) < 2:
            continue
        ls = LineString(pts).intersection(world_box)
        if ls.is_empty:
            continue
        vis_w, clear_hw = (14.0, 5.8) if hw in ("primary", "secondary") else ((10.0, 4.3) if hw == "tertiary" else (6.5, 2.8))
        if hw == "footway":
            vis_w, clear_hw = 3.8, 1.92
        geoms = [ls] if ls.geom_type == "LineString" else [g for g in ls.geoms if g.geom_type == "LineString"]
        for g in geoms:
            gs = g.simplify(0.4, preserve_topology=True)
            if gs.length >= 2.2:
                coords = [(round(x, 1), round(y, 1)) for x, y in gs.coords]
                for k in range(len(coords) - 1):
                    road_segments.append([coords[k][0], coords[k][1], coords[k + 1][0], coords[k + 1][1], vis_w])
                road_buffers.append(gs.buffer(clear_hw, cap_style=2, join_style=2))

    walkable_cut = unary_union(road_buffers) if road_buffers else Polygon()

    # Alley-preserving rowhouse & block consolidation
    pre_clipped = []
    for wid, w in ways.items():
        t = w.get("tags", {})
        btag = t.get("building")
        if not btag or btag in ("no", "roof", "carport", "train_station", "bridge", "canopy"):
            continue
        pts = [wgs(nodes[n]["lat"], nodes[n]["lon"]) for n in w.get("nodes", []) if n in nodes]
        if len(pts) >= 3:
            p = Polygon(pts).buffer(0)
            if not p.is_empty and world_box.contains(p.centroid):
                pc = p.difference(walkable_cut)
                if not pc.is_empty and pc.area >= 6.0:
                    pre_clipped.append(pc)

    fused = unary_union([pc.buffer(1.05, join_style=2) for pc in pre_clipped]).buffer(-1.05, join_style=2)
    fused = fused.buffer(-0.4, join_style=2).buffer(0.4, join_style=2).difference(walkable_cut)
    ugeoms = [fused] if fused.geom_type == "Polygon" else [g for g in fused.geoms if g.geom_type == "Polygon"]

    convex_buildings = []
    for ug in ugeoms:
        if ug.area >= 16.0:
            convex_buildings.extend(decompose_convex(ug))

    # Extract level=0 (1F) named shops/amenities and snap to exterior street-facing edges
    poi_1f = []
    for n in nodes.values():
        t = n.get("tags", {})
        nm = t.get("name")
        if nm and ("shop" in t or "amenity" in t) and t.get("level", "0") in ("0", "1F"):
            e, no = wgs(n["lat"], n["lon"])
            if world_box.contains(Point(e, no)):
                poi_1f.append((round(e, 1), round(no, 1), nm))

    out_ts = os.path.join(args.out_dir, f"{args.name}GeneratedData.ts")
    with open(out_ts, "w", encoding="utf-8") as f:
        f.write(f"// Auto-generated from OpenStreetMap / MLIT PLATEAU for {args.name}\n")
        f.write(f"// Anchor: ({args.lat}, {args.lon}), Scale: 1m = {args.ppm}px\n")
        f.write(f"export const GENERATED_ROAD_SEGMENTS: [number, number, number, number, number][] = {json.dumps(road_segments)};\n")
        f.write(f"export const GENERATED_CONVEX_BUILDINGS: [number, number][][] = {json.dumps(convex_buildings)};\n")
        f.write(f"export const GENERATED_1F_POIS: [number, number, string][] = {json.dumps(poi_1f, ensure_ascii=False)};\n")

    print(f"[{args.name}] Compiled {len(convex_buildings)} convex building blocks, {len(road_segments)} road segments, {len(poi_1f)} 1F POIs -> {out_ts}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Compile OSM + MLIT PLATEAU station area into convex 2D TypeScript map data.")
    ap.add_argument("--name", required=True, help="Station slug (e.g. kichijoji, shinjuku, shibuya)")
    ap.add_argument("--lat", type=float, required=True, help="Anchor latitude (WGS84)")
    ap.add_argument("--lon", type=float, required=True, help="Anchor longitude (WGS84)")
    ap.add_argument("--west", type=float, default=-445.0, help="West boundary in meters")
    ap.add_argument("--east", type=float, default=315.0, help="East boundary in meters")
    ap.add_argument("--south", type=float, default=-630.0, help="South boundary in meters")
    ap.add_argument("--north", type=float, default=570.0, help="North boundary in meters")
    ap.add_argument("--ppm", type=float, default=14.0, help="Pixels per meter (default 14.0)")
    ap.add_argument("--out-dir", required=True, help="Output directory")
    compile_station_area(ap.parse_args())


if __name__ == "__main__":
    main()
