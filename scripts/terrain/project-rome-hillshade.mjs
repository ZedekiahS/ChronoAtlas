// Reproject the lon/lat hillshade from build-hillshade.py (rome) into the Rome
// province map's conic projection, so it can be drawn as one image under the provinces.
// Run by `python3 scripts/terrain/build-hillshade.py rome`, which then writes the WebP.
import fs from "node:fs";
import { romeMapHeight, romeMapWidth, romeProjection } from "../../src/reader/romeProjection.ts";

const root = new URL("../../", import.meta.url);
const meta = JSON.parse(fs.readFileSync(new URL("tmp/terrain/rome-hillshade-lonlat.json", root), "utf8"));
const source = fs.readFileSync(new URL("tmp/terrain/rome-hillshade-lonlat.raw", root));
const [west, south, east, north] = meta.bbox;
const scale = 1.6;
const width = Math.round(romeMapWidth * scale);
const height = Math.round(romeMapHeight * scale);
const out = Buffer.alloc(width * height, 128);
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const lonLat = romeProjection.invert([(x + 0.5) / scale, (y + 0.5) / scale]);
    if (!lonLat) continue;
    const sx = (lonLat[0] - west) / (east - west) * meta.width;
    const sy = (north - lonLat[1]) / (north - south) * meta.height;
    if (sx < 0 || sy < 0 || sx >= meta.width - 1 || sy >= meta.height - 1) continue;
    const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
    const at = (cx, cy) => source[cy * meta.width + cx];
    out[y * width + x] = Math.round((at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy);
  }
}
fs.writeFileSync(new URL("tmp/terrain/rome-hillshade-projected.raw", root), out);
console.log(JSON.stringify({ width, height }));
