"""Build a faint hillshade image for a map region.

Elevation comes from the AWS Open Data "Terrain Tiles" (Terrarium PNG encoding,
https://registry.opendata.aws/terrain-tiles/). At the zoom used here the
tiles are drawn from ETOPO1 and GMTED2010, both public-domain US government
data; see docs/map-terrain-layers.md for the attribution.

The output is an equirectangular (plate carree) grayscale WebP where 128 is
"no shading": the map draws it over the coloured blocks with
mix-blend-mode: soft-light, so flat land and sea leave the block colours as they are.

Usage:
  python3 scripts/terrain/build-hillshade.py china
  python3 scripts/terrain/build-hillshade.py rome   (also needs node: reprojects to the Rome map)
Needs numpy and Pillow. Tiles are cached in tmp/terrain-tiles/.
"""
import io
import json
import math
import subprocess
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "tmp" / "terrain-tiles"
TILE_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

# west, south, east, north, zoom, pixels per degree, output
REGIONS = {
    # The China commandery map projects lon 89-136, lat 16-55 linearly; the
    # margin covers panning past the default frame.
    "china": dict(bbox=(80.0, 8.0, 146.0, 60.0), zoom=6, ppd=24, out="src/assets/terrain/china-hillshade.webp"),
    # Lon/lat source for the Rome province map; it is reprojected to that
    # map's conic projection by scripts/terrain/project-rome-hillshade.mjs,
    # giving src/assets/terrain/rome-hillshade.webp.
    "rome": dict(bbox=(-14.0, 18.0, 56.0, 60.0), zoom=6, ppd=24, out="tmp/terrain/rome-hillshade-lonlat.png"),
}


def tile_xy(lon, lat, z):
    n = 2 ** z
    x = (lon + 180.0) / 360.0 * n
    lat_r = math.radians(lat)
    y = (1.0 - math.asinh(math.tan(lat_r)) / math.pi) / 2.0 * n
    return x, y


def fetch_tile(z, x, y):
    path = CACHE / str(z) / str(x) / f"{y}.png"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        for attempt in range(4):
            try:
                with urllib.request.urlopen(TILE_URL.format(z=z, x=x, y=y), timeout=60) as response:
                    data = response.read()
                break
            except OSError:
                if attempt == 3:
                    raise
        path.write_bytes(data)
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64)
    return rgb[:, :, 0] * 256 + rgb[:, :, 1] + rgb[:, :, 2] / 256 - 32768


def elevation_grid(bbox, zoom, ppd):
    west, south, east, north = bbox
    width = int(round((east - west) * ppd))
    height = int(round((north - south) * ppd))
    lons = west + (np.arange(width) + 0.5) / ppd
    lats = north - (np.arange(height) + 0.5) / ppd
    x0, y0 = tile_xy(west, north, zoom)
    x1, y1 = tile_xy(east, south, zoom)
    tx0, ty0, tx1, ty1 = int(x0), int(y0), int(x1), int(y1)
    mosaic = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            mosaic[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = fetch_tile(zoom, tx % 2 ** zoom, ty)
    # Bilinear sample of the Mercator mosaic at each lon/lat of the output grid.
    px = np.array([tile_xy(lon, 0, zoom)[0] for lon in lons]) - tx0
    py = np.array([tile_xy(0, lat, zoom)[1] for lat in lats]) - ty0
    fx, fy = px * 256 - 0.5, py * 256 - 0.5
    ix = np.clip(np.floor(fx).astype(int), 0, mosaic.shape[1] - 2)
    iy = np.clip(np.floor(fy).astype(int), 0, mosaic.shape[0] - 2)
    wx = np.clip(fx - ix, 0, 1)[None, :]
    wy = np.clip(fy - iy, 0, 1)[:, None]
    a = mosaic[iy[:, None], ix[None, :]]
    b = mosaic[iy[:, None], ix[None, :] + 1]
    c = mosaic[iy[:, None] + 1, ix[None, :]]
    d = mosaic[iy[:, None] + 1, ix[None, :] + 1]
    return (a * (1 - wx) + b * wx) * (1 - wy) + (c * (1 - wx) + d * wx) * wy, lats


def hillshade(elevation, lats, ppd, azimuth=315.0, altitude=45.0, exaggeration=2.5):
    metres_per_degree = 111_320.0
    dy = metres_per_degree / ppd
    dx = dy * np.cos(np.radians(lats))[:, None]
    land = elevation > 0
    z = np.where(land, elevation, 0.0) * exaggeration
    gy, gx = np.gradient(z)
    gx = gx / dx
    gy = -gy / dy  # rows run north to south
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(gy, -gx)
    az = math.radians(90.0 - azimuth)
    alt = math.radians(altitude)
    shade = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
    # 128 = flat; push shadows down harder than highlights up.
    delta = shade - math.sin(alt)
    out = 128 + np.where(delta < 0, delta * 300, delta * 190)
    out = np.where(land, out, 128)
    return np.clip(out, 0, 255).astype(np.uint8)


def main(name):
    region = REGIONS[name]
    elevation, lats = elevation_grid(region["bbox"], region["zoom"], region["ppd"])
    image = Image.fromarray(hillshade(elevation, lats, region["ppd"]), mode="L")
    out = ROOT / region["out"]
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.suffix == ".webp":
        image.save(out, "WEBP", quality=72, method=6)
    else:
        image.save(out)
    meta = {"bbox": region["bbox"], "width": image.width, "height": image.height,
            "source": "AWS Terrain Tiles (Terrarium), zoom %d; ETOPO1 / GMTED2010" % region["zoom"]}
    out.with_suffix(".json").write_text(json.dumps(meta, indent=2) + "\n")
    print(out, image.size)
    if name == "rome":
        # The Rome map is a conic projection: reproject with the map's own d3 projection.
        out.with_suffix(".raw").write_bytes(image.tobytes())
        size = json.loads(subprocess.check_output(["node", "--no-warnings", str(ROOT / "scripts/terrain/project-rome-hillshade.mjs")], cwd=ROOT))
        projected = Image.frombytes("L", (size["width"], size["height"]), (ROOT / "tmp/terrain/rome-hillshade-projected.raw").read_bytes())
        final = ROOT / "src/assets/terrain/rome-hillshade.webp"
        projected.save(final, "WEBP", quality=72, method=6)
        print(final, projected.size)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "china")
