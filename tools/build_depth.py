"""Build depth.png, the bay-bottom grid the app uses for its depth layer.

Sources (public domain, both NAVD88 metres):
  NOAA Office of Coast Survey BlueTopo, NOAA NCEI CUDEM 1/9 arc-second.
Where BlueTopo has a real survey (uncertainty < 0.6 m) it is used alone. Elsewhere
the shallower of the two is used, so the map errs toward "too shallow".

Encoding, 8-bit grey: 0 = land or no data, else value = (depth_ft_below_NAVD88 + 2.5) * 8,
so 254 means about 29 ft or deeper. Bounds must match GRID in depth.js.

Usage: pip install rasterio geopandas "scikit-image>=0.26" && python tools/build_depth.py WORKDIR depth.png
"""
import os, re, subprocess, sys
import geopandas as gpd, numpy as np, rasterio
from PIL import Image
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject
from skimage.morphology import remove_small_holes, remove_small_objects

W, S, E, N = -97.30, 27.78, -96.82, 28.24
COLS, ROWS = 1888, 2048  # about 25 m
BT = "https://noaa-ocs-nationalbathymetry-pds.s3.amazonaws.com/"
CU = "https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/NCEI_ninth_Topobathy_2014_8483/TX/ncei19_"
SCHEME = "BlueTopo/_BlueTopo_Tile_Scheme/"


def fetch(url, work):
    path = os.path.join(work, url.split("/")[-1])
    if not os.path.exists(path):
        subprocess.run(["curl", "-sSf", "--retry", "3", "-o", path + ".part", url], check=True)
        os.replace(path + ".part", path)
    return path


def warp(paths, band=1):
    out = np.full((ROWS, COLS), np.nan, "f4")
    for p in paths:
        with rasterio.open(p) as src:
            t = np.full_like(out, np.nan)
            reproject(rasterio.band(src, band), t, dst_transform=from_bounds(W, S, E, N, COLS, ROWS),
                      dst_crs="EPSG:4326", dst_nodata=np.nan, resampling=Resampling.average)
        ok = ~np.isnan(t)
        out[ok] = t[ok]
    return out


def main(work, dest):
    os.makedirs(work, exist_ok=True)
    listing = subprocess.run(["curl", "-sSf", f"{BT}?list-type=2&prefix={SCHEME}"], check=True, capture_output=True, text=True).stdout
    tiles = gpd.read_file(fetch(BT + re.search(r"<Key>([^<]+\.gpkg)", listing)[1], work)).cx[W:E, S:N]
    tiles = tiles.sort_values("Resolution", key=lambda s: s.str.rstrip("m").astype(int), ascending=False)
    blue = [fetch(u, work) for u in tiles.GeoTIFF_Link.dropna()]
    bt, unc = warp(blue, 1), warp(blue, 2)
    cu = warp([fetch(f"{CU}{la}_{lo}_2020v1.tif", work) for la in ("n28X00", "n28X25") for lo in ("w097X50", "w097X25", "w097X00")])

    elev = np.where((unc < 0.6) & ~np.isnan(bt), bt, np.fmax(bt, cu))
    # Water: BlueTopo cells up to 0.15 m (tidal flats), plus lakes and coves only CUDEM covers.
    water = np.where(np.isnan(bt), cu < -0.1, elev < 0.15)
    water = remove_small_holes(remove_small_objects(water, max_size=150), max_size=6)
    code = np.clip(np.round((-elev * 3.28084 + 2.5) * 8), 1, 254)
    img = np.where(water & ~np.isnan(elev), code, 0).astype("u1")
    Image.fromarray(img).save(dest, optimize=True)
    print(dest, img.shape, os.path.getsize(dest), "bytes; water share", round(float((img > 0).mean()), 3))


if __name__ == "__main__":
    main(*sys.argv[1:3])
