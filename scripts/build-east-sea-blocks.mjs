// Builds the Samhan (三韩), Jeju (州胡) and Wa (倭) map blocks for 184–280 and an
// unclaimed land outline for the rest of the Japanese archipelago and the Ryukyus.
//
// Coastlines come from Natural Earth 10m land (public domain). The divisions between
// blocks are hand-drawn approximations (low confidence): 马韩 | 辰韩·弁辰 follows the
// Sobaek range and the Seomjin river; 辰韩 | 弁辰 follows the lower Nakdong; the Wa
// blocks follow islands, with western Honshu cut at Tsuruga Bay–Lake Biwa–Ise Bay.
// Land already covered by an existing block (乐浪郡, 带方郡, 濊貊 …) is subtracted,
// so the new blocks meet those blocks without overlap.
//
// One-off tool, not part of the build:
//   npm i --no-save @turf/turf@7
//   node scripts/build-east-sea-blocks.mjs [path/to/ne_10m_land.geojson]
//   npm run derive:china-jin-map   (copies the blocks into the 280–317 map)
import fs from "node:fs/promises";
import * as turf from "@turf/turf";

const landUrl = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson";
const adminPath = new URL("../data/china-admin-blocks-190-280.json", import.meta.url);
const supplementalPath = new URL("../data/china-commandery-supplemental-blocks.json", import.meta.url);
const landOutPath = new URL("../data/natural-earth-east-sea-land.json", import.meta.url);

const FC = turf.featureCollection;
const AREA = [117, 20, 147, 56];
const km2 = feature => turf.area(feature) / 1e6;
const polysOf = geometry => !geometry ? [] : geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;

const land = process.argv[2]
  ? JSON.parse(await fs.readFile(process.argv[2], "utf8"))
  : await (await fetch(landUrl)).json();
const admin = JSON.parse(await fs.readFile(adminPath, "utf8"));
const supplemental = JSON.parse(await fs.readFile(supplementalPath, "utf8"));

const ids = ["马韩", "辰韩", "弁辰", "州胡", "对马、一支", "倭（九州）", "倭（本州西部、四国）"];
const baseBlocks = admin.blocks.filter(block => !ids.includes(block.id));

const landParts = [];
for (const feature of land.features) {
  for (const coordinates of polysOf(feature.geometry)) {
    const bbox = turf.bbox(turf.polygon(coordinates));
    if (bbox[2] < AREA[0] || bbox[0] > AREA[2] || bbox[3] < AREA[1] || bbox[1] > AREA[3]) continue;
    const clipped = turf.bboxClip(turf.polygon(coordinates), AREA);
    if (clipped.geometry.coordinates.length) landParts.push(clipped);
  }
}
const landUnion = turf.union(FC(landParts));
const covered = [...baseBlocks, ...supplemental.blocks]
  .filter(block => { const bbox = turf.bbox(block.geometry); return bbox[2] > AREA[0] && bbox[3] > AREA[1]; })
  .map(block => turf.buffer(turf.feature(block.geometry), 0));
const free = turf.difference(FC([landUnion, turf.union(FC(covered))]));

// Hand-drawn division lines, lon/lat.
const mahanEdge = [[128.25, 38.9], [128.05, 37.45], [127.95, 36.8], [127.85, 36.2], [127.8, 36.0], [127.7, 35.6], [127.6, 35.25], [127.75, 34.95], [127.8, 33.9]];
const nakdong = [[127.8, 36.0], [128.2, 35.85], [128.45, 35.75], [128.45, 35.5], [128.65, 35.3], [128.95, 35.08], [129.05, 34.4]];
const kinkiEdge = [[135.9, 36.2], [135.98, 35.75], [136.07, 35.65], [136.45, 35.3], [136.7, 35.05], [136.75, 32.4]];
const tsushimaIki = turf.bboxPolygon([128.9, 33.6, 129.9, 34.8]);
const kyushuBox = turf.bboxPolygon([129.3, 30.9, 132.2, 34.0]);
const fork = mahanEdge.findIndex(([lon, lat]) => lon === 127.8 && lat === 36.0);
const byeonhanRegion = turf.polygon([[...mahanEdge.slice(fork), [129.05, 33.9], ...[...nakdong].reverse()]]);
const regions = {
  "马韩": [turf.polygon([[[124, 38.9], ...mahanEdge, [124, 33.9], [124, 38.9]]]), 40, ([, lat]) => lat < 37.9],
  "辰韩": [turf.difference(FC([turf.polygon([[...mahanEdge, [130.5, 33.9], [130.5, 38.9], mahanEdge[0]]]), byeonhanRegion, tsushimaIki])), 40, ([, lat]) => lat < 37.9],
  "弁辰": [byeonhanRegion, 40, ([, lat]) => lat < 37.9],
  "州胡": [turf.bboxPolygon([125.9, 33.0, 127.1, 33.7]), 100, () => true],
  "对马、一支": [tsushimaIki, 100, () => true],
  // Small parts above 33.9N east of 130.85E belong to the Honshu tip at Shimonoseki.
  "倭（九州）": [turf.difference(FC([kyushuBox, tsushimaIki])), 150, ([lon, lat], area) => !(area < 1000 && lon > 130.85 && lat > 33.9)],
  "倭（本州西部、四国）": [turf.polygon([[[130.7, 36.2], ...kinkiEdge, [130.7, 32.4], [130.7, 36.2]]]), 150, ([lon, lat]) => !(lon < 132.2 && lat < 33.95)],
};

