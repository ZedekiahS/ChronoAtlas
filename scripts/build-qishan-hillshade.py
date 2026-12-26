"""Build the first northern expedition's relief only. See docs/qishan-relief.md."""

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
import runpy
from urllib.request import urlopen

import numpy as np
from PIL import Image

BASE = runpy.run_path(str(Path(__file__).with_name("terrain") / "build-hillshade.py"))
tile_xy = BASE["tile_xy"]
WEST, SOUTH, EAST, NORTH = 100, 30, 113, 39
ZOOM, PPD = 9, 204
OUT = BASE["ROOT"] / "src/assets/terrain/qishan-hillshade.webp"
# Height in metres, then the RGB tint before relief lighting.
TINTS = [
    (0, 244, 225, 178),
    (700, 230, 210, 155),
    (1150, 183, 189, 136),
    (1650, 129, 156, 119),
    (2350, 90, 123, 106),
    (2850, 144, 146, 122),
    (3600, 215, 203, 173),
    (4200, 245, 233, 204),
]


def fetch(coords):
    x, y = coords
    url = BASE["TILE_URL"].format(z=ZOOM, x=x, y=y)
    for attempt in range(4):
        try:
            with urlopen(url, timeout=30) as res:
                sources = res.headers["x-amz-meta-x-imagery-sources"]
                rgb = np.asarray(Image.open(BytesIO(res.read())).convert("RGB"), dtype=np.float32)
            elevation = rgb[:, :, 0] * 256 + rgb[:, :, 1] + rgb[:, :, 2] / 256 - 32768
            return x, y, elevation, sources
        except OSError:
            if attempt == 3:
                raise


def elevation_grid():
    x0, y0 = map(int, tile_xy(WEST, NORTH, ZOOM))
    x1, y1 = map(int, tile_xy(EAST, SOUTH, ZOOM))
    positions = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    mosaic = np.empty(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), dtype=np.float32)
    sources = set()
    with ThreadPoolExecutor(max_workers=8) as workers:
        for i, (x, y, data, header) in enumerate(workers.map(fetch, positions), 1):
            sources.update(part.strip().split("/")[0] for part in header.split(","))
            r, c = (y - y0) * 256, (x - x0) * 256
            mosaic[r:r + 256, c:c + 256] = data
            if i % 25 == 0 or i == len(positions):
                print(f"Terrain tiles: {i}/{len(positions)}", flush=True)

    # Reproject Mercator heights, not shade values, onto the atlas lon/lat grid.
    width, height = (EAST - WEST) * PPD, (NORTH - SOUTH) * PPD
    lats = NORTH - (np.arange(height) + 0.5) / PPD
    x = np.array([(tile_xy(WEST + (i + 0.5) / PPD, 0, ZOOM)[0] - x0) * 256 - 0.5
                  for i in range(width)])
    grid = np.empty((height, width), dtype=np.float32)
    for i, lat in enumerate(lats):
        y = (tile_xy(0, lat, ZOOM)[1] - y0) * 256 - 0.5
        row, weight = int(y), y - int(y)
        profile = mosaic[row] * (1 - weight) + mosaic[row + 1] * weight
        grid[i] = np.interp(x, np.arange(len(profile)), profile)
    return Image.fromarray(grid), lats, sources


def light(elevation, lats, scale):
    # Unit light vector from the northwest at 45 degrees. Rows grow southward.
    south, east = np.gradient(np.asarray(elevation) * (scale * PPD / 111_320))
    east /= np.cos(np.radians(lats))[:, None]
    flat = np.sqrt(0.5)
    return (flat + 0.5 * (east + south)) / np.sqrt(1 + east**2 + south**2) - flat


def relief(elevation, lats):
    # Preserve small valleys up close and the large mountain fronts at atlas scale.
    coarse = elevation.resize((elevation.width // 6, elevation.height // 6), Image.Resampling.BILINEAR)
    coarse = coarse.resize(elevation.size, Image.Resampling.BICUBIC)
    shade = 0.48 * light(elevation, lats, 2.5) + 0.52 * light(coarse, lats, 6)
    # Retain the height tint even on the steepest slopes facing away from the light.
    lighting = np.clip(130 * shade, -64, 36) + 7
    heights, *channels = zip(*TINTS)
    pixels = np.empty((elevation.height, elevation.width, 3), dtype=np.uint8)
    for i, tints in enumerate(channels):
        tint = np.interp(np.asarray(elevation), heights, tints)
        pixels[:, :, i] = np.clip(tint + lighting, 0, 255)
    return Image.fromarray(pixels)


def main():
    elevation, lats, sources = elevation_grid()
    if sources != {"srtm", "etopo1", "gmted"}:
        raise ValueError(f"Review the attribution before generating the map: {sources}")
    relief(elevation, lats).save(OUT, "WEBP", quality=79, method=6)
    meta = {
        "bbox": [WEST, SOUTH, EAST, NORTH],
        "width": elevation.width,
        "height": elevation.height,
        "source": f"Mapzen Terrain Tiles (AWS Terrarium), zoom {ZOOM}. SRTM / GMTED2010 (USGS), ETOPO1 (NOAA).",
    }
    OUT.with_suffix(".json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(OUT, elevation.size, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
