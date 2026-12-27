"""Save NOAA's ENC chart of the app's area as map tiles in chart/{zoom}/{x}/{y}.webp.

NOAA's chart server draws every tile on request and at random takes 40+ seconds, so the app ships its own copy.
Run again to pick up new chart editions:  python3 tools/build_chart.py [work_dir]
Needs Pillow. Finished downloads stay in work_dir, so an interrupted run continues; use a new work_dir to refresh.
Keep BOX and ZOOMS in step with CHART_BOX and CHART_ZOOMS in map.js.
"""
import io, math, pathlib, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

BOX = (27.76, -97.32, 28.27, -96.78)  # south, west, north, east
ZOOMS = range(10, 17)
TILE, META = 512, 4  # tile size in pixels; tiles per side of one request to NOAA
HALF = 20037508.342789244
URL = ("https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/"
       "MaritimeChartService/WMSServer?")
OUT = pathlib.Path(__file__).resolve().parent.parent / "chart"


def tile_xy(lat, lon, z):
    n = 2 ** (z - 1)  # 512 px tiles: half as many per side as 256 px ones
    return (int((lon + 180) / 360 * n),
            int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n))


def fetch(job):
    work, z, x, y, w, h = job
    path = work / f"{z}_{x}_{y}.png"
    if not path.exists():
        s = 2 * HALF / 2 ** (z - 1)
        bbox = (-HALF + x * s, HALF - (y + h) * s, -HALF + (x + w) * s, HALF - y * s)
        q = dict(SERVICE="WMS", REQUEST="GetMap", VERSION="1.3.0", LAYERS="0,1,2,3,4,5,6,7", STYLES="",
                 FORMAT="image/png", TRANSPARENT="false", CRS="EPSG:3857", WIDTH=w * TILE, HEIGHT=h * TILE,
                 BBOX=",".join(map(str, bbox)))
        for attempt in range(6):
            try:
                data = urllib.request.urlopen(URL + urllib.parse.urlencode(q), timeout=120).read()
                Image.open(io.BytesIO(data)).load()
                path.write_bytes(data)
                break
            except Exception as err:
                print("retry", z, x, y, err, flush=True)
                time.sleep(3 * (attempt + 1))
        else:
            raise SystemExit(f"NOAA did not return {z}/{x}/{y}")
    img = Image.open(path).convert("RGB")
    for i in range(w):
        for j in range(h):
            out = OUT / str(z) / str(x + i) / f"{y + j}.webp"
            out.parent.mkdir(parents=True, exist_ok=True)
            part = img.crop((i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE))
            part.quantize(64, dither=Image.Dither.NONE).convert("RGB").save(out, lossless=True, quality=100, method=4)
    print("done", z, x, y, flush=True)


def main():
    work = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/chart-work")
    work.mkdir(parents=True, exist_ok=True)
    s, w, n, e = BOX
    jobs = []
    for z in ZOOMS:
        (x0, y0), (x1, y1) = tile_xy(n, w, z), tile_xy(s, e, z)
        jobs += [(work, z, x, y, min(META, x1 - x + 1), min(META, y1 - y + 1))
                 for x in range(x0, x1 + 1, META) for y in range(y0, y1 + 1, META)]
    print(len(jobs), "requests", flush=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(fetch, jobs))


main()
