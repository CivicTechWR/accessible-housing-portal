"""Prepare Waterloo Region neighbourhood data for Home Hub (#319).

Inputs (folder given as argv[1]):
  sam-msa2024-eng.zip   Statistics Canada Spatial Access Measures 2024
  ldb_000b21a_e.zip     Statistics Canada 2021 dissemination block cartographic boundary file (all of Canada,
                        shapefile). Only its .dbf is read, and only blocks whose DBUID starts with 3530
                        (the Waterloo census division) are kept.
  *.geojson             OpenStreetMap places (Waterloo Region)
Outputs (folder argv[2]):
  waterloo-blocks.json   one entry per block: centre point (lat, lon), minutes to the 1st/3rd/5th grocery store
                         (null = none within the time limit) and access percentiles within Waterloo Region per mode
  waterloo-places.json   one entry per OSM place: category, kind, name, lat, lon, accessibility tags
Plain Python 3, no extra packages.
"""
import bisect, csv, io, json, math, os, struct, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)

# --- Statistics Canada Lambert (NAD83) -> latitude/longitude ---------------
A = 6378137.0; F_ = 1 / 298.2572221008916; E = math.sqrt(2 * F_ - F_ * F_)
P1, P2, P0, L0 = map(math.radians, (49, 77, 63.390675, -91.86666666666666)); FE, FN = 6200000, 3000000
_m = lambda p: math.cos(p) / math.sqrt(1 - (E * math.sin(p)) ** 2)
_t = lambda p: math.tan(math.pi / 4 - p / 2) / ((1 - E * math.sin(p)) / (1 + E * math.sin(p))) ** (E / 2)
N = (math.log(_m(P1)) - math.log(_m(P2))) / (math.log(_t(P1)) - math.log(_t(P2)))
FF = _m(P1) / (N * _t(P1) ** N); R0 = A * FF * _t(P0) ** N
def lambert_to_latlon(x, y):
    dx, dy = x - FE, R0 - (y - FN)
    r = math.copysign(math.hypot(dx, dy), N); t = (r / (A * FF)) ** (1 / N); theta = math.atan2(dx, dy)
    p = math.pi / 2 - 2 * math.atan(t)
    for _ in range(10):
        p = math.pi / 2 - 2 * math.atan(t * ((1 - E * math.sin(p)) / (1 + E * math.sin(p))) ** (E / 2))
    return round(math.degrees(p), 6), round(math.degrees(theta / N + L0), 6)

# --- blocks: centre points from the boundary file ----------------------------
WATERLOO_CD = "3530"  # census division of the Regional Municipality of Waterloo: first 4 digits of DBUID
bz = zipfile.ZipFile(os.path.join(src, "ldb_000b21a_e.zip"))
dbf = bz.read(next(name for name in bz.namelist() if name.lower().endswith(".dbf")))
n, hl, rl = struct.unpack("<IHH", dbf[4:12])
fields, start, j = {}, 1, 32  # field name -> (first byte, end byte) in a record; byte 0 is the deletion flag
while dbf[j] != 0x0D:
    size = dbf[j + 16]
    fields[dbf[j:j + 11].split(b"\0")[0].decode()] = (start, start + size)
    start += size; j += 32
(u0, u1), (x0, x1), (y0, y1) = fields["DBUID"], fields["DBRPLAMX"], fields["DBRPLAMY"]
blocks = {}
for i in range(n):
    rec = dbf[hl + i * rl: hl + (i + 1) * rl]
    dbuid = rec[u0:u1].decode().strip()
    if rec[0:1] == b"*" or not dbuid.startswith(WATERLOO_CD):
        continue
    lat, lon = lambert_to_latlon(float(rec[x0:x1]), float(rec[y0:y1]))
    blocks[dbuid] = {"dbuid": dbuid, "lat": lat, "lon": lon}

# --- SAM values per mode -------------------------------------------------------
MODES = {"walking": "acs_walking.csv", "transit_peak": "acs_public_transit_peak.csv",
         "transit_offpeak": "acs_public_transit_offpeak.csv", "cycling": "acs_cycling_all_ages_and_abilities.csv"}
INDEX = {"health_care": "acs_idx_hf", "schools": "acs_idx_ef", "child_care": "acs_idx_ccf", "post_secondary": "acs_idx_psef",
         "jobs": "acs_idx_emp", "culture_arts": "acs_idx_caf", "sport_recreation": "acs_idx_srf"}
num = lambda v: None if v.strip() in ("..", "", "x", "F") else float(v)
sam = zipfile.ZipFile(os.path.join(src, "sam-msa2024-eng.zip"))
for mode, fn in MODES.items():
    rows = [r for r in csv.DictReader(io.TextIOWrapper(sam.open(fn), encoding="utf-8-sig")) if r["DBUID"] in blocks]
    # sorted index values per amenity, for percentiles within Waterloo Region
    pct = {}
    for key, col in INDEX.items():
        vals = sorted(v for v in (num(r[col]) for r in rows) if v is not None)
        pct[key] = vals
    for r in rows:
        b = blocks[r["DBUID"]]
        idx = {}
        for key, col in INDEX.items():
            v = num(r[col]); vals = pct[key]
            # percentile = share of Waterloo blocks with strictly lower access (0 = lowest; a score of 0 always gives 0)
            idx[key] = None if v is None else round(100 * bisect.bisect_left(vals, v) / len(vals))
        b[mode] = {"grocery_minutes": [num(r["acs_lvl_gs-1"]), num(r["acs_lvl_gs-3"]), num(r["acs_lvl_gs-5"])], "access": idx}
with open(os.path.join(out, "waterloo-blocks.json"), "w", encoding="utf-8") as f:
    json.dump(sorted(blocks.values(), key=lambda b: b["dbuid"]), f, separators=(",", ":"))

# --- OSM places ------------------------------------------------------------------
KIND_KEYS = ("amenity", "healthcare", "leisure", "highway", "public_transport", "railway", "natural", "shop")
def centre(geom):
    pts = []
    def walk(c):
        if isinstance(c[0], (int, float)): pts.append(c)
        else:
            for x in c: walk(x)
    walk(geom["coordinates"])
    return round(sum(p[1] for p in pts) / len(pts), 6), round(sum(p[0] for p in pts) / len(pts), 6)
places = []
for cat in ("transit", "health", "schools", "libraries", "parks", "community_space"):
    g = json.load(open(os.path.join(src, cat + ".geojson"), encoding="utf-8"))
    for ft in g["features"]:
        if not ft.get("geometry"): continue
        p = ft["properties"]; lat, lon = centre(ft["geometry"])
        kind = next((f"{k}={p[k]}" for k in KIND_KEYS if k in p), None)
        item = {"osm_id": p.get("@id"), "category": cat, "kind": kind, "name": p.get("name"), "lat": lat, "lon": lon,
                "wheelchair": p.get("wheelchair")}
        if cat == "transit":
            item.update({"routes": p.get("route_ref"), "shelter": p.get("shelter"), "bench": p.get("bench"),
                         "tactile_paving": p.get("tactile_paving")})
        if cat in ("health", "libraries"):
            item["opening_hours"] = p.get("opening_hours")
        places.append({k: v for k, v in item.items() if v is not None})
with open(os.path.join(out, "waterloo-places.json"), "w", encoding="utf-8") as f:
    json.dump(places, f, separators=(",", ":"), ensure_ascii=False)
print(f"blocks: {len(blocks)} | blocks with SAM: {sum('walking' in b for b in blocks.values())} | places: {len(places)}")
