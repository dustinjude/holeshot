# Turns free map data into the game's Miami.   python world.py <Overture cuts> <NOAA depth .npz> <lidar grids folder> <out folder>
# Shore, buildings, roads, piers and trees: OpenStreetMap contributors through Overture Maps (ODbL). Depth: NOAA. Tower heights: USGS lidar.
# Distances are halved and things keep their size, so that the towers stand over the water and nothing is a long empty ride away.
# x east, z south, y up, metres; 0,0 is in the ship channel. No name of any building or business is ever written out.
import duckdb, numpy as np, shapely, cv2, json, zlib, sys, os, time, glob
from shapely.ops import unary_union, linemerge
import mapbox_earcut as earcut
from pyproj import CRS, Transformer
SRC, DEM, LID, OUT = sys.argv[1:5]; os.makedirs(OUT, exist_ok=True); T0 = time.time()
S, K = .5, .78                                           # how much the ground shrinks, and how much a footprint does
LON0, LAT0 = -80.157, 25.775; KX = 111320 * np.cos(np.radians(LAT0)); KY = 110780.
HX, HZ = 2450, 2300                                      # half sizes of the box, in game metres
LO = (LON0 - (HX + 80) / S / KX, LON0 + (HX + 80) / S / KX); LA = (LAT0 - (HZ + 80) / S / KY, LAT0 + (HZ + 80) / S / KY)
c = duckdb.connect(); c.execute("INSTALL spatial; LOAD spatial;")
W = f"ST_XMax(geometry)>={LO[0]} and ST_XMin(geometry)<={LO[1]} and ST_YMax(geometry)>={LA[0]} and ST_YMin(geometry)<={LA[1]}"
def rows(t, cols, where='true', scale=S):
    out = []
    for r in c.execute(f"select ST_AsWKB(geometry), {cols} from '{SRC}/{t}.parquet' where {W} and ({where})").fetchall():
        g = shapely.transform(shapely.from_wkb(bytes(r[0])), lambda p: np.c_[(p[:, 0] - LON0) * KX * scale, -(p[:, 1] - LAT0) * KY * scale]); out.append((g,) + tuple(r[1:]))
    return out
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [q for k in getattr(g, 'geoms', []) for q in polys(k)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    return [q for k in getattr(g, 'geoms', []) for q in lines(k)]
box = shapely.box(-HX, -HZ, HX, HZ); big = shapely.box(-HX - 60, -HZ - 60, HX + 60, HZ + 60)
info = {'half': [HX, HZ], 'credit': '© OpenStreetMap contributors, Overture Maps Foundation. Available under the Open Database License. Data from TomTom. Water depth: NOAA. Tower heights: USGS.'}
def say(*a): print(f'{time.time() - T0:5.1f}s', *a, flush=True)
def save(name, arr):
    b = arr.tobytes() if hasattr(arr, 'tobytes') else arr
    z = zlib.compressobj(9, zlib.DEFLATED, -15) # bare deflate: the browser unpacks it itself, and no server mistakes it for an archive
    with open(f'{OUT}/{name}', 'wb') as f: f.write(z.compress(b) + z.flush())
    say(name, len(b) // 1024, 'KB ->', os.path.getsize(f'{OUT}/{name}') // 1024, 'KB')
def delta(a): a = a.astype(np.uint8); return np.concatenate([a[:, :1], a[:, 1:] - a[:, :-1]], 1).tobytes() # each cell as its step from the one to its left

# --- water and land. Slots too narrow to ride are filled; the river is widened a little.
wat = [(g.buffer(0), s, k) for g, s, k in rows('water', 'subtype,class', "class not in ('swimming_pool','fountain','pond','drain','stream') and subtype not in ('physical')") if polys(g)]
sea = unary_union([(g.buffer(5) if s == 'river' else g).intersection(big) for g, s, k in wat if g.area > 100])
sea = sea.buffer(-5).buffer(5.4, join_style='mitre', mitre_limit=2)
sea = unary_union([p for p in polys(sea) if p.area > 4000]); land = big.difference(sea)
land = unary_union([p for p in polys(land) if p.area > 45]).simplify(.5)
sea = big.difference(land); S0 = sorted(polys(sea), key=lambda p: -p.area); bay = S0[0]
land = big.difference(bay); land = unary_union([p for p in polys(land) if p.area > 45]) # water that cannot be reached from the bay is not water
sea = big.difference(land); LANDS = polys(land)
say('land', round(land.area / 1e6, 2), 'km2, water', round(sea.area / 1e6, 2), 'km2, shore', round(land.length / 1000), 'km, pieces of land', len(LANDS))

# --- distance to the shore and depth, one byte each on a 2.5 m grid
R = 1.25; w, h = int(2 * HX / R), int(2 * HZ / R)
def px(co, r=R): co = np.asarray(co); return np.round(np.c_[(co[:, 0] + HX) / r, (co[:, 1] + HZ) / r] * 16).astype(np.int32)
def fill(img, g, v, r=R):
    for p in polys(g): cv2.fillPoly(img, [px(p.exterior.coords, r)] + [px(i.coords, r) for i in p.interiors], v, cv2.LINE_8, 4)
wm = np.zeros((h, w), np.uint8); fill(wm, sea, 255)
dW = cv2.distanceTransform(wm, cv2.DIST_L2, 5) * R; dL = cv2.distanceTransform(255 - wm, cv2.DIST_L2, 5) * R
sdf = np.where(wm > 0, dW - R / 2, -(dL - R / 2)).astype(np.float32)
sd2 = cv2.resize(sdf, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
D = np.load(DEM); A = D['a']; la0, lo0, dd = float(D['lat0']), float(D['lon0']), float(D['d'])
yy, xx = np.mgrid[0:h // 2, 0:w // 2]; X = -HX + (xx + .5) * 2.5; Z = -HZ + (yy + .5) * 2.5
lon = LON0 + X / S / KX; lat = LAT0 - Z / S / KY
gy = ((lat - la0) / dd).astype(np.float32); gx = ((lon - lo0) / dd).astype(np.float32)
A = np.nan_to_num(A.astype(np.float32), nan=0); dep = -cv2.remap(A, gx, gy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
good = (dep > .4) & (sd2 > 0); miss = (~good).astype(np.uint8) # where the chart has no water but the map does, borrow from the nearest charted water
_, lab = cv2.distanceTransformWithLabels(miss, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
val = np.zeros(lab.max() + 1, np.float32); val[lab[good]] = dep[good]; dep = np.where(good, dep, val[lab])
dep = np.clip(cv2.GaussianBlur(dep, (0, 0), 1.6), .5, 25)
info['depth'] = {'median': round(float(np.median(dep[sd2 > 5])), 2), 'under 1.5 m': round(float((dep[sd2 > 5] < 1.5).mean()), 3), 'over 8 m': round(float((dep[sd2 > 5] > 8).mean()), 3)}
info['grid'] = [w // 2, h // 2, 2.5]
save('field.bin', delta(np.clip(np.round(sd2 / .75) + 128, 0, 255)) + delta(np.clip(np.round(np.sqrt(dep / 25) * 255), 0, 255)))
np.savez_compressed(f'{LID}/../depth_for_swell.npz', dep=np.where(sd2 > 0, dep, -3).astype(np.float32))

# --- how far the wind has blown over open water before it reaches each spot: that decides how big its own waves are.
# Distances count at their true length, twice the game's. Two gains: long wind waves, and short ones.
small = cv2.resize(wm, (w // 16, h // 16), interpolation=cv2.INTER_AREA) > 100; sh, sw = small.shape; cell = R * 16
WIND = np.arctan2(-.34, -1.) # blows from the east-south-east, as it does here most days
ys, xs = np.mgrid[0:sh, 0:sw]; fe = np.zeros((sh, sw), np.float32); wsum = 0
for q in range(-4, 5):
    t = WIND + np.pi + q * .33; dx, dz = np.cos(t), np.sin(t); alive = small.copy(); L = np.zeros((sh, sw), np.float32); co = np.cos(q * .33) ** 2
    for k in range(1, 260):
        u = np.round(xs + dx * k).astype(int); v = np.round(ys + dz * k).astype(int); inside = (u >= 0) & (u < sw) & (v >= 0) & (v < sh)
        alive &= np.where(inside, small[np.clip(v, 0, sh - 1), np.clip(u, 0, sw - 1)], (u >= sw) | (v < 0) | (v >= sh)); L += alive * cell / S
    fe += co * L; wsum += co
fe = np.maximum(30, fe / wsum); shal = cv2.resize(dep, (sw, sh), interpolation=cv2.INTER_AREA)
gA = np.minimum(1.25, (fe / 8000) ** .36) * np.clip(shal / 1.2, .2, 1); gB = np.minimum(1, (fe / 500) ** .45)
ex = cv2.GaussianBlur(np.stack([gA / 1.25, gB], -1).astype(np.float32), (0, 0), 1.3); info['reach grid'] = [sw, sh, cell]; save('reach.bin', np.round(ex * 255).astype(np.uint8))

# --- roads
WID = {'motorway': 14, 'trunk': 13, 'primary': 12, 'secondary': 10, 'tertiary': 8.5, 'residential': 7, 'unclassified': 6.5, 'living_street': 6, 'service': 4, 'unknown': 4.5, 'footway': 0, 'path': 0, 'cycleway': 0}
roads = rows('segment', 'class', "subtype='road'")

# --- buildings. Where lidar covers a tall one, its real steps and setbacks are cut from the measured heights.
TT = Transformer.from_crs(CRS.from_epsg(4326), CRS.from_epsg(6437), always_xy=True); tiles = []
for f in sorted(glob.glob(f'{LID}/*.npz')):
    d = np.load(f); t = d['top'].astype(np.float32) / 10; g = d['gnd'].astype(np.float32) / 10 if 'gnd' in d else None; tiles.append((float(d['x0']), float(d['y0']), t, g))
say('lidar tiles', len(tiles))
def measured(gl): # gl: footprint in lidar metres. Gives [(polygon, from, to)] or None
    a, b, c1, d1 = gl.bounds
    for x0, y0, top, gnd in tiles:
        H, Wd = top.shape
        if a < x0 or b < y0 or c1 > x0 + Wd - 1 or d1 > y0 + H - 1: continue
        i0, j0, i1, j1 = int(a - x0) - 2, int(b - y0) - 2, int(c1 - x0) + 3, int(d1 - y0) + 3
        if i0 < 0 or j0 < 0 or i1 >= Wd or j1 >= H: continue
        m = np.zeros((j1 - j0, i1 - i0), np.uint8)
        for p in polys(gl): cv2.fillPoly(m, [np.round((np.asarray(p.exterior.coords) - [x0 + i0, y0 + j0])).astype(np.int32)], 1)
        z = top[j0:j1, i0:i1].copy()
        if gnd is not None: gg = gnd[max(0, j0 - 25):j1 + 25, max(0, i0 - 25):i1 + 25]; gg = gg[gg < 90]; base = float(np.median(gg)) if len(gg) else 1.5
        else: base = 1.5
        z = cv2.medianBlur(np.maximum(z - base, 0), 3); v = z[m > 0]
        if len(v) < 20: return None
        out = []
        def cut(mask, lo, poly, depth):
            v = z[mask > 0]; hi = float(np.percentile(v, 96)); t = lo
            for t in np.arange(lo + 3, hi, 1.5):
                if (v > t).mean() < .74: break
            if hi - t < 7 or depth > 3: out.append((poly, lo, float(np.percentile(v, 82)) if depth else max(3.2, float(np.percentile(v, 70))))); return
            flat = v[v <= t + 1.5]; h1 = max(lo + 3, float(np.percentile(flat, 60)) if len(flat) > 30 else t); out.append((poly, lo, h1))
            up = ((mask > 0) & (z > h1 + 3.5)).astype(np.uint8); up = cv2.morphologyEx(up, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); nl, lb, st, _ = cv2.connectedComponentsWithStats(up, connectivity=4)
            for k in range(1, nl):
                if st[k, 4] < 90: continue
                q = (lb == k).astype(np.uint8); cs, _ = cv2.findContours(q, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); co = max(cs, key=cv2.contourArea)
                rc = cv2.minAreaRect(co); ar = max(1, rc[1][0] * rc[1][1]); pts = cv2.boxPoints(rc) if cv2.contourArea(co) / ar > .8 else cv2.approxPolyDP(co, 2.4, True)[:, 0]
                if len(pts) < 3: continue
                pg = shapely.Polygon(np.asarray(pts, float) + [x0 + i0 + .5, y0 + j0 + .5]).buffer(.6, join_style='mitre')
                if pg.is_valid and polys(pg): cut(q, h1, polys(pg)[0], depth + 1)
        cut(m, 0., max(polys(gl), key=lambda p: p.area), 0); return out
    return None
KIND = {'residential': 1, 'apartments': 1, 'hotel': 2, 'commercial': 3, 'office': 3, 'retail': 3, 'industrial': 4, 'warehouse': 4, 'parking': 5, 'garage': 5}
parts = [p for p in rows('building_part', "height, min_height", scale=1) if p[1]]; tree = shapely.STRtree([p[0] for p in parts])
rng = np.random.default_rng(4); CAND = []; nm = 0
raw = c.execute(f"select ST_AsWKB(geometry), height, min_height, num_floors, subtype, class, has_parts, is_underground from '{SRC}/buildings.parquet' where {W}").fetchall()
F = lambda p: np.c_[(p[:, 0] - LON0) * KX, -(p[:, 1] - LAT0) * KY]
for gb, ht, mh, nf, sub, k, hp, ug in raw:
    if ug: continue
    gd = shapely.from_wkb(bytes(gb)); g = shapely.transform(gd, F); a = sum(p.area for p in polys(g))
    if a < 30: continue
    kind = KIND.get(k, KIND.get(sub, 0)); stack = None
    if a > 160:
        gl = shapely.transform(gd, lambda p: np.c_[TT.transform(p[:, 0], p[:, 1])]); ms = measured(gl)
        if ms and max(q[2] for q in ms) > max(26, .8 * (ht or 0)):
            nm += 1; ca = np.asarray(gl.centroid.coords)[0]; cb = np.asarray(g.centroid.coords)[0]; stack = [(shapely.transform(p, lambda q: np.c_[q[:, 0] - ca[0] + cb[0], -(q[:, 1] - ca[1]) + cb[1]]), lo, hi) for p, lo, hi in ms]
        elif ms and ht is None: ht = max(3.4, max(q[2] for q in ms))
    if stack is None:
        if ht is None: ht = nf * 3.3 if nf else (4.5 if a < 160 else 7.5 if a < 900 else 9.) + rng.random() * 1.5
        lo = mh or 0; lo = 0 if lo > ht - 1 else lo; stack = [(p, lo, max(3.2, ht)) for p in polys(g)]
        if hp:
            own = [parts[i] for i in tree.query(g, 'intersects') if parts[i][0].representative_point().within(g)]
            if sum(q.area for p in own for q in polys(p[0])) > a * .5: stack = [(q, p[2] or 0, p[1]) for p in own for q in polys(p[0])]
    cen = np.asarray(g.centroid.coords)[0]; stack = [(shapely.transform(p, lambda q: cen * S + (q - cen) * K), lo, hi) for p, lo, hi in stack]
    CAND.append((max(q[2] for q in stack), sum(p.area for p, lo, hi in stack if lo == 0), stack, kind, cen * S))
say('buildings to choose from', len(CAND), 'measured by lidar', nm)
# private islands: their real houses are left out and invented estates stand along the water instead
PRIV = [p for p in LANDS if 6000 < p.area < 130000 and -1250 < p.centroid.x < 700 and -1150 < p.centroid.y < 60]
tall = shapely.STRtree([shapely.Point(q[4]) for q in CAND]); keepT = []
for p in PRIV:
    hs = sorted([CAND[i][0] for i in tall.query(p, 'contains')], reverse=True)
    keepT.append(len([h for h in hs if h > 24]) > max(3, len(hs) * .12))
info['estate islands'] = sum(not k for k in keepT); EST = [p for p, k in zip(PRIV, keepT) if not k]; estU = unary_union(EST) if EST else shapely.Point(1e9, 1e9); shapely.prepare(estU)
occ = np.zeros((2 * HZ, 2 * HX), np.uint8); lm = np.zeros((2 * HZ, 2 * HX), np.uint8); fill(lm, land, 1, 1.); B = []
for g, k in roads:
    if WID.get(k, 0) >= 8:
        for l in lines(g): cv2.polylines(occ, [px(l.coords, 1.)], False, 2, int(WID[k] * .7), cv2.LINE_8, 4)
def score(q): x, z = q[4]; i, j = int((x + HX) / 2.5), int((z + HZ) / 2.5); s = sd2[j, i] if 0 <= j < sd2.shape[0] and 0 <= i < sd2.shape[1] else -999; return q[0] + min(q[1] / 60, 25) + (30 if s > -45 else 12 if s > -110 else 0)
def place(stack, dx, dz):
    m = []; a0 = 0; bad = 0
    for p, lo, hi in stack:
        if lo > 0: continue
        q = px(np.asarray(p.exterior.coords) + [dx, dz], 1.); x0, y0 = q.min(0) // 16 - 3; x1, y1 = q.max(0) // 16 + 4
        if x0 < 0 or y0 < 0 or x1 >= 2 * HX or y1 >= 2 * HZ: return None
        t = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(t, [q - [x0 * 16, y0 * 16]], 1, cv2.LINE_8, 4); n = t.sum(); a0 += n
        o = occ[y0:y1, x0:x1]; bad += ((t > 0) & (o == 1)).sum() + .35 * ((t > 0) & (o == 2)).sum() + 1.6 * ((t > 0) & (lm[y0:y1, x0:x1] == 0)).sum(); m.append((x0, y0, x1, y1, t))
    return (bad / max(1, a0), m)
for q in sorted(CAND, key=score, reverse=True):
    H, a, stack, kind, cen = q
    if H < 14 and shapely.contains_xy(estU, *cen): continue
    best = None
    for r in ([0] if H < 30 else [0, 6, 12, 18, 26]):
        for t in ([0] if r == 0 else np.linspace(0, 2 * np.pi, 8, endpoint=False)):
            s = place(stack, r * np.cos(t), r * np.sin(t))
            if s and s[0] < .035: best = (r * np.cos(t), r * np.sin(t), s[1]); break
        if best: break
    if not best: continue
    for x0, y0, x1, y1, t in best[2]: e = cv2.dilate(t, np.ones((5, 5), np.uint8)); occ[y0:y1, x0:x1][e > 0] = 1
    for p, lo, hi in stack:
        p = shapely.transform(shapely.Polygon(p.exterior), lambda v: v + [best[0], best[1]]).simplify(.35 if H > 30 else .6)
        if p.is_empty or p.geom_type != 'Polygon' or p.area < 12: continue
        co = np.asarray(shapely.geometry.polygon.orient(p, 1).exterior.coords)[:-1]
        if len(co) > 200: co = np.asarray(shapely.geometry.polygon.orient(shapely.convex_hull(p), 1).exterior.coords)[:-1]
        B.append((co, hi, lo, kind, H))
B.sort(key=lambda b: (int((b[0][:, 0].mean() + HX) // 350), int((b[0][:, 1].mean() + HZ) // 350)))
n = len(B); vn = np.array([len(b[0]) for b in B], np.uint8); hd = np.array([[round(b[1] * 10), round(b[2] * 10)] for b in B], np.uint16); kd = np.array([b[3] for b in B], np.uint8)
xy = np.round(np.concatenate([b[0] for b in B]) * 12).astype(np.int16)
save('buildings.bin', np.uint32([n, len(xy)]).tobytes() + hd.tobytes() + xy.tobytes() + vn.tobytes() + kd.tobytes())
info['buildings'] = {'blocks': n, 'corners': int(len(xy)), 'over 35 m': int((hd[:, 0] > 350).sum()), 'over 100 m': int((hd[:, 0] > 1000).sum()), 'tallest': float(hd[:, 0].max() / 10), 'measured by lidar': nm}

# --- invented estates along the private islands: [x, z, angle of the water side, frontage, depth, height, style, dock length]
ES = []
for p in EST:
    ring = p.buffer(-15.5, join_style='round').simplify(1.5)
    for q in polys(ring):
        L = q.exterior.length; s = rng.random() * 10
        while s < L - 16:
            wd = 15 + rng.random() * 8; a = np.asarray(q.exterior.interpolate(s + wd / 2).coords)[0]; b = np.asarray(q.exterior.interpolate((s + wd / 2 + .5) % L).coords)[0]; e = np.asarray(q.exterior.interpolate((s + wd / 2 - 8) % L).coords)[0]; f = np.asarray(q.exterior.interpolate((s + wd / 2 + 8) % L).coords)[0]
            tang = f - e; turn = np.linalg.norm(tang) / 16
            if turn > .93:
                nrm = np.array([tang[1], -tang[0]]) / np.linalg.norm(tang); i, j = a + nrm * 6; out = nrm if p.contains(shapely.Point(a - nrm * 6)) and shapely.shortest_line(shapely.Point(a), p.exterior).length < 18 and p.exterior.distance(shapely.Point(a + nrm * 6)) < p.exterior.distance(shapely.Point(a - nrm * 6)) else -nrm
                ES.append([round(a[0], 1), round(a[1], 1), round(float(np.arctan2(out[1], out[0])), 3), round(wd, 1), round(11 + rng.random() * 5, 1), round(6.6 + rng.random() * 4.2, 1), int(rng.integers(0, 1000)), round(8 + rng.random() * 8, 1) if rng.random() < .8 else 0]); s += wd + 5 + rng.random() * 9
            else: s += 7
info['estates'] = len(ES)

# --- the ground seen from above, a byte a cell on a 2.5 m grid: 0 water 1 bare 2 grass 3 trees 4 sand 5 road 6 paved 7 under a building
g4 = 2.5; gw, gh = int(2 * HX / g4), int(2 * HZ / g4); gr = np.zeros((gh, gw), np.uint8); fill(gr, land, 6, g4)
for g, s, k in rows('land_use', 'subtype,class'):
    if polys(g):
        v = 2 if s in ('managed', 'golf', 'park', 'recreation', 'horticulture', 'residential') and k not in ('bunker', 'marina', 'pitch') else 4 if k == 'bunker' else 2 if k == 'pitch' else 0
        if v: fill(gr, g, v, g4)
for p in EST: fill(gr, p, 2, g4)
nat = rows('land', 'subtype,class')
for g, s, k in nat:
    if polys(g):
        v = {'forest': 3, 'shrub': 3, 'grass': 2, 'sand': 4, 'wetland': 3}.get(s, 0)
        if v: fill(gr, g, v, g4)
for g, k in roads:
    if WID.get(k, 0):
        for l in lines(g): cv2.polylines(gr, [px(l.coords, g4)], False, 5, max(1, int(round(WID[k] * .8 / g4))), cv2.LINE_8, 4)
for b in B:
    if b[2] == 0: cv2.fillPoly(gr, [px(b[0], g4)], 7, cv2.LINE_8, 4)
sea0 = np.zeros((gh, gw), np.uint8); fill(sea0, sea, 1, g4); gr[sea0 > 0] = 0; info['ground grid'] = [gw, gh, g4]; save('ground.bin', gr)

# --- the land as triangles with heights, and its edge as lines with what kind of shore it is (0 wall, 1 beach, 2 mangrove or rock).
# Everything stands 1.25 m over the water; a beach climbs to that over 13 m and runs on down under the water for 9 m.
UP, RUN, OUTW = 1.25, 13., 9.
sand = unary_union([g for g, s, k in nat if s == 'sand' and polys(g)]).buffer(5); wild = unary_union([g for g, s, k in nat if s in ('forest', 'wetland', 'shrub') and polys(g)]).buffer(6)
shapely.prepare(sand); shapely.prepare(wild); V = []; I = []; E = []; base = 0; BE = []
for p in LANDS:
    for r in [np.asarray(p.exterior.coords)[:-1]] + [np.asarray(i.coords)[:-1] for i in p.interiors if i.length > 25]:
        mid = shapely.points((r + np.roll(r, -1, 0)) / 2); k = np.where(shapely.contains(sand, mid), 1, np.where(shapely.contains(wild, mid), 2, 0))
        E.append(np.c_[np.round(r * 12), k].astype(np.int16)); E.append(np.int16([[32767, 32767, 0]]))
        for i in np.nonzero(k == 1)[0]: BE.append(shapely.LineString([r[i], r[(i + 1) % len(r)]]))
beach = unary_union(BE) if BE else shapely.Point(1e9, 1e9); zone = beach.buffer(RUN); under = beach.buffer(OUTW).difference(land); shapely.prepare(beach)
def mesh(g, height):
    global base
    for p in polys(g):
        if p.area < .5: continue
        rings = [np.asarray(p.exterior.coords)[:-1]] + [np.asarray(i.coords)[:-1] for i in p.interiors if i.length > 3]
        v = np.concatenate(rings); t = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32)); V.append(np.c_[v[:, 0], height(v), v[:, 1]]); I.append(t + base); base += len(v)
mesh(shapely.segmentize(land.difference(zone), 60), lambda v: np.full(len(v), UP))
strip = shapely.segmentize(land.intersection(zone), 12)
for lo, hi in ((0, .45), (.45, 1.02)): mesh(strip.intersection(beach.buffer(RUN * hi)).difference(beach.buffer(RUN * lo)) if lo else strip.intersection(beach.buffer(RUN * hi)), lambda v: UP * np.clip(shapely.distance(beach, shapely.points(v)) / RUN, 0, 1) ** 1.25)
mesh(shapely.segmentize(under, 12), lambda v: -.95 * np.clip(shapely.distance(beach, shapely.points(v)) / OUTW, 0, 1))
V = np.concatenate(V); I = np.concatenate(I).astype(np.uint32); E = np.concatenate(E)
save('land.bin', np.uint32([len(V), len(I), len(E)]).tobytes() + I.tobytes() + np.round(V * [12, 100, 12]).astype(np.int16).tobytes() + E.tobytes())
info['land'] = {'corners': len(V), 'triangles': len(I) // 3, 'edges': len(E), 'beach km': round(beach.length / 1000, 2)}

# --- bridges: stretches of road over water. Carriageways side by side become one deck. Height by how big the road is.
cand = []
for g, k in roads + [(g, 'rail') for g, k in rows('segment', 'class', "subtype='rail'")]:
    wd = 8 if k == 'rail' else WID.get(k, 0)
    if wd < 6: continue
    for l in lines(g):
        for o in lines(l.intersection(sea)):
            if o.length > 5: cand.append((wd, k, o))
by = {}
for wd, k, o in cand: by.setdefault((wd, k), []).append(o)
J = []
for (wd, k), ls in by.items():
    m = linemerge(shapely.MultiLineString(ls)) if len(ls) > 1 else ls[0]
    J += [(l.length, wd, k, l) for l in lines(m)]
J.sort(key=lambda t: -t[0]); BR = []
for L, wd, k, l in J:
    hit = None
    for b in BR:
        z = b['g'].buffer(b['w'] / 2 + wd / 2 + 7)
        if l.intersection(z).length > .6 * L: hit = b; break
    if hit: # widen the deck so that it takes this carriageway too
        d = max(hit['g'].distance(shapely.Point(p)) for p in l.coords if hit['g'].distance(shapely.Point(p)) < 40) if len(l.coords) else 0; hit['w'] = min(30, max(hit['w'], d + hit['w'] / 2 + wd / 2)) if d > hit['w'] / 2 - wd / 2 else hit['w']
    elif L > 7: BR.append({'g': l, 'w': wd, 'k': k})
OUTB = []
for b in BR:
    L = b['g'].length; big_ = b['k'] in ('motorway', 'trunk', 'primary', 'rail', 'secondary'); top = 15.5 if L > 260 and big_ else 12 if L > 140 and big_ else 6.5 if big_ and L > 60 else 4.6 if L > 30 else 3.4
    OUTB.append({'w': round(b['w'], 1), 'h': top, 'k': b['k'], 'len': round(L), 'p': [[round(x, 1), round(z, 1)] for x, z in b['g'].simplify(.5).coords]})
PI = []
for g, k in rows('infrastructure', 'class', "class='pier'"):
    for p in polys(g):
        r = p.minimum_rotated_rectangle
        if polys(r):
            q = np.asarray(r.exterior.coords)[:4]; e0, e1 = np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[1])
            if p.area / max(1, r.area) > .6: a, b = ((q[0] + q[3]) / 2, (q[1] + q[2]) / 2) if e0 > e1 else ((q[0] + q[1]) / 2, (q[2] + q[3]) / 2); PI.append((max(e0, e1), max(2.2, min(e0, e1) * 1.4), [a, b]))
            else: PI.append((r.length / 2, 2.6, np.asarray(p.simplify(.5).exterior.coords)))
    for l in lines(g): PI.append((l.length, 2.4, np.asarray(l.simplify(.4).coords)))
PI.sort(key=lambda t: -t[0]); keep = []; pm = np.zeros((2 * HZ, 2 * HX), np.uint8)
for L, wd, co in PI: # fingers closer than a boat's width are thinned out
    if L < 7: continue
    t = np.zeros_like(pm[:1]); g = shapely.LineString(co); mid = g.interpolate(.6, normalized=True); i, j = int(mid.x + HX), int(mid.y + HZ)
    if not (0 <= i < 2 * HX and 0 <= j < 2 * HZ) or pm[j, i]: continue
    keep.append({'w': round(min(wd, 9), 1), 'p': [[round(float(x), 1), round(float(z), 1)] for x, z in co]}); cv2.polylines(pm, [px(co, 1.)], False, 1, 11, cv2.LINE_8, 4)
TR = [[round(g.x), round(g.y)] for g, s in rows('land', 'subtype', "subtype='tree'") if g.geom_type == 'Point' and box.contains(g)]
TR = [t for t in TR if 0 <= int((t[1] + HZ) / g4) < gh and 0 <= int((t[0] + HX) / g4) < gw and gr[int((t[1] + HZ) / g4), int((t[0] + HX) / g4)] not in (0, 7)]
json.dump({'bridges': OUTB, 'piers': keep, 'trees': TR, 'estates': ES}, open(f'{OUT}/built.json', 'w'), separators=(',', ':'))
info['bridges'] = {'count': len(OUTB), 'longest': sorted([(b['len'], b['w'], b['h'], b['k']) for b in OUTB])[-10:]}; info['piers'] = len(keep); info['trees'] = len(TR)
json.dump(info, open(f'{OUT}/info.json', 'w'), indent=1, ensure_ascii=False); say(json.dumps(info, ensure_ascii=False))