const round = value => Math.round(value * 100) / 100;
function cleanRing(ring) {
  const out = [];
  for (const [lon, lat] of ring) {
    const point = [round(lon), round(lat)];
    if (!out.length || out.at(-1)[0] !== point[0] || out.at(-1)[1] !== point[1]) out.push(point);
  }
  if (out[0][0] !== out.at(-1)[0] || out[0][1] !== out.at(-1)[1]) out.push(out[0]);
  return out.length >= 4 ? out : null;
}
function outerRings(feature, minKm2, keep) {
  return polysOf(feature?.geometry)
    .map(coordinates => turf.polygon([coordinates[0]]))
    .filter(part => km2(part) >= minKm2 && keep(turf.centroid(part).geometry.coordinates, km2(part)))
    .sort((a, b) => km2(b) - km2(a))
    .map(part => cleanRing(turf.simplify(part, { tolerance: 0.008, highQuality: true }).geometry.coordinates[0]))
    .filter(Boolean);
}

const claimed = [];
const newBlocks = ids.map(id => {
  const [region, minKm2, keep] = regions[id];
  const part = turf.intersect(FC([free, region]));
  if (part) claimed.push(part);
  // Islands follow the existing convention: extra rings of one Polygon are separate parts.
  const coordinates = outerRings(part, minKm2, keep);
  const center = turf.pointOnFeature(turf.polygon([coordinates[0]])).geometry.coordinates.map(round);
  return {
    id, name: id, level: "commandery", parent: null, center,
    geometry: { type: "Polygon", coordinates },
    confidence: "low", approximate: true,
    sources: ["Natural Earth 10m land (public domain)", "《三国志》卷三十·东夷传", "块间分界为示意手绘"],
  };
});

// Land with no block: eastern Honshu, Hokkaido and the Ryukyus. Drawn as a quiet outline only.
const rest = turf.difference(FC([free, ...claimed]));
const outline = polysOf(rest?.geometry)
  .map(coordinates => turf.polygon([coordinates[0]]))
  .filter(part => {
    const [lon, lat] = turf.centroid(part).geometry.coordinates, area = km2(part);
    const japan = lon > 130.8 && lat >= 30.9 && lat < 45.6 && !(lat > 41.5 && lon < 139.4);
    const ryukyu = lat < 30.9 && lon > 122.9 && area >= 15;
    return (japan && area >= 100) || ryukyu;
  })
  .map(part => cleanRing(turf.simplify(part, { tolerance: 0.01, highQuality: true }).geometry.coordinates[0]))
  .filter(Boolean);

admin.blocks = [...baseBlocks, ...newBlocks];
await fs.writeFile(adminPath, JSON.stringify(admin, null, 2) + "\n");
await fs.writeFile(landOutPath, JSON.stringify({
  schemaVersion: 1,
  source: "Natural Earth 10m land (public domain), simplified",
  note: "东海诸岛中尚无地块的陆地轮廓，只作底图示意，不表示归属。",
  rings: outline,
}) + "\n");
console.log(newBlocks.map(block => `${block.id}: ${block.geometry.coordinates.length} rings, ${block.geometry.coordinates.flat().length} pts`).join("\n"));
console.log(`outline: ${outline.length} rings`);
